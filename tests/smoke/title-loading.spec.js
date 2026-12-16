import { test, expect } from '@playwright/test'
import { rainDayOfBlock, rainWindow } from '../../src/systems/weather.js'

// Hold the world entry back to inspect the actual title during a slow download.
test('rain stays simple and the garden requests its scene before the first world frame', async ({ page }) => {
  const day = rainDayOfBlock(0)
  const [start, end] = rainWindow(day)
  const phase = (day + (start + end) / 48) * 2 * Math.PI - Math.PI / 2
  await page.route(/\/(?:assets\/index-[\w-]+\.js|src\/main\.jsx)$/, r => r.fulfill({ contentType: 'text/javascript', body: '' }))
  await page.route('**/garden.html*', r => r.fulfill({ contentType: 'text/html', body: '<main></main>' }))
  await page.goto('?nosave&phase=' + phase)
  await expect(page.locator('#garden')).toHaveCSS('background-color', 'rgb(0, 0, 0)')
  await expect(page.locator('meta[name="apple-mobile-web-app-status-bar-style"]')).toHaveAttribute('content', 'black')
  const rain = page.locator('#title-rain canvas')
  await expect(rain).toHaveCount(1)
  for (const [width, height] of [[390, 844], [1200, 720]]) {
    await page.setViewportSize({ width, height })
    await expect(rain).toHaveAttribute('width', String(width))
    await expect(rain).toHaveAttribute('height', String(height * 2))
    await expect(rain).toHaveCSS('animation-name', 'titleRain')
  }
  await expect(page.locator('#tt h1 i')).toHaveText('ı')
  await expect(page.locator('#tt p')).toHaveCount(0)
  await expect(page.locator('html')).toHaveCSS('background-color', 'rgb(0, 0, 0)')
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(0, 0, 0)')
  await expect(page.locator('#poster, #early')).toHaveCount(0)
  const cover = () => page.locator('#ld').evaluate(el => getComputedStyle(el,'::before').backgroundColor)
  expect(await cover()).toBe('rgb(0, 0, 0)')
  await expect(page.locator('#garden')).toHaveAttribute('src', './garden.html?nosave')
  await expect(page.locator('#go')).toBeDisabled()
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(rain).toHaveCSS('animation-name', 'none')
  await page.evaluate(() => window.__loader.fallback())
  await expect(page.locator('#ld.fallback')).toBeVisible()
  await expect(page.locator('#garden')).toBeHidden()
  await page.evaluate(() => window.__loader.stage('ready', 1))
  await expect(page.locator('#go')).toBeEnabled()
  await page.locator('#go').click()
  await expect(page.locator('#ld')).toHaveCount(0)
})

for (const renderer of ['worker', 'local']) {
  test('garden before game evaluation with ' + renderer + ' renderer', async ({ page }) => {
    if (renderer === 'local') await page.addInitScript(() => {
      HTMLCanvasElement.prototype.transferControlToOffscreen = undefined
      if (window === parent) return
      // Simulate an overloaded renderer, including on hardware-accelerated runners.
      const raf = window.requestAnimationFrame.bind(window)
      window.requestAnimationFrame = callback => setTimeout(() => raf(callback), 150)
    })
    await page.setViewportSize({ width: 900, height: 540 })
    await page.route(/\/(?:assets\/index-[\w-]+\.js|src\/main\.jsx)$/, route => route.fulfill({
      contentType: 'text/javascript', body: 'window.liveAtGameStart = document.querySelector("#ld").classList.contains("live")'
    }))
    await page.goto('?nosave&t=day')
    await page.waitForFunction(() => window.liveAtGameStart !== undefined)
    expect(await page.evaluate(() => window.liveAtGameStart)).toBe(true)
    await expect(page.locator('#garden')).toHaveCSS('transition-duration', '0s')
    expect(await page.locator('#ld').evaluate(el => getComputedStyle(el,'::before').content)).toBe('none')
    await expect(page.locator('#garden')).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
    await expect(page.frameLocator('#garden').locator('html')).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
    const canvas = page.frameLocator('#garden').locator('canvas[data-renderer]')
    await expect(canvas).toHaveAttribute('data-renderer', renderer)
    await expect(page.locator('#go')).toBeDisabled()
    if (renderer === 'local') await expect(page.locator('#garden')).toHaveCSS('animation-name', 'titleFloat')
    await page.mouse.move(616, 242)
    await expect(canvas).toHaveAttribute('data-reaction', 'wave')
  })
}
