import test from 'node:test'
import assert from 'node:assert/strict'
import { colony } from '../../src/beefarm/bees.js'
import { FARM_BLOCKERS, LANDINGS, wild, xy } from '../../src/beefarm/layout.js'
import { farmFlowers, farmTufts } from '../../src/beefarm/planting.js'
import { findBeds } from '../../src/collections/fieldLayout.js'
import { extraSpots } from '../../src/collections/fieldPlus.js'
import { GARDEN_BEDS, HOME_S, YARD, fenceRuns, yardGate } from '../../src/home/yard.js'
import { DOG_RADIUS, insideYard, pointSegmentDistance } from '../../src/home/fence.js'
import { DOG_YARD } from '../../src/pets/dogYard.js'
import { R, ZONES, zv } from '../../src/world.js'
import { addBlockers } from '../../src/world/blockers.js'

test('the cottage flowers leave the gate, mailbox, beds, bench and Pip’s stops clear', () => {
  const bushes = YARD.gardenBushes, runs = fenceRuns()
  assert.equal(bushes.length, 5)
  assert.equal(bushes.filter(insideYard).length, 2)
  for (const p of bushes) {
    const [x, z, scale] = p, radius = .151 * HOME_S * scale // outer leaves in props/items/exterior.js
    assert.ok(x + radius < yardGate().a[0] - .05, 'crop side, beyond the hinge')
    assert.ok(Math.hypot(x, z) + radius < 2.4, 'inside the yard planting clearance')
    for (const run of runs) assert.ok(pointSegmentDistance(p, run) > radius + .04)
    for (const [a, b] of [...GARDEN_BEDS, YARD.benchStand, YARD.mailbox, ...YARD.gardenStones]) {
      assert.ok(Math.hypot(x - a, z - b) > radius + .18)
    }
    for (const [a, b] of [...DOG_YARD.garden, DOG_YARD.side, DOG_YARD.gate, DOG_YARD.gateOut]) {
      assert.ok(Math.hypot(x - a, z - b) > radius + DOG_RADIUS)
    }
  }
})

test('the daisy sweep ends before the salvia, clear of the field and fallen fruit', () => {
  const landings = LANDINGS.flat(), cottage = [], hives = []
  for (const f of farmFlowers()) {
    const [x, y] = xy(f.pos.clone().normalize())
    assert.ok(wild(x, y) < .4)
    for (const [a, b] of landings) assert.ok(Math.hypot(x - a, y - b) > .05)
    if (x < -.5) (y > 0 ? cottage : hives).push({ x, family: f.family })
  }
  const count = (set, family) => set.filter(p => p.family === family).length
  assert.ok(count(cottage, 0) > count(cottage, 5))
  assert.ok(count(hives, 5) > count(hives, 0))
  assert.ok(Math.min(...hives.map(p => p.x)) < Math.min(...cottage.map(p => p.x)) - .1)
})

test('plants leave a clear patch around the apricot, prize fruit and nectar after placement', () => {
  addBlockers('beeFarm', FARM_BLOCKERS)
  const centres = Object.fromEntries(Object.entries(ZONES).map(([id, zone]) => [id, zv(zone)]))
  const beds = findBeds(extraSpots(centres).filter(s => s.zone === 'farm'), () => false)
  const stems = [...farmFlowers(), ...farmTufts()].map(f => f.pos.clone().normalize())
  assert.equal(beds.size, 3)
  for (const [id, { n }] of beds) assert.ok(stems.every(s => s.distanceTo(n) * R > .12), id)
})

test('every bee still has four distinct flowers to visit before returning home', () => {
  const bees = colony(farmFlowers())
  assert.equal(bees.length, 36)
  for (const { legs } of bees) {
    assert.equal(legs.length, 5)
    assert.equal(new Set(legs.slice(0, -1).map(l => l.b)).size, 4)
    assert.equal(legs.at(-1).b, legs[0].a)
  }
})
