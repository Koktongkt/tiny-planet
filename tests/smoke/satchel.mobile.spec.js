// The phone's Cloud pocket pages: five things across, a little menu under the tapped one, shortcuts from an item to its
// guide page and its recipes (and straight back), and every control big enough for a thumb.
import { test, expect } from '@playwright/test'
import { watchErrors, boot, settled } from './helpers.js'

test('phone satchel, guide, recipes and journal', async ({ page }) => {
  test.setTimeout(900_000)
  const w = watchErrors(page)
  await boot(page, '?enter&nosave&t=day&out&at=home&give=flower:6,reed:2,wood:9,mushroom:5,water:3,rice:7,berries:8,jam:3,soup:2,shell:4,crystal:2,tea:5,herbs:3,honey:2,wreath:1,onigiri:2,wool:6,clay:4')
  await page.waitForFunction(() => window.__scReady && window.__game.G.making, null, { timeout: 150_000, polling: 250 })
  const inv = id => page.evaluate(id => window.__game.G.s.inv[id] || 0, id)
  const pocket = page.locator('.pp'), item = id => pocket.locator(`.pk-item[data-id=${id}]`), menu = pocket.locator('.pk-menu')
  const button = (name, root = pocket) => root.getByRole('button', { name, exact: true }), dock = name => pocket.locator('.pk-dock').getByRole('button', { name })
  const measure = async () => { await settled(page, '.pp'); return page.evaluate(() => {
    const box = e => e.getBoundingClientRect(), stage = box(document.querySelector('.pk-page')), tiles = [...document.querySelectorAll('.pp-grid .pk-item')].map(box)
    return { wide: document.documentElement.scrollWidth - innerWidth, across: tiles.filter(t => Math.abs(t.y - tiles[0].y) < 2).length,
      inside: stage.left >= 0 && stage.right <= innerWidth && [...document.querySelectorAll('.pk-dock button,.pk-x')].map(box).every(b => b.left >= 0 && b.right <= innerWidth && b.top >= 0 && b.bottom <= innerHeight),
      small: [...document.querySelectorAll('.pp button')].filter(b => { const r = box(b); return r.width && (r.height < 44 || r.width < 44) }).map(b => b.ariaLabel || b.textContent) }
  }) }

  const across = sel => pocket.locator(sel).evaluateAll(l => l.filter(e => Math.abs(e.getBoundingClientRect().y - l[0].getBoundingClientRect().y) < 2).length)

  await expect(page.locator('.tp-bagbtn')).not.toHaveText(/\d/)
  await page.locator('.tp-bagbtn').tap(); await expect(pocket).toHaveAttribute('data-sec', 'satchel')
  for (const [width, height] of [[390, 664], [360, 640], [320, 568], [844, 390]]) {
    await page.setViewportSize({ width, height }); await page.waitForTimeout(250)
    const m = await measure()
    expect(m, `${width}x${height}`).toMatchObject({ wide: 0, inside: true, small: [] })
    if (width < 500) expect(m.across).toBe(5)
  }
  await page.setViewportSize({ width: 390, height: 664 })

  await item('jam').tap(); await button('Eat', menu).tap()
  await expect.poll(() => inv('jam'), { timeout: 30_000 }).toBe(2)
  // A favourite asks again before it goes.
  await button('Look closer', menu).tap(); await button('Favourite').tap(); await button('Eat').tap()
  await expect(button('Yes, eat')).toBeVisible(); expect(await inv('jam')).toBe(2)
  await button('Back').tap()
  // Eating the last one closes its menu and leaves the satchel open.
  await item('onigiri').tap()
  for (const left of [1, 0]) { await button('Eat', menu).tap(); await expect.poll(() => inv('onigiri'), { timeout: 30_000 }).toBe(left) }
  // It is eaten in bites over the page, and nothing of that stays behind.
  await expect(page.locator('.pk-float,.pk-bit')).toHaveCount(0)
  await expect(item('onigiri')).toHaveCount(0); await expect(menu).toHaveCount(0); await expect(pocket).toHaveAttribute('data-sec', 'satchel')

  // From an item to its guide page, on to a recipe, and back the same way.
  await item('mushroom').tap(); await button('Guide', menu).tap()
  await expect(pocket).toHaveAttribute('data-sec', 'guide'); await expect(pocket.locator('h2')).toHaveText('Mushroom')
  expect((await measure()).small).toEqual([])
  await button('Back to satchel').tap(); await expect(pocket).toHaveAttribute('data-sec', 'satchel')
  await item('mushroom').tap(); await button('Recipes', menu).tap()
  await expect(pocket.locator('h2')).toHaveText('Mushroom recipes'); await button('Mushroom soup').tap()
  await expect(pocket.locator('h2')).toHaveText('Mushroom soup'); expect((await measure()).small).toEqual([])
  await button('Back').tap(); await button('Back to satchel').tap()

  await button('Satchel options').tap()
  await expect(button('Search')).toHaveCount(0)
  await expect(button('Newest first')).toBeVisible()
  await expect(button('Favourites only')).toBeVisible()
  await button('Satchel options').tap()
  await button('Search satchel').tap(); await pocket.locator('input').fill('mush')
  await expect(pocket.locator('.pp-grid .pk-item')).toHaveCount(2)
  await dock('Journal').tap(); await button('Neighbours').tap()
  await expect(pocket.locator('.pp-folk button').first()).toBeVisible(); expect((await measure()).small).toEqual([])
  // KT's sizes: four neighbours, five finds and three recipes across.
  expect(await across('.pp-folk button')).toBe(4)
  await dock('Guide').tap(); await expect(pocket.locator('.pp-finds')).toBeVisible(); expect(await across('.pp-finds .pk-item')).toBe(5)
  await dock('Recipes').tap()
  await expect(pocket.getByRole('group', { name: 'Recipe filters' })).toHaveCount(0)
  await expect(pocket.locator('.pp-card small').filter({ hasText: /^Packed$/ })).toHaveCount(0)
  const ready = button('Ready here')
  await ready.tap()
  await expect(ready).toHaveAttribute('aria-pressed', 'true')
  await ready.tap()
  await expect(ready).toHaveAttribute('aria-pressed', 'false')
  await button('Crafting').tap(); expect(await across('.pp-card')).toBe(3); expect((await measure()).small).toEqual([])
  await button('Flower wreath').tap(); await button('Workshop').tap()
  await expect(page.locator('.mk-title h2')).toHaveText('Flower wreath')
  // The line under the materials says what is missing or that it was made: it must show without scrolling.
  for (const [width, height] of [[390, 664], [320, 568], [844, 390]]) {
    await page.setViewportSize({ width, height }); await page.waitForTimeout(250)
    expect(await page.evaluate(() => document.querySelector('.mk .pp-sheet').getBoundingClientRect().bottom - document.querySelector('.mk .pp-note').getBoundingClientRect().bottom), `${width}x${height}`).toBeGreaterThanOrEqual(-1)
  }
  w.check()
})
