import { test, expect } from '@playwright/test'
import { boot, watchErrors } from './helpers.js'
import { GATE_POINTS } from '../../src/home/fence.js'
import { onHouse } from '../../src/world/village.js'
import { inYard } from '../../src/home/fenceWorld.js'
import { R } from '../../src/world.js'

test('Pip sleeps in his kennel, exits through the door and respects the gate', async ({ page }) => {
  test.setTimeout(420_000)
  const w = watchErrors(page)
  await boot(page, '?enter&nosave&t=day&dogyard=sleep')
  await page.waitForFunction(() => window.__dog?.init)
  await page.evaluate(() => window.__home.exit())
  await page.waitForFunction(() => !window.__home.inside && window.__dog.state === 'yardSleep')
  const bed = await page.evaluate(() => window.__dog.n.toArray())
  // Stand beyond the gate and close it before Pip can follow.
  const outside = onHouse(0, ...GATE_POINTS.out)
  await page.evaluate((position) => {
    const H = window.__home, P = H.P
    H.gateOpen = false; H.gatePassable = false
    P.n.fromArray(position)
    P.target = null; window.__snap = 1
  }, outside.toArray())
  await page.waitForFunction(() => window.__dog.yardIntent === 'stay')
  expect(await page.evaluate(() => window.__dog.n.toArray())).toEqual(bed)
  // Reopening the gate releases Pip; he must walk out of his kennel first.
  await page.evaluate(() => { window.__home.gateOpen = true })
  await page.waitForFunction(() => window.__dog.state === 'yardExit', null, { timeout: 60_000 })
  await page.waitForFunction(() => window.__dog.state === 'follow' && window.__dog.yardIntent === 'follow', null, { timeout: 90_000 })
  expect(await page.evaluate(() => window.__dog.n.toArray())).not.toEqual(bed)
  // The path through the actual gate should bring him within normal follow distance.
  await expect.poll(async () => {
    const position = outside.clone().fromArray(await page.evaluate(() => window.__dog.n.toArray()))
    return !inYard(position) && position.angleTo(outside) * R < 0.85
  }, { timeout: 120_000 }).toBe(true)
  w.check()
})
