// Keep the lake's oar targets and the cottage's furniture poses independent.
import { test, expect } from '@playwright/test'
import { boot, watchErrors, playerN, tapWorldBubble } from './helpers.js'
import { landing, launch, forward } from '../../src/world/lakeRide.js'

test('touch: launch from the pier, use both oars and return to the same bank', async ({ page }) => {
  test.setTimeout(420_000)
  const errors = watchErrors(page)
  await boot(page, '?enter&out&nosave&t=day&weather=clear')
  await page.evaluate(([n, f]) => {
    const p = window.__player
    p.n.fromArray(n)
    p.fwd.fromArray(f)
    p.face.copy(p.fwd)
    p.target = null
    window.__camBehind()
  }, [landing.toArray(), forward.toArray()])
  const board = page.getByRole('button', { name: 'Board the rowboat', exact: true })
  await expect(board).toBeVisible()
  const bank = await playerN(page)
  await tapWorldBubble(page,'Board the rowboat')
  await page.waitForFunction(() => window.__player.rowing?.castOff === 1, null, { timeout: 120_000 })
  const start = await playerN(page)
  await page.keyboard.down('w')
  try {
    await page.waitForFunction(n => {
      const p = window.__player
      const grips = p.rowing?.grips
      return grips?.L && grips.R && grips.L !== grips.R && p.rowing.power > 0 &&
        p.n.distanceTo(p.n.clone().fromArray(n)) > .004
    }, start, { timeout: 90_000 })
  } finally {
    await page.keyboard.up('w')
  }
  await page.evaluate(n=>{const p=window.__player;p.n.fromArray(n);p.rowing.speed=0;p.target=null},launch.toArray())
  await tapWorldBubble(page,'Alight at the pier')
  await expect(board).toBeVisible()
  expect(await page.evaluate(() => !!window.__player.rowing)).toBe(false)
  const end = await playerN(page)
  bank.forEach((v, i) => expect(end[i]).toBeCloseTo(v, 5))
  errors.check()
})
