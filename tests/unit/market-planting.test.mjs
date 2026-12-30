import './_dom-stub.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { R } from '../../src/world.js'
import { depth } from '../../src/world/blockers.js'
import { LANE_BLOCKERS } from '../../src/world/lane.js'
import { marketPaths } from '../../src/world/marketPaths.js'
import { insideBakeryPond } from '../../src/world/bakeryPondSite.js'
import { railOff } from '../../src/world/railway.js'
import { orchardPoint } from '../../src/world/orchardLayout.js'
import { SLOTS, inSquare, marketObstacles, onSlot, studioFacing, studioSpot } from '../../src/world/square.js'
import { TROLLEY } from '../../src/world/trolley.js'
import studio from '../../src/world/studioLayout.json' with { type: 'json' }

// Use the delivery trolley's shrub radius, in world units (GateDelivery.jsx).
const shrubs = studio.props.filter(p => p.id === 'flowerBush').map(p => ({
  ...p, n: studioSpot(p.x, p.z), radius: .16 * p.scale,
}))
const clearance = n => Math.min(...shrubs.map(b => n.angleTo(b.n) * R - b.radius))

test('the lantern gate keeps its matched pair on each side, with unequal beds beyond', () => {
  assert.equal(shrubs.length, 44)
  assert.equal(shrubs.reduce((sum, b) => sum + b.opts.flowers, 0), 142)
  const flank = side => shrubs.filter(b => b.z > 3 && b.x * side > 0 && b.x * side < 1.5)
    .map(b => [Math.abs(b.x), b.z, b.scale]).sort((a, b) => a[0] - b[0])
  assert.equal(flank(1).length, 2)
  assert.deepEqual(flank(-1), flank(1))
  const neighbours = shrubs.map(b => shrubs.filter(other => other !== b && b.n.angleTo(other.n) * R < .4).length)
  assert.ok(neighbours.includes(0) && Math.max(...neighbours) >= 3)
  // StudioGarden batches static props in 2 × 2 cells. Replant within the same footprint.
  const cell = p => [Math.floor(p.x / 2), Math.floor(p.z / 2)].join(',')
  const garden = studio.props.filter(p => !p.id.startsWith('market-'))
  assert.ok(new Set(garden.map(cell)).size <= 16)
})

test('the shrubs leave the open square, paths, pond, letterboxes and solid scenery clear', () => {
  const { scenery, fixtures } = marketObstacles()
  const solids = [...scenery, ...fixtures, ...LANE_BLOCKERS]
  const { tiles, dirt } = marketPaths()
  const stones = tiles.map(t => ({ n: t.pos.normalize(), r: Math.hypot(t.sx, t.sz) * .5 }))
  dirt.geometry.dispose()
  dirt.material.dispose()
  for (const { n, radius, x, z } of shrubs) {
    const label = 'shrub at ' + x + ', ' + z
    assert.ok(!inSquare(n, radius) && !onSlot(n, radius), label)
    assert.ok(solids.every(b => depth(b, n, radius) <= 0), label)
    assert.ok(stones.every(s => n.angleTo(s.n) * R > radius + s.r), label)
    assert.ok(!insideBakeryPond(n, radius) && Math.abs(railOff(n)) * R > .45 + radius, label)
  }
})

test('the gate trolley, calico, benches and orchard opening have room', () => {
  const cart = studioSpot(1.47, 2.16)
  const handle = cart.clone().cross(studioFacing(1.47, 2.16, .18)).multiplyScalar(TROLLEY.handle / R).add(cart).normalize()
  assert.ok(clearance(cart) > .18 && clearance(handle) > .18)
  // The village cat lands on the lawn and stops beside the bakery pond.
  for (const n of [studioSpot(.89, 2.35), studioSpot(-1.94, 2.10), SLOTS.bench.n, SLOTS.bench2.n, SLOTS.board.n]) {
    assert.ok(clearance(n) > .18)
  }
  // From the turn at Oharu's stall through the cottage gap to the first apple tree.
  for (let i = 0; i <= 24; i++) assert.ok(clearance(orchardPoint(3.9 - i * .1, -.7)) > .2)
})
