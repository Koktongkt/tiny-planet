import test from 'node:test'
import assert from 'node:assert/strict'
import { Mesh, Raycaster } from 'three'
import { height, R } from '../../src/world.js'
import { track, bend } from '../../src/world/peakLayout.js'
import { descentGeometry, descentRoute } from '../../src/world/keeperDescent.js'
import { keeperBlocked, keeperLift, keeperColliders, STEP } from '../../src/world/keeperFloor.js'
import { navRoute, insideBlocker, pushOut } from '../../src/world/blockers.js'

const { plinths, treads, levels, lanterns, stairBlocks } = descentGeometry()
const list = [...stairBlocks, ...keeperColliders()]
const at = (d, lane = 0) => track(d, bend(Math.max(0, d)) + lane)
const ground = (n) => height(n) + keeperLift(n)
const mesh = new Mesh(treads)
function top(n, object = mesh) {
  const hit = new Raycaster(n.clone().multiplyScalar(R + 4), n.clone().negate()).intersectObject(object, false)[0]
  assert.ok(hit)
  return hit.point.length() - R
}

test('eight risers and a landing match the visible slabs, with two grounded lanterns', () => {
  assert.equal(levels.length, 9)
  for (const [d, h] of levels) {
    const n = at(d)
    assert.ok(Math.abs(top(n) - h) < 0.004)
    assert.ok(Math.abs(ground(n) - top(n)) < 0.025)
  }
  assert.equal(lanterns.length, 2)
  for (const { n, lift } of lanterns) assert.ok(Math.abs(top(n, new Mesh(plinths)) - height(n) - lift) < 0.003)
  assert.equal(keeperLift(at(1.4)), 0)
})

for (const [who, speed] of [
  ['player', 0.88],
  ['run', 1.51],
  ['pet', 1.6],
  ['villager', 0.28],
]) {
  test(who + ' can cross both ways without collision, skipping a riser or leaving the floor', () => {
    for (const dir of [1, -1])
      for (const fps of [20, 60])
        for (const lane of [0, -0.14, 0.14, -0.09, 0.09]) {
          const start = dir === 1 ? -0.42 : 1.72
          let prev = at(start, lane)
          for (let f = 1; f <= Math.ceil((2.14 * fps) / speed); f++) {
            const d = start + Math.min(2.14, (f * speed) / fps) * dir
            const next = at(d, lane)
            const label = [who, dir, lane, d].join('/')
            assert.equal(insideBlocker(next, { list, who }), null, label)
            assert.equal(keeperBlocked(prev, next, keeperLift(prev)), false, label)
            assert.ok(Math.abs(ground(prev) - ground(next)) <= STEP, label)
            prev = next
          }
        }
  })
  test(who + ' is stopped by the sides and both lanterns', () => {
    for (const side of [-1, 1])
      for (const d of [0.12, 0.58, 0.98]) {
        let prev = at(d)
        for (let i = 0; i < 40; i++) {
          const next = prev
            .clone()
            .lerp(at(d, side * 0.55), 0.12)
            .normalize()
          pushOut(next, { who, list })
          if (!keeperBlocked(prev, next, keeperLift(prev))) prev = next
        }
        assert.ok(prev.angleTo(at(d)) * R < 0.32)
      }
  })
}
test('villager routes follow the bend in both directions and can resume mid-flight', () => {
  const route = (a, b) => navRoute(a, b, { list, who: 'villager' })
  for (const [a, b] of [
    [-0.42, 1.9],
    [1.9, -0.42],
    [0.6, -0.42],
    [0.6, 1.9],
  ]) {
    let prev = at(a)
    const end = at(b)
    const path = descentRoute(prev, end, route)
    assert.ok(path.length > 2)
    for (const goal of path) {
      const count = Math.ceil((prev.angleTo(goal) * R) / 0.01)
      const start = prev
      for (let i = 1; i <= count; i++) {
        const next = start
          .clone()
          .lerp(goal, i / count)
          .normalize()
        assert.equal(insideBlocker(next, { list, who: 'villager' }), null)
        assert.equal(keeperBlocked(prev, next, keeperLift(prev)), false)
        prev = next
      }
    }
    assert.ok(prev.distanceTo(end) < 1e-6)
  }
})
