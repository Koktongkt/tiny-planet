// iPhone 13 smoke: touch pads up, stick walks and faces the way she goes, minimap clear of the pads.
import { test, expect } from '@playwright/test'
import { watchErrors, boot, waitFrames, playerN, angDeg, startFacingSampler, facingStats, expectTitleOrder } from './helpers.js'
const box = (b) => b && [b.x, b.y, b.x + b.width, b.y + b.height]
const overlap = (a, b) => a && b && a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3]

test('touch pads, stick walk + facing, no overlaps', { tag: '@quick' }, async ({ page, context }) => {
  const w = watchErrors(page); await boot(page, '?enter&nosave&t=day&out&at=village')
  const stick = page.locator('.tp-stick'); await expect(stick).toBeVisible()
  const r = await stick.boundingBox(), c = { x: r.x + r.width / 2, y: r.y + r.height / 2 }
  const cdp = await context.newCDPSession(page)
  await page.waitForTimeout(1500)
  const ui = await page.evaluate(() => [...document.querySelectorAll('.tp-stick, .tp-acts button, .mm-wrap canvas, .tp-clock')].filter(e => e.offsetParent !== null || getComputedStyle(e).position === 'fixed').map(e => { const b = e.getBoundingClientRect(); return { cls: e.className, b: [b.left, b.top, b.right, b.bottom] } }).filter(x => x.b[2] > x.b[0]))
  const mm = ui.find(x => /mm-map/.test(x.cls)), pads = ui.filter(x => !/mm-map|tp-clock/.test(x.cls))
  if (mm) for (const p of pads) expect(overlap(mm.b, p.b), 'minimap vs ' + p.cls).toBeFalsy()
  const a = await playerN(page); await startFacingSampler(page)
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: c.x, y: c.y, id: 1 }] })
  for (let i = 1; i <= 5; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: c.x, y: c.y - r.height * 0.32 * i / 5, id: 1 }] }); await page.waitForTimeout(40) }
  await page.waitForTimeout(6000); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  const f = await facingStats(page), b = await playerN(page)
  expect(angDeg(a, b)).toBeGreaterThan(0.3); expect(f.med).toBeLessThan(25)
  w.check()
})

// Stage B/C on touch: Bag and Menu don't cover the pads or the clock, the garden prompt shows
// on the Action chip, and Settings (inside the Menu) opens with a tap and fits the screen.
test('stage B on touch: settings panel, garden prompt, no overlaps', async ({ page }) => {
  test.setTimeout(300_000)
  // A random garden spawn can push a teleport onto a neighbouring bed.
  // Use the existing side-of-yard start. Pip and actor collisions stay active.
  const w = watchErrors(page); await boot(page, '?enter&nosave&t=day&out&at=home&dogyard=side')
  await page.waitForFunction(() => window.__sbReady && window.__sbLayout && window.__scReady && window.__loadMarks?.worldB && typeof window.__sbAct === 'function' && window.__dog?.init, null, { timeout: 150_000, polling: 250 })
  const boxes = (sel) => page.evaluate((sel) => [...document.querySelectorAll(sel)].map(e => { const b = e.getBoundingClientRect(); return { cls: e.className, b: [b.x, b.y, b.right, b.bottom] } }), sel)
  const hud = await boxes('.tp-btns > .tp-btn'), rest = await boxes('.tp-stick, .tp-acts button, .tp-clock')
  expect(hud.length).toBe(2) // Bag + Menu; Recipes, Settings, Journal, Photo, Map and Planet view are inside the menu
  for (const h of hud) { expect(h.b[2]).toBeLessThanOrEqual(390.5); expect(h.b[3] - h.b[1]).toBeGreaterThanOrEqual(44); for (const r of rest) expect(overlap([h.b[0], h.b[1], h.b[2], h.b[3]], r.b), h.cls + ' vs ' + r.cls).toBeFalsy() }
  await page.evaluate(() => { const P = window.__player; P.n.copy(window.__sbLayout.plots.find(plot => plot.id === 'plot-0').n); P.target = null; window.__snap = 1 })
  // The garden registers its proximity hook on commit. Check the exact bed and its visible action.
  await waitFrames(page, () => /^plot-0:Plant/.test(window.__game.G.near?.id || ''), 360, 120_000)
  const plant = page.locator('.tp-bubble-wrap .tp-prompt').filter({ hasText: 'Plant Seed Packet' })
  await expect(plant).toBeVisible()
  await page.locator('.tp-menubtn').tap()
  await page.locator('.tp-gearbtn').tap()
  const panel = page.locator('.tps .pc-card'); await expect(panel).toBeVisible({ timeout: 30_000 })
  const pb = await panel.boundingBox(); expect(pb.x).toBeGreaterThanOrEqual(0); expect(pb.x + pb.width).toBeLessThanOrEqual(391)
  await page.getByRole('switch', { name: 'Mute all' }).tap()
  await page.waitForFunction(() => window.__game.G.s.settings.muted, null, { timeout: 10_000 })
  w.check()
})


// Normal mobile Start keeps its room and gameplay gates. Character meshes
// are queued after reveal and the first joystick gesture still works.
test('first indoor movement after Start', { tag: '@quick' }, async ({ page, context }) => {
  const errors = watchErrors(page)
  await page.goto('?nosave&t=day')
  await page.waitForSelector('#go.on', { timeout: 200_000 })
  const marks = await page.evaluate(() => window.__loadMarks)
  for (const name of ['dog', 'roomCommitted', 'roomTagged', 'roomFrame', 'criticalIdle', 'ground', 'shore', 'edgeveg', 'veg', 'systems', 'panelsB', 'panelsC', 'worldB', 'season', 'train']) {
    expect(marks[name], name).toBeDefined()
    expect(marks[name]).toBeLessThanOrEqual(marks.ready)
  }
  expect(Object.keys(marks).filter(k => k.startsWith('villager-'))).toEqual([])
  expect(marks.villagers).toBeUndefined()
  expect(await page.evaluate(() => {
    let playerMeshes = 0
    window.__home.playerObj.traverseVisible(o => {
      if (o.isMesh && o.layers.test(window.__cam3.layers)) playerMeshes++
    })
    return playerMeshes
  })).toBeGreaterThan(0)
  await expect(page.locator('#ld.live')).toBeVisible()
  await expectTitleOrder(page)
  await expect(page.locator('#go')).toHaveAccessibleName('Start the game')
  await expect(page.locator('#wait')).toBeHidden()
  await expect(page.locator('#garden')).toHaveAttribute('src', './garden.html?nosave')
  await page.locator('#go').tap()
  await expect(page.locator('#ld')).toHaveCount(0)
  const stick = await page.locator('.tp-stick').boundingBox()
  const cdp = await context.newCDPSession(page)
  const x = stick.x + stick.width / 2, y = stick.y + stick.height / 2
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 1 }] })
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y - stick.height * 0.32, id: 1 }] })
  try {
    await page.waitForFunction(() => window.__player.move > 0.08, null, { timeout: 20_000 })
  } finally {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  }
  expect(await page.evaluate(() => window.__home.inside)).toBe(true)
  errors.check()
})
