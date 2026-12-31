// The blocker framework (src/world/blockers.js, docs/blocking-framework.md): routes go round blockers, the push-out
// never leaves a mover inside one, only usable blockers can hold a spot, and pace lines keep to their clear stretch.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import { R } from '../../src/world.js'
import { BLOCKERS, addBlockers, clearBlockers, depth, insideBlocker, pushOut, navRoute, legBlocked, usedBy, walkingClearance, clearPaceLine } from '../../src/world/blockers.js'

// a little patch of ground: c is its centre, e1/e2 its east/north (world units via at(x, y))
const c = new THREE.Vector3(0.2, 0.9, 0.35).normalize()
const e1 = new THREE.Vector3(0, 1, 0).cross(c).normalize(), e2 = new THREE.Vector3().crossVectors(c, e1)
const at = (x, y) => c.clone().addScaledVector(e1, x / R).addScaledVector(e2, y / R).normalize()
function fresh() {
  for (const k of ['tree', 'stall', 'deck', 'pond']) clearBlockers(k)
  addBlockers('tree', [{ n: at(0, 0), r: 0.25 / R }])
  addBlockers('stall', [{ n: at(1.2, 0), fwd: e2.clone(), hw: 0.3, hd: 0.2 }], { who: ['villager', 'pet'] })
  addBlockers('deck', [{ n: at(-1.2, 0), fwd: e2.clone(), hw: 0.4, hd: 0.3 }], { usable: true })
  addBlockers('pond', [{ n: at(0, -6), r: 1 / R }]) // far away
}

test('changing goals keeps overlapping seats usable and releases only those left behind', () => {
  const seat = x => ({ n: at(x, 0), r: .25 / R, usable: true })
  const list = [seat(-.2), seat(0), { ...seat(.2), who: ['villager'] },
    { ...seat(0), who: ['pet'] }, { ...seat(.2), usable: false }]
  const used = p => p ? usedBy(p, { who: 'villager', list }) : new Set()
  for (const from of [null, at(-.2, 0), c]) for (const goal of [null, at(.2, 0), from]) {
    const dest = used(goal), origin = used(from)
    const { skip, leaving } = walkingClearance(goal, from, list)
    assert.deepEqual([...skip], [...new Set([...dest, ...origin])])
    assert.deepEqual(leaving && [...leaving], from && [...origin].filter(b => !dest.has(b)))
    if (leaving) for (const b of leaving) skip.delete(b)
    assert.deepEqual([...skip], [...dest])
  }
})

test('depth: circles and boxes, and a box does not reach round the planet', () => {
  fresh()
  const tree = BLOCKERS.find(b => b.kind === 'tree'), stall = BLOCKERS.find(b => b.kind === 'stall')
  assert.ok(Math.abs(depth(tree, at(0, 0)) - 0.25) < 1e-3)
  assert.ok(depth(tree, at(0.3, 0)) < 0)
  assert.ok(depth(stall, at(1.2, 0.1)) > 0)
  assert.ok(depth(stall, at(1.2, 0.25)) < 0)
  assert.ok(depth(stall, at(1.2, 0).negate()) < 0, 'the far side of the planet is not inside the stall')
})

test('push-out leaves nothing inside, whichever way it came in', () => {
  fresh()
  for (const [x, y] of [[0, 0], [0.1, 0.05], [-0.2, 0.1], [1.2, 0], [1.4, 0.15], [1.0, -0.1]]) {
    const n = at(x, y); pushOut(n)
    assert.equal(insideBlocker(n), null, `still inside after the push from ${x},${y}`)
    assert.ok(n.angleTo(at(x, y)) * R < 0.35, 'pushed to the nearest rim, not far away')
  }
})

test('routes go round every blocker on the way, and arrive', () => {
  fresh()
  const pairs = [[at(-0.65, 0), at(0.6, 0.05)], [at(0, -1), at(0, 1)], [at(0.5, 0), at(2, 0.02)], [at(-0.6, 0.6), at(2, -0.5)]]
  for (const [a, b] of pairs) {
    const way = navRoute(a, b), pts = [a, ...way]
    assert.ok(way.at(-1).angleTo(b) < 1e-9, 'the route ends at the goal')
    for (let i = 1; i < pts.length; i++) assert.equal(legBlocked(pts[i - 1], pts[i]), null, 'a leg of the route goes through a blocker')
  }
})

test('only usable blockers can hold a spot; the walk to it ignores just that one', () => {
  fresh()
  const seat = at(-1.2, 0.05), inTree = at(0.05, 0)
  assert.deepEqual([...usedBy(seat)].map(b => b.kind), ['deck'])
  assert.equal(usedBy(inTree).size, 0, 'a spot in a tree is not "using" the tree')
  const skip = usedBy(seat), way = navRoute(at(1.5, 0.6), seat, { skip })
  const pts = [at(1.5, 0.6), ...way]
  for (let i = 1; i < pts.length; i++) assert.equal(legBlocked(pts[i - 1], pts[i], { skip }), null)
  const n = seat.clone(); pushOut(n, { skip }); assert.ok(n.angleTo(seat) < 1e-9, 'not pushed off the seat she is using')
})

test('who: a villager-only box does not stop the player', () => {
  fresh()
  const p = at(1.2, 0)
  assert.equal(insideBlocker(p, { who: 'player' }), null)
  assert.equal(insideBlocker(p, { who: 'villager' })?.kind, 'stall')
})

test('pace lines keep to the clear stretch round their centre', () => {
  fresh()
  const tan = e1.clone()
  const ok = clearPaceLine(at(0, 1), tan, 1.0)
  assert.ok(Math.abs(ok.range - 1.0) < 1e-9, 'a clear line is left alone')
  const cut = clearPaceLine(at(-0.8, 0), tan, 0.6) // runs east into the tree
  assert.ok(cut.range < 0.6 && cut.range > 0.1)
  for (let s = -cut.range; s <= cut.range; s += 0.02) assert.equal(insideBlocker(cut.n.clone().addScaledVector(tan, s / R).normalize()), null)
  const thru = clearPaceLine(at(0, 0), tan, 0.9) // centred in the tree: moves to the longest clear stretch
  assert.equal(insideBlocker(thru.n), null)
})
