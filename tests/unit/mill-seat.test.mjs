import test from 'node:test'
import assert from 'node:assert/strict'
import { Group, Mesh, PlaneGeometry } from 'three'
import { seatedPoint, drape, delivery, scoopCycle, pinwheelAngle } from '../../src/art/chibi/millPose.js'
import { rounds, millWalkers } from '../../src/npc/millFamily.js'
import { MILL_BENCH } from '../../src/world/meadowLayout.js'

for (const child of [true, false]) {
  test((child ? 'Suzu' : 'Genji') + ' keeps the waistband and back fixed and drapes the front past the knees', () => {
    const spec = { bellyY: child ? 0.17 : 0.22, knY: 0.076 }
    const waist = spec.bellyY + (child ? 0.034 : 0.0265)
    const hem = child ? spec.knY + 0.018 : 0.101
    for (const p of [
      [0.023, waist, 0.072],
      [0.021, hem, -0.05],
    ])
      assert.deepEqual(seatedPoint(...p, spec, child), p)
    const cloth = new PlaneGeometry(0.12, waist - hem, 4, 16).translate(0, (waist + hem) / 2, 0.075)
    const pos = cloth.attributes.position
    const rest = pos.array.slice()
    const update = drape([new Mesh(cloth)], spec, child, new Group())
    update({ act: 'sit', actW: 0.4 })
    const half = pos.getZ(pos.count - 1)
    update({ act: 'sit', actW: 1 })
    assert.ok(half > 0.075 && half < pos.getZ(pos.count - 1))
    assert.ok(pos.getZ(pos.count - 1) > 0.12)
    assert.ok(pos.getY(pos.count - 1) < pos.getY(40))
    update({ act: 'look', actW: 1 })
    assert.deepEqual(pos.array, rest)
  })
}
test('evening rest waits for both millers and yields to the player', () => {
  const plans = millWalkers({ n: MILL_BENCH.n }, MILL_BENCH.n)
  const states = [{}, {}]
  const stop = (i, k, dt, occupied = false) => {
    const { mill } = plans[i]
    return mill.stop(mill, states[i], rounds.evening[k][i + 1].n, 'evening', 1, dt, false, false, occupied, [])
  }
  assert.equal(stop(0, 0, 9).act, 'look')
  stop(1, 0, 0.1)
  const dad = stop(0, 0, 6),
    daughter = stop(1, 1, 0.1)
  assert.equal(dad.bench, MILL_BENCH.n)
  assert.equal(daughter.bench, dad.bench)
  assert.ok(daughter.n.distanceTo(dad.n) > 0)
  stop(0, 1, 2)
  assert.equal(states[1].millTime, 2)
  assert.equal(stop(1, 1, 0.1, true).bench, undefined)
  assert.equal(stop(0, 1, 0.1).bench, undefined)
})

test('the flour interaction waits through a pause and hands off both bags before hauling', () => {
  const plans = millWalkers({ n: MILL_BENCH.n }, MILL_BENCH.n)
  const states = [{}, {}]
  function at(i, step, dt = 0, paused = false) {
    const { mill } = plans[i]
    return mill.stop(mill, states[i], rounds.day[step][i + 1].n, 'day', 1, dt, paused, false, false, [])
  }
  at(1, 0)
  assert.equal(at(0, 0).act, 'scoop')
  assert.equal(at(1, 0).act, 'stamp')
  at(0, 0, 8)
  at(1, 1)
  assert.equal(at(0, 1, 3).act, 'nose')
  assert.equal(states[0].millFlour, true)
  at(1, 1, 0, true)
  at(0, 1, 2)
  assert.equal(states[0].millTime, 3)
  at(1, 1)
  at(0, 1, 1.1)
  assert.equal(states[0].millFlour, false)
  assert.equal(at(0, 1, 3).act, 'lift')
  at(1, 2)
  at(0, 2, 6)
  at(1, 3)
  assert.deepEqual(
    states.map((s) => s.millCarry),
    ['sack', 'small'],
  )
})

test('packing, handoff and pinwheel follow the shared performance clock', () => {
  assert.deepEqual(
    rounds.day.slice(0, 3).map(([duration, dad, kid]) => [duration, dad.act, kid.act]),
    [
      [8, 'scoop', 'stamp'],
      [7, 'nose', 'nose'],
      [6, 'lift', 'lift'],
    ],
  )
  assert.equal(scoopCycle(1).full, 1)
  assert.equal(scoopCycle(2.7).full, 0)
  assert.deepEqual(scoopCycle(1.5), scoopCycle(5.5))
  assert.equal(delivery(3.9).offer, 1)
  assert.equal(delivery(3.9).receive, 0)
  assert.equal(delivery(4).shoulder, 0)
  assert.equal(delivery(6).shoulder, 1)
  assert.equal(pinwheelAngle(1.7), 1.7)
  assert.ok(Math.abs(pinwheelAngle(3.6) - pinwheelAngle(2.6) - 10) < 1e-6)
})
