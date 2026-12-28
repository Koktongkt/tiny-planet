import { test, expect } from '@playwright/test'
import { boot, waitFrames, watchErrors } from './helpers.js'

test('one tap walks to a coastal find, grips it and stores it once', async ({ page }) => {
  test.setTimeout(600_000)
  const errors = watchErrors(page)
  await boot(page, '?enter&nosave&t=day&out&at=harbour')
  await waitFrames(page, () => window.__game.L.spots.some(s => s.extra && s.approach), 360)
  for (const id of ['shell-harbour-1', 'plus-glass-4']) {
    const before = await page.evaluate(id => {
      const { L, G, P } = window.__game
      const sp = L.spots.find(s => s.id === id)
      // Start within the shell’s prompt area, clear of the neighbouring reed.
      P.n.copy(sp.approach).lerp(sp.stand, .65).normalize()
      // Facing exactly away used to walk her into the sea or away from the target.
      P.fwd.copy(sp.stand).projectOnPlane(P.n).normalize().negate()
      P.face.copy(P.fwd)
      P.target = null
      P.h = P.vy = P.gs = P.footSpeed = 0
      window.__snap = 1
      window.__pickupTest = sp
      return G.s.inv[sp.item] || 0
    }, id)
    await waitFrames(page, () => window.__game.G.near?.spot === window.__pickupTest, 360)
    await page.locator('.tp-pickwrap[data-item="' + (id.startsWith('shell') ? 'shell' : 'glass') + '"] button').tap()
    await waitFrames(page, () => window.__act.stow?.sp === window.__pickupTest && window.__act.stow.gripped, 360)
    await waitFrames(page, () => !window.__act.kind, 360)
    expect(await page.evaluate(() => {
      const { G } = window.__game, sp = window.__pickupTest
      return [G.s.inv[sp.item], G.s.taken[sp.id] === G.s.day, !!G.autoAct]
    })).toEqual([before + 1, true, false])
  }
  errors.check()
})
