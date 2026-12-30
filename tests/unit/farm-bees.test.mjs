// The bees of the farm (src/beefarm/bees.js): one set of them, from flower to flower and home, and over to whoever needs one.
import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { BEE_SIZE, SLOTS, answerCalls, beeAt, callBee, calls, colony, flowerTop } from '../../src/beefarm/bees.js'
import { HIVES, NESTS, FARM_C } from '../../src/beefarm/layout.js'
import { farmFlowers } from '../../src/beefarm/planting.js'
import { R } from '../../src/world.js'

const flowers = farmFlowers(), bees = colony(flowers), at = new Vector3(), next = new Vector3()
test('four bees to a hive and three to a nest, the same every time', () => {
  assert.equal(bees.length, HIVES.length * 4 + NESTS.length * 3); assert.equal(BEE_SIZE, .74)
  const again = colony(flowers); for (const [i, b] of bees.entries()) { beeAt(b, 40, at); beeAt(again[i], 40, next); assert.ok(at.distanceTo(next) < 1e-9) }
})
test('they fly smoothly, stay at the farm and come home between rounds', () => {
  for (const b of bees) {
    let home = 0, out = 0
    beeAt(b, 0, at)
    for (let t = .05; t < b.span * 2; t += .05) {
      const o = beeAt(b, t, next); assert.ok(Number.isFinite(next.x + next.y + next.z) && o >= 0 && o <= 1)
      assert.ok(at.distanceTo(next) < .09, `no jump: ${at.distanceTo(next).toFixed(3)} at ${t.toFixed(2)}`); at.copy(next)
      assert.ok(next.length() > R && next.clone().normalize().angleTo(FARM_C) * R < 6.5)
      if (o < .01) home++; else out++
    }
    assert.ok(home && out > home, 'mostly out, sometimes in')
  }
})
test('a bee that has landed sits on a real flower', () => {
  const tops = flowers.map(f => flowerTop(f)); let sat = 0
  for (const b of bees) for (const l of b.legs.slice(0, -1)) { beeAt(b, l.t + l.fly + .5 - b.ph + b.span, at); assert.ok(Math.min(...tops.map(p => p.distanceTo(at))) < .012); sat++ }
  assert.ok(sat > bees.length * 2, `${sat} flowers visited`)
})
test('whoever asks gets the nearest free bee, never the same one twice, and it goes back after', () => {
  const where = (i, o) => beeAt(bees[i], 30, o), her = bees[0].legs[1].a.at.clone(), way = new Vector3(1, 0, 0)
  const run = (secs, ask) => { for (let t = 0; t < secs; t += .05) { if (ask) for (let i = 0; i < 14; i++) callBee(SLOTS.mitsuki + i, her, way); if (ask) callBee(SLOTS.koharu, her, way); answerCalls(.05, bees.length, where) } }
  run(3, true)
  const sent = calls.filter(c => c.bee >= 0); assert.equal(sent.length, 15); assert.equal(new Set(sent.map(c => c.bee)).size, 15); assert.ok(sent.every(c => c.w === 1))
  run(3, false); assert.ok(calls.every(c => c.bee < 0 && c.w === 0), 'all free again')
})
test('nobody else’s calls share a slot', () => { assert.ok(SLOTS.mitsuki + 14 <= SLOTS.koharu && SLOTS.koharu + 2 <= SLOTS.visitor && SLOTS.visitor + 2 <= calls.length) })
