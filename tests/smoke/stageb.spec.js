// Stage B smoke (desktop): garden plant -> water -> grow -> harvest, a gift + hearts, the errands board (take + hand
// over), cooking at the bench + eating for a buff, and the settings panel (text size + mute, kept in the save).
import { test, expect } from '@playwright/test'
import { SAVE_VERSION } from '../../src/save/schema.js'
import { watchErrors, boot, waitFrames } from './helpers.js'
const sbReady = (page) => page.waitForFunction(() => window.__sbReady && window.__sbLayout && window.__sb, null, { timeout: 120_000, polling: 250 })
const standAt = (page, what) => page.evaluate((what) => { const P = window.__player, L = window.__sbLayout, n = what === 'board' ? L.board.n : L.plots.find(p => p.id === what).n; P.n.copy(n); P.target = null; window.__snap = 1 }, what)

test('garden: plant a seed packet, water it each day, harvest the crop', async ({ page }) => {
  test.setTimeout(900_000)
  const w = watchErrors(page); await boot(page, '?enter&nosave&t=day&out&at=home&give=can'); await sbReady(page)
  expect(await page.evaluate(() => window.__game.G.s.inv.seedpack)).toBe(2) // starter packets
  await standAt(page, 'plot-0')
  await waitFrames(page, () => /^plot-0:Plant/.test(window.__game.G.near?.id || ''), 360, 210_000)
  await expect(page.locator('.tp-prompt, .tp-chip').first()).toContainText('Plant')
  await page.keyboard.press('e')
  await waitFrames(page, () => window.__sb.G.s.garden.plots[0].cropId, 360, 210_000)
  const crop = await page.evaluate(() => window.__sb.G.s.garden.plots[0].cropId)
  expect(['turnip', 'carrot', 'herb']).toContain(crop)
  expect(await page.evaluate(() => window.__game.G.s.inv.seedpack)).toBe(1)
  for (let d = 0; d < 6; d++) {
    if (await page.evaluate(() => window.__sb.G.s.garden.plots[0].stage) === 'ripe') break
    await waitFrames(page, () => /^plot-0:Water/.test(window.__game.G.near?.id || ''), 360, 210_000)
    await page.keyboard.press('e')
    await waitFrames(page, () => window.__sb.G.s.garden.plots[0].watered, 360, 210_000)
    await waitFrames(page, () => !window.__act.kind, 360, 210_000) // finish watering before changing day
    await page.evaluate(() => window.__sb.nextDay())
  }
  expect(await page.evaluate(() => window.__sb.G.s.garden.plots[0].stage)).toBe('ripe')
  await waitFrames(page, () => /^plot-0:Harvest/.test(window.__game.G.near?.id || ''), 360, 210_000)
  await page.keyboard.press('e')
  const item = crop === 'herb' ? 'herbs' : crop
  // The hand must reach the crop and return to the bag before the harvest commits.
  await page.waitForFunction(item => window.__act.stow?.sp?.item === item || window.__game.G.s.inv[item] >= 2, item, {timeout: 90_000})
  await page.waitForFunction(item => window.__game.G.s.inv[item] >= 2, item, { timeout: 210_000 })
  expect(await page.evaluate(item => window.__game.G.s.inv[item], item)).toBe(crop === 'herb' ? 3 : 2)
  expect(await page.evaluate(() => window.__sb.G.s.garden.plots[0].cropId)).toBe(null)
  w.check()
})

test('gifts and hearts, then the errands board: take a request and hand it over', async ({ page }) => {
  test.setTimeout(1_200_000)
  const w = watchErrors(page); await boot(page, '?enter&nosave&t=day&out&at=village&give=shard:3,jam:2,berries:6,reed:4,acorn:4,mushroom:4,flower:4,clay:3,herbs:4,pinecone:4,tea:3,wood:4,wool:2'); await sbReady(page)
  // Villagers bake one by one after the first frame (seconds each on software GL); wait for one to be placed.
  await page.waitForFunction(() => (window.__npcs || []).some(n => n.obj && n.ready), null, { timeout: 180_000 })
  // walk up to a villager (like the dialogue perf view) and press G
  // their little face with a heart shows for 1.5 s, which a slow page can outrun: note it when it is drawn
  await page.evaluate(() => { window.__faces = 0; new MutationObserver(all => { for (const m of all) for (const el of m.addedNodes) if (el.matches?.('.pk-float.to')) window.__faces++ }).observe(document.body, { childList: true }) })
  const walkUp = () => page.evaluate(() => { const P = window.__home.P, n = (window.__npcs || []).find(n => n.obj && n.ready); const d = n.obj.position.clone().normalize(); const side = P.fwd.clone().cross(d).normalize()
    P.n.copy(d).addScaledVector(side, 0.035).normalize(); P.target = null; P.fwd.copy(d).sub(P.n).addScaledVector(P.n, -d.clone().sub(P.n).dot(P.n)).normalize(); window.__snap = 1 })
  await walkUp()
  await page.waitForFunction(() => window.__talk && window.__talk.near, null, { timeout: 60_000 })
  const near = await page.evaluate(() => window.__talk.near.key)
  await page.keyboard.press('g')
  await expect(page.locator('.tpg-picker')).toBeVisible({ timeout: 120_000 })
  await page.locator('.tpg-item', { hasText: 'Berry Jam' }).click()
  await page.locator('.tpg-picker .pk-pill').click()
  await page.waitForFunction((k) => window.__sb.G.s.friends.list[k]?.giftedToday, near, { timeout: 120_000 })
  const f = await page.evaluate((k) => window.__sb.G.s.friends.list[k], near)
  expect(f.hearts).toBeGreaterThan(0); expect(f.lastGiftReaction).toBeTruthy()
  await expect(page.locator('.tk-box')).toBeVisible() // she answers
  await expect(page.locator('.pk-float,.tpg-picker')).toHaveCount(0)
  expect(await page.evaluate(() => window.__faces)).toBe(1)
  await page.keyboard.press('Escape')
  await page.evaluate(() => window.__sb.nextDay())
  // the same from the satchel, which must still know who she stands beside once it is open
  await walkUp()
  await page.waitForFunction(() => window.__talk.near, null, { timeout: 60_000 })
  const beside = await page.evaluate(() => window.__talk.near.key)
  await page.keyboard.press('b')
  await waitFrames(page, () => !!document.querySelector('.pk-item[data-id=flower]'), 360, 210_000)
  await page.locator('.pk-item[data-id=flower]').click({ timeout: 120_000 }) // the item card opens in the same frame
  await page.getByRole('button', { name: 'Give', exact: true }).click()
  await page.getByRole('button', { name: /^To .+\?$/ }).click()
  await expect(page.locator('.tk-box')).toBeVisible()
  await expect(page.locator('.pk-float,.pk.pp')).toHaveCount(0)
  expect(await page.evaluate(() => window.__faces)).toBe(2)
  expect(await page.evaluate(k => window.__sb.G.s.friends.list[k].giftedToday, beside)).toBe(true)
  await page.keyboard.press('Escape')
  await page.evaluate(() => window.__sb.nextDay()) // a new morning: gifts allowed again, new errands
  expect(await page.evaluate((k) => window.__sb.G.s.friends.list[k].giftedToday, near)).toBe(false)
  // errands board
  await standAt(page, 'board')
  await waitFrames(page, () => window.__game.G.near?.id === 'errands-board', 360, 210_000)
  // E can still be taken by a villager who stayed in talk range after the gift. The board is the
  // chosen target; run its action instead of racing the key.
  await page.evaluate(() => window.__game.G.near.act())
  await expect(page.locator('.tpe-board')).toBeVisible({ timeout: 120_000 })
  const e0 = await page.evaluate(() => window.__sb.G.s.errands.list[0])
  expect(e0.day).toBe(2)
  for (const wnt of e0.wants) await page.evaluate(({ itemId, count }) => { const G = window.__game.G; G.s.inv[itemId] = Math.max(G.s.inv[itemId] || 0, count) }, wnt)
  const note = page.locator(`.tpe-note[data-errand="${e0.id}"]`) // by id: the list moves what is done to the end
  await note.getByRole('button', { name: 'Take it' }).click()
  await page.waitForFunction(() => window.__sb.G.s.errands.list[0].accepted, null, { timeout: 60_000, polling: 250 })
  await note.getByRole('button', { name: 'Hand over' }).click()
  await page.waitForFunction(() => window.__sb.G.s.errands.list[0].done, null, { timeout: 60_000, polling: 250 })
  await expect(note.getByText('Thank you!')).toBeVisible()
  if (e0.reward.coins) expect(await page.evaluate(() => window.__game.G.s.inv.coin)).toBeGreaterThanOrEqual(e0.reward.coins)
  w.check()
})

test('cook an acorn cookie at the bench and eat it for a buff', async ({ page }) => {
  test.setTimeout(900_000)
  const w = watchErrors(page); await boot(page, '?enter&nosave&t=day&out&at=home&give=acorn:3,rice:1'); await sbReady(page)
  await page.evaluate(() => { const P = window.__player; P.n.copy(window.__game.L.bench.n); P.target = null; window.__snap = 1 })
  await page.waitForFunction(() => window.__game.G.near?.kind === 'bench', null, { timeout: 30_000 })
  await page.waitForFunction(() => window.__game.G.making, null, { timeout: 60_000 }) // the Workshop, with cooking on its second tab
  await page.keyboard.press('e'); await expect(page.locator('.mk')).toBeVisible()
  await page.locator('.mk-tabs button', { hasText: 'Cooking' }).first().click()
  await page.locator('.kt .mk-list [data-id="cookie"]').click()
  await page.getByRole('button', { name: 'Cook ×1' }).click()
  // Complete the real recipe with Skip. Stage F covers manual play and auto-cook.
  await page.getByRole('button', { name: 'Skip', exact: true }).click()
  await page.waitForFunction(() => window.__game.G.s.inv.acorn_cookie === 1, null, { timeout: 60_000, polling: 250 })
  await page.keyboard.press('Escape'); await page.keyboard.press('b')
  // Satchel: pick the cookie, then Eat on the card beside the list.
  await page.locator('.pp .pk-item[data-id=acorn_cookie]').click()
  await page.locator('.pp-side').getByRole('button', { name: 'Eat', exact: true }).click()
  await page.waitForFunction(() => window.__game.G.s.buffs.some(b => b.id === 'swift'), null, { timeout: 15_000 })
  await page.keyboard.press('Escape')
  await expect(page.locator('.pp')).toHaveCount(0)
  await expect(page.locator('.tp-buffs, .tp-buff')).toHaveCount(0)
  expect(await page.evaluate(() => window.__sb.activeBuffs().find(b => b.id === 'swift')?.left)).toBeGreaterThan(0)
  expect(await page.evaluate(() => window.__player.spd)).toBeCloseTo(1.15)
  expect(await page.evaluate(() => window.__game.G.s.inv.acorn_cookie || 0)).toBe(0)
  w.check()
})

test('settings panel: text size and mute are applied and saved', async ({ page }) => {
  // Two boot() calls and a reload, each allowed 300 s, plus the panel.
  test.setTimeout(1_200_000)
  const w = watchErrors(page); await boot(page, '?enter&reset'); await boot(page, '?enter&t=day'); await sbReady(page)
  await page.locator('.tp-gearbtn').click()
  await expect(page.locator('.tps .pc-card')).toBeVisible({ timeout: 30_000 })
  const large = page.getByRole('radio', { name: 'Large' }), mute = page.getByRole('switch', { name: 'Mute all' })
  await large.click()
  await expect(large).toHaveAttribute('aria-checked', 'true')
  await mute.click()
  await expect(mute).toHaveAttribute('aria-checked', 'true')
  await page.waitForFunction(() => window.__game.G.s.settings.muted && window.__game.G.s.settings.textScale === 1.15, null, { timeout: 60_000, polling: 250 })
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--tpts').trim())).toBe('1.15')
  await page.locator('.tps .pk-pill').click(); await expect(page.locator('.tps .pc-card')).toHaveCount(0)
  await page.waitForFunction(() => { const s = JSON.parse(localStorage.getItem('tinyplanet.save.v1') || 'null')?.settings; return s?.muted && s.textScale === 1.15 }, null, { timeout: 60_000, polling: 250 }) // wait for actual debounced save
  await page.reload(); await page.waitForFunction(() => window.__loadMarks?.game && !document.getElementById('ld') && window.__game?.L, null, { timeout: 300_000, polling: 500 }); await sbReady(page)
  const s = await page.evaluate(() => ({ v: JSON.parse(localStorage.getItem('tinyplanet.save.v1')).v, set: window.__game.G.s.settings, css: getComputedStyle(document.documentElement).getPropertyValue('--tpts').trim(), audio: JSON.parse(localStorage.getItem('tp-audio') || '{}') }))
  expect(s.v).toBe(SAVE_VERSION); expect(s.set).toMatchObject({ muted: true, textScale: 1.15, autoCook: false }); expect(s.css).toBe('1.15'); expect(s.audio.muted).toBe(true)
  w.check()
})
