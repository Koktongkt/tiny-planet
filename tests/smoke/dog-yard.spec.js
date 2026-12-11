import { test, expect } from '@playwright/test'
import { boot, watchErrors, waitFrames } from './helpers.js'
import { GATE_POINTS } from '../../src/home/fence.js'
import { onHouse } from '../../src/world/village.js'
import { inYard } from '../../src/home/fenceWorld.js'
import { R } from '../../src/world.js'

test('Pip sleeps in his kennel, exits through the door and respects the gate', async ({ page }) => {
  // Boot can use the 200 s ceiling. Leaving the kennel and walking out the gate is a few seconds
  // of game time, which at ~0.2 fps is several minutes of wall clock.
  test.setTimeout(1_200_000)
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
  // The gate leaf and the kennel walk advance in clamped 0.05 s frames. 30 frames covers the
  // open (about 3), 60 covers the ~1 s walk from the cushion to the porch.
  await waitFrames(page, () => window.__dog.state === 'yardExit', 30)
  await waitFrames(page, () => window.__dog.state === 'follow' && window.__dog.yardIntent === 'follow', 60)
  expect(await page.evaluate(() => window.__dog.n.toArray())).not.toEqual(bed)
  // The path through the actual gate should bring him within normal follow distance (~2 s of game time).
  await waitFrames(page, async () => {
    const position = outside.clone().fromArray(await page.evaluate(() => window.__dog.n.toArray()))
    return !inYard(position) && position.angleTo(outside) * R < 0.85
  }, 100)
  w.check()
})
