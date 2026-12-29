// Stage C smoke (iPhone 13 profile): the Stage C layer loads on touch, the tutorial note shows, the Journal + Photo chips
// work, photo mode hides the touch pads, and a flick casts, a flick strikes and drawn circles wind the reel.
import { test, expect } from '@playwright/test'
import { watchErrors, boot, temptBite } from './helpers.js'
test('touch: tutorial note, journal + photo chips, photo mode hides the pads, fishing by touch', async ({ page }) => {
  test.setTimeout(420_000)
  const w = watchErrors(page); await boot(page, '?enter&nosave&t=day&out&at=lake&give=rod')
  await page.waitForFunction(() => window.__scReady && window.__sc && window.__scLayout, null, { timeout: 150_000, polling: 250 })
  await expect(page.locator('.tpt-slip')).toHaveCount(0) // phone: the note is in the Menu, not a corner slip
  await page.locator('.tp-menubtn').tap()
  await page.locator('.tp-notebtn').tap(); await expect(page.locator('.tpt-note')).toBeVisible()
  await expect(page.locator('.tpt-note')).toContainText('Welcome home, dear')
  await page.locator('.tpt-x').tap(); await expect(page.locator('.tpt')).toBeHidden()
  await page.locator('.tp-menubtn').tap()
  await page.locator('.tp-jbtn').tap(); await expect(page.locator('.pp[data-sec=journal]')).toBeVisible(); await page.locator('.pp').getByRole('button', { name: 'Close' }).tap()
  await page.locator('.tp-menubtn').tap()
  await page.locator('.tp-cambtn').tap()
  await page.waitForFunction(() => document.documentElement.classList.contains('tp-photo'), null, { timeout: 30_000 })
  await expect(page.locator('.tp-pad')).toBeHidden(); await expect(page.locator('.tpp-shutter')).toBeVisible()
  await page.locator('.tpp-close').tap(); await page.waitForFunction(() => !document.documentElement.classList.contains('tp-photo'), null, { timeout: 30_000 })
  await page.waitForFunction(() => window.__game.G.near?.spot?.item === 'fish', null, { timeout: 60_000 })
  // Fish is a head bubble. HUD chips also use .tp-chip and sit earlier in the DOM, so .first()
  // tapped those and fishing never started. The bubble follows the scene, so it is never 'stable'.
  const fishBubble = page.locator('.tp-bubble-wrap .tp-prompt')
  await expect(fishBubble).toBeVisible({ timeout: 20_000 })
  // The bubble is moved every frame. A coordinate tap misses it on SwiftShader (~1 fps), so the
  // reel never opens. Click the button itself, the same action the bubble's onClick runs.
  await fishBubble.evaluate((el) => el.click())
  await expect(page.locator('.handline')).toBeVisible({ timeout: 30_000 })
  const until = (states, timeout = 90_000) => page.waitForFunction((l) => l.includes(window.__fishSt?.state), states, { timeout, polling: 100 })
  // One drawn stroke, on its own clock: a slow renderer must read the same flick as a fast phone.
  const stroke = (points, { down = true, up = true } = {}) => page.evaluate(([points, down, up]) => {
    const target = document.querySelector('canvas')
    const send = (type, [x, y]) => {
      const e = new PointerEvent(type, { clientX: innerWidth / 2 + x, clientY: innerHeight * .7 + y, pointerId: 7, isPrimary: true, button: 0, bubbles: true, cancelable: true, pointerType: 'touch' })
      window.__strokeT = (window.__strokeT || performance.now()) + 16
      Object.defineProperty(e, 'timeStamp', { value: window.__strokeT }); target.dispatchEvent(e)
    }
    if (down) send('pointerdown', points[0])
    for (const p of points) send('pointermove', p)
    if (up) send('pointerup', points.at(-1))
  }, [points, down, up])
  const line = (from, to, n = 10) => Array.from({ length: n + 1 }, (_, i) => [0, from + (to - from) * i / n])
  await until(['ready']); await stroke(line(0, 130), { up: false })
  await page.waitForFunction(() => window.__fishSt.pull > .2, null, { timeout: 60_000, polling: 100 })
  await stroke(line(130, -20), { down: false }); await until(['cast', 'wait', 'bite'])
  await temptBite(page, () => stroke([[0, 0]])); await stroke(line(0, -110)); await until(['reel'])
  const crank = await page.evaluate(() => window.__fishSt.crank)
  await stroke(Array.from({ length: 24 }, (_, i) => [44 * Math.cos(i * .3), 44 * Math.sin(i * .3)]))
  await page.waitForFunction((c) => Math.abs(window.__fishSt.crank - c) > .5, crank, { timeout: 60_000, polling: 100 })
  w.check()
})
