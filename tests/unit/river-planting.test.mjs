import './_dom-stub.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { R, PADDIES } from '../../src/world.js'
import { millFrame, millOrigin, nearHutTrail, wheelCentre } from '../../src/world/millLayout.js'
import { paddyCrest, paddyVerge } from '../../src/world/paddyVerge.js'
import { bankLift, farmLocal, gateOpening, paddyInspections } from '../../src/world/paddyInspections.js'
import { tetsuo, sachi } from '../../src/npc/villagers/tetsuoSachi.js'
import { bankPockets } from '../../src/world/bankPlants.js'
import { bankRockSites } from '../../src/world/bankRocks.js'
import { riverNear } from '../../src/world/river.js'
import { shoreDist } from '../../src/world/shore.js'

const edges = PADDIES.flatMap((_, k) => paddyVerge(k).concat(paddyCrest(k)))
const clear = (n, radius) => edges.every(p => p.n.angleTo(n) * R > radius)

test('each terrace has a taller seven, a low four and one outlying tuft on the actual bank', () => {
  assert.equal(edges.length, 48 + 36)
  for (const [k, plot] of PADDIES.entries()) {
    const verge = paddyVerge(k)
    assert.equal(verge.length, 12)
    assert.equal(verge.filter(p => p.id === 'vegFlower').length, 3)
    assert.equal(verge.slice(0, 7).filter(p => p.id === 'vegTallGrass').length, 4)
    assert.equal(verge[11].id, 'vegGrass')
    for (const [i, { n }] of verge.entries()) {
      if (!i) continue
      const d = n.angleTo(verge[i - 1].n) * R
      assert.ok(i === 7 || i === 11 ? d > .5 : d < .15)
    }
    for (const { n, lift } of verge.concat(paddyCrest(k))) {
      const { x, y } = farmLocal(n)
      const u = (x - plot.x) / plot.width, v = (y - plot.y) / plot.depth
      assert.ok(Math.hypot(u, v) > .99)
      assert.equal(gateOpening(k, Math.hypot(u, v), Math.atan2(v, u)), 0)
      assert.ok(Math.abs(bankLift(n) - lift) < .004)
      assert.ok(!nearHutTrail(n, .21))
    }
  }
})

test('the gates, gauges and all four days of farmer stops and row entries stay clear', () => {
  for (const { marker } of paddyInspections) assert.ok(clear(marker, .095))
  for (const actor of [tetsuo(), sachi()]) {
    const stops = Object.values(actor.plan).flat()
    for (let day = 0; day < 4; day++) {
      for (const phase of ['morning', 'day', 'evening', 'night']) {
        stops.push(...[actor.farmDay(day, phase)].flat())
      }
    }
    for (const { n, entry } of stops) assert.ok(clear(n, .095) && (!entry || clear(entry, .095)))
  }
})

test('low ferns shelter at stones, with open water beside the moving wheel', () => {
  const { plants, reeds } = bankPockets()
  const upper = plants.filter(p => p.planted)
  const wheel = wheelCentre.clone().applyQuaternion(millFrame).add(millOrigin).normalize()
  assert.ok([...plants, ...reeds].every(p => p.n.angleTo(wheel) * R > .75))
  assert.ok(upper.every(p => shoreDist(p.n) > .035))
  for (const { n } of bankRockSites()) {
    if (riverNear(n).u > .6 || n.angleTo(wheel) * R < .75) continue
    const fringe = upper.filter(p => p.n.angleTo(n) * R < .23)
    assert.ok(fringe.some(p => p.id === 'vegFern'))
    assert.ok(fringe.every(p => p.id !== 'vegTallGrass'))
  }
  // The grassy bend opposite the wheel still has a cluster of reeds.
  assert.ok(reeds.some(p => Math.abs(riverNear(p.n).u - .25) < .01 && riverNear(p.n).side === -1))
})
