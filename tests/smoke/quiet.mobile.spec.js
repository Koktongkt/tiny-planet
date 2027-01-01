import { test, expect } from '@playwright/test'
import { boot, tapWorldBubble, waitFrames, watchErrors } from './helpers.js'

test('the well explains a missing can in place and leaves the quest tappable', async ({ page }) => {
  test.setTimeout(600_000)
  const errors = watchErrors(page)
  // The village start faces the well. At night the villagers are off their chat marks.
  await boot(page, '?enter&nosave&t=night&out&at=village')
  await waitFrames(page, () => window.__sbReady && window.__game.G.near?.id === 'well-lower', 360)
  await page.evaluate(() => {
    const { G, acceptErrand } = window.__sb
    delete G.s.tools.can
    acceptErrand(G.s.errands.list[0].id)
  })
  const guide = page.locator('.g-quest.is-errand .qg-main')
  await expect(guide).toBeVisible()
  // Taking an errand leaves the phone guide folded until she taps it.
  await expect(guide).toHaveAttribute('aria-expanded', 'false')

  await tapWorldBubble(page, 'Lower the bucket')
  const hint = page.locator('.tp-prompt').filter({ hasText: 'Need a watering can' })
  await expect(hint).toBeVisible()
  expect(await page.locator('.tp-toast').count()).toBe(0)
  await guide.tap()
  await expect(guide).toHaveAttribute('aria-expanded', 'true')

  await page.evaluate(() => {
    const { P, L } = window.__game
    P.n.copy(L.yard)
    P.target = null
    window.__snap = 1
  })
  await waitFrames(page, () => window.__game.G.near?.id !== 'well-lower', 360)
  await expect(hint).toHaveCount(0)
  errors.check()
})
