import test from 'node:test'
import assert from 'node:assert/strict'
import { R, ZONES, zv, distToCurve, pathDir, waterAt } from '../../src/world.js'
import { addBlockers, insideBlocker } from '../../src/world/blockers.js'
import { extraSpots } from '../../src/collections/fieldPlus.js'
import { findBeds } from '../../src/collections/fieldLayout.js'
import { outsideMuseum } from '../../src/world/museumSite.js'
import { BIRCHES, GROVE_BLOCKERS, grovePoint } from '../../src/world/birchGrove.js'
import { GROVE_PLANTS, groveFlowers, outsideGroveBeds } from '../../src/world/groveFlora.js'
import { HEATH_BLOCKERS, TORS, WAYS, heathPoint } from '../../src/world/heatherLayout.js'
import { HEATH_PLANTS, SPRIGS, CLOUDBERRIES, WHITES, heatherDrifts, bluebellDrifts, outsideHeathBeds } from '../../src/world/heatherFlora.js'

addBlockers('birchGrove', GROVE_BLOCKERS)
addBlockers('heather', HEATH_BLOCKERS)
const flowers = groveFlowers().map(p => ({ n: p.pos.clone().normalize(), family: p.family }))
const grove = [...flowers, ...GROVE_PLANTS]
const lilac = heatherDrifts(), bells = bluebellDrifts(), heath = [...HEATH_PLANTS, ...lilac, ...bells]
const within = (list, at, r) => list.filter(p => p.n.distanceToSquared(at) < (r / R) ** 2)

test('daisies on the museum lawn give way to cornflowers, a sunny gap, then fern', () => {
  const bank = within(flowers, grovePoint(-2.23, .16), .56)
  const corner = within(flowers, grovePoint(-2.13, 1.26), .42)
  const blue = within(flowers, grovePoint(2.03, 2.12), .54)
  assert.ok(bank.length > corner.length && corner.length >= 7)
  assert.ok([...bank, ...corner].every(p => p.family === 0))
  assert.ok(blue.length > 10 && blue.every(p => p.family === 1))
  assert.equal(within(grove, grovePoint(2.54, 3), .46).length, 0)
  assert.ok(within(GROVE_PLANTS, grovePoint(3, 3.84), .35).filter(p => p.id === 'vegFern').length >= 3)
  for (const p of grove) {
    assert.ok(outsideMuseum(p.n) && !waterAt(p.n) && !insideBlocker(p.n, { grow: .05 }))
    assert.ok(distToCurve(p.n, pathDir, 1200) * R > .34)
  }
})

test('chopping and all nine birch grove finds have room to stand', () => {
  for (const t of BIRCHES) assert.equal(within(grove, t.n, .36).length, 0)
  const centres = Object.fromEntries(Object.entries(ZONES).map(([k, v]) => [k, zv(v)]))
  const beds = findBeds(extraSpots(centres).filter(s => s.zone === 'grove'), () => false)
  assert.equal(beds.size, 9)
  for (const [id, { n, stand }] of beds) {
    assert.equal(within(grove, n, .19).length + within(grove, stand, .19).length, 0, id)
  }
})

test('heather wraps two sunny stone bases, bluebells and fern favour the eastern firs', () => {
  const west = within(lilac, heathPoint(-1.35, -.3), 1.4)
  const south = within(lilac, heathPoint(.65, -1.45), .65)
  assert.ok(west.length > south.length && south.length > 10)
  assert.ok(bells.length > 25 && bells.every(b => b.x > .2 && b.y > 0))
  assert.ok(within(HEATH_PLANTS, heathPoint(-2.05, 2.04), .26).filter(p => p.id === 'vegGrass').length >= 2)
  assert.ok(within(HEATH_PLANTS, heathPoint(.3, 1.75), .26).filter(p => p.id === 'vegFern').length >= 2)
  for (const p of heath) assert.ok(!insideBlocker(p.n, { grow: .05 }))
  for (const p of [...SPRIGS, ...CLOUDBERRIES, ...WHITES]) assert.equal(within(heath, p.n, .19).length, 0)
  for (const [i, t] of TORS.entries()) {
    const door = WAYS[i][0].n.clone().multiplyScalar(2).sub(t.n).normalize()
    assert.equal(within(heath, door, .26).length, 0)
  }
})

test('the two local clearings replace wild scatter only in their own beds', () => {
  assert.ok([...GROVE_PLANTS, ...HEATH_PLANTS].every(p => p.planted))
  assert.ok(BIRCHES.every(t => !outsideGroveBeds(t.n) && outsideHeathBeds(t.n)))
  for (const way of WAYS) assert.ok(!outsideHeathBeds(way[0].n) && outsideGroveBeds(way[0].n))
  for (const zone of Object.values(ZONES)) assert.ok(outsideGroveBeds(zv(zone)) && outsideHeathBeds(zv(zone)))
})
