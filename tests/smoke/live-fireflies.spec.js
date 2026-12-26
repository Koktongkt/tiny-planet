// A firefly is caught out of the night air, from the swarm that draws it, and let go again from the satchel.
import { test, expect } from '@playwright/test'
import { watchErrors, boot, waitFrames } from './helpers.js'

test('catches a live firefly and releases it', async ({ page }) => {
  test.setTimeout(1_200_000)
  const w = watchErrors(page); await boot(page, '?enter&nosave&t=night&out&at=meadow')
  await page.waitForFunction(() => window.__game.G.releaseFly, null, { timeout: 90_000, polling: 250 })
  // No fixed firefly spots are left on the ground.
  expect(await page.evaluate(() => window.__game.L.spots.filter(s => s.item === 'firefly').length)).toBe(0)
  await page.waitForFunction(() => {
    if (window.__game.G.near?.id === 'firefly-live') return true
    // Stand under the next one that is out, near the ground and clear of anything to pick.
    const P = window.__player, n = window.__liveFly?.(P.n)
    if (n) { P.n.copy(n); P.target = null; window.__snap = 1 }
    return false
  }, null, { timeout: 150_000, polling: 1500 })
  await page.evaluate(() => window.__game.G.near.act())
  // Her catch runs on game time, which a slow page hands out at most .05 s a frame.
  await waitFrames(page, () => window.__game.G.s.inv.firefly === 1, 360, 600_000)
  const s = await page.evaluate(() => ({ taken: Object.keys(window.__game.G.s.taken).filter(k => k.startsWith('firefly-')), plan: window.__game.G.s.unlocked['plan:lantern'] }))
  expect(s.taken).toHaveLength(1); expect(s.plan).toBe(true)
  await page.keyboard.press('b'); await page.locator('.pp .pk-item[data-id=firefly]').click()
  await page.getByRole('button', { name: 'Release' }).click()
  await expect(page.locator('.pp .pk-item[data-id=firefly]')).toHaveCount(0)
  expect(await page.evaluate(() => window.__game.G.s.inv.firefly || 0)).toBe(0)
  w.check()
})
