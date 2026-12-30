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

test('mobile shows the rainy title and meter while the garden request is stalled', async ({ page }) => {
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
    await expect(page.locator('#garden')).toHaveAttribute('src', './garden.html?nosave')
    await expect(page.locator('#ld')).toHaveAttribute('data-light', 'Light rain')
    await expect(page.locator('#go')).toBeDisabled()
    await expect(page.locator('#percent')).toHaveText('0%')
    expect(await page.evaluate(() => performance.getEntriesByName('tp:title-visible'))).toHaveLength(1)
    for (const height of [844, 730]) {
      await page.setViewportSize({ width: 390, height })
      await expect(page.locator('#poster, #early')).toHaveCount(0)
      await expect(page.locator('#tt h1')).toBeInViewport()
      await expect(page.getByRole('progressbar')).toBeInViewport()
      const cover = await page.locator('#ld').evaluate(el => {
        const style = getComputedStyle(el, '::before')
        const sky = getComputedStyle(el).backgroundImage
        return {
          painted: sky.startsWith('linear-gradient(') && style.backgroundImage === sky,
          size: [style.width, style.height],
          layers: [style.zIndex, ...['#sky', '#tx'].map(id => getComputedStyle(el.querySelector(id)).zIndex)],
          hitsGarden: document.elementFromPoint(innerWidth / 2, innerHeight * .36) === el.querySelector('iframe')
        }
      })
      expect(cover).toEqual({
        painted: true, size: ['390px', height + 'px'], layers: ['1', '2', '3'], hitsGarden: false
      })
    }
    expect(await page.evaluate(() => performance.getEntriesByName('tp:world-start'))).toHaveLength(0)
  } finally { release() }
  await expect(page.locator('#ld.live')).toBeVisible()
  expect(await page.evaluate(() => window.__loader.interactive)).toBe(true)
  await expect(page.locator('#garden')).toHaveCSS('opacity', '1')
  await expect(page.locator('#garden')).toHaveCSS('transition-duration', '0s')
  await expect(page.locator('#title-rain canvas')).toHaveCSS('animation-name', 'none')
  await expect(page.locator('#go')).toBeDisabled()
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

test('an installed title recovers from a worker failure after the first frame', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'standalone', { value: true })
    if (window === parent) return
    const Original = window.Worker
    window.Worker = class extends Original {
      constructor(...args) {
        super(...args)
        window.failGarden = () => this.dispatchEvent(new ErrorEvent('error', { message: 'lost title worker' }))
      }
    }
  })
  await page.route(/\/(?:assets\/index-[\w-]+\.js|src\/main\.jsx)$/, r => r.fulfill({
    contentType: 'text/javascript', body: 'window.__loader.stage("js", 1)'
  }))
  await page.goto('?nosave&t=day')
  await expect(page.locator('#ld.live')).toBeVisible()
  await expect(page.locator('#percent')).toHaveText('20%')
  const garden = page.frameLocator('#garden')
  const worker = garden.locator('canvas[data-renderer=worker]')
  await worker.evaluate(() => {
    for (const name of ['pagehide', 'pageshow']) dispatchEvent(new PageTransitionEvent(name, { persisted: true }))
  })
  await page.touchscreen.tap(179, 230)
  await expect(worker).toHaveAttribute('data-reaction', 'wave')
  await worker.evaluate(() => window.failGarden())
  const local = garden.locator('canvas[data-renderer=local]')
  await page.waitForFunction(() => performance.getEntriesByName('tp:garden-restored').length === 1)
  await expect(garden.locator('canvas')).toHaveCount(1)
  expect(await local.evaluate(c => c.getContext('webgl2').getContextAttributes().preserveDrawingBuffer)).toBe(true)
  await expect(page.locator('#percent')).toHaveText('20%')
  await expect(page.locator('#go')).toBeDisabled()
  await page.touchscreen.tap(179, 230)
  await expect(local).toHaveAttribute('data-reaction', 'wave')
  expect(await page.evaluate(() => performance.getEntriesByName('tp:world-start').length)).toBe(1)
  await page.evaluate(() => window.__loader.stage('ready', 1))
  await page.locator('#go').tap()
  await expect(page.locator('#garden')).toHaveCount(0)
})

for (const installed of [false, true]) {
  test('the island keeps moving and accepts taps during world loading in ' + (installed ? 'Home Screen mode' : 'the phone browser'), async ({ page }) => {
    if (installed) await page.addInitScript(() => Object.defineProperty(navigator, 'standalone', { value: true }))
    await page.route(/\/(?:assets\/index-[\w-]+\.js|src\/main\.jsx)$/, route => route.fulfill({
      contentType: 'text/javascript', body: 'window.__loader.stage("js", 1)'
    }))
    await page.goto('?nosave&t=day')
    await expect(page.locator('#percent')).toHaveText('20%')
    const island = page.locator('#garden')
    const canvas = page.frameLocator('#garden').locator('canvas[data-renderer]')
    await expect(island).toHaveCSS('animation-name', 'titleFloat')
    await expect(island).toHaveCSS('animation-play-state', 'running')
    await island.evaluate(el => { window.floatAnimation = el.getAnimations().find(a => a.animationName === 'titleFloat') })
    await page.touchscreen.tap(179, 230)
    await expect(canvas).toHaveAttribute('data-reaction', 'wave')
    await page.evaluate(() => window.__loader.stage('world', .5))
    await expect(page.locator('#percent')).toHaveText('36%')
    await expect(page.locator('#go')).toBeDisabled()
    await page.touchscreen.tap(203, 260)
    await expect(canvas).toHaveAttribute('data-reaction', 'dream')
    expect(await island.evaluate(el => el.getAnimations().includes(window.floatAnimation) &&
      window.floatAnimation.currentTime > 0 && window.floatAnimation.playState === 'running')).toBe(true)
  })
}
