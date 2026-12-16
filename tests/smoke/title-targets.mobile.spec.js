import { test, expect } from '@playwright/test'

// Use real touch input at observed screen positions rather than deriving test
// points from the picker. Keep the actual Three.js garden and skip the world.
test('the garden distinguishes the traveller and Pip across phone rotation', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.route(/\/(?:assets\/index-[\w-]+\.js|src\/main\.jsx)$/, route => route.fulfill({ contentType: 'text/javascript', body: '' }))
  await page.goto('?nosave&t=day')
  // Keep gameplay loading while exercising the live scene.
  await expect(page.locator('#ld.live')).toBeVisible()
  const garden = page.frameLocator('#garden').locator('canvas[data-renderer]')
  await expect(page.locator('#go')).toBeDisabled()
  await expect(page.locator('#wait')).toBeVisible()
  await page.touchscreen.tap(179, 230)
  await expect(garden).toHaveAttribute('data-reaction', 'wave')
  await page.touchscreen.tap(203, 260)
  await expect(garden).toHaveAttribute('data-reaction', 'dream')
  await expect(page.locator('#go')).toBeDisabled()
  await page.evaluate(() => window.__loader.stage('ready', 1))
  await expect(garden).toHaveAttribute('data-reaction', 'dream')
  const tap = async (x, y, expected) => {
    await garden.evaluate(canvas => delete canvas.dataset.reaction)
    await page.touchscreen.tap(x, y)
    await expect(garden).toHaveAttribute('data-reaction', expected, { timeout: 8000 })
    await expect(page.locator('#go')).toBeEnabled()
  }
  // Browser chrome reduces the default iPhone 13 viewport to 390 × 664.
  await page.setViewportSize({ width: 390, height: 664 })
  await expect(garden).toHaveAttribute('height', '664')
  await tap(179, 230, 'wave')
  await tap(203, 260, 'dream')
  await page.setViewportSize({ width: 390, height: 844 })
  await expect(garden).toHaveAttribute('height', '844')
  await tap(179, 294, 'wave')
  await tap(201, 324, 'dream')
  await tap(189, 329, 'wave')
  await tap(220, 325, 'dream')
  await tap(243, 325, 'flowers')
  await tap(179, 257, 'bounce')
  await tap(138, 281, 'window')
  await tap(246, 281, 'window')
  await tap(280, 335, 'flowers')
  await page.setViewportSize({ width: 844, height: 390 })
  await expect(garden).toHaveAttribute('width', '844')
  await tap(581, 176, 'wave')
  await tap(602, 197, 'dream')
  await tap(590, 202, 'wave')
  await tap(614, 199, 'dream')
})

test('rainy mobile startup stays black until the interactive garden is ready', async ({ page }) => {
  const { rainDayOfBlock, rainWindow } = await import('../../src/systems/weather.js')
  const day = rainDayOfBlock(0)
  const [start, end] = rainWindow(day)
  const phase = (day + (start + end) / 48) * 2 * Math.PI - Math.PI / 2
  await page.setViewportSize({ width: 390, height: 844 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const posters = []
  page.on('request', r => { if (/loader\/isle\d+\.webp/.test(r.url())) posters.push(r.url()) })
  await page.route(/\/(?:assets\/index-[\w-]+\.js|src\/main\.jsx)$/, r => r.fulfill({ contentType: 'text/javascript', body: '' }))
  let release
  const waiting = new Promise(resolve => { release = resolve })
  await page.route('**/garden.html*', async r => { await waiting; await r.continue() })
  await page.goto('?nosave&phase=' + phase, { waitUntil: 'domcontentloaded' })
  try {
    for (const height of [844, 730]) {
      await page.setViewportSize({ width: 390, height })
      await expect(page.locator('#poster, #early')).toHaveCount(0)
      const cover = await page.locator('#ld').evaluate(el => {
        const style = getComputedStyle(el, '::before')
        return [style.backgroundColor, style.width, style.height]
      })
      expect(cover).toEqual(['rgb(0, 0, 0)', '390px', height + 'px'])
    }
  } finally { release() }
  await expect(page.locator('#ld.live')).toBeVisible()
  expect(await page.evaluate(() => window.__loader.interactive)).toBe(true)
  await expect(page.locator('#garden')).toHaveCSS('opacity', '1')
  await expect(page.locator('#garden')).toHaveCSS('transition-duration', '0s')
  expect(posters).toEqual([])
})

test('one touch release starts the game even without a browser click', async ({ page }) => {
  await page.route(/\/(?:assets\/index-[\w-]+\.js|src\/main\.jsx)$/, r => r.fulfill({ contentType: 'text/javascript', body: '' }))
  await page.goto('?nosave&t=day')
  await expect(page.locator('#ld.live')).toBeVisible()
  await page.evaluate(() => {
    window.reveals = 0
    window.addEventListener('tp:revealed', () => window.reveals++)
    window.addEventListener('click', e => {
      if (e.isTrusted) e.stopImmediatePropagation()
    }, true)
    window.__loader.stage('ready', 1)
  })
  const start = page.locator('#go')
  const box = await start.boundingBox()
  expect(box.height).toBeGreaterThanOrEqual(48)
  await page.touchscreen.tap(box.x + 26, box.y + box.height / 2)
  await expect(page.locator('#ld.out')).toHaveCount(1)
  await expect(page.locator('#ld')).toHaveCount(0)
  expect(await page.evaluate(() => window.reveals)).toBe(1)
})
