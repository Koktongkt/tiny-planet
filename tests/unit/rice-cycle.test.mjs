import test from 'node:test'
import assert from 'node:assert/strict'
import { STAGES, farmClock, stageOf, paddiesByStage, plantState, yardState, noteWork, noteThresh, noteBale, cartBales, liveFor, LIVE, SEGMENTS, PERIOD_U, BALES } from '../../src/world/riceCycle.js'
import { periodAt } from '../../src/talk/state.js'

const TAU = Math.PI * 2
const phaseAt = (day, hour) => -Math.PI / 2 + day * TAU + (hour - 6) / 24 * TAU

test('the farm day turns over at 04:00 and the period marks match periodAt', () => {
  assert.equal(farmClock(phaseAt(3, 4.01)).day, 3)
  assert.equal(farmClock(phaseAt(3, 3.99)).day, 2)
  assert.ok(Math.abs(farmClock(phaseAt(5, 16)).u - .5) < 1e-9)
  for (const [per, u] of Object.entries(PERIOD_U)) {
    const a = -Math.PI / 2 - 2 / 24 * TAU + 7 * TAU + u * TAU
    assert.equal(periodAt(a + .01), per, per)
  }
})

test('every stage is out on every day, and each paddy steps plant -> grow -> ripe -> harvest -> plant', () => {
  for (let d = 0; d < 12; d++) {
    assert.deepEqual(Object.keys(paddiesByStage(d)).sort(), [...STAGES].sort())
    for (let k = 0; k < 4; k++) assert.equal(STAGES.indexOf(stageOf(k, d + 1)), (STAGES.indexOf(stageOf(k, d)) + 1) % 4)
  }
})

test('a paddy is stubble, then bare, then seedlings on its planting day; tall and gold by harvest; stubble once cut', () => {
  const day = 9, k = paddiesByStage(day).plant
  liveFor(-5)
  assert.ok(plantState(k, 4, .5, day, .01, LIVE).stubble, 'old stubble at dawn')
  assert.equal(plantState(k, 4, .5, day, .23, LIVE).show, false, 'hoed under by mid-morning')
  const sprout = plantState(k, 4, .5, day, .6, LIVE)
  assert.ok(sprout.show && !sprout.stubble && sprout.h < .35 && sprout.gold === 0, 'planted by evening')
  const ripe = plantState(k, 4, .5, day + 2, .6, LIVE), cutLater = plantState(k, 4, .5, day + 3, .01, LIVE)
  assert.ok(ripe.h > .99 && ripe.gold > .99 && ripe.bow > .99)
  assert.ok(!cutLater.stubble && cutLater.gold > .99, 'still standing at dawn of its harvest day')
  assert.ok(plantState(k, 4, .5, day + 3, .3, LIVE).stubble, 'cut by midday')
})

test("the farmers' own work runs ahead of the schedule, and feeds the rack and the bales", () => {
  const day = 21, k = paddiesByStage(day).harvest
  liveFor(day)
  assert.equal(plantState(k, 0, .5, day, .03, LIVE).stubble, false)
  noteWork(day, 'cut', k, 0, .8)
  assert.equal(plantState(k, 0, .5, day, .03, LIVE).stubble, true)
  for (let s = 0; s < SEGMENTS; s++) noteWork(day, 'cut', k, s, 1)
  assert.equal(yardState(day, .1, LIVE).rack, 1)
  noteThresh(day, .5)
  const y = yardState(day, .27, LIVE)
  assert.equal(y.bales, BALES / 2); assert.equal(y.rack, .5)
  noteBale(day, 'pick'); noteBale(day, 'load')
  assert.equal(yardState(day, .27, LIVE).bales, BALES / 2 - 1); assert.equal(cartBales(day, LIVE), 1)
  noteBale(day, 'unload'); assert.equal(cartBales(day, LIVE), 0)
  assert.equal(yardState(day, .7, LIVE).bales, 0, 'all loaded and gone by night')
})
