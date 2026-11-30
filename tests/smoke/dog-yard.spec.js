import { test, expect } from '@playwright/test'
import { boot, watchErrors } from './helpers.js'

test('Pip sleeps in his kennel, exits through the door and respects the gate', async ({ page }) => {
  const w = watchErrors(page)
  await boot(page, '?enter&nosave&t=day&dogyard=sleep')
  await page.waitForFunction(() => window.__dog?.init)
  await page.evaluate(() => window.__home.exit())
  await page.waitForFunction(() => !window.__home.inside && window.__dog.state === 'yardSleep')
  const bed = await page.evaluate(() => window.__dog.n.toArray())
  // Stand beyond the gate and close it before Pip can follow.
  await page.evaluate(() => {
    const H = window.__home, P = H.P
    H.gateOpen = false; H.gatePassable = false
    P.n.copy(H.outN).addScaledVector(P.fwd, 1.55 / 10.4).normalize()
    P.target = null; window.__snap = 1
  })
  await page.waitForFunction(() => window.__dog.yardIntent === 'stay')
  expect(await page.evaluate(() => window.__dog.n.toArray())).toEqual(bed)
  // Reopening the gate releases Pip; he must walk out of his kennel first.
  await page.evaluate(() => { window.__home.gateOpen = true })
  await page.waitForFunction(() => window.__dog.state === 'yardExit', null, { timeout: 60_000 })
  await page.waitForFunction(() => window.__dog.state === 'follow' && window.__dog.yardIntent === 'follow', null, { timeout: 90_000 })
  expect(await page.evaluate(() => window.__dog.n.toArray())).not.toEqual(bed)
  // The path through the actual gate should bring him within normal follow distance.
  await page.waitForFunction(() => window.__dog.n.angleTo(window.__player.n) * 10.4 < 0.85, null, { timeout: 90_000 })
  w.check()
})
