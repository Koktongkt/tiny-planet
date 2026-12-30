import './_dom-stub.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { BRIDGES, R, height, waterAt, pathDir, distToCurve, place, onBridge } from '../../src/world.js'
import { bankSeat, lawn, guestBank, fishWatch } from '../../src/world/lakeBank.js'
import { coveGround, coveWater, inlets, clearRim } from '../../src/world/lakePlanting.js'
import { landing, ruins, waterRadius } from '../../src/world/lakeRide.js'
import { atWater, routes, guestRoutes } from '../../src/world/shoreWildlife.js'
import { bankPads } from '../../src/world/lakeMargin.js'
import { shoreDist } from '../../src/world/shore.js'
import { bridgeFlowers } from '../../src/world/villageFlora.js'
import { buildVeg } from '../../src/world/vegLayer.js'
import { bankPockets } from '../../src/world/bankPlants.js'
import { riverNear } from '../../src/world/river.js'
import { addBlockers, clearBlockers } from '../../src/world/blockers.js'

const land = coveGround(), { rocks, rushes } = coveWater()

test('four rush inlets, three sunny banks and two exposed beaches have different silhouettes', () => {
  const by = profile => inlets.filter(c => c.profile === profile).length
  assert.deepEqual([by('rush'), by('flower'), by('stone')], [4, 3, 2])
  for (const { i, profile } of inlets) {
    const here = p => p.inlet === i
    const grasses = land.filter(here), fans = rushes.filter(here)
    assert.ok(grasses.length && rocks.some(here))
    if (profile === 'rush') {
      assert.ok(fans.length >= 8 && fans.some(f => f.head) && fans.some(f => f.spike))
      assert.ok(grasses.some(p => p.id === 'vegTallGrass'))
    } else if (profile === 'flower') {
      assert.ok(grasses.some(p => p.id === 'vegFlower') && !fans.some(f => f.head))
    } else {
      assert.equal(fans.length, 0)
      assert.ok(rocks.filter(here).length > grasses.length)
    }
  }
})

test('the drawn waterline separates dry stems from reed fans, clear of landings and rests', () => {
  for (const p of land) {
    assert.ok(!waterAt(p.n) && shoreDist(p.n) > .04)
    assert.ok(R + height(p.n) + p.lift > waterRadius)
    assert.ok(distToCurve(p.n, pathDir, 900) * R > .44 && !onBridge(p.n))
    for (const [, , end] of [...routes, ...guestRoutes]) assert.ok(p.n.angleTo(atWater(end.x, end.z)) * R > .135)
  }
  for (const { n } of rushes) {
    assert.ok(shoreDist(n) < 0)
    assert.ok(bankPads.every(p => p.n.angleTo(n) * R > p.s))
  }
  for (const { n } of land.concat(rushes, rocks)) {
    assert.ok(n.angleTo(landing) * R > .89 && n.angleTo(ruins) * R > .94)
    for (const rest of [bankSeat.n, lawn, guestBank.n, fishWatch.n]) assert.ok(n.angleTo(rest) * R > .32)
  }
})

test('the lake border respects onshore obstacles even inside the boating exclusion', () => {
  const n = land[0].n
  try {
    addBlockers('gardenTest', [{ n, r: .1 / R, what: 'lake' }])
    assert.ok(clearRim(n))
    addBlockers('gardenTest', [{ n, r: .1 / R, what: 'treePuffy' }])
    assert.ok(!clearRim(n))
  } finally { clearBlockers('gardenTest') }
})

test('both detail settings agree on the positions, turns, scale and colours of new waterside plants', () => {
  const bankPlants = bankPockets().plants
  const render = touch => buildVeg({ touch, dens: 0, LAWN: 0, trees: [], houses: [], place,
    lakeBank: { plants: land, ok: clearRim }, bankPlants,
  }).flatMap(set => set.items.filter(p => p.planted).map(p => [p.n, p.q, p.s, p.c, set.id]))
    .sort(([a],[b]) => a.x - b.x)
  const items = render(false)
  assert.ok(items.length > 220)
  assert.deepEqual(render(true), items)
  const outlet = bankPlants.filter(p => riverNear(p.n).u > .6)
  assert.equal(outlet.length, 188)
  assert.equal(bankPlants.length - outlet.length, 199)
  assert.deepEqual(outlet, bankPlants.filter(p => p.outlet))
})

test('the lantern bed leaves a clear path and the road grass changes without moving later scatter', () => {
  const edge = bridgeFlowers(BRIDGES[0])
  assert.equal(edge.length, 3)
  for (const { n } of edge) assert.ok(!waterAt(n) && !onBridge(n) && distToCurve(n, pathDir, 900) * R > .41)
  const n = edge[0].n
  for (const touch of [false, true]) {
    const site = dry => buildVeg({ seed: 23, touch, dens: .05, LAWN: 0, trees: [], place, R,
      houses: Array.from({ length: 4 }, () => ({ wall: () => BRIDGES[0].c })),
      verge: { pick: () => dry ? { n, dry } : n },
    })
    const walls = sets => sets.flatMap(s => s.items.filter(o => !o.n.equals(n)))
    const dry = site(true), wet = site(false)
    assert.ok(wet.some(s => s.id === 'vegTallGrass'))
    assert.ok(!dry.some(s => s.id === 'vegTallGrass'))
    assert.deepEqual(walls(dry), walls(wet))
  }
})
