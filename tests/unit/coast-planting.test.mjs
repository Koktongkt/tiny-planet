import './_dom-stub.mjs'
import assert from 'node:assert/strict'
import test from 'node:test'
import { dir, height, place, R, waterAt } from '../../src/world.js'
import { addBlockers, insideBlocker } from '../../src/world/blockers.js'
import { BEACH_PICKS, coastFinds } from '../../src/world/coastFinds.js'
import { coastPockets } from '../../src/world/coastLife.js'
import { coastRocks } from '../../src/world/coastRocks.js'
import { trestleThrift, wearDistance } from '../../src/world/coastWalk.js'
import { duneFlora } from '../../src/world/duneFlora.js'
import { DUNES, KX, duneLift } from '../../src/world/dunes.js'
import { drawnGround } from '../../src/world/groundGeo.js'
import { harbourBeds, harbourThrift, keepHarbourScatter } from '../../src/world/harbourFlora.js'
import { beacon, coastGarden, coastPosts, coastTrees, cottages, deckLevel, skerries, stalls } from '../../src/world/harbourPlan.js'
import { PLACES } from '../../src/world/sandyCoast.js'
import { buildVeg } from '../../src/world/vegLayer.js'

addBlockers('coastFixture', [
  ...coastFinds, ...coastRocks, ...coastGarden, ...coastPosts, ...skerries, ...cottages, ...stalls,
  ...coastTrees.map(({ n }) => ({ n, r: .14 / R })), { n: beacon.n, r: .402 / R }
])
const { marram, holly } = duneFlora()
const { plants, cushions, trails } = coastPockets()
const beds = harbourBeds().plants, thrift = harbourThrift()
const lon = n => Math.atan2(n.x, n.z)

test('each dune has a broken crest of grass and each beach has short holly on the inner edge', () => {
  for (const [at, , length] of DUNES) {
    const ridge = marram.filter(({ n }) => Math.abs(lon(n) - at) * KX < length)
    assert.ok(ridge.length >= 8 && ridge.length <= 15)
    assert.ok(ridge.some(p => p.ears) && ridge.some(p => !p.ears))
    assert.ok(ridge.every(({ n }) => duneLift(Math.asin(n.y), lon(n)) > 0))
    const x = ridge.map(({ n }) => (lon(n) - at) * KX).sort((a, b) => a - b)
    assert.ok(x.some((v, i) => i > 1 && i < x.length - 1 && v - x[i - 1] > .12))
  }
  for (const [at, width] of Object.values(PLACES)) {
    const sprigs = holly.filter(({ n }) => Math.abs(lon(n) - at) * KX < width)
    assert.equal(sprigs.length, 2)
    assert.ok(sprigs.every(({ n }) => Math.asin(n.y) > -.72))
  }
})

test('the cottage corners take the shrubs and the lighthouse paths stay open', () => {
  assert.equal(keepHarbourScatter(beacon.n), false)
  assert.equal(keepHarbourScatter(dir(-.7, -.2)), true)
  const shrubs = beds.filter(p => p.id === 'vegFlowerBush')
  for (const home of cottages) assert.ok(shrubs.filter(p => p.n.angleTo(home.n) * R < .9).length >= 2)
  assert.deepEqual(new Set(beds.filter(p => p.id === 'vegFlower').map(p => p.petal)), new Set([0, 3]))
  for (const { n, lift } of beds) {
    assert.ok(wearDistance(n) > .16)
    assert.ok(Math.abs(height(n) + lift - drawnGround(n) + .004) < 1e-6)
  }
  for (const n of trestleThrift) assert.ok(thrift.some(t => t.n === n))
  assert.ok(thrift.filter(p => p.n.angleTo(beacon.n) * R < 1).length >= 3)
})

test('the shore stays clear of obstacles, planks, beach harvests and the walk up to other finds', () => {
  // Recorded approach points for the west shell, market shell and clam,
  // keeper's keepsake and the driftwood in the narrow stretch by the station.
  const clear = [dir(-.78, .8557), dir(-.9099, 2.2296), dir(-.8842, 2.2827),
    dir(-.9106, 1.2487), dir(-.7676, -1.2429), ...Object.values(BEACH_PICKS).flat().map(p => p.n)]
  for (const { n, s } of [...marram, ...holly, ...plants, ...cushions, ...trails, ...beds, ...thrift]) {
    assert.ok(s > 0 && !waterAt(n))
    assert.equal(insideBlocker(n, { grow: .04 }), null)
    assert.equal(deckLevel(n, -.14), null)
    assert.ok(clear.every(p => p.angleTo(n) * R > .18))
  }
})

test('coastal groups keep their colour, size and turns on touch screens', () => {
  const render = touch => buildVeg({ touch, dens: 0, LAWN: 0, trees: [], houses: [], place,
    coastPlants: plants, harbourPlants: beds
  }).flatMap(set => set.items.filter(p => p.planted).map(p => [p.n, p.q, p.s, p.c, set.id]))
    .sort(([a], [b]) => a.x - b.x)
  const desktop = render(false)
  assert.equal(desktop.length, plants.length + beds.length)
  assert.deepEqual(render(true), desktop)
})
