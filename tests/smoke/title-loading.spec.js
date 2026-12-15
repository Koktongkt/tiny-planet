import { test, expect } from '@playwright/test'
import { rainDayOfBlock, rainWindow } from '../../src/systems/weather.js'

// Hold the world entry back to inspect the actual title during a slow download.
test('rain stays simple and the loading garden waits for the first world frame', async ({ page }) => {
  const day = rainDayOfBlock(0)
  const [start, end] = rainWindow(day)
  const phase = (day + (start + end) / 48) * 2 * Math.PI - Math.PI / 2
  await page.route(/\/(?:assets\/index-[\w-]+\.js|src\/main\.jsx)$/, r => r.fulfill({ contentType: 'text/javascript', body: '' }))
  await page.route('**/garden.html*', r => r.fulfill({ contentType: 'text/html', body: '<main></main>' }))
  await page.goto('?nosave&phase=' + phase)
  const rain = page.locator('#title-rain canvas')
  await expect(rain).toHaveCount(1)
  for (const [width, height] of [[390, 844], [1200, 720]]) {
    await page.setViewportSize({ width, height })
    await expect(rain).toHaveAttribute('width', String(width))
    await expect(rain).toHaveAttribute('height', String(height * 2))
    await expect(rain).toHaveCSS('animation-name', 'titleRain')
  }
  await expect(page.locator('#garden')).not.toHaveAttribute('src', /.+/)
  await page.evaluate(() => window.__loader.stage('frame', 1))
  await expect(page.locator('#garden')).toHaveAttribute('src', './garden.html?nosave')
  await expect(page.locator('#go')).toBeDisabled()
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(rain).toHaveCSS('animation-name', 'none')
  await expect(page.locator('#poster')).toHaveCSS('animation-name', 'none')
})
