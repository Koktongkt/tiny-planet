// Desktop smoke: load, enter, walk, gather, craft, sleep + reload (save), v1 save migration, indoor controls, facing.
import { test, expect } from '@playwright/test'
import { SAVE_VERSION } from '../../src/save/schema.js'
import fs from 'node:fs'
import { watchErrors, boot, hold, holdFrames, waitFrames, playerN, angDeg, startFacingSampler, facingStats } from './helpers.js'
const OUT = '?enter&nosave&t=day&out&at=village'

test('loads, title card enters, no errors', async ({ page }) => {
  // No ?fastboot: the card stays up through the villager bake. The #go.on click used to
  // give up at 420 s (CI timed out near 7.2 min) inside a 480 s test.
  test.setTimeout(720_000)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const w = watchErrors(page)
  await page.goto('?nosave')
  const start = page.locator('#go.on')
  await start.click({ timeout: 600_000 })
  await expect(page.locator('#ld')).toHaveCount(0)
  await page.waitForFunction(() => window.__loadMarks?.frame && window.__loadMarks?.game, null, { timeout: 120_000 })
  const st = await page.evaluate(() => ({ inside: window.__home.inside, calls: window.__calls, startup: window.__loadMarks.frame }))
  expect(st.inside).toBe(true); expect(st.calls).toBeGreaterThan(0)
  w.check()
})

test('walks outdoors with the keyboard', { tag: '@quick' }, async ({ page }) => {
  const w = watchErrors(page); await boot(page, OUT)
  // Walk speed is frame-driven and a SwiftShader frame is ~1-2 s, so a fixed 3 s hold can fall just short (0.24 deg seen on CI).
  // Hold the key until she has actually moved, not for a fixed time.
  const walk = async (keys, from) => {
    for (const k of keys) await page.keyboard.down(k)
    try { await expect.poll(async () => angDeg(from, await playerN(page)), { timeout: 60_000, intervals: [250] }).toBeGreaterThan(0.3) }
    finally { for (const k of [...keys].reverse()) await page.keyboard.up(k) }
    return playerN(page)
  }
  const a = await playerN(page); const b = await walk(['w'], a) // moved on the planet surface
  await walk(['Shift', 'w'], b)
  expect(await page.evaluate(() => window.__player.h)).toBeGreaterThan(-0.05) // not sunk into water/terrain
  // The villagers must know where she is in ordinary play: noticing her, making way and her wind all start here.
  expect(await page.evaluate(() => { const her = window.__npcs.find(n => n.st.sights)?.st.sights.her; return !!her && her.distanceTo(window.__player.n) < 1e-6 })).toBe(true)
  // A NaN transform still costs its draws but never shows: nothing in the loaded scene may have one.
  expect(await page.evaluate(() => { const bad = []; window.__scene.traverse(o => { if (![...o.position, ...o.quaternion, ...o.scale].every(Number.isFinite)) bad.push(`${o.type} at ${[...o.position]}`) }); return bad })).toEqual([])
  w.check()
})

test('gathers an item into the bag', { tag: '@quick' }, async ({ page }) => {
  test.setTimeout(540_000)
  const w = watchErrors(page); await boot(page, OUT)
  const id = await page.evaluate(() => { const sp = window.__game.L.spots.find(s => s.id.startsWith('mushroom-show')); const P = window.__player; P.n.copy(sp.stand); P.target = null; window.__snap = 1; return sp.id })
  await page.waitForFunction((id) => window.__game.G.near?.id === id, id, { timeout: 30_000 })
  // Observe the brief cue in the browser, even on a slow software-rendered frame.
  await page.evaluate(() => {
    const bag = document.querySelector('.tp-bag-feedback')
    const observer = new MutationObserver(() => {
      const cue = bag.querySelector('.tp-bag-cue')
      if (!cue) return
      window.__pickupCue = { text: cue.textContent, icon: cue.querySelector('[aria-hidden=true]')?.getBoundingClientRect().width > 0, count: window.__game.G.s.inv.mushroom }
      observer.disconnect()
    })
    observer.observe(bag, { childList: true })
  })
  await page.keyboard.press('e')
  // Contact and deposit advance with rendered frames, including under SwiftShader.
  await waitFrames(page, () => (window.__game.G.s.inv.mushroom || 0) > 0, 360, 210_000)
  expect(await page.evaluate(() => window.__game.G.s.inv.mushroom)).toBe(1)
  expect(await page.evaluate((id) => window.__game.G.s.taken[id], id)).toBe(0) // taken today, back tomorrow
  await expect.poll(() => page.evaluate(() => window.__pickupCue)).toEqual({ text: 'Mushroom +1', icon: true, count: 1 })
  w.check()
})

test('crafts at the bench', async ({ page }) => {
  test.setTimeout(480_000) // the 240 s default died at 4.1 min; boot alone is about 3 min
  const w = watchErrors(page); await boot(page, '?enter&nosave&t=day&out&at=home&give=flower:10,reed:2')
  await page.evaluate(() => { const P = window.__player; P.n.copy(window.__game.L.bench.n); P.target = null; window.__snap = 1 })
  await page.waitForFunction(() => window.__game.G.near?.kind === 'bench', null, { timeout: 30_000 })
  await page.waitForFunction(() => window.__game.G.making, null, { timeout: 60_000 }) // the Workshop comes with the field finds
  // One menu at the bench: crafting, with cooking on its second tab and nothing left on F.
  expect(await page.evaluate(() => !!window.__game.G.near.alt)).toBe(false)
  await page.keyboard.press('e'); await expect(page.locator('.mk')).toBeVisible()
  await page.locator('.mk-tabs button', { hasText: 'Cooking' }).first().click(); await expect(page.locator('.mk.kt')).toBeVisible()
  await page.locator('.mk-tabs button', { hasText: 'Crafting' }).first().click()
  await page.locator('.mk-list [data-id="wreath"]').click()
  await page.getByRole('button', { name: 'One more' }).click()
  await page.getByRole('button', { name: 'Make ×2' }).click()
  // Crafting completes on a timer even when software GL delays the next frame.
  await page.waitForFunction(() => {
    const { s, ui } = window.__game.G
    return s.crafted === 2 && s.inv.wreath === 2 && !s.inv.flower && !ui.crafting
  }, null, { timeout: 90_000, polling: 250 })
  w.check()
})

// sleep() returns immediately when an idle walk already holds A.doing, and the day only advances
// once that call actually begins. Clear the idle lock in the same turn, then wait for the day
// (skipTime, early) and for the fade to finish (busy) as two states. The fade itself is a few
// wall-clock timeouts; a stalled SwiftShader frame delays them, so the day and unlock waits poll independently of animation frames.
async function sleepToDay(page, day) {
  await page.waitForFunction(() => !!(window.__homeAct && window.__home && window.__home.inside), null, { timeout: 60_000 })
  const started = await page.evaluate(() => {
    const H = window.__home, A = window.__homeAct.A
    if (H.cancelIdle) H.cancelIdle()
    if (A && A.doing === 'walk') { A.walk = null; A.doing = null; H.hp.target = null }
    window.__game.G.s.taken['smoke-spot'] = 0
    window.__homeAct.sleep()
    return { busy: H.busy, doing: A && A.doing }
  })
  expect(started.doing, `sleep() did not start (busy ${started.busy})`).toBe('sleep')
  try {
    await page.waitForFunction((day) => window.__game.G.s.day === day, day, { timeout: 120_000, polling: 250 })
  } catch (e) {
    const snap = await page.evaluate(() => ({ day: window.__game?.G?.s?.day, busy: window.__home?.busy, doing: window.__homeAct?.A?.doing, fade: window.__home?.fade, a: window.__rot?.a }))
    throw new Error(`sleep did not reach day ${day}: ${JSON.stringify(snap)}\n${e.message}`)
  }
  await page.waitForFunction(() => !window.__home.busy && !window.__homeAct.A.doing, null, { timeout: 120_000, polling: 250 })
}

test('sleep advances the day and the day survives a reload', async ({ page }) => {
  test.setTimeout(720_000) // two boots + two sleeps; CI runners are ~3x slower than a dev box
  const w = watchErrors(page); await boot(page, '?enter') // Playwright isolates storage per test
  expect(await page.evaluate(() => window.__game.G.s.day)).toBe(0)
  await sleepToDay(page, 1)
  const a0 = await page.evaluate(() => window.__rot.a)
  await page.waitForFunction(() => {
    const saved = JSON.parse(localStorage.getItem('tinyplanet.save.v1'))
    return saved?.day === 1 && saved.taken?.['smoke-spot'] === 0
  }, null, { timeout: 60_000, polling: 250 })
  await page.reload(); await page.waitForFunction(() => window.__loadMarks?.game && !document.getElementById('ld') && window.__game?.L, null, { timeout: 300_000, polling: 500 })
  const s = await page.evaluate(() => { const raw = JSON.parse(localStorage.getItem('tinyplanet.save.v1')); return { day: window.__game.G.s.day, a: window.__rot.a, v: raw.v, rawDay: raw.day, clock: document.querySelector('.tp-clock small')?.textContent, taken: window.__game.G.s.taken['smoke-spot'] } })
  expect(s.v).toBe(SAVE_VERSION); expect(s.day).toBe(1); expect(s.rawDay).toBe(1); expect(s.clock).toBe('Day 2')
  expect(Math.floor((s.a + Math.PI / 2) / (Math.PI * 2))).toBe(1) // the sun is still on day 1
  expect(Math.abs(s.a - a0)).toBeLessThan(0.3) // time of day carried over (not reset to the start phase)
  expect(s.taken).toBe(0) // yesterday's pick: available again today
  // a second sleep moves on to day 2 (it used to stall after a reload)
  await sleepToDay(page, 2)
  w.check()
})

test('an old v1 save loads and migrates', async ({ page }) => {
  test.setTimeout(420_000) // permit the full cold-start window on software GL
  const v1 = fs.readFileSync(new URL('../unit/fixtures/save-v1.json', import.meta.url), 'utf8')
  await page.addInitScript((v1) => { if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', 1); localStorage.setItem('tinyplanet.save.v1', v1) } }, v1)
  const w = watchErrors(page); await boot(page, '?enter')
  const s = await page.evaluate(() => ({ day: window.__game.G.s.day, v: window.__game.G.s.v, wood: window.__game.G.s.inv.wood, rod: window.__game.G.s.tools.rod, a: window.__rot.a, clock: document.querySelector('.tp-clock small')?.textContent }))
  expect(s).toMatchObject({ day: 3, v: SAVE_VERSION, wood: 10, rod: true, clock: 'Day 4' }) // 4 saved + 6 back from the rope bridge (v11)
  expect(Math.floor((s.a + Math.PI / 2) / (Math.PI * 2))).toBe(3)
  w.check()
})

test('indoor controls: walk, turn, go out of the door', async ({ page }) => {
  test.setTimeout(900_000)
  const w = watchErrors(page); await boot(page)
  const h0 = await page.evaluate(() => ({ x: window.__home.hp.x, z: window.__home.hp.z, yaw: window.__home.hp.yaw, inside: window.__home.inside }))
  expect(h0.inside).toBe(true)
  // Sim time is clamped to 50 ms per frame, so a fixed 1.5 s of wall clock is not enough
  // when software GL is near 1 fps. Wait until she has actually moved.
  await page.keyboard.down('w')
  await page.waitForFunction((o) => { const h = window.__home.hp; return Math.hypot(h.x - o.x, h.z - o.z) > 0.1 }, h0, { timeout: 90_000 })
  await page.keyboard.up('w')
  const h1 = await page.evaluate(() => ({ x: window.__home.hp.x, z: window.__home.hp.z, yaw: window.__home.hp.yaw }))
  expect(Math.hypot(h1.x - h0.x, h1.z - h0.z)).toBeGreaterThan(0.1)
  await page.keyboard.down('a')
  await page.waitForFunction((y) => Math.abs(window.__home.hp.yaw - y) > 0.2, h1.yaw, { timeout: 90_000 })
  await page.keyboard.up('a')
  expect(Math.abs(await page.evaluate(() => window.__home.hp.yaw) - h1.yaw)).toBeGreaterThan(0.2)
  await hold(page, ['w'], 5000) // walk into a wall: stays in the room
  const h2 = await page.evaluate(() => window.__home.hp); expect(Math.abs(h2.x)).toBeLessThan(1.6); expect(Math.abs(h2.z)).toBeLessThan(1.6)
  await page.evaluate(() => { const H = window.__home; H.hp.x = H.DOOR.x; H.hp.z = H.DOOR.z - 0.16; H.hp.target = null })
  await page.waitForFunction(() => window.__game.G.near?.id === 'door-out', null, { timeout: 90_000, polling: 250 })
  await page.keyboard.press('e')
  await page.waitForFunction(() => !window.__home.inside, null, { timeout: 90_000, polling: 250 })
  w.check()
})

test('faces the direction of travel (outdoors and indoors)', async ({ page }) => {
  test.setTimeout(1_800_000)
  const w = watchErrors(page); await boot(page, OUT)
  // Start on open lawn. In the square she stood .16 from a stall and .17 from a villager, so some directions began
  // against a wall and one sideways slide in the few judged frames failed the walk. 16 frames cover about .7.
  const room = await page.evaluate(() => {
    const P = window.__player, B = window.__blockers, R = 10.4
    const clear = n => Math.min(...B.BLOCKERS.map(b => -B.depth(b, n)), ...window.__npcs.filter(c => c.n).map(c => c.n.angleTo(n) * R))
    const lawns = [[-.9147, .065, .3988], [-.9891, .0628, .133], [-.9697, .0665, .2351]].map(at => P.n.clone().fromArray(at).normalize())
    const n = lawns.sort((a, b) => clear(b) - clear(a))[0]
    window.__start = { n, fwd: P.fwd.clone().addScaledVector(n, -P.fwd.dot(n)).normalize() }
    return clear(n)
  })
  expect(room, 'open lawn round the start').toBeGreaterThan(1.5)
  for (const keys of [['w'], ['s'], ['w', 'a'], ['s', 'd']]) {
    // back to the same open spot each time
    await page.evaluate(() => { const P = window.__player; P.n.copy(window.__start.n); P.fwd.copy(window.__start.fwd); P.target = null; window.__snap = 1 }); await page.waitForTimeout(1500)
    // 16 moving frames, not 50. SwiftShader renders this view at ~0.3 fps, so each 50-frame hold
    // ran into the 150 s cap (~10 min for the four directions) and the indoor boot never started
    // inside the 900 s test. dt is clamped to 50 ms and both P.fwd and P.face blend at 10/s, so a
    // frame closes half the remaining gap: a 180° reverse is under 25° by frame 4 and under 5° by
    // frame 7. facingStats drops the first half of a short hold, and the judged tail of these 16
    // frames is already settled. The 240 s cap still fits 16 frames down to ~0.07 fps: the nightly runners
    // have dropped to 0.12, where six holds at the old 90 s cap used up the old 900 s test on their own.
    await startFacingSampler(page); await holdFrames(page, keys, 16, 240_000); await page.waitForTimeout(300)
    const r = await facingStats(page); expect(r.n, keys.join('+')).toBeGreaterThan(3)
    expect(r.med, keys.join('+') + ' median deg').toBeLessThan(25); expect(r.p90, keys.join('+') + ' p90 deg').toBeLessThan(45)
  }
  await boot(page)
  // Indoors, W/S are camera-relative. From the default spot that walks her into the round table,
  // and the samples are then a slide along the furniture (~90 degrees off the way she is facing).
  // Stand where the next half-metre of that walk is open floor, already facing the way the key will take her.
  for (const keys of [['w'], ['s']]) {
    const placed = await page.evaluate((key) => {
      const H = window.__home
      if (H.cancelIdle) H.cancelIdle()
      if (H.pose && H.pose.idle) H.pose = null
      const cam = H.camYaw || Math.PI, dir = key === 's' ? cam + Math.PI : cam
      const dx = Math.sin(dir), dz = Math.cos(dir)
      let spot = null
      for (let x = -1.15; x <= 1.15 && !spot; x += 0.12) for (let z = -1.15; z <= 1.25 && !spot; z += 0.12) {
        let ok = H.freeAt(x, z, 0.12)
        for (let t = 0.08; ok && t <= 0.55; t += 0.08) ok = H.freeAt(x + dx * t, z + dz * t, 0.12)
        if (ok) spot = { x, z }
      }
      if (!spot) return null
      H.hp.x = spot.x; H.hp.z = spot.z; H.hp.yaw = dir; H.hp.target = null
      return spot
    }, keys[0])
    expect(placed, 'open floor for indoor ' + keys.join('+')).not.toBeNull()
    await startFacingSampler(page); await holdFrames(page, keys, 16, 240_000)
    const r = await facingStats(page); expect(r.n, 'indoor ' + keys).toBeGreaterThan(3)
    expect(r.med, 'indoor ' + keys.join('+') + ' median deg').toBeLessThan(25)
  }
  w.check()
})
