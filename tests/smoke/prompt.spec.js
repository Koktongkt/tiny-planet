// In-world action prompts: anchors on targets, head bubble + pickup chip placement, gold outline, villagers.
import { test, expect } from '@playwright/test'
import { watchErrors, boot, waitFrames } from './helpers.js'

// Pip only offers himself once she has stood still for 3 s of game time: 60 frames on a slow page, whatever they take.
test.describe.configure({ timeout: 900_000 })
const nearIs = (page, pred) => waitFrames(page, pred, 360, 600_000)
const go = (page, fn) => page.evaluate(fn)

test('every target has an anchor', async ({ page }) => {
  const w = watchErrors(page); await boot(page, '?enter&nosave&t=day&out&at=village')
  await go(page, () => { const sp = window.__game.L.spots.find(s => s.id.startsWith('mushroom-show')); const P = window.__player; P.n.copy(sp.stand); P.target = null; window.__snap = 1 })
  await nearIs(page, () => window.__game.G.near?.kind === 'spot')
  expect(await page.evaluate(() => typeof window.__game.G.near.at)).toBe('function')
  await go(page, () => { const P = window.__player; P.n.copy(window.__game.L.bench.n); P.target = null; window.__snap = 1 })
  await nearIs(page, () => window.__game.G.near?.kind === 'bench')
  expect(await page.evaluate(() => typeof window.__game.G.near.at)).toBe('function')
  await page.waitForFunction(() => { const D = window.__dog; return !!(D && D.n && D.init && !D.onBike && !(D.hop > 0)) }, null, { timeout: 30_000 })
  // Meet him on open lawn. Where he happens to be may be beside the yard gate, whose own prompt comes first.
  await go(page, () => {
    const P = window.__player, D = window.__dog
    D.forced = true; D.state = 'sit'; D.speed = 0; D.route = null
    P.n.set(-.9147, .065, .3988).normalize(); D.n.copy(P.n); P.target = null; window.__snap = 1
  })
  await nearIs(page, () => /^dog/.test(window.__game.G.near?.id || ''))
  expect(await page.evaluate(() => typeof window.__game.G.near.at)).toBe('function')
  w.check()
})

// the bubble/chip sits over its target: its tail tip (bottom centre-ish) is within 80 px of the projected anchor
const overAnchor = async (page, sel) => page.evaluate((sel) => {
  const el = document.querySelector(sel), pt = window.__prompt?.pt; if (!el || !pt) return null
  const r = el.getBoundingClientRect(); return { dx: Math.abs(r.left + r.width / 2 - pt.x), bottom: r.bottom, ptY: pt.y, h: innerHeight }
}, sel)

test('pickups get the small chip over the item; the bench gets the head bubble', async ({ page }) => {
  const w = watchErrors(page); await boot(page, '?enter&nosave&t=day&out&at=village')
  await go(page, () => { const sp = window.__game.L.spots.find(s => s.id.startsWith('mushroom-show')); const P = window.__player; P.n.copy(sp.stand); P.target = null; window.__snap = 1 })
  await nearIs(page, () => window.__game.G.near?.kind === 'spot')
  await expect(page.locator('.tp-pick')).toBeVisible({ timeout: 20_000 })
  await expect(page.locator('.tp-pick')).toHaveClass(/tp-chip/)
  await page.waitForTimeout(800)
  const a = await overAnchor(page, '.tp-pick'); expect(a).not.toBeNull(); expect(a.dx).toBeLessThan(80)
  await go(page, () => { const P = window.__player; P.n.copy(window.__game.L.bench.n); P.target = null; window.__snap = 1 })
  await nearIs(page, () => window.__game.G.near?.kind === 'bench')
  await expect(page.locator('.tp-prompt.tp-bubble')).toBeVisible({ timeout: 20_000 })
  await expect(page.locator('.tp-pick')).toHaveCount(0)
  await page.waitForTimeout(800)
  const b = await overAnchor(page, '.tp-prompt'); expect(b.dx).toBeLessThan(80); expect(b.bottom).toBeLessThan(b.h * 2 / 3)
  w.check()
})

test('indoors the bubble follows the house targets', async ({ page }) => {
  const w = watchErrors(page); await boot(page, '?enter&nosave&t=day')
  await page.waitForFunction(() => window.__home?.inside, null, { timeout: 30_000 })
  await page.evaluate(() => Object.assign(window.__home.hp, { x: 0, z: 1.3 })) // by the door
  await expect(page.locator('.tp-prompt.tp-bubble')).toContainText('outside', { timeout: 30_000 })
  w.check()
})

test('furniture with several actions shows them as one row, and each tile works', async ({ page }) => {
  const w = watchErrors(page); await boot(page, '?enter&nosave&t=day')
  await page.waitForFunction(() => window.__home?.inside, null, { timeout: 30_000 })
  // Unmake the bed from the door, so the bubble is drawn again when she comes back. She strolls off on her own when idle:
  // hold her in place until the bubble is there.
  await go(page, () => { window.__game.G.s.home.quilt = 0.8 })
  await nearIs(page, () => { Object.assign(window.__home.hp, { x: 0, z: 1.3 }); return window.__game.G.near?.id === 'door-out' })
  await nearIs(page, () => { Object.assign(window.__home.hp, { x: 0.55, z: 0.42 }); return window.__game.G.near?.id === 'bed' && !!document.querySelector('.tpb-row') })
  const row = page.locator('.tp-bubble-wrap .tpb-row')
  await expect(row.getByRole('button')).toHaveText([/Sleep/, /Nap/, /Rest/, /Tidy/], { timeout: 20_000 })
  const boxes = await row.getByRole('button').evaluateAll(els => els.map(el => { const r = el.getBoundingClientRect(); return { y: Math.round(r.top), w: r.width, h: r.height } }))
  expect(new Set(boxes.map(b => b.y)).size, 'one line').toBe(1)
  for (const b of boxes) { expect(b.w).toBeGreaterThanOrEqual(44); expect(b.h).toBeGreaterThanOrEqual(44) }
  await row.getByRole('button', { name: 'Tidy bed' }).click({ force: true })
  await nearIs(page, () => window.__game.G.s.home.quilt !== 0.8)
  w.check()
})

test('the targeted pickup gets the gold outline; the white ring is gone', async ({ page }) => {
  const w = watchErrors(page); await boot(page, '?enter&nosave&t=day&out&at=village')
  await go(page, () => { const sp = window.__game.L.spots.find(s => s.id.startsWith('mushroom-show')); const P = window.__player; P.n.copy(sp.stand); P.target = null; window.__snap = 1 })
  await nearIs(page, () => window.__game.G.near?.kind === 'spot')
  await nearIs(page, () => /^mushroom-show/.test(window.__outline?.id || ''))
  expect(await page.evaluate(() => window.__outline.ring)).toBeUndefined()
  await go(page, () => { const P = window.__player; P.n.copy(window.__game.L.bench.n); P.target = null; window.__snap = 1 })
  await nearIs(page, () => window.__game.G.near?.kind === 'bench')
  await nearIs(page, () => window.__outline && window.__outline.id === null)
  w.check()
})

test('villagers: Talk to and Give a gift share one bubble, one bubble at a time', async ({ page }) => {
  await page.addInitScript(() => { window.__snap = 1 })
  const w = watchErrors(page); await boot(page, '?enter&nosave&t=day&out&at=talk')
  const tb = page.locator('.tk-bubble')
  const talk = tb.getByRole('button', { name: /Talk to / })
  // at=talk stands her on the square's chat marks. Grandpa only chats there for one beat of his
  // day, then leaves. On a slow boot she is alone at the well ("Lower the bucket") and .tk-bubble
  // stays empty. Step beside a villager who has actually loaded, then assert the same bubble.
  await page.waitForFunction(() => (window.__npcs || []).some(c => c.ready && c.obj && c.obj.visible && c.n), null, { timeout: 300_000 })
  const standBy = (i) => page.evaluate((i) => {
    const npcs = (window.__npcs || []).filter(c => c.ready && c.obj && c.obj.visible && c.n && c.st?.act !== 'sit' && c.st?.act !== 'nap')
    const c = (npcs.length ? npcs : (window.__npcs || []).filter(n => n.ready && n.n))[i]
    if (!c) return null
    const up = c.n.clone().normalize()
    const V = c.n.constructor
    let side = new V().crossVectors(new V(0, 1, 0), up)
    if (side.lengthSq() < 1e-8) side.crossVectors(new V(1, 0, 0), up)
    side.normalize()
    const P = window.__player
    P.n.copy(up).addScaledVector(side, 0.03).normalize()
    P.target = null
    const f = up.clone().sub(P.n)
    P.fwd.copy(f.addScaledVector(P.n, -f.dot(P.n)).normalize())
    window.__snap = 1
    return c.key
  }, i)
  let beside = null
  for (let i = 0; i < 6 && !beside; i++) {
    const key = await standBy(i)
    if (!key) break
    beside = await talk.waitFor({ state: 'visible', timeout: 12_000 }).then(() => key).catch(() => null)
  }
  await expect(talk).toBeVisible({ timeout: 120_000 })
  await page.waitForFunction(() => !!window.__sb, null, { timeout: 40_000 })
  await expect(tb.getByRole('button', { name: 'Give a gift' })).toBeVisible({ timeout: 20_000 })
  const name = await page.evaluate(() => document.querySelector('.tk-bubble .tp-bubble b')?.textContent || '')
  expect(name.length).toBeGreaterThan(1)
  await expect(page.locator('.tp-bubble-wrap:not(.tp-hidden)')).toHaveCount(0)
  await page.keyboard.press('e')
  await expect(page.locator('.tk-box')).toBeVisible({ timeout: 20_000 })
  await expect(tb.locator('.tp-bubble')).toBeHidden()
  const dialog = page.getByRole('dialog', { name: 'Talking with ' + name })
  await expect(dialog).toHaveClass(/g-glass/)
  await expect(dialog.locator('.tk-progress')).toHaveAttribute('aria-label', /^Page 1 of /)
  await expect(dialog.locator('.tk-identity b')).toHaveText(name)
  await expect(tb.locator('.tk-things').getByRole('button', { name: 'Give a gift' })).toBeVisible({ timeout: 20_000 }) // outside the box, which holds only talk
  const box = await dialog.boundingBox()
  expect(box.width).toBeLessThanOrEqual(380)
  expect(box.x).toBeGreaterThanOrEqual(0)
  expect(box.y).toBeGreaterThanOrEqual(0)
  expect(box.y + box.height).toBeLessThanOrEqual(800)
  await page.waitForFunction(() => document.querySelector('.tk-rest')?.textContent === '', null, { timeout: 30_000 }) // the line has typed itself out
  await page.keyboard.press('e')
  await expect(dialog.locator('.tk-progress')).toHaveAttribute('aria-label', /^Page 2 of /)
  await dialog.getByRole('button', { name: 'Close' }).click()
  await expect(dialog).toBeHidden()
  expect(await page.evaluate(() => window.__talk.open)).toBeNull()
  w.check()
})

test('Pip stays quiet beside her until she stands still 3 s, then offers Pet', async ({ page }) => {
  // petOffer shows the bubble once she has been still for 3 s, and placePrompt's timer uses the
  // raw frame delta. Standing through boot (often a minute of stalled frames) already passes 3 s,
  // so the bubble is latched before this test can "just arrive". Rock her a real step each frame
  // so that timer stays at 0 and the offer never latches. Gameplay is unchanged.
  await page.addInitScript(() => {
    let flip = 1
    const loop = () => {
      requestAnimationFrame(loop)
      if (window.__pipHoldStill) return
      const n = window.__player && window.__player.n
      if (!n || typeof n.normalize !== 'function') return
      flip = -flip
      n.x += flip * (window.__pipAtSpot ? 0.001 : 0.02)
      n.normalize()
    }
    requestAnimationFrame(loop)
  })
  const w = watchErrors(page); await boot(page, '?enter&nosave&t=day&out&at=village&dog=sit')
  await page.waitForFunction(() => { const D = window.__dog; return !!(D && D.n && D.init && !D.onBike && !(D.hop > 0)) }, null, { timeout: 30_000 })
  const arrived = await page.evaluate(() => new Promise((resolve) => {
    const P = window.__player, D = window.__dog
    const axis = P.n.clone().cross(P.fwd).normalize()
    const clear = (n) => {
      const spots = (window.__game.L && window.__game.L.spots) || []
      for (const s of spots) { const sn = s.stand || s.n; if (sn && n.angleTo(sn) < 0.25) return false }
      const b = window.__game.L && window.__game.L.bench; if (b && b.n && n.angleTo(b.n) < 0.25) return false
      return true
    }
    let spot = null
    for (let a = 0.5; a < 3.2 && !spot; a += 0.15) { const c = P.n.clone().applyAxisAngle(axis, a); if (clear(c)) spot = c }
    window.__pipAtSpot = true
    // A forced sit stays put (no side-quest). A quiet pet loses E to anything else in range,
    // so they have to be alone for G.near to be Pip while the bubble is still down.
    D.forced = true; D.state = 'sit'; D.speed = 0; D.route = null
    if (spot) { P.n.copy(spot); D.n.copy(spot) }
    P.target = null; window.__snap = 1
    let frames = 0
    const tick = () => {
      frames++
      const n = window.__game && window.__game.G && window.__game.G.near
      if ((n && /^dog/.test(n.id || '')) || frames > 40) resolve({ quiet: !!(n && n.quiet), id: n && n.id, frames, state: D.state, found: !!spot })
      else requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
  }))
  expect(arrived.found, 'no empty ground for Pip').toBe(true)
  expect(arrived.quiet, `first frames beside Pip ${JSON.stringify(arrived)}`).toBe(true) // just stopped: no bubble
  // Keep moving until the DOM assertion is complete. A single slow browser
  // round trip can otherwise consume the entire three-second quiet period.
  await expect(page.locator('.tp-bubble-wrap .tp-prompt')).toHaveCount(0)
  await page.evaluate(() => { window.__pipHoldStill = true })
  await nearIs(page, () => /^dog/.test(window.__game.G.near?.id || '') && window.__game.G.near.quiet === false)
  await expect(page.locator('.tp-bubble-wrap .tp-prompt')).toContainText('Pip', { timeout: 20_000 })
  w.check()
})
