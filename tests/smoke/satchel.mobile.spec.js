// The phone satchel ("Big grid"): four across, three full rows at the smallest common height, one card that leaves the
// grid in view, and every control big enough for a thumb.
import { test, expect } from '@playwright/test'
import { watchErrors, boot } from './helpers.js'

test('phone satchel: grid, item card, sections and touch sizes', async ({ page }) => {
  test.setTimeout(480_000)
  const w = watchErrors(page)
  await boot(page, '?enter&nosave&t=day&out&at=home&give=flower:4,reed:2,wood:9,mushroom:5,water:3,rice:7,berries:8,jam:3,soup:2,shell:4,crystal:2,tea:5,herbs:3,honey:2,wreath:1,onigiri:2,wool:6,clay:4')
  await page.waitForFunction(() => window.__scReady && window.__game.G.making, null, { timeout: 150_000, polling: 250 })
  await page.locator('.tp-bagbtn').tap(); await expect(page.locator('.sc-phone')).toBeVisible()
  for (const size of [{ width: 390, height: 664 }, { width: 360, height: 640 }, { width: 320, height: 568 }]) {
    await page.setViewportSize(size); await page.waitForTimeout(200)
    const m = await page.evaluate(() => {
      const box = e => e.getBoundingClientRect(), list = box(document.querySelector('.sc-scroll')), tiles = [...document.querySelectorAll('.sc-grid .sb-t')].map(box)
      return { wide: document.documentElement.scrollWidth - innerWidth, across: tiles.filter(t => Math.abs(t.y - tiles[0].y) < 2).length,
        whole: tiles.filter(t => t.bottom <= list.bottom + 1).length, foot: box(document.querySelector('.sc-dock')).bottom - innerHeight,
        small: [...document.querySelectorAll('.sc-phone button')].filter(b => { const r = box(b); return r.width && (r.height < 42 || r.width < 40) }).map(b => b.textContent || b.ariaLabel) }
    })
    expect(m, `${size.width}x${size.height}`).toMatchObject({ wide: 0, across: 4, small: [] })
    expect(m.foot).toBeLessThanOrEqual(1)
    if (size.height >= 640) expect(m.whole).toBeGreaterThanOrEqual(12)
  }
  await page.setViewportSize({ width: 390, height: 664 })
  await page.locator('.sb-t[title="Berry Jam"]').tap()
  const card = page.locator('.sc-card')
  await expect(card.locator('h2')).toHaveText('Berry Jam'); await expect(page.locator('.sc-grid')).toBeVisible()
  await card.getByRole('button', { name: 'Eat' }).tap()
  await page.waitForFunction(() => window.__game.G.s.inv.jam === 2, null, { timeout: 30_000 })
  // A favourite asks again before it goes.
  await card.getByRole('button', { name: 'Favourite' }).tap()
  await card.getByRole('button', { name: 'Eat' }).tap()
  await expect(card.getByRole('button', { name: 'Confirm' })).toBeVisible()
  expect(await page.evaluate(() => window.__game.G.s.inv.jam)).toBe(2)
  await card.getByRole('button', { name: 'Info' }).tap(); await expect(page.locator('.sc-detail')).toBeVisible()
  await page.locator('.sc-mini').tap(); await expect(card).toBeVisible()
  await page.getByRole('button', { name: 'Search' }).tap(); await page.locator('.sc-find input').fill('mush')
  await expect(page.locator('.sc-grid .sb-t')).toHaveCount(2)
  await page.locator('.sc-dock button', { hasText: 'Recipes' }).tap()
  await page.locator('.sb-t[title="Flower wreath"]').tap(); await card.getByRole('button', { name: 'Make' }).tap()
  await expect(page.locator('.mk-title h2')).toHaveText('Flower wreath')
  w.check()
})
