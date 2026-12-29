// The Village Pet Bike loads lazily: nothing of it (bike chunk, GLTFLoader chunk, GLB) is fetched until she rides,
// then it mounts as Studio's GLB (2 draw calls: toon body + skinned ink hull) and she takes the ride pose.
import { test, expect } from '@playwright/test'
import { watchErrors, boot, waitFrames } from './helpers.js'

const bikeFiles = (page) => page.evaluate(() => performance.getEntriesByType('resource').map(e => e.name.split('/').pop()).filter(n => /^(mesh|vendor-gltf)-[\w-]+\.js$|^bicycle-[\w-]+\.glb$/.test(n)))

test('bike: lazy GLB, mounts on R, ride pose, hop off', async ({ page }) => {
  // Boot can use the 300 s ceiling. The hop is 0.42 s of game time, many wall-clock seconds at ~0.2 fps.
  test.setTimeout(720_000)
  const w = watchErrors(page)
  // The browser remembers only the first 250 files by default, and the game is about that many before the bike's last one.
  await page.addInitScript(() => performance.setResourceTimingBufferSize(2000))
  await boot(page, '?enter&nosave&t=day&out&at=village&give=bike')
  // Let Pip finish loading before timing his response to the bike.
  await page.waitForFunction(() => !!window.__bike && !!window.__dog?.obj, null, { timeout: 120_000, polling: 250 })
  expect(await bikeFiles(page)).toEqual([])
  await page.keyboard.press('r')
  await page.waitForFunction(() => window.__bike.shown() && window.__bikeArt?.bike && window.__bikeArt.frames > 0, null, { timeout: 90_000, polling: 250 })
  const files = await bikeFiles(page)
  expect(files.some(n => n.endsWith('.glb'))).toBe(true)
  expect(files.some(n => n.startsWith('vendor-gltf-'))).toBe(true)
  const b = await page.evaluate(() => { const k = window.__bikeArt.bike; let ink = 0; window.__scene.traverse(o => { if (o.name === 'bike_ink' && o.isSkinnedMesh) ink++ }); return { calls: k.calls, ink, seat: !!k.empties.seat, pet: !!k.empties.pet_seat } })
  expect(b).toEqual({ calls: 2, ink: 1, seat: true, pet: true })
  // the dog sits on the crate floor (pet_seat), not trotting alongside. 360 frames = 18 s of game time, to allow for his loading;
  // he is placed on the seat on the next dog frame once the GLB empty exists.
  await waitFrames(page, () => {
    const d = window.__dog, seat = window.__bikeArt?.bike?.empties?.pet_seat
    if (!d?.onBike || d.state !== 'onBike' || !d.obj || !seat || d.speed !== 0) return false
    d.obj.updateWorldMatrix(true, false); seat.updateWorldMatrix(true, false)
    const e = d.obj.matrixWorld.elements, s = seat.matrixWorld.elements
    return Math.hypot(e[12] - s[12], e[13] - s[13], e[14] - s[14]) < 0.05
  }, 360)
  await page.keyboard.press('r')
  // she is standing still, so he sits beside her once the hop finishes (that is the normal follow brain).
  // The hop is 0.42 s (HOP_S), 9 frames at the 0.05 s clamp; 40 frames leaves room for him to land.
  await waitFrames(page, () => {
    const d = window.__dog, seat = window.__bikeArt?.bike?.empties?.pet_seat
    if (!d?.obj || !seat || window.__bike.shown() || d.onBike || d.hop > 0) return false
    if (d.state === 'onBike' || d.state === 'hopOff') return false
    d.obj.updateWorldMatrix(true, false); seat.updateWorldMatrix(true, false)
    const player = window.__home.playerObj; player.updateWorldMatrix(true, false)
    const e = d.obj.matrixWorld.elements, p = player.matrixWorld.elements, s = seat.matrixWorld.elements
    const nearHer = Math.hypot(e[12] - p[12], e[13] - p[13], e[14] - p[14])
    const offSeat = Math.hypot(e[12] - s[12], e[13] - s[13], e[14] - s[14])
    return nearHer < 0.85 && offSeat > 0.05
  }, 40)
  w.check()
})
