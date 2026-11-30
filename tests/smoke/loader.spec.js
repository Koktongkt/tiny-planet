import { test, expect } from '@playwright/test'
import { watchErrors } from './helpers.js'

test('the start button waits for house and critical startup work before revealing the room', { tag: '@quick' }, async ({ page }) => {
  const errors = watchErrors(page)
  await page.goto('?nosave&t=day')
  await page.waitForSelector('#go.on', { timeout: 200_000 })
  const state = await page.evaluate(() => ({ marks: window.__loadMarks, inside: window.__home.inside, camera: window.__cam3.layers.mask, ground: window.__groundReady, shore: window.__shoreReady }))
  expect(state.inside).toBe(true)
  expect(state.camera).toBe(1 << 5)
  expect(state.ground).toBe(true)
  expect(state.shore).toBe(true)
  for (const stage of ['baked', 'cat', 'activities', 'frame', 'criticalIdle', 'edgeveg', 'ground', 'shore', 'veg', 'game', 'talk', 'dog', 'villagers', 'systems', 'panelsB', 'panelsC', 'worldB', 'season', 'train']) {
    expect(state.marks[stage], stage).toBeDefined()
    expect(state.marks[stage]).toBeLessThanOrEqual(state.marks.ready)
  }
  const villagers = Object.entries(state.marks).filter(([name]) => name.startsWith('villager-'))
  expect(villagers.length).toBeGreaterThan(0)
  expect(villagers.every(([, ms]) => ms <= state.marks.ready)).toBe(true)
  await page.locator('#go').click()
  await expect(page.locator('#ld')).toHaveCount(0)
  expect(await page.evaluate(() => window.__home.inside)).toBe(true)
  const before = await page.evaluate(() => ({ zoom: window.__cam.zoom, pos: window.__cam3.position.toArray() }))
  const canvas = page.locator('canvas').first()
  await canvas.hover()
  await page.mouse.wheel(0, 100)
  await expect.poll(() => page.evaluate(() => window.__cam.zoom)).toBeGreaterThan(before.zoom)
  await expect.poll(() => page.evaluate(p => window.__cam3.position.distanceTo({ x: p[0], y: p[1], z: p[2] }), before.pos)).toBeGreaterThan(0.01)
  errors.check()
})
