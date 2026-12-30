import { test, expect } from '@playwright/test'
import { rainDayOfBlock, rainWindow } from '../../src/systems/weather.js'

const worldEntry = /\/(?:assets\/index-[\w-]+\.js|src\/main\.jsx)$/

// Leave the driver pending. Playwright's visibility check alone also passes
// when the old opaque black cover hides the entire title.
test('the rainy title shows real progress before the cottage and keeps the sky on fallback', async ({ page }) => {
  const day = rainDayOfBlock(0)
  const [start, end] = rainWindow(day)
  const phase = (day + (start + end) / 48) * 2 * Math.PI - Math.PI / 2
  await page.route(worldEntry, r => r.fulfill({ contentType: 'text/javascript', body: '' }))
  await page.route('**/garden.html*', r => r.fulfill({ contentType: 'text/html', body: '<main></main>' }))
  await page.goto('?nosave&phase=' + phase)
  await expect(page.locator('#garden')).toHaveAttribute('src', './garden.html?nosave')
  await expect(page.locator('#garden')).toHaveCSS('background-color', 'rgb(0, 0, 0)')
  await expect(page.locator('meta[name="apple-mobile-web-app-status-bar-style"]')).toHaveAttribute('content', 'black')
  const loader = page.locator('#ld')
  const cloud = page.locator('#sky div').first()
  const rain = page.locator('#title-rain canvas')
  await expect(loader).toHaveAttribute('data-light', 'Light rain')
  await expect(page.locator('#tt h1')).toBeVisible()
  await expect(page.getByRole('progressbar')).toBeVisible()
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0')
  await expect(page.locator('#status')).toHaveText('Waking the cottage')
  await expect(page.locator('#percent')).toHaveText('0%')
  await expect(cloud).toHaveCSS('animation-play-state', 'paused')
  await expect(page.locator('#fill svg')).toHaveCSS('animation-play-state', 'paused')
  await expect(rain).toHaveCount(1)
  await expect(rain).toHaveCSS('animation-play-state', 'paused')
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
  const sky = await loader.evaluate(el => getComputedStyle(el).backgroundImage)
  expect(sky).toContain('linear-gradient(')
  expect(await loader.evaluate(el => getComputedStyle(el, '::before').backgroundImage)).toBe(sky)
  expect(await page.evaluate(() => performance.getEntriesByName('tp:world-start'))).toHaveLength(0)
  for (const percent of [1, 2]) {
    await page.evaluate(n => window.__loader.stage('garden', n / 3), percent)
    await expect(page.locator('#percent')).toHaveText(percent + '%')
    await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', String(percent))
  }
  await expect(page.locator('#go')).toBeDisabled()
  await page.evaluate(() => window.__loader.fallback())
  await expect(page.locator('#ld.fallback')).toBeVisible()
  await expect(page.locator('#garden')).toHaveCount(0)
  await expect(loader).toHaveCSS('background-image', sky)
  await expect(cloud).toHaveCSS('animation-play-state', 'running')
  await expect(rain).toHaveCSS('animation-play-state', 'running')
  await expect(page.locator('#go')).toBeDisabled()
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(rain).toHaveCSS('animation-name', 'none')
  await page.evaluate(() => window.__loader.stage('ready', 1))
  await expect(page.locator('#go')).toBeEnabled()
  await page.locator('#go').click()
  await expect(page.locator('#ld')).toHaveCount(0)
})

test('a silent garden is released after eight seconds and a late renderer cannot take over', async ({ page }) => {
  await page.clock.install()
  await page.route(worldEntry, r => r.fulfill({
    contentType: 'text/javascript', body: 'window.worldStarted = true'
  }))
  await page.route('**/garden.html*', r => r.fulfill({ contentType: 'text/html', body: '<main></main>' }))
  await page.goto('?nosave&t=day')
  await expect(page.locator('#garden')).toHaveAttribute('src', './garden.html?nosave')
  expect(await page.evaluate(() => window.worldStarted)).toBeUndefined()
  // Advance the watchdog without spending real time waiting for network failure.
  await page.clock.fastForward(8001)
  // Check synchronously so Playwright's retry window cannot mask a longer delay.
  expect(await page.locator('#ld.fallback').isVisible()).toBe(true)
  expect(await page.locator('#garden').count()).toBe(0)
  await page.waitForFunction(() => window.worldStarted)
  const late = await page.evaluate(() => {
    const events = []
    window.__loader.connect({ start() { events.push('start') }, dispose() { events.push('dispose') } })
    return { events, interactive: window.__loader.interactive }
  })
  expect(late).toEqual({ events: ['dispose'], interactive: false })
  await expect(page.getByRole('progressbar')).toBeVisible()
  await expect(page.locator('#go')).toBeDisabled()
  await page.evaluate(() => window.__loader.stage('ready', 1))
  await expect(page.locator('#go')).toBeEnabled()
})

for (const renderer of ['worker', 'local']) {
  test('garden before game evaluation with ' + renderer + ' renderer', async ({ page }) => {
    if (renderer === 'local') await page.addInitScript(() => {
      HTMLCanvasElement.prototype.transferControlToOffscreen = undefined
      if (window === parent) return
      // Simulate an overloaded renderer, including on hardware-accelerated runners.
      const raf = window.requestAnimationFrame.bind(window)
      window.requestAnimationFrame = callback => setTimeout(() => raf(callback), 150)
      // Each painted 3D frame copies the scene into the watercolour pass.
      // A CSS float or a tap setting data-reaction alone is insufficient.
      const gl = WebGL2RenderingContext.prototype
      const copy = gl.copyTexSubImage2D
      window.gardenDraws = 0
      gl.copyTexSubImage2D = function (...args) {
        copy.apply(this, args)
        window.gardenDraws++
      }
    })
    await page.setViewportSize({ width: 900, height: 540 })
    await page.route(worldEntry, route => route.fulfill({
      contentType: 'text/javascript', body: 'window.liveAtGameStart = document.querySelector("#ld").classList.contains("live")'
    }))
    await page.goto('?nosave&t=day')
    await page.waitForFunction(() => window.liveAtGameStart !== undefined)
    expect(await page.evaluate(() => window.liveAtGameStart)).toBe(true)
    const order = ['tp:title-visible', 'tp:garden-driver', 'tp:garden-worker',
      'tp:garden-importing', 'tp:garden-building', 'tp:garden-interactive', 'tp:world-start']
    expect(await page.evaluate(names => performance.getEntriesByType('mark')
      .map(mark => mark.name).filter(name => names.includes(name)), order)).toEqual(order)
    await expect(page.locator('#sky div').first()).toHaveCSS('animation-play-state', 'running')
    await expect(page.locator('#garden')).toHaveCSS('transition-duration', '0s')
    expect(await page.locator('#ld').evaluate(el => getComputedStyle(el,'::before').content)).toBe('none')
    await expect(page.locator('#garden')).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
    await expect(page.frameLocator('#garden').locator('html')).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
    const canvas = page.frameLocator('#garden').locator('canvas[data-renderer]')
    await expect(canvas).toHaveAttribute('data-renderer', renderer)
    const paper = page.locator('#paper')
    await expect(paper).toHaveCSS('opacity', '0.038')
    await expect(paper).toHaveCSS('background-image', /data:image\/png/)
    expect(await paper.evaluate(async el => {
      const tile = new Image()
      tile.src = getComputedStyle(el).backgroundImage.slice(5, -2)
      await tile.decode()
      return [tile.naturalWidth, tile.naturalHeight]
    })).toEqual([120, 120])
    await expect(page.locator('#go')).toBeDisabled()
    let beforeReaction
    const draws = () => canvas.evaluate(() => window.gardenDraws)
    if (renderer === 'local') {
      await expect(page.locator('#garden')).toHaveCSS('animation-name', 'titleFloat')
      const before = await draws()
      expect(before).toBeGreaterThan(0)
      // Hold world startup and keep the slow callbacks. No input, resize,
      // readiness event or additional renderer should be needed to repaint.
      await expect.poll(draws).toBeGreaterThan(before)
      await expect(page.locator('#go')).toBeDisabled()
      // Even if the GPU keeps reporting a pending idle frame, the wave
      // should animate beyond its first pose.
      beforeReaction = await canvas.evaluate(() => {
        WebGL2RenderingContext.prototype.clientWaitSync = function () { return this.TIMEOUT_EXPIRED }
        return window.gardenDraws
      })
    }
    await page.mouse.move(616, 242)
    await expect(canvas).toHaveAttribute('data-reaction', 'wave')
    if (renderer === 'local') await expect.poll(draws).toBeGreaterThan(beforeReaction + 1)
  })
}

test('progress moves through real milestones with a matching label and accessible value', async ({ page }) => {
  await page.route(worldEntry, r => r.fulfill({ contentType: 'text/javascript', body: '' }))
  await page.route('**/garden.html*', r => r.fulfill({ contentType: 'text/html', body: '<main></main>' }))
  await page.goto('?nosave&t=day')
  const result = await page.evaluate(async () => {
    const loader = window.__loader
    const fill = document.querySelector('#fill'), bar = document.querySelector('.track')
    const label = document.querySelector('#percent')
    loader.stage('world', .5)
    const samples = []
    do {
      await new Promise(requestAnimationFrame)
      const width = parseFloat(fill.style.width) || 0
      if (Math.round(width) + '%' !== label.textContent || +bar.ariaValueNow !== Math.round(width)) throw Error('meter mismatch')
      if (width < (samples.at(-1) || 0) || width > 15.5) throw Error('outside completed range')
      samples.push(width)
    } while (samples.at(-1) < 15.5)
    return new Set(samples).size
  })
  expect(result).toBeGreaterThan(10)
  await page.evaluate(() => {
    const loader = window.__loader
    for (const name of ['garden', 'js', 'fonts', 'world', 'bake', 'shaders', 'frame', 'shore']) loader.stage(name, 1)
    loader.remaining(['shore', 'dog'], 0)
  })
  await expect(page.locator('#percent')).toHaveText('86%')
  await page.evaluate(() => window.__loader.stage('dog', 1))
  await expect(page.locator('#percent')).toHaveText('99%')
  await expect(page.locator('#go')).toBeDisabled()
  await page.evaluate(() => window.__loader.stage('ready', 1))
  await expect(page.locator('#percent')).toHaveText('100%')
  await expect(page.locator('#go')).toBeEnabled()
})
