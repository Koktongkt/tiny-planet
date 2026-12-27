// Phone HUD (Option B): corner pill + Bag + Menu, map and planet view inside the menu,
// title in Grandma's note, chrome ghosts while the stick is held, no pad overlaps.
import { test, expect } from '@playwright/test'
import { watchErrors, boot } from './helpers.js'

const overlap = (a, b) => a && b && a[0] < b[2] - 1 && b[0] < a[2] - 1 && a[1] < b[3] - 1 && b[1] < a[3] - 1
const rects = (page) => page.evaluate(() => {
  const sels = ['.tp-title', '.tp-clock', '.tp-btns > .tp-btn', '.mm-map', '.mm-btn', '.tpt', '.tp-stick', '.tp-jump', '.tp-act', '.tp-view', '.tp-prompt', '.tp-chip', '.tp-ride', '.tp-rotate']
  const out = []
  for (const sel of sels) for (const e of document.querySelectorAll(sel)) {
    const s = getComputedStyle(e), b = e.getBoundingClientRect()
    if (s.display === 'none' || s.visibility === 'hidden' || parseFloat(s.opacity) < 0.05 || b.width < 2 || b.height < 2) continue
    out.push({ sel, op: +parseFloat(s.opacity).toFixed(2), b: [b.x, b.y, b.right, b.bottom], h: b.height })
  }
  return out
})

test('phone menu, hidden map, note hint, auto-hide, ride key, no pad overlaps', async ({ page, context }) => {
  test.setTimeout(900_000)
  const w = watchErrors(page)
  await boot(page, '?enter&nosave&t=day&out&at=home')
  await page.waitForFunction(() => window.__scReady && window.__seReady && window.__sbLayout && window.__tp, null, { timeout: 150_000, polling: 250 })

  await expect(page.locator('.mm-map')).toHaveCount(0)
  await expect(page.locator('.tp-title')).toBeHidden()
  await expect(page.locator('.tp-view')).toHaveCount(0)
  await expect(page.locator('.tpt-slip')).toHaveCount(0)
  // weather badge: the art fills its 34 px box (a stale `.tp-clock svg{22px}` rule used to pin it to the top-left corner) and the box is dead centre in the ring
  const badge = await page.evaluate(() => { const r = (e) => e.getBoundingClientRect(), ring = r(document.querySelector('.g-ring')), svg = r(document.querySelector('.g-ring .g-wx svg')), sub = r(document.querySelector('.g-sub .g-svg svg')), subBox = r(document.querySelector('.g-sub .g-svg')); return { dx: svg.x + svg.width / 2 - (ring.x + ring.width / 2), dy: svg.y + svg.height / 2 - (ring.y + ring.height / 2), w: svg.width, subW: sub.width, subBoxW: subBox.width } })
  expect(Math.abs(badge.dx)).toBeLessThanOrEqual(0.5); expect(Math.abs(badge.dy)).toBeLessThanOrEqual(0.5); expect(badge.w).toBeGreaterThanOrEqual(33); expect(badge.subW).toBeCloseTo(badge.subBoxW, 0)

  await page.locator('.tp-menubtn').tap()
  for (const name of ['Recipes', 'Journal', 'Photo mode', 'Map', "Grandma's note", 'Settings', 'Planet view']) {
    await expect(page.getByRole('button', { name, exact: true })).toBeVisible()
  }
  for (const size of [{ width: 390, height: 664 }, { width: 360, height: 640 }, { width: 844, height: 390 }, { width: 640, height: 360 }]) {
    await page.setViewportSize(size)
    await page.waitForTimeout(100)
    const info = await page.evaluate(() => {
      const menu = document.querySelector('.tp-menu')
      const tiles = [...menu.querySelectorAll('.tp-tile')]
      const mb = menu.getBoundingClientRect()
      return {
        n: tiles.length,
        overflow: getComputedStyle(menu).overflowY,
        menuTop: mb.top, menuBottom: mb.bottom, vh: innerHeight,
        boxes: tiles.map(t => {
          const b = t.getBoundingClientRect(), s = t.firstElementChild.getBoundingClientRect()
          return { w: b.width, h: b.height, iw: s.width, ih: s.height, bottom: b.bottom }
        }),
      }
    })
    expect(info.n, `${size.width}x${size.height}`).toBe(7)
    expect(info.overflow).not.toBe('auto')
    expect(info.overflow).not.toBe('scroll')
    expect(info.menuTop).toBeGreaterThanOrEqual(0)
    expect(info.menuBottom).toBeLessThanOrEqual(info.vh + 1)
    const span = (xs) => Math.max(...xs) - Math.min(...xs)
    expect(span(info.boxes.map(b => b.w)), 'tile width').toBeLessThanOrEqual(1.5)
    expect(span(info.boxes.map(b => b.h)), 'tile height').toBeLessThanOrEqual(1.5)
    expect(span(info.boxes.map(b => b.iw)), 'icon width').toBeLessThanOrEqual(1.5)
    expect(span(info.boxes.map(b => b.ih)), 'icon height').toBeLessThanOrEqual(1.5)
    for (const b of info.boxes) {
      expect(b.h).toBeGreaterThanOrEqual(44)
      expect(b.bottom).toBeLessThanOrEqual(info.vh + 1)
      expect(b.iw).toBeGreaterThan(30) // a picture (KT, 26 December 2026), not a small line drawing
      expect(b.iw).toBeLessThan(56)
    }
  }
  await page.setViewportSize({ width: 390, height: 664 })
  await page.getByRole('button', { name: "Grandma's note", exact: true }).tap()
  await expect(page.locator('.tpt-note')).toContainText('drag from the lower-left to walk')
  const noteBox = await page.locator('.tpt-note').boundingBox() // the whole note fits, with no part off the screen
  expect(noteBox.y).toBeGreaterThan(0); expect(noteBox.y + noteBox.height).toBeLessThanOrEqual(664)
  await page.locator('.tpt-x').tap()
  await expect(page.locator('.tpt')).toBeHidden()

  await page.locator('.tp-menubtn').tap()
  await page.getByRole('button', { name: 'Map', exact: true }).tap()
  await expect(page.locator('.mm-map')).toBeVisible()
  const close = await page.locator('.mm-btn').boundingBox()
  expect(close.width).toBeGreaterThanOrEqual(44)
  expect(close.height).toBeGreaterThanOrEqual(44)
  await page.locator('.mm-btn').tap()
  await expect(page.locator('.mm-map')).toHaveCount(0)

  await page.locator('.tp-menubtn').tap()
  await page.getByRole('button', { name: 'Planet view', exact: true }).tap()
  await expect(page.locator('.tp-stick')).toHaveCount(0)
  await page.locator('.tp-menubtn').tap()
  await page.getByRole('button', { name: 'Back to walking', exact: true }).tap()
  await expect(page.locator('.tp-stick')).toBeVisible()

  await page.evaluate(() => { window.__game.G.s.tools.bike = true; window.__tp.emit() })
  await expect(page.locator('.tp-ride')).toHaveCount(0)
  await page.locator('.tp-menubtn').tap()
  const rideBtn = page.getByRole('button', { name: 'Ride', exact: true })
  await expect(rideBtn).toBeVisible()
  for (const size of [{ width: 390, height: 664 }, { width: 844, height: 390 }, { width: 640, height: 360 }]) {
    await page.setViewportSize(size)
    await page.waitForTimeout(100)
    const fit = await page.evaluate(() => {
      const menu = document.querySelector('.tp-menu')
      const tiles = [...menu.querySelectorAll('.tp-tile')]
      const mb = menu.getBoundingClientRect()
      return { n: tiles.length, top: mb.top, bottom: mb.bottom, vh: innerHeight, h: tiles.map(t => t.getBoundingClientRect().height) }
    })
    expect(fit.n, `${size.width}x${size.height}`).toBe(8)
    expect(fit.top).toBeGreaterThanOrEqual(0)
    expect(fit.bottom).toBeLessThanOrEqual(fit.vh + 1)
    for (const h of fit.h) expect(h).toBeGreaterThanOrEqual(44)
  }
  await page.setViewportSize({ width: 390, height: 664 })
  await rideBtn.tap()
  await expect(page.locator('.tp-menu')).toHaveCount(0)
  await expect(page.locator('.tp-ride')).toHaveCount(0)
  await page.locator('.tp-menubtn').tap()
  await expect(page.getByRole('button', { name: 'Hop off', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Hop off', exact: true }).tap()
  await expect(page.locator('.tp-ride')).toHaveCount(0)
  expect(await page.evaluate(() => [...document.querySelectorAll('.key')].filter(e => getComputedStyle(e).display !== 'none').map(e => e.textContent))).toEqual([])
  // Wait until Pip has actually hopped out of the crate. While she is riding, his mesh is
  // parented to the seat but D.n stays at his last ground position. Snapping the player to
  // that stale n, then letting hopOffSpot run, places him ~0.50m aside — past the 0.42m
  // pet-chip radius — so .tp-chip never appears. __dog.n exists as soon as the module loads.
  await page.waitForFunction(() => {
    const D = window.__dog
    return !!(D && D.n && D.init && !D.onBike && !(D.hop > 0) && D.state !== 'onBike')
  }, null, { timeout: 30_000 })
  await page.evaluate(() => { const P = window.__player; P.n.copy(window.__dog.n); P.target = null; window.__snap = 1 })
  const pet = page.locator('.tp-prompt, .tp-chip').first() // Pip's prompt is the head bubble now; F sits beside it as .tp-chip
  await expect(pet).toBeVisible({ timeout: 20_000 })
  await expect(pet.locator('.key')).toHaveCount(0)
  await expect(pet).not.toHaveAccessibleName(/EPet|^E/)
  await page.evaluate(() => { const P = window.__player; P.n.copy(window.__sbLayout.plots[0].n); P.target = null; window.__snap = 1 })
  await expect(page.locator('.tp-prompt, .tp-chip').first()).toBeVisible({ timeout: 30_000 })
  const cdp = await context.newCDPSession(page)
  const hold = async () => {
    const box = await page.locator('.tp-stick').boundingBox()
    const x = box.x + box.width / 2, y = box.y + box.height * 0.62
    const point = { x, y, id: 1 }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] })
    // A bare touchStart is easy for the browser to treat as a tap. A move keeps the contact down
    // so the stick stays .on and the pads can fade in.
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y - 1, id: 1 }] })
    const on = await page.waitForFunction(() => !!document.querySelector('.tp-stick.on'), null, { timeout: 5_000 }).then(() => true).catch(() => false)
    if (!on) {
      const info = await page.evaluate(({ x, y }) => {
        const hit = document.elementFromPoint(x, y)
        const s = document.querySelector('.tp-stick')
        return { hit: hit && (hit.getAttribute('aria-label') || hit.className || hit.tagName), stickOp: getComputedStyle(s).opacity, pad: document.querySelector('.tp-pad').className }
      }, { x, y })
      throw new Error('stick did not engage ' + JSON.stringify(info))
    }
    return { x, y }
  }
  await hold()
  await page.waitForFunction(() => parseFloat(getComputedStyle(document.querySelector('.tp-clock')).opacity) < 0.35, null, { timeout: 45_000 })
  const faded = await page.evaluate(() => ({
    clock: getComputedStyle(document.querySelector('.tp-clock')).opacity,
    btns: getComputedStyle(document.querySelector('.tp-btns')).opacity,
    prompt: getComputedStyle(document.querySelector('.tp-prompt, .tp-chip')).opacity,
    pe: getComputedStyle(document.querySelector('.tp-prompt, .tp-chip')).pointerEvents,
  }))
  expect(Number(faded.clock)).toBeGreaterThan(0.2)
  expect(Number(faded.clock)).toBeLessThan(0.4)
  expect(Number(faded.btns)).toBeLessThan(0.4)
  expect(Number(faded.prompt)).toBeGreaterThan(0.9)
  expect(faded.pe).not.toBe('none')
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await page.waitForFunction(() => parseFloat(getComputedStyle(document.querySelector('.tp-clock')).opacity) > 0.95, null, { timeout: 3000 })

  const pads = new Set(['.tp-stick', '.tp-jump', '.tp-act', '.tp-view'])
  for (const size of [{ width: 390, height: 664 }, { width: 360, height: 640 }, { width: 844, height: 390 }, { width: 640, height: 360 }]) {
    await page.setViewportSize(size)
    await expect.poll(() => page.evaluate(() => ({ width: innerWidth, height: innerHeight }))).toEqual(size)
    const finger = await hold()
    // Pads fade in only while the touch is held (Jump is opacity 0 when the pad is idle).
    // The Dec 9 trace at 844×390 counted stick + Gather and missed Jump: a fixed 200 ms
    // ended before Jump's opacity crossed the 0.05 cutoff. Poll for that, still holding.
    let sample = null
    await expect.poll(async () => {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: finger.x, y: finger.y, id: 1 }] })
      const els = await rects(page)
      const pad = els.filter(e => pads.has(e.sel))
      sample = { els, pad }
      return pad.map(e => e.sel).sort().join(' ')
    }, { timeout: 45_000 }).toContain('.tp-jump')
    const pad = sample.pad, hud = sample.els.filter(e => !pads.has(e.sel))
    expect(pad.length, `${size.width}x${size.height} visible ${pad.map(e => e.sel).join(' ') || 'none'}`).toBeGreaterThanOrEqual(3)
    for (const h of hud) for (const p of pad) expect(overlap(h.b, p.b), `${size.width}x${size.height} ${h.sel} vs ${p.sel}`).toBeFalsy()
    for (const e of hud.filter(e => e.sel === '.tp-btns > .tp-btn' || e.sel === '.tp-ride' || e.sel === '.tp-chip')) expect(e.h, e.sel).toBeGreaterThanOrEqual(44)
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  }
  w.check()
})
