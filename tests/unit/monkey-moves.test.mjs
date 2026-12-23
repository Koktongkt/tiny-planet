import './_dom-stub.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { Triangle, Vector3 } from 'three'
import { northTrees } from '../../src/world/northWood.js'
import { chooseClimbTrees, canopy } from '../../src/world/climbTrees.js'
import { camphorSurface } from '../../src/art/trees/bark.js'
import { forestMonkey } from '../../src/world/forestMonkey.js'
import { makePose } from '../../src/world/monkeyRig.js'
import { makeGait, gait, leap, crouch, underswing, onVine, scramble, tailHang, roll, WALK, DASH, FORE, HIND, CLEAR, RUNG, MOUNT } from '../../src/world/monkeyMoves.js'
import { act, ACTIONS, tempo } from '../../src/world/monkeyActs.js'

const n = new Vector3(0, 1, 0), f = new Vector3(0, 0, 1), r = new Vector3(1, 0, 0), V = () => new Vector3()
const can = canopy(chooseClimbTrees(northTrees([], { spots: [], solid: [] }))), wood = camphorSurface().wood
const finite = o => { o.updateMatrixWorld(true); o.traverseVisible(m => assert.ok(m.matrixWorld.elements.every(Number.isFinite), m.name)) }

// How deep a monkey sinks into the wood of its own tree: its head, body and hips as spheres against the real trunk and forks.
const tri = new Triangle(), near = V(), loc = V(), centre = V()
function sunk(tree, rig) {
  let worst = -9
  rig.root.updateMatrixWorld(true)
  for (const [name, y, z, rad] of [['head', 0, 0, .064], ['body', 0, 0, .036], ['body', -30, 0, .028]]) {
    rig.root.getObjectByName(name).localToWorld(centre.set(0, y, z)).sub(tree.o)
    loc.set(centre.dot(tree.x), centre.dot(tree.n), centre.dot(tree.z)).divideScalar(tree.s)
    const c = Math.cos(tree.turn), s = Math.sin(tree.turn), x = loc.x * c - loc.z * s, zz = loc.x * s + loc.z * c; loc.set(x, loc.y, zz) // into the trunk mesh's own turn
    let d = 9; for (const t of wood) { tri.set(t.a, t.b, t.c); tri.closestPointToPoint(loc, near); d = Math.min(d, near.distanceTo(loc)) }
    worst = Math.max(worst, rad - d * tree.s)
  }
  return worst
}

test('paws land centred under the shoulders and hips and stay where they land', () => {
  for (const mode of [WALK, DASH]) {
    const P = makePose(), G = makeGait(), at = V(), down = [null, null, null, null], spans = [[], [], [], []]
    for (let i = 0; i < 900; i++) { at.z += .004
      gait(P, G, (ahead, side, out) => out.copy(at).addScaledVector(f, ahead).addScaledVector(r, side), f, n, .004, mode)
      if (i < 120) { G.held.forEach((h, k) => { down[k] = null }); continue }
      for (let k = 0; k < 4; k++) { const paw = k < 2 ? P.hand[k] : P.foot[k - 2]
        if (P.plant[k]) { if (down[k]) assert.ok(paw.distanceTo(down[k]) < 1e-9, 'a planted paw slid'); down[k] = paw.clone(); spans[k].push(paw.z - at.z) } else down[k] = null } }
    spans.forEach((s, k) => { const mid = (Math.max(...s) + Math.min(...s)) / 2; assert.ok(Math.abs(mid - (k < 2 ? FORE : HIND)) < .01, `paw ${k} centred at ${mid}`) })
  }
})
test('no monkey sinks into its tree on a bough, under it, on the bark, by the tail or landing', () => {
  const rig = forestMonkey('capuchin'), P = makePose(), F = { o: V(), f: V(), n: null, gaze: null }
  for (const tree of can.trees.slice(0, 4)) for (const lane of [tree.main, tree.high].filter(Boolean)) {
    F.n = tree.n; const check = (what, u) => { rig.reset(); rig.set(P, 1 / 60, 1); const d = sunk(tree, rig); assert.ok(d < .004, `${what} at ${u.toFixed(2)} on lane ${lane.id}: ${d.toFixed(3)} deep`) }
    for (const u of [lane.sit, (lane.sit + .95) / 2, .92]) for (const turn of [1, -1]) { lane.at(u, .98, F.o); F.f.crossVectors(tree.n, lane.dir).multiplyScalar(turn)
      for (const name of ['idle', 'eat', 'scratch', 'nap', 'wave', 'peek', 'stretch']) for (const s of [.6, 1.5]) { act(P, name, F, s, 3); check(name, u) } }
    const G = makeGait(); for (let u = lane.stand; u < .95; u += .06) { gait(P, G, (a, b, out) => lane.at(u + a / lane.length, .96, out).addScaledVector(r.crossVectors(tree.n, lane.dir), b), lane.dir, tree.n, .06 * lane.length, DASH); check('run', u) }
    r.set(1, 0, 0)
    for (let u = lane.hang; u < .93; u += .05) { tailHang(P, lane, u, u * 9, F.f); check('tail-hang', u) }
    if (!lane.high) for (let go = 0; lane.hang + go / lane.length < .9; go += .02) { underswing(P, lane, lane.hang, go, 1); check('underswing', lane.hang + go / lane.length) }
  }
  for (const tree of can.trees.slice(0, 4)) for (const ang of [1, 1.6, -1.6, 2.4]) for (let y = MOUNT; y < .56; y += .021) { scramble(P, can, tree, y, ang, y); rig.reset(); rig.set(P, 1 / 60, 1); const d = sunk(tree, rig); assert.ok(d < .004, `scramble at ${y.toFixed(2)}: ${d.toFixed(3)} deep`) }
})
test('hands keep hold: under the bough, on the vine and on the bark', () => {
  const rig = forestMonkey('capuchin'), P = makePose(), lane = can.trees[0].main, v = can.vines[0], paw = V()
  const held = (i, at) => { const name = i < 2 ? 'hand' : 'foot'; rig.root.updateMatrixWorld(true); rig.root.getObjectByName(name + (i % 2 ? 1 : -1)).getWorldPosition(paw); return paw.distanceTo(at) }
  for (const fps of [30, 60, 120]) {
    rig.reset(); let go = 0; for (let i = 0; i < fps; i++) { go += .35 / fps; underswing(P, lane, lane.hang, go, 1); rig.set(P, 1 / fps, i / fps); for (const k of [0, 1]) if (P.plant[k] && i > fps / 5) assert.ok(held(k, P.hand[k]) < .006, `swing grip slipped ${held(k, P.hand[k])} at ${fps}`) }
    rig.reset(); for (let i = 0; i < fps * 2; i++) { v.owner = 'x'; v.spin = 2 * Math.cos(i / fps * 4.4); v.angle = .5 * Math.sin(i / fps * 4.4); onVine(P, v, 1, i / fps); rig.set(P, 1 / fps, i / fps); if (i > fps / 5) assert.ok(held(0, P.hand[0]) < .006, 'vine grip slipped') }
  }
  v.owner = null; v.angle = v.spin = 0
})
test('every action the monkeys had, and the new ones, plays on ground and bough with the right prop', () => {
  const lane = can.trees[0].main, bough = { o: lane.at(.7, .98, V()), f: V().crossVectors(can.trees[0].n, lane.dir), n: can.trees[0].n, gaze: null }, ground = { o: V(), f, n, gaze: r }
  for (const kind of ['capuchin', 'silver']) { const rig = forestMonkey(kind), P = makePose(), see = name => rig.root.getObjectByName(name)?.visible ?? false
    for (const name of ACTIONS) for (const F of [ground, bough]) for (let s = 0; s <= 4; s += .2) {
      act(P, name, F, s, 4, 2, kind === 'silver'); rig.set(P, .05, s); finite(rig.root)
      if (s > .3 && s < 3.7) { assert.equal(see('persimmon'), name === 'eat', name); assert.equal(see('maple'), ['leaf', 'mischief', 'inspect'].includes(name), name); assert.equal(see('moonleaf'), kind === 'silver' && name === 'moonleaf', name) }
    }
  }
  assert.equal(new Set(ACTIONS).size, ACTIONS.length)
  for (const name of ['shake', 'inspect', 'acorn', 'catch', 'distracted', 'gust', 'mischief', 'moonleaf', 'companion', 'friendship', 'bow', 'copycat', 'eat', 'leaf', 'forage', 'scratch', 'groom', 'tail', 'nap', 'yawn', 'stretch', 'wave', 'peek', 'listen', 'contemplate', 'look']) assert.ok(ACTIONS.includes(name), name)
  assert.ok(tempo('eat', 0) < .62 && tempo('catch', 0) > .66 && tempo('eat', 4) < tempo('eat', 0))
})
test('leaps, rolls and landings join up without a jump', () => {
  const P = makePose(), p0 = V(), p1 = new Vector3(0, .1, .5), was = V(), flat = (a, b, out) => out.set(b, 0, a)
  for (const move of [u => leap(P, p0, p1, .1, u, f, n), u => roll(P, p0, f, n, u), u => crouch(P, flat, f, n, u)]) { move(0); was.copy(P.p); for (let u = .01; u <= 1; u += .01) { move(u); assert.ok(P.p.distanceTo(was) < .03 && P.p.toArray().every(Number.isFinite)); was.copy(P.p) } }
  leap(P, p0, p1, .1, 1, f, n); assert.ok(P.p.distanceTo(p1) < 1e-9); assert.ok(CLEAR > .08 && RUNG > 0)
})
test('one long frame and two rigs: everything stays finite and separate', () => {
  const a = forestMonkey('capuchin'), b = forestMonkey('capuchin'), P = makePose(); act(P, 'wave', { o: V(), f, n, gaze: null }, 1, 3)
  a.set(P, 1, 0); a.set(P, 60, 1); a.set(P, 0, 2); finite(a.root)
  act(P, 'nap', { o: new Vector3(2, 0, 0), f, n, gaze: null }, 1, 3); b.set(P, .016, 0)
  assert.equal(a.root.getObjectByName('head').children[0].geometry, b.root.getObjectByName('head').children[0].geometry)
  assert.ok(a.root.position.distanceTo(b.root.position) > 1.5); for (const gone of ['seat', 'arm1', 'arm-1']) assert.equal(a.root.getObjectByName(gone), undefined)
})
