import { test, expect } from '@playwright/test'
import { watchErrors, boot } from './helpers.js'

test('villager dialogue stays compact and tappable in portrait and landscape', { tag: '@quick' }, async ({ page }) => {
  test.setTimeout(420_000) // match the other software-GL mobile smoke tests
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.addInitScript(() => { window.__snap = 1 })
  const w = watchErrors(page)
  await boot(page, '?enter&nosave&t=day&out&at=talk')
  await page.waitForFunction(() => !!window.__sb && !!window.__talk?.near, null, { timeout: 40_000 })
  // Wait for the projected button to settle and receive touch events before tapping.
  await page.getByRole('button', { name: /^Talk to / }).tap({ timeout: 60_000 })
  const dialog = page.locator('.tk-box')
  await expect(dialog).toBeVisible()
  await expect(dialog.locator('.tk-progress')).toHaveAttribute('aria-label', /^Page 1 of /)
  await expect(dialog.locator('.tk-key')).toHaveCount(0)
  await expect(page.locator('.tp-stick,.tp-acts button')).toHaveCount(0) // nothing to walk or jump with meanwhile
  const around = page.locator('.tk-dialogue button'), gift = page.locator('.tk-things').getByRole('button', { name: 'Give a gift' })
  await expect(gift).toBeVisible({ timeout: 60_000 })
  for (const { text, ...size } of [{ width: 390, height: 664 }, { width: 390, height: 664, text: 1.3 }, { width: 844, height: 390 }]) {
    await page.setViewportSize(size)
    await page.evaluate(t => document.documentElement.style.setProperty('--tpts', t), text || 1)
    await page.waitForFunction(({ width, height }) => {
      const canvas = document.querySelector('#root canvas')?.getBoundingClientRect()
      return canvas?.width === width && canvas.height === height
    }, size)
    await expect.poll(async () => {
      const b = await dialog.boundingBox()
      return b && b.x >= 0 && b.y >= 0 && b.x + b.width <= size.width + 1 && Math.abs(size.height - 12 - b.y - b.height) < 2 // along the bottom
    }).toBeTruthy()
    for (const button of await around.all()) {
      const b = await button.boundingBox()
      expect(b.width).toBeGreaterThanOrEqual(43.9)
      expect(b.height).toBeGreaterThanOrEqual(43.9)
      expect(b.x >= 0 && b.y >= 0 && b.x + b.width <= size.width + 1 && b.y + b.height <= size.height + 1).toBe(true)
    }
  }
  // whoever is near either goes on talking or waits for her answer
  await dialog.locator('.tk-reply, .tk-more').first().tap({ timeout: 60_000 })
  await expect(dialog.locator('.tk-progress')).toHaveAttribute('aria-label', /^Page 2 of /)
  await dialog.getByRole('button', { name: 'Close' }).tap({ timeout: 60_000 })
  await expect(dialog).toBeHidden()
  await expect(page.locator('.tp-stick')).toBeVisible()
  w.check()
})
