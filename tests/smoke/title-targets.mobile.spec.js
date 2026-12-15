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
  await page.touchscreen.tap(179, 191)
  await expect(garden).toHaveAttribute('data-reaction', 'wave')
  await page.touchscreen.tap(203, 221)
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
  await tap(179, 191, 'wave')
  await tap(203, 221, 'dream')
  await page.setViewportSize({ width: 390, height: 844 })
  await expect(garden).toHaveAttribute('height', '844')
  await tap(179, 245, 'wave')
  await tap(201, 275, 'dream')
  await tap(189, 280, 'wave')
  await tap(220, 276, 'dream')
  await tap(243, 276, 'flowers')
  await tap(179, 208, 'bounce')
  await tap(138, 232, 'window')
  await tap(246, 232, 'window')
  await tap(280, 286, 'flowers')
  await page.setViewportSize({ width: 844, height: 390 })
  await expect(garden).toHaveAttribute('width', '844')
  await tap(581, 176, 'wave')
  await tap(602, 197, 'dream')
  await tap(590, 202, 'wave')
  await tap(614, 199, 'dream')
})
