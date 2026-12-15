import { test, expect } from '@playwright/test'
import { boot, watchErrors } from './helpers.js'

test('the cottage iris stays closed while the outdoor frame is pending', async ({ page }, testInfo) => {
  test.setTimeout(600_000)
  const errors = watchErrors(page)
  await page.setViewportSize({ width: 960, height: 540 })
  await boot(page)
  await page.evaluate(() => {
    const home = window.__home
    const proto = WebGL2RenderingContext.prototype
    const wait = proto.clientWaitSync
    proto.clientWaitSync = function (sync, ...args) {
      if (sync === home.exitFrame?.sync && !window.releaseDoor) {
        window.doorBlocked = true
        return this.TIMEOUT_EXPIRED
      }
      return wait.call(this, sync, ...args)
    }
    home.exit().then(() => { proto.clientWaitSync = wait; window.doorDone = true })
  })
  await page.waitForFunction(() => window.doorBlocked, null, { timeout: 120_000 })
  await page.waitForTimeout(900)
  expect(await page.evaluate(() => {
    const h = window.__home
    return [h.inside, h.busy, h.fade, h.cam.layers.mask, h.exitFrame?.culled, window.__groundReady]
  })).toEqual([false, true, 1, 1, true, true])
  await page.evaluate(() => { window.releaseDoor = true })
  await page.waitForFunction(() => window.doorDone, null, { timeout: 120_000 })
  expect(await page.evaluate(() => [window.__home.fade, window.__home.busy, window.__home.iris])).toEqual([0, false, null])
  await page.screenshot({ path: testInfo.outputPath('outside.png') })
  errors.check()
})
