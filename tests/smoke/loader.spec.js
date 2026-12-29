import { test, expect } from '@playwright/test'
import { expectTitleOrder, watchErrors } from './helpers.js'

test('the start button waits for house and critical startup work before revealing the room', { tag: '@quick' }, async ({ page }) => {
  // SwiftShader CI startup is about 4 min and still climbing. The 240s suite default left no headroom
  // before #go.on or the loader teardown, so this test alone gets a longer budget.
  test.setTimeout(480_000)
  const errors = watchErrors(page)
  // ?fastboot reveals before the 22 serial villager bakes. The default gate is covered by tests/unit/fastboot.test.mjs.
  await page.goto('?nosave&t=day&fastboot')
  await page.waitForSelector('#go.on', { timeout: 300_000 })
  const state = await page.evaluate(() => ({ marks: window.__loadMarks, inside: window.__home.inside, camera: window.__cam3.layers.mask, ground: window.__groundReady, shore: window.__shoreReady }))
  expect(state.inside).toBe(true)
  expect(state.camera).toBe(1 << 5)
  expect(state.ground).toBe(true)
  expect(state.shore).toBe(true)
  for (const stage of ['baked', 'cat', 'activities', 'frame', 'criticalIdle', 'edgeveg', 'ground', 'shore', 'veg', 'game', 'talk', 'dog', 'systems', 'panelsB', 'panelsC', 'worldB', 'season', 'train']) {
    expect(state.marks[stage], stage).toBeDefined()
    expect(state.marks[stage]).toBeLessThanOrEqual(state.marks.ready)
  }
  const bakedVillagers = Object.entries(state.marks).filter(([name]) => name.startsWith('villager-') && state.marks[name] <= state.marks.ready)
  expect(bakedVillagers, 'fastboot bakes no villager before ready').toEqual([])
  expect(state.marks.villagers, 'the villagers stage is not a reveal gate').toBeUndefined()
  await expect(page.locator('#ld.live')).toBeVisible()
  await expectTitleOrder(page)
  await expect(page.locator('#go')).toHaveAccessibleName('Start the game')
  await expect(page.locator('#wait')).toBeHidden()
  await expect(page.locator('#garden')).toHaveAttribute('src', './garden.html?nosave')
  await page.locator('#go').click()
  await expect(page.locator('#ld')).toHaveCount(0)
  expect(await page.evaluate(() => window.__home.inside)).toBe(true)
  const before = await page.evaluate(() => ({ zoom: window.__cam.zoom, pos: window.__cam3.position.toArray() }))
  // The in-world prompt bubble (e.g. "the yarn ball") sits at screen centre right after the reveal and intercepts the pointer,
  // so Playwright's centre hover never settles. Park the mouse on a spot where the canvas itself is the hit target.
  const spot = await page.evaluate(() => {
    const cv = document.querySelector('canvas')
    for (const fy of [0.5, 0.35, 0.65, 0.2, 0.8]) for (const fx of [0.5, 0.3, 0.7, 0.15, 0.85]) {
      const x = Math.round(innerWidth * fx), y = Math.round(innerHeight * fy)
      if (document.elementFromPoint(x, y) === cv) return { x, y }
    }
    return null
  })
  expect(spot, 'a point where the canvas is not covered by UI').not.toBeNull()
  await page.mouse.move(spot.x, spot.y)
  await page.mouse.wheel(0, 100)
  await expect.poll(() => page.evaluate(() => window.__cam.zoom)).toBeGreaterThan(before.zoom)
  await expect.poll(() => page.evaluate(p => window.__cam3.position.distanceTo({ x: p[0], y: p[1], z: p[2] }), before.pos)).toBeGreaterThan(0.01)
  errors.check()
})
