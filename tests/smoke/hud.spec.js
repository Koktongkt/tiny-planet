// Desktop HUD: identity bar + weather top-left, five menu buttons top-right, minimap, no phone menu.
// Planet view has its own test: with software drawing, one test could not fit the map and planet view in its time limit.
import { test, expect } from '@playwright/test'
import { watchErrors, boot, waitFrames } from './helpers.js'

test('desktop HUD layout and map at 1280', async ({ page }) => {
  test.setTimeout(900_000)
  const w = watchErrors(page)
  await boot(page, '?enter&nosave&t=day&out')
  await page.waitForFunction(() => window.__scReady, null, { timeout: 150_000, polling: 250 })
  // the name lives in the identity bar; the old bottom-left controls guide is gone (Grandma's note + the quest tracker teach the keys)
  await expect(page.locator('.tp-clock')).toContainText('Tiny Planet')
  await expect(page.locator('.tp-hint')).toHaveCount(0)
  await expect(page.locator('.tp-menubtn')).toHaveCount(0)
  await expect(page.locator('.tp-pad')).toHaveCount(0)
  await expect(page.locator('.tp-btns > .tp-btn')).toHaveCount(5)
  await expect(page.locator('.mm-map')).toBeVisible()
  const clock = await page.locator('.tp-clock').boundingBox()
  const mapBtn = await page.locator('.mm-btn').boundingBox()
  await expect(page.locator('.tp-bagbtn')).not.toHaveText(/\d/)
  const bag = await page.locator('.tp-bagbtn').boundingBox()
  // identity bar + weather ring top-left, menu buttons top-right, minimap bottom-left
  expect(clock.x).toBeLessThan(40)
  expect(clock.y).toBeLessThan(40)
  expect(await page.locator('.tp-clock .g-ring').count()).toBe(1)
  expect(mapBtn.width).toBeLessThan(36)
  expect(bag.x).toBeGreaterThan(900)
  expect(bag.y).toBeLessThan(80)
  // a map opened behind a full-screen panel still paints when the panel closes (it had no size to paint at before)
  await page.keyboard.press('m'); await expect(page.locator('.mm-map')).toHaveCount(0)
  await page.keyboard.press('b'); await expect(page.locator('.pp')).toBeVisible()
  await page.keyboard.press('m'); await expect(page.locator('.mm-map')).toHaveCount(1)
  await page.keyboard.press('Escape'); await expect(page.locator('.mm-map')).toBeVisible()
  // counted in rendered frames: a slow page that stops answering for a while is not a blank map
  await waitFrames(page, () => { const c = document.querySelector('.mm-map'); return c.getContext('2d').getImageData(c.width >> 1, c.height >> 2, 1, 1).data[3] === 255 }, 30)
  // a tap enlarges the map; Esc only shrinks it
  await page.locator('.mm-open').click(); await expect(page.locator('.mm-big')).toHaveCount(1)
  await expect.poll(async () => (await page.locator('.mm-map').boundingBox()).width).toBeGreaterThan(500)
  await page.keyboard.press('Escape'); await expect(page.locator('.mm-big')).toHaveCount(0)
  await expect(page.locator('.mm-map')).toBeVisible()
  w.check()
})

test('desktop planet view draws the planet, her pin and the place names', async ({ page }) => {
  test.setTimeout(900_000)
  const w = watchErrors(page)
  await boot(page, '?enter&nosave&t=day&out')
  await page.waitForFunction(() => window.__scReady, null, { timeout: 150_000, polling: 250 })
  await page.evaluate(() => { const P = window.__player; P.n.set(Math.cos(.45) * Math.sin(-2), Math.sin(.45), Math.cos(.45) * Math.cos(-2)); P.target = null }) // by the windmill, a quarter turn from home
  // planet view shows the planet. One NaN pixel used to spread through the bloom and leave the whole frame white.
  await page.locator('.g-planet').click()
  await expect(page.locator('.g-planet.on')).toBeVisible()
  await expect(page.locator('.tp-prompt')).toHaveCount(0)
  // it opens on her side of the planet with a pin and the place names, and folds Grandma's note away
  await expect(page.locator('.pn-you')).toHaveClass(/\bon\b/, { timeout: 120_000 })
  await expect(page.locator('.pn [data-id="meadow"]')).toHaveClass(/\bon\b/, { timeout: 60_000 })
  await expect(page.locator('.tpt-note')).toHaveCount(0)
  await page.waitForTimeout(3000)
  const shot = (await page.screenshot({ clip: { x: 260, y: 330, width: 420, height: 320 } })).toString('base64')
  const seen = await page.evaluate(async (b64) => {
    const im = new Image(); im.src = 'data:image/png;base64,' + b64; await im.decode()
    const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0)
    const d = g.getImageData(0, 0, c.width, c.height).data; let green = 0, blank = 0
    for (let i = 0; i < d.length; i += 4) { if (d[i + 1] > d[i + 2] + 40) green++; if (Math.min(d[i], d[i + 1], d[i + 2]) > 235 || Math.max(d[i], d[i + 1], d[i + 2]) < 8) blank++ }
    return { green: green / (d.length / 4), blank: blank / (d.length / 4) }
  }, shot)
  expect(seen.green).toBeGreaterThan(.2); expect(seen.blank).toBeLessThan(.2)
  w.check()
})
