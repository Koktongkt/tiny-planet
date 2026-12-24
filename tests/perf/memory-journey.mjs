// Run in the mobile memory test's fresh, disposable save after reaching the
// harbour. Shorten travel by placing the player and shifting the schedule.
// The real controllers, visibility gates and renderer still own each frame.
import assert from 'node:assert/strict'
import { SUMMER_ONLY } from '../../src/systems/seasonMode.js'

const timeout = 120_000
const wait = (page, test, arg) => page.waitForFunction(test, arg, { timeout })
async function frames(page, count = 2) {
  const start = await page.evaluate(() => window.__pace.renders)
  await wait(page, end => window.__pace.renders >= end, start + count)
}

async function camera(page, checkpoint) {
  const before = await page.evaluate(() => {
    window.__snap = true
    window.__cam.yaw += Math.PI / 2
    return window.__camera.position.toArray()
  })
  await frames(page)
  assert.ok(await page.evaluate(a => {
    const p = window.__camera.position
    return window.__cam.yaw === 0 && p.distanceTo(p.clone().fromArray(a)) > .1
  }, before), 'The follow camera failed to turn')
  await checkpoint('camera-turn')

  await page.evaluate(() => window.__setView('orbit'))
  await wait(page, () => window.__camera.position.distanceTo(window.__player.wPos) > 12)
  await frames(page)
  const regions = await page.evaluate(() => window.__residencySnapshot().regions)
  assert.ok(Object.keys(regions).length && Object.values(regions).every(b => b === 'active'),
    'Overview must protect every region')
  await checkpoint('orbit')
  await page.evaluate(() => { window.__setView('follow'); window.__camBehind() })
  await wait(page, () => window.__camera.position.distanceTo(window.__player.wPos) < 6)
  // Include a full four-frame horizon cull after restoring close geometry.
  await frames(page, 4)
  await checkpoint('follow')
}

async function cycle(page, checkpoint) {
  await page.evaluate(() => {
    const h = window.__home, p = window.__player
    p.n.copy(h.outN)
    p.fwd.copy(h.outN).sub(h.homeN).projectOnPlane(p.n).normalize()
    p.target = null
    window.__camBehind()
    window.__game.G.s.tools.bike = true
    if (!window.__bike.toggle().mounted) throw Error('Cannot mount the bike')
  })
  // A missing GLB can produce a placeholder. Require the actual pose, seats
  // and ink, then exercise the touch movement path.
  await wait(page, () => window.__bike.shown() && window.__bikeArt?.frames > 0)
  const start = await page.evaluate(() => {
    const b = window.__bikeArt.bike
    if (!b?.empties.seat || !b.empties.pet_seat || !b.root.getObjectByName('bike_ink')?.isSkinnedMesh)
      throw Error('Incomplete bike')
    Object.assign(window.__pad, { active: true, x: 0, y: 1, mag: 1 })
    return window.__player.n.toArray()
  })
  try {
    await wait(page, a => {
      const p = window.__player
      return window.__bike.shown() && p.move > .1 && p.n.distanceTo(p.n.clone().fromArray(a)) > .001
    }, start)
  } finally {
    await page.evaluate(() => Object.assign(window.__pad, { active: false, x: 0, y: 0, mag: 0 }))
  }
  await checkpoint('bike')
  assert.equal(await page.evaluate(() => window.__bike.toggle().mounted), false)
  await wait(page, () => !window.__bike.shown() && window.__player.move < .05)
}

async function train(page, checkpoint) {
  // The live service owns the clock and names its legs by stop index. Ride
  // from the square to the forest, past the lake and harbour stops.
  const trip = await page.evaluate(() => {
    const { service, stations, SCH, platformN } = window.__sc, p = window.__player
    const stop = id => stations.findIndex(s => s.id === id)
    const trip = { from: stop('village'), to: stop('forest'), rides: window.__game.G.s.train.rides }
    trip.last = (trip.to - 1 + stations.length) % stations.length
    if (trip.from < 0 || trip.to < 0) throw Error('Missing a stop on the train timetable')
    p.n.copy(platformN('village'))
    p.target = null
    service.time = SCH.legs[trip.from].start + .7
    return trip
  })
  await wait(page, from => {
    const j = window.__sc.service
    return j.at('village') && j.stop === from && j.canBoard
  }, trip.from)
  await page.evaluate(to => {
    const sc = window.__sc, j = sc.service
    if (!j.open('village')) throw Error('Failed to open the timetable at the village platform')
    if (!j.select(to)) throw Error('Failed to choose the forest')
    if (!sc.board('village')) throw Error('Failed to board at the village platform')
  }, trip.to)
  await wait(page, () => window.__sc.service.mode === 'riding')
  await page.evaluate(last => {
    const { service, SCH } = window.__sc, leg = SCH.legs[last]
    service.time = leg.start + SCH.dwell + leg.run / 2
  }, trip.last)
  await wait(page, last => window.__scRide.riding && window.__scRide.to === 'forest' &&
    window.__sc.service.leg === last && window.__game.G.ui.lock === 'ride' &&
    window.__scRide.progress > .4 && window.__scRide.progress < .9, trip.last)
  await checkpoint('train')
  // Arrive shortly before the doors close, when the service lets her off.
  await page.evaluate(to => {
    const { service, SCH } = window.__sc
    service.time = SCH.legs[to].start + SCH.dwell - 1.46
  }, trip.to)
  await wait(page, () => !window.__scRide.riding && !window.__game.G.ui.lock)
  assert.ok(await page.evaluate(({ rides, to }) => window.__game.G.s.train.rides === rides + 1 &&
    window.__sc.service.station === to &&
    window.__player.n.distanceTo(window.__sc.platformN('forest')) < .01, trip), 'Failed to alight at Camphor Forest')
  await checkpoint('alight')
  // Put the train back on the scene clock.
  await page.evaluate(() => { window.__sc.service.time = window.__sc.t() })
}

async function weather(page, checkpoint) {
  const phases = await page.evaluate(() => {
    const w = window.__sc.W, day = w.rainDayOfBlock(0), [start, end] = w.rainWindow(day)
    return {
      rain: (day + (start + end) / 48) * w.TAU - Math.PI / 2,
      season: 2 * w.SEASON_DAYS * w.TAU, // noon across the summer/autumn boundary
    }
  })
  for (const name of ['rain', 'night', 'season', 'day']) {
    await page.evaluate(phase => window.__setPhase(phase), phases[name] ?? name)
    await wait(page, name => {
      const t = window.__T
      if (t.phase !== window.__rot.a) return false
      if (name === 'rain') return t.kind === 'rain' && t.rain > .95
      if (name === 'night') return t.night > .95 && t.kind === 'clear'
      return t.day > .95 && (name !== 'day' || t.kind === 'clear')
    }, name)
    await frames(page)
    const state = await page.evaluate(() => {
      const t = window.__T
      const state = { season: t.season, weights: t.seasonW, rain: false, night: null }
      window.__scene.traverseVisible(o => {
        const u = o.material?.uniforms
        if (u?.uRain && u.uSnowW && o.geometry.instanceCount > 0) state.rain = true
        if (o.isPoints && u?.uSeason && u.uNight) state.night = u.uNight.value
      })
      return state
    })
    if (name === 'rain') assert.ok(state.rain, 'Rain never produced visible streaks')
    if (name === 'night' || name === 'day') assert.equal(state.night, Number(name === 'night'))
    if (name === 'season') {
      // Respect the game's summer-only switch. Never turn on dormant art
      // during the production run just to force a different season.
      assert.equal(state.season, SUMMER_ONLY ? 'summer' : 'autumn')
      assert.deepEqual(state.weights, SUMMER_ONLY ? [0, 1, 0, 0] : [0, 0, 1, 0])
    }
    await checkpoint(name)
  }
}

async function suspend(page, checkpoint) {
  // Headless Playwright keeps even a background page visible. Simulate only
  // the Visibility API, and check that the actual game pauses and trims.
  const paused = await page.evaluate(async () => {
    const pace = window.__pace, renders = pace.renders, skips = pace.skips
    const trims = window.__residencySnapshot().trims
    try {
      Object.defineProperties(document, {
        hidden: { value: true, configurable: true },
        visibilityState: { value: 'hidden', configurable: true },
      })
      document.dispatchEvent(new Event('visibilitychange'))
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
      return pace.renders === renders && pace.skips > skips && window.__residencySnapshot().trims > trims
    } finally {
      delete document.hidden
      delete document.visibilityState
      document.dispatchEvent(new Event('visibilitychange'))
    }
  })
  assert.ok(paused, 'Backgrounding did not pause rendering and trim caches')
  await frames(page)
  assert.ok(await page.evaluate(() => !document.hidden && !window.__home.inside && !window.__game.G.ui.lock &&
    !window.__bike.shown() && !window.__scRide.riding && window.__camera.layers.mask === 1 &&
    window.__calls > 0 && window.__tris > 0), 'Did not recover control of the outdoor scene')
  await checkpoint('resume')
}

export async function journey(page, checkpoint) {
  await camera(page, checkpoint)
  await cycle(page, checkpoint)
  await train(page, checkpoint)
  await weather(page, checkpoint)
  await page.evaluate(() => { window.__snap = false })
  await suspend(page, checkpoint)
}
