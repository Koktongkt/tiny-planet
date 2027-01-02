// Stage C smoke (desktop): seasons/weather hooks + save migration, fishing with species, photo mode (free cam,
// hidden HUD, capture into the journal album), a ride across the five-stop line (free, then 1 coin), ruins dig +
// museum donation + journal, and the first-day tutorial note.
import { test, expect } from '@playwright/test'
import { FISH_IDS } from '../../src/game/fishTable.js'
import { SAVE_VERSION } from '../../src/save/schema.js'
import { ACTIVE_DIG_SITES } from '../../src/world/regions.js'
import { watchErrors, boot, waitFrames, temptBite } from './helpers.js'
const scReady = (page) => page.waitForFunction(() => window.__scReady && window.__sc && window.__scLayout && window.__sbLayout, null, { timeout: 150_000, polling: 250 })
const stand = (page, fn, arg) => page.evaluate(fn, arg)

test('hooks: current save version, __T season + weather, deterministic rain days, tutorial note on day 0', async ({ page }) => {
  test.setTimeout(300_000)
  const w = watchErrors(page); await boot(page, '?enter&nosave&t=day&out&at=home'); await scReady(page)
  const h = await page.evaluate(() => ({ v: window.__game.G.s.v, season: window.__T.season, w: window.__T.seasonW, kind: window.__T.kind, rain: window.__T.rain, wet: window.__T.wet, rainDays: Array.from({ length: 14 }, (_, d) => window.__sc.W.isRainDay(d)) }))
  expect(h.v).toBe(SAVE_VERSION); expect(h.season).toBe('summer'); expect(h.w).toEqual([0, 1, 0, 0]); // SUMMER_ONLY: seasons paused, day 0 is summer
  expect(h.kind).toBe('clear'); expect(h.rain).toBe(0); expect(h.wet).toBe(0)
  expect(h.rainDays.filter(Boolean).length).toBe(2); expect(h.rainDays[0] || h.rainDays[1]).toBe(false)
  // a rain day at mid-morning: the hooks report rain
  const d = h.rainDays.findIndex(Boolean)
  const r = await page.evaluate((d) => { const [s] = window.__sc.W.rainWindow(d); window.__setPhase(-Math.PI / 2 + d * Math.PI * 2 + (s + 2) / 24 * Math.PI * 2); return new Promise(res => setTimeout(() => res({ kind: window.__T.kind, rain: window.__T.rain, wet: window.__T.wet }), 400)) }, d)
  expect(r.kind).toBe('rain'); expect(r.rain).toBe(1); expect(r.wet).toBeGreaterThan(0.9)
  await expect(page.locator('.tpt')).toBeVisible()
  w.check()
})

test('fishing: cast, strike, wind and lift by keyboard, species logged; photo mode captures into the journal', async ({ page }) => {
  test.setTimeout(1_200_000) // includes the lake, camera capture and both journal tabs
  const w = watchErrors(page); await boot(page, '?enter&nosave&t=day&out&at=lake&give=rod'); await scReady(page)
  await page.waitForFunction(() => window.__game.G.near?.spot?.item === 'fish', null, { timeout: 90_000, polling: 250 })
  // Day 0 opens Grandma's note on top of the lake. A keypress lands on that dialog, so fold it and use the prompt.
  await page.locator('.tpt-note').waitFor({ state: 'visible', timeout: 20_000 }).catch(() => {})
  if (await page.locator('.tpt-note').isVisible().catch(() => false)) await page.locator('.tpt-note .tpt-do').click()
  await page.locator('.tp-prompt').click({ force: true }) // the head bubble follows the scene and bobs, so it is never 'stable'
  await expect(page.locator('.handline')).toBeVisible({ timeout: 60_000 })
  const until = (states, timeout = 120_000) => page.waitForFunction((l) => l.includes(window.__fishSt?.state), states, { timeout, polling: 100 })
  // The keyboard version of each move: hold E and let go to cast, press it to strike, hold it to wind, press it to lift.
  await until(['ready']); await page.keyboard.down('e')
  await page.waitForFunction(() => window.__fishSt.pull > .2, null, { timeout: 60_000, polling: 100 }); await page.keyboard.up('e')
  await until(['wait', 'bite']); await temptBite(page, () => page.keyboard.press('s'))
  await page.keyboard.press('e'); await until(['reel'])
  await expect(page.locator('.handline .hl-hint svg')).toBeVisible()
  await page.keyboard.down('e')
  const before = await page.evaluate(() => window.__fishSt.crank)
  await page.waitForFunction((c) => window.__fishSt.crank !== c, before, { timeout: 60_000, polling: 100 })
  // Winding it all the way in takes minutes on SwiftShader: jump near the end, between two runs.
  await page.evaluate(() => { const s = window.__fishSt; s.runs = []; s.run = null; s.prog = 0.97; s.tension = .25 })
  await until(['lift', 'caught']); await page.keyboard.up('e'); await page.keyboard.press('e')
  await until(['caught'], 60_000)
  // The fish hangs from the rod for 2.5 s of game time before it is hers: at least 50 frames.
  await waitFrames(page, () => Object.keys(window.__game.G.s.fish).length === 1 && !window.__game.G.s.inv.fish && window.__game.G.s.inv[Object.keys(window.__game.G.s.fish)[0]] === 1, 360, 360_000)
  // Studio's catch card, closed with Enter
  await expect(page.locator('.tpf')).toBeVisible(); await page.keyboard.press('Enter'); await expect(page.locator('.tpf')).toBeHidden()
  const log = await page.evaluate(() => window.__game.G.s.fish)
  const [id] = Object.keys(log)
  expect(await page.evaluate((id) => window.__sc.F.FISH[id].spots.includes('lake'), id)).toBe(true); expect(log[id].count).toBe(1); expect(log[id].best).toBeGreaterThan(0)
  // photo mode: P opens the free camera, the HUD hides, the shutter saves a thumbnail into the journal album
  await page.waitForTimeout(1500); await page.keyboard.press('p')
  await page.waitForFunction(() => document.documentElement.classList.contains('tp-photo') && window.__game.G.ui.lock === 'photo', null, { timeout: 90_000, polling: 250 })
  await expect(page.locator('.tpp-shutter')).toBeVisible(); await expect(page.locator('.tp-btns')).toBeHidden()
  await page.keyboard.press('a'); await page.keyboard.press('q'); await page.keyboard.press('Digit2') // Studio's filter keys
  expect(await page.evaluate(() => window.__sc.PH.v.filter)).not.toBe('none')
  const shot = await page.evaluate(() => window.__sc.shutter({ download: false }).then(r => ({ ...r, n: window.__game.G.s.photos.list.length, stored: Object.keys(JSON.parse(localStorage.getItem('tinyplanet.photos') || '{}')).length })))
  expect(shot.n).toBe(1); expect(shot.stored).toBe(1); expect(shot.w).toBeGreaterThan(100); expect(shot.thumbBytes).toBeLessThan(80_000)
  await page.keyboard.press('Escape')
  await page.waitForFunction(() => !document.documentElement.classList.contains('tp-photo') && !window.__game.G.ui.lock, null, { timeout: 90_000, polling: 250 })
  await page.keyboard.press('j'); await expect(page.locator('.pp[data-sec=journal]')).toBeVisible()
  await page.getByRole('button', { name: 'Photos', exact: true }).click(); await expect(page.locator('.pp-album img')).toHaveCount(1)
  await page.locator('.pk-dock').getByRole('button', { name: 'Guide' }).click(); await page.getByRole('button', { name: 'Fish', exact: true }).click()
  await expect(page.locator('.pp-finds .pk-item')).toHaveCount(FISH_IDS.length)
  w.check()
})

test('@quick train: board coach two through the action prompt, pass two stops, alight at the forest and check fare', async ({ page }) => {
  test.setTimeout(540_000)
  const w = watchErrors(page); await boot(page, '?enter&nosave&t=day&out&at=home'); await scReady(page)
  await stand(page, () => {
    const sc=window.__sc, P=window.__player
    P.n.copy(sc.platformN('village')); P.target=null; P.vy=0; window.__snap=1
    sc.service.time=sc.SCH.legs[0].start+.7
  })
  await page.waitForFunction(() => /^station:village:ready/.test(window.__game.G.near?.id || ''), null, { timeout: 60_000, polling: 250 })
  await expect(page.locator('.tp-prompt')).toContainText('first ride free')
  await page.keyboard.press('e')
  const dest=page.getByRole('group',{name:'Destination'})
  await expect(dest).toBeVisible()
  await expect(dest.getByRole('button')).toHaveCount(4)
  await dest.getByRole('button',{name:'Camphor Forest'}).click()
  await expect(dest.getByRole('button',{name:'Camphor Forest'})).toHaveAttribute('aria-pressed','true')
  await page.getByRole('button',{name:'Board train'}).click()
  await page.waitForFunction(()=>window.__sc.service.mode==='riding' && window.__scRide.riding && window.__game.G.ui.lock==='ride')
  await expect(page.locator('#rail-travel')).toContainText('Camphor Forest')
  for(const index of [1,2]){
    await page.evaluate(i=>{const s=window.__sc;s.service.time=s.SCH.legs[i].start+.6},index)
    await page.waitForFunction(i=>window.__sc.service.leg===i&&window.__sc.service.canExit,index)
    await expect(page.getByRole('button',{name:'Alight here'})).toBeVisible()
  }
  await page.evaluate(()=>{const s=window.__sc;s.service.time=s.SCH.legs[3].start+s.SCH.dwell-1.46})
  await page.waitForFunction(() => !window.__scRide.riding && !window.__game.G.ui.lock, null, { timeout: 90_000, polling: 250 })
  const end = await page.evaluate(() => { const P = window.__player, n = window.__sc.platformN('forest'); return { d: P.n.distanceTo(n), rides: window.__game.G.s.train.rides, visible:window.__home.playerObj.visible } })
  expect(end.d).toBeLessThan(.01); expect(end.rides).toBe(1);expect(end.visible).toBe(true)
  const fare=await page.evaluate(()=>{
    const sc=window.__sc,j=sc.service
    j.time=sc.SCH.legs[3].start+9;j.advance(0)
    j.time=sc.SCH.legs[3].start+sc.SCH.period+1;j.advance(0)
    const open=j.open('forest')
    return {open,price:j.cost,boarded:sc.board('forest'),riding:sc.RIDE.riding}
  })
  expect(fare).toEqual({open:true,price:1,boarded:false,riding:false})
  w.check()
})

test('ruins: dig spots, museum donation (+ Hoshino), journal relics; tutorial dismiss + reopen', async ({ page }) => {
  test.setTimeout(1_200_000) // visit every live site, donate and inspect the journal
  const w = watchErrors(page); await boot(page, '?enter&nosave&t=day&out&at=home&give=shard:1'); await scReady(page)
  await expect(page.locator('.tpt')).toBeVisible()
  await page.locator('.tpt-x').click(); await expect(page.locator('.tpt')).toBeHidden()
  expect(await page.evaluate(() => window.__game.G.s.tutorial.dismissed)).toBe(true)
  // Settings -> "Read again" brings the note back
  await page.locator('.tp-gearbtn').click(); await page.getByRole('button', { name: 'Read again' }).click(); await expect(page.locator('.tpt')).toBeVisible(); await page.evaluate(() => window.__sc.tutorial(false))
  // Save IDs are stable even when a site retires. Visit site 0 last for the donation.
  const ids = ACTIVE_DIG_SITES.map(site => site.i)
  expect(await page.evaluate(() => window.__scLayout.digs.map(site => site.i))).toEqual(ids)
  expect(ids).toContain(0)
  for (const id of [...ids.filter(id => id !== 0), 0]) {
    await stand(page, id => {
      const P = window.__player
      P.n.copy(window.__scLayout.digs.find(site => site.i === id).n)
      P.target = null
      window.__snap = 1
    }, id)
    await page.waitForFunction(id => window.__game.G.near?.id === 'dig' + id, id, { timeout: 90_000, polling: 250 })
  }
  await page.keyboard.press('e')
  // Day zero, site zero yields another shard after the contact and satchel sequence.
  await page.waitForFunction(() => window.__game.G.s.dig.taken[0] === 0 && !window.__act.stow, null, { timeout: 420_000, polling: 250 })
  expect(await page.evaluate(()=>window.__game.G.s.inv.shard)).toBe(2)
  await stand(page, () => { const P = window.__player; P.n.copy(window.__scLayout.museum.n); P.target = null })
  await page.waitForFunction(() => window.__game.G.near?.id === 'museum', null, { timeout: 90_000, polling: 250 })
  // inside the museum (its own layer): inspect the shard plinth, then donate with Hoshino, then leave by the door
  await page.keyboard.press('e'); await page.waitForFunction(() => window.__museum && window.__museum.inside && !window.__museum.busy, null, { timeout: 90_000, polling: 250 })
  const h0 = await page.evaluate(() => window.__sb.friend('scholar').hearts)
  await page.evaluate(() => Object.assign(window.__museum.mp, { x: 0.92, z: -0.5, yaw: 1.5 }))
  await page.waitForFunction(() => String(window.__game.G.near?.id).startsWith('mslot-shard'), null, { timeout: 90_000, polling: 250 })
  await page.keyboard.press('e')
  await expect(page.locator('.mu-card h3')).toContainText('Pottery shard')
  await page.getByRole('button',{name:'Close',exact:true}).click()
  await page.evaluate(() => Object.assign(window.__museum.mp, { x: .24, z: -.5 }))
  await page.waitForFunction(()=>window.__game.G.near?.id==='museum-hoshino')
  await page.keyboard.press('e')
  await page.locator('.pk-item[aria-label="Pottery shard"]').click()
  await page.locator('.mu-card').getByRole('button',{name:'Give',exact:true}).click()
  await expect(page.locator('.mu-thanks h3')).toHaveText('Pottery shard')
  const m = await page.evaluate(() => ({ remaining:window.__game.G.s.inv.shard, don: window.__game.G.s.museum.donated, h: window.__sb.friend('scholar').hearts }))
  expect(m.remaining).toBe(1); expect(m.don.shard).toBe(0); expect(m.h).toBeGreaterThan(h0)
  await page.getByRole('button',{name:'Close',exact:true}).click(); await expect(page.locator('.mu')).toHaveCount(0)
  await page.evaluate(() => Object.assign(window.__museum.mp, { x: 1.05, z: -0.95, yaw: 3.1 }))
  await page.waitForFunction(() => window.__game.G.near?.id === 'museum-exit', null, { timeout: 90_000, polling: 250 })
  await page.keyboard.press('e'); await page.waitForFunction(() => !window.__museum.inside && !window.__museum.busy, null, { timeout: 90_000, polling: 250 })
  await page.keyboard.press('j')
  await page.locator('.pk-dock').getByRole('button', { name: 'Guide' }).click(); await page.getByRole('button', { name: 'Relics', exact: true }).click()
  await page.locator('.pp-finds [data-id=shard]').click()
  await expect(page.locator('.pp-side')).toContainText('In the museum') // the shard she just gave
  w.check()
})

test('museum: Hoshino arrives from the field and hands the desk back to the ledger', async ({ page }) => {
  // His two walks are about a hundred frames each, and a slow runner draws one in two or three seconds
  test.setTimeout(1_200_000)
  const w = watchErrors(page)
  await boot(page, '?enter&nosave&t=night&out&at=lake')
  await scReady(page)
  await page.evaluate(() => {
    window.__sc.tutorial(false)
    const p=window.__player
    p.n.copy(window.__scLayout.museum.n)
    p.target=null
  })
  await waitFrames(page,()=>window.__game.G.near?.id==='museum',360)
  await page.keyboard.press('e')
  await waitFrames(page,()=>window.__museum?.inside&&!window.__museum.busy,360)
  await page.evaluate(()=>Object.assign(window.__museum.mp,{x:.24,z:-.5}))
  await waitFrames(page,()=>window.__game.G.near?.name==='Donation ledger',360)
  await page.evaluate(()=>window.__setPhase(-1.05))
  await waitFrames(page,()=>{
    const n=window.__npcs.find(x=>x.key==='scholar')
    return n?.inMuseum&&!n.ready&&!n.obj.visible&&n.hallModel?.visible&&
      n.hallModel.getObjectByName('head')?.layers.isEnabled(6)&&window.__game.G.near?.name==='Hoshino'
  },1200)
  await page.keyboard.press('e')
  await expect(page.getByRole('dialog',{name:'Hoshino'})).toBeVisible()
  for(const tab of ['Give','Collection','Rewards']){
    await page.locator('.pk-dock button',{hasText:tab}).click()
    await expect(page.locator('.mu')).toHaveAttribute('data-tab',tab)
    expect(await page.locator('.pk-page').evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true)
  }
  await page.getByRole('button',{name:'Close',exact:true}).click()
  await page.evaluate(()=>window.__setPhase('day'))
  await waitFrames(page,()=>{
    const n=window.__npcs.find(x=>x.key==='scholar')
    return n?.ready&&!n.inMuseum&&!n.hallModel&&n.n.angleTo(window.__scLayout.museum.n)>.06&&
      window.__game.G.near?.name==='Donation ledger'
  },1200)
  w.check()
})
