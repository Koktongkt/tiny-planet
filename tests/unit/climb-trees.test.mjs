import './_dom-stub.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { R } from '../../src/world.js'
import { northTrees, northWalks } from '../../src/world/northWood.js'
import { HOUSES } from '../../src/world/village.js'
import { groveTrees, walks } from '../../src/world/forestLayout.js'
import { denseTrees } from '../../src/world/forestDensity.js'
import { boughCurve } from '../../src/art/trees/boughs.js'
import { chooseClimbTrees, canopy, gripAt, GRIP } from '../../src/world/climbTrees.js'
import { gap } from '../../src/meadow/animalVisits.js'

export const grove = groveTrees([], HOUSES), dense = denseTrees(grove, []), wood = [...northTrees([...grove, ...dense], { spots: [], solid: [] }), ...dense, ...grove]
const groups = chooseClimbTrees(wood), can = canopy(groups), size = n => groups.filter(g => g.trees.length === n).length

test('climbing trees come in twos, threes and fours, and singly, spread over the whole wood', () => {
  assert.ok(size(4) >= 2 && size(3) >= 2 && size(2) >= 3 && size(1) >= 6, [1, 2, 3, 4].map(size).join())
  const key = list => list.map(g => [...g.trees.map(t => wood.indexOf(t)), ...g.high.map(h => h?.x)])
  assert.deepEqual(key(chooseClimbTrees(wood)), key(groups))
  const used = groups.flatMap(g => g.trees); assert.equal(new Set(used).size, used.length, 'one group per tree')
  for (const { trees } of groups) for (let i = 1; i < trees.length; i++) assert.ok(gap(trees[i - 1].n, trees[i].n) > 1.1 && gap(trees[i - 1].n, trees[i].n) < 2)
  assert.deepEqual(chooseClimbTrees([]), [])
  assert.equal(chooseClimbTrees(wood, { avoid: new Set(used) }).some(g => g.trees.some(t => used.includes(t))), false)
  // wherever a path runs through the wood, one is close by
  const path = [...northWalks, ...walks].flatMap(w => w.getSpacedPoints(40)).map(p => p.normalize()), near = path.filter(p => used.some(t => gap(t.n, p) < 2.2)).length / path.length
  assert.ok(near > .85, `${near} of the paths`)
})
test('a tree in the middle of three or four keeps its boughs well apart', () => {
  for (const tree of can.trees) for (const a of tree.lanes) for (const b of tree.lanes) if (a.id < b.id) { const d = Math.abs(Math.atan2(Math.sin(a.ang - b.ang), Math.cos(a.ang - b.ang))); assert.ok(d > .95, `${a.id} and ${b.id} ${d}`) }
  const p = new Vector3(), q = new Vector3()
  for (const v of can.vines) for (const w of can.vines) if (v.k < w.k) { let d = 9; for (let i = 0; i <= 8; i++) for (let j = 0; j <= 8; j++) d = Math.min(d, p.lerpVectors(v.lanes[0].at(1, 0, p), v.lanes[1].at(1, 0, q), i / 8).clone().distanceTo(w.lanes[0].at(1, 0, new Vector3()).lerp(w.lanes[1].at(1, 0, q), j / 8))); assert.ok(d > .5, `vines ${v.k} and ${w.k}: ${d}`) }
})
test('the drawn boughs stretch exactly like the ones the monkeys walk on', () => {
  for (const reach of [.46, .6, .78]) { const c = boughCurve(false, reach), base = boughCurve(false); for (const t of [.3, .6, 1]) { const a = base.getPoint(t), b = c.getPoint(t); assert.ok(Math.abs(b.x - (a.x > .17 ? a.x + (a.x - .17) * (reach - .6) / .43 : a.x)) < 1e-9); assert.equal(a.y, b.y) } }
  const m = can.group.children.find(c => c.name === 'boughs'); assert.ok(m.isInstancedMesh); can.see(can.trees[0].n); can.update(.01); const some = m.count; can.see(null); can.update(.01); assert.ok(some > 0 && some <= m.count)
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
