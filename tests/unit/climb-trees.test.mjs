import './_dom-stub.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { R } from '../../src/world.js'
import { northTrees, northWalks } from '../../src/world/northWood.js'
import { chooseClimbTrees, canopy, gripAt, GRIP } from '../../src/world/climbTrees.js'
import { gap } from '../../src/meadow/animalVisits.js'

export const wood = northTrees([], { spots: [], solid: [] })
const pairs = chooseClimbTrees(wood), can = canopy(pairs)

test('climbing trees come in seeded pairs with clear air between them', () => {
  assert.ok(pairs.length >= 2 && pairs.length <= 4, `${pairs.length} pairs`)
  const again = chooseClimbTrees(wood); assert.deepEqual(again.map(p => [wood.indexOf(p.a), wood.indexOf(p.b), ...p.sides]), pairs.map(p => [wood.indexOf(p.a), wood.indexOf(p.b), ...p.sides]))
  const used = pairs.flatMap(p => [p.a, p.b]); assert.equal(new Set(used).size, used.length, 'one pair per tree')
  for (const { a, b } of pairs) assert.ok(gap(a.n, b.n) > 1.1 && gap(a.n, b.n) < 2)
  assert.deepEqual(chooseClimbTrees([]), [])
  assert.equal(chooseClimbTrees(wood, { avoid: new Set(used) }).some(p => used.includes(p.a) || used.includes(p.b)), false)
})
test('boughs clear every other trunk and never pass over a path', () => {
  const p = new Vector3(), n = new Vector3(), walk = northWalks.flatMap(w => w.getSpacedPoints(120)).map(q => q.clone().normalize())
  for (const lane of can.lanes) for (let i = 4; i <= 20; i++) { lane.at(i / 20, 0, p); n.copy(p).normalize()
    for (const t of wood) if (t !== lane.tree.t && t.role !== 'sapling') assert.ok(gap(n, t.n) > .16 * t.s + .1, `lane ${lane.id}`)
    assert.ok(walk.every(q => gap(q, n) > .15)) }
})
test('the bough gives at its tip and stays fixed at the trunk', () => {
  const lane = can.lanes[0], root = lane.at(.04, 0, new Vector3()), tip = lane.at(1, 0, new Vector3())
  for (let i = 0; i < 200; i++) { lane.load = 5; can.update(1 / 60) }
  assert.ok(lane.dip > .005 && lane.dip <= .013)
  assert.ok(lane.at(.04, 0, new Vector3()).distanceTo(root) < 1e-9)
  const moved = lane.at(1, 0, new Vector3()).distanceTo(tip); assert.ok(moved > .003 && moved < .02, `${moved}`)
  for (let i = 0; i < 300; i++) can.update(1 / 60)
  assert.ok(Math.abs(lane.dip) < 1e-4)
})
test('one owner per spot and per vine, and leaving lets everything go', () => {
  const { register: r, lanes: [l], vines: [v] } = can
  assert.ok(r.claim('a', l, .5)); assert.equal(r.claim('b', l, .6), false); assert.ok(r.claim('a', l, .55)); assert.equal(r.held.length, 1)
  assert.ok(r.claimVine('a', v)); assert.equal(r.claimVine('b', v), false)
  r.leave('a'); assert.equal(r.held.length, 0); assert.ok(r.claimVine('b', v)); r.leave('b'); assert.equal(v.owner, null)
})
test('a loose vine swings and settles without ever leaving its hook', () => {
  const v = can.vines[0]; v.angle = .5
  let crossed = 0, was = v.angle; for (let i = 0; i < 900; i++) { can.update(1 / 60); if (was * v.angle < 0) crossed++; was = v.angle; assert.ok(Number.isFinite(v.angle)) }
  assert.ok(crossed > 3 && Math.abs(v.angle) < .02)
  assert.ok(Math.abs(gripAt(v, GRIP, new Vector3()).distanceTo(v.hook) - GRIP) < 1e-6); can.update(5); assert.ok(Number.isFinite(v.angle))
})
test('the trunk surface matches the tree and sits inside its blocker', () => {
  const p = new Vector3(), n = new Vector3()
  for (const tree of can.trees) for (const y of [.2, .4, .6]) for (const a of [0, 2, 4]) { can.trunk(tree, y, a, p, n)
    assert.ok(Math.abs(n.length() - 1) < 1e-6); const side = p.clone().sub(tree.o).projectOnPlane(tree.n).length(); assert.ok(side > .06 * tree.s && side < .2 * tree.s, `${side}`) }
  assert.ok(R > 0); can.dispose()
})
