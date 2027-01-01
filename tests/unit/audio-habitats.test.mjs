import test from 'node:test'
import assert from 'node:assert/strict'
import { R, ZONES, around, dir, zv, MUSEUM_DOOR } from '../../src/world.js'
import { meadowGrass, nightInsects } from '../../src/audio/habitats.js'
import { MEADOW_C, MILL, MILL_HOME, WIND_COMPASS, KITE_STAKE, RIDGE_REST, meadowAt } from '../../src/world/meadowLayout.js'
import { SQUARE_C } from '../../src/world/square.js'
import { summit } from '../../src/world/keeperTrail.js'
import { lookoutSeatN } from '../../src/world/peakLayout.js'
import { east, west, beacon } from '../../src/world/harbourPlan.js'
import { landing, ruins } from '../../src/world/lakeRide.js'
import { FARM_C } from '../../src/beefarm/layout.js'
import { GROVE } from '../../src/world/birchGrove.js'
import { GLADE } from '../../src/world/gladeLayout.js'
import { HEATH } from '../../src/world/heatherLayout.js'
import { ORCHARD } from '../../src/world/orchardLayout.js'

test('only local grass, banks and woodland host crickets', () => {
  for (const n of [MEADOW_C, RIDGE_REST, WIND_COMPASS.n, KITE_STAKE, FARM_C, GROVE, GLADE, HEATH, ORCHARD,
    zv(ZONES.forest), zv(ZONES.giant), zv(ZONES.terraces)]) {
    const { insects } = nightInsects(n, {}, 1, 0)
    assert.ok(insects > 0 && insects <= 1)
  }
  for (const n of [SQUARE_C, MUSEUM_DOOR, summit, lookoutSeatN, east.n, west.n, beacon.n, landing, ruins,
    zv(ZONES.lake), zv(ZONES.harbour), dir(-1.2, .6)])
    assert.deepEqual(nightInsects(n, {}, 1, 0), { insects: 0, insectsPan: 0 })
})

test('crickets fade with daylight and rain, and stop indoors or while travelling', () => {
  const level = (night, rain, listener = {}) => nightInsects(MEADOW_C, listener, night, rain).insects
  assert.equal(level(0, 0), 0)
  assert.ok(level(.5, 0) > 0 && level(.5, 0) < level(1, 0))
  assert.ok(level(1, .35) > 0 && level(1, .35) < level(1, 0))
  assert.equal(level(1, 1), 0)
  for (const listener of [{inside:true}, {loc:'museum'}, {loc:'house'}, {mode:'orbit'}, {loc:'train'},
    {riding:true}, {rowing:true}, {sailing:true}]) assert.equal(level(1, 0, listener), 0)
})

test('the grove fades out with distance and pans with the camera, without changing gain', () => {
  const at = (distance, right) => nightInsects(around(GROVE, distance / R, 0), { right }, 1, 0)
  const close = at(.5), mid = at(1.3), far = at(2.1)
  assert.ok(close.insects > mid.insects && mid.insects > far.insects && far.insects > 0)
  assert.equal(at(2.5).insects, 0)
  const a = at(1.3, [0, 0, 1]), b = at(1.3, [0, 0, -1])
  assert.ok(Math.abs(a.insectsPan) > .1)
  assert.equal(a.insectsPan, -b.insectsPan)
  assert.equal(a.insects, b.insects)
  assert.equal(mid.insectsPan, 0)
})

test('grass follows the expanded field, softens at the mill and thins before the railway', () => {
  for (const n of [MEADOW_C, KITE_STAKE, RIDGE_REST, WIND_COMPASS.n]) assert.ok(meadowGrass(n) > .9)
  for (const n of [MILL, MILL_HOME.n]) assert.ok(meadowGrass(n) > 0 && meadowGrass(n) < .5)
  assert.ok(meadowGrass(meadowAt(.7, Math.PI)) > meadowGrass(meadowAt(.75, Math.PI)))
  assert.equal(meadowGrass(meadowAt(.8, Math.PI)), 0)
  for (const n of [FARM_C, SQUARE_C, summit, landing, zv(ZONES.forest)]) assert.equal(meadowGrass(n), 0)
})
