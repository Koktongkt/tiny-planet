// The camphors the monkeys live in: which pairs carry boughs and a swinging vine, where a monkey can be on them, and
// who is there now. Placement is pure and seeded, after every approved pass: no tree moves (docs/camphor-forest.md).
//   chooseClimbTrees(trees, o)   neighbouring pairs with clear air between them
//   canopy(pairs)                lanes (boughs), trunks, vines, their meshes and the one register of who holds what
import * as THREE from 'three'
import { R, height, place, pathDir } from '../world.js'
import { BLOCKERS, insideBlocker } from './blockers.js'
import { northWalks } from './northWood.js'
import { boughCurves, boughRadius, buildBoughs, disposeBoughs, give } from '../art/trees/boughs.js'
import { climbMaterial } from '../art/trees/climbers.js'
import { swingVineGeo } from '../art/trees/vines.js'
import { trunkTable, trunkRadius } from '../art/trees/bark.js'

const V = () => new THREE.Vector3(), { max, min, hypot, atan2 } = Math
export const GAP = .44, VINE = .76, HOOK = .62, GRIP = .5 // between tips; the vine, its hook above the tips, and the hold
const isCamphor = t => t.id === 'treeCamphor' || t.role === 'edge'
const trunkR = t => .16 * t.s

/** trees: every trunk ({ n, s, spin, id | role }). avoid: a Set of trees other animals use. Returns [{ a, b, sides }] */
export function chooseClimbTrees(trees, { avoid = new Set(), most = 4 } = {}) {
  if (!northWalks.length) return []
  const solid = BLOCKERS.filter(b => b.kind !== 'tree' && b.what !== 'camphorLog')
  const all = trees.map(t => ({ t, o: t.n.clone().normalize().multiplyScalar(R + height(t.n) - .02) }))
  const walks = northWalks.flatMap(w => w.getSpacedPoints(90)).concat(Array.from({ length: 720 }, (_, i) => pathDir(i / 720 * Math.PI * 2))).map(p => p.clone().normalize())
  const north = northWalks.flatMap(w => w.getSpacedPoints(60)).map(p => p.clone().normalize())
  const gapTo = (list, n) => { let d = 9; for (const p of list) d = min(d, p.angleTo(n) * R); return d }
  const picks = all.filter(({ t }) => isCamphor(t) && t.s > .85 && !avoid.has(t)), found = []
  // a point keeps clear of every other trunk, of saplings' low crowns, and of buildings and stones
  const open = (p, skip, room) => all.every(({ t, o }) => skip.includes(t) || o.distanceToSquared(p) > (t.role === 'sapling' ? .34 + room : trunkR(t) + room) ** 2)
  for (let i = 0; i < picks.length; i++) for (let j = i + 1; j < picks.length; j++) {
    const a = picks[i], b = picks[j], d = a.o.distanceTo(b.o)
    if (d < 1.36 || d > 1.95 || Math.abs(a.o.length() - b.o.length()) > .2) continue
    const mid = a.o.clone().add(b.o).normalize(); if (gapTo(north, mid) > 1.9) continue
    let ok = true; const p = V(), n = V(), bough = (d - GAP) / 2
    for (let k = 1; k < 12 && ok; k++) {
      p.lerpVectors(a.o, b.o, k / 12); n.copy(p).normalize(); const s = d * k / 12
      ok = open(p, [a.t, b.t], .2) && !insideBlocker(n, { list: solid, grow: .12 })
      // villagers walk under the vine, never under a bough where a monkey might hang
      if (ok && (s < bough || s > d - bough)) ok = gapTo(walks, n) > .24
    }
    if (!ok) continue
    const sides = [[a, b], [b, a]].map(([t, o]) => { const up = t.o.clone().normalize(), x = o.o.clone().sub(t.o).projectOnPlane(up).normalize(), z = x.clone().cross(up)
      return [1, -1].map(s => ({ s, room: roomAt(t, x, z, s) })).filter(q => q.room > 0).sort((q, r) => r.room - q.room)[0]?.s ?? 0 })
    found.push({ a: a.t, b: b.t, mid, sides, score: Math.abs(d - 1.65) - .3 * sides.filter(Boolean).length - 3 * view(a, b) })
  }
  function roomAt(t, x, z, s) { let room = 9
    for (const u of [.5, 1]) { const p = t.o.clone().addScaledVector(x, -.29 * u * t.t.s).addScaledVector(z, .42 * u * s * t.t.s), n = p.clone().normalize()
      if (!open(p, [t.t], .2) || insideBlocker(n, { list: solid, grow: .1 }) || gapTo(walks, n) < .2) return 0
      for (const q of all) if (q.t !== t.t) room = min(room, q.o.distanceTo(p)) }
    return room }
  // how much of the paths nearby has a clear sight of the swing, past other trunks and the saplings' crowns
  function view(a, b) {
    const eye = V(), to = a.o.clone().add(b.o).multiplyScalar(.5), up = to.clone().normalize(), line = V(), q = V(); to.addScaledVector(up, .7); let near = 0, clear = 0
    for (const w of walks) { const d = w.distanceTo(up) * R; if (d > 3 || d < .7) continue
      near++; eye.copy(w).multiplyScalar(a.o.length() + .6); line.subVectors(to, eye); const len = line.length(); line.divideScalar(len)
      if (all.every(({ t, o }) => { if (t === a.t || t === b.t) return true; q.subVectors(o, eye); const along = q.dot(line); if (along < .25 || along > len) return true
        q.addScaledVector(line, -along); q.addScaledVector(up, -q.dot(up)); return q.length() > (t.role === 'sapling' ? .3 : trunkR(t) + .06) })) clear++ }
    return near ? Math.min(1, clear / near * 1.5) * Math.min(1, near / 25) : 0
  }
  found.sort((p, q) => p.score - q.score); const out = []
  for (const f of found) if (out.length < most && out.every(o => o.a !== f.a && o.b !== f.b && o.a !== f.b && o.b !== f.a && o.mid.angleTo(f.mid) * R > 1.7)) out.push(f)
  return out
}

const N = 32 // samples along a bough
/** One bough in planet space. u runs from the trunk (0) to the tip (1). */
function makeLane(tree, curve, id, high) {
  const pts = [], rad = [], sag = [], v = V(), away = []
  for (let i = 0; i <= N; i++) { curve.getPointAt(i / N, v); const d = high ? hypot(v.x, v.z) : v.x
    away.push(hypot(v.x, v.z) * tree.s); sag.push(give(d) * tree.s); rad.push(boughRadius(i / N, high ? .042 : .047, high ? .017 : .021) * tree.s); pts.push(tree.at(v.x, v.y, v.z, V())) }
  const length = curve.getLength() * tree.s, lane = { id, tree, high, length, dip: 0, vel: 0, load: 0, dir: pts[N].clone().sub(pts[8]).projectOnPlane(tree.n).normalize() }
  // the nearest a monkey's ears, or a hanging body, may come to the trunk
  const first = room => { for (let i = 0; i <= N; i++) if (away[i] > trunkR(tree) + room) return i / N; return .6 }
  lane.sit = first(high ? .15 : .115); lane.stand = first(.17) // on all fours, head toward the trunk
  lane.hang = first(.13)
  /** the bough at u, `lift` radii above its centre (negative: below) */
  lane.at = (u, lift, out) => { const f = max(0, min(1, u)) * N, i = min(N - 1, f | 0), k = f - i
    out.lerpVectors(pts[i], pts[i + 1], k)
    return out.addScaledVector(tree.n, (rad[i] + (rad[i + 1] - rad[i]) * k) * lift - lane.dip * (sag[i] + (sag[i + 1] - sag[i]) * k)) }
  return lane
}
/** any big camphor's frame, +x toward `other`: enough for trunk() and scramble() */
export const trunkFrame = (t, other) => makeTree(t, { n: other }, 0, -1).tree
function makeTree(t, other, side, i) {
  const { pos: o, q } = place(t.n, -.02, t.spin), n = o.clone().normalize(), p = place(other.n, -.02).pos, x = p.sub(o).projectOnPlane(n).normalize(), z = x.clone().cross(n).normalize()
  const local = x.clone().applyQuaternion(q.clone().invert())
  const tree = { i, t, climber: null, o, n, x, z, s: t.s, turn: atan2(local.z, local.x), at: (a, b, c, out) => out.copy(o).addScaledVector(x, a * t.s).addScaledVector(n, b * t.s).addScaledVector(z, c * t.s) }
  return { tree, side }
}
/** The living canopy: meshes, lanes, vines and the register of who holds which spot. */
export function canopy(pairs) {
  const group = new THREE.Group(), trees = [], lanes = [], vines = [], specs = [], table = trunkTable()
  group.name = 'canopy'
  pairs.forEach(({ a, b, sides }, k) => {
    const ends = [makeTree(a, b, sides[0], k * 2), makeTree(b, a, sides[1], k * 2 + 1)], reach = d => (d - GAP) / 2, d = ends[0].tree.o.distanceTo(ends[1].tree.o)
    for (const { tree, side } of ends) {
      const r = reach(d) / tree.s, { main, high } = boughCurves(r, side || 1); tree.pair = k
      tree.main = makeLane(tree, main, lanes.length, false); lanes.push(tree.main)
      tree.high = side ? makeLane(tree, high, lanes.length, true) : null; if (tree.high) lanes.push(tree.high)
      specs.push({ matrix: new THREE.Matrix4().makeBasis(tree.x, tree.n, tree.z).scale(new THREE.Vector3(tree.s, tree.s, tree.s)).setPosition(tree.o), scale: tree.s, reach: r, side: side || 1, seed: 3 + k * 5 + tree.i, lanes: [tree.main.id, tree.high?.id].filter(q => q !== undefined) })
      trees.push(tree)
    }
    const [A, B] = ends.map(e => e.tree), tipA = A.main.at(.97, 0, V()), tipB = B.main.at(.97, 0, V()), hook = tipA.clone().add(tipB).multiplyScalar(.5), n = hook.clone().normalize(), x = tipB.clone().sub(tipA).projectOnPlane(n).normalize()
    hook.addScaledVector(n, HOOK)
    vines.push({ k, hook, n, x, z: x.clone().cross(n), ends: [A, B], angle: 0, spin: 0, owner: null, mesh: null, length: d })
    A.vine = B.vine = vines[k]; A.other = B; B.other = A
  })
  let art = null
  if (pairs.length) {
    const boughs = buildBoughs(specs), vine = swingVineGeo(VINE), mat = climbMaterial()
    const body = new THREE.Mesh(boughs.body, boughs.mats.body), ink = new THREE.Mesh(boughs.outline, boughs.mats.ink)
    body.name = 'boughs'; ink.name = 'boughInk'; group.add(body, ink)
    for (const v of vines) { v.mesh = new THREE.Mesh(vine, mat); v.mesh.name = 'swingVine'; group.add(v.mesh); poseVine(v) }
    art = { boughs, vine, mat }
  }
  // who holds which stretch of bough: from where a monkey is (v) to where it is going (u)
  const held = [] // { owner, lane, u, v }
  const apart = (h, u) => max(min(h.u, h.v) - u, u - max(h.u, h.v), 0) * h.lane.length
  const register = {
    /** may `owner` be at u on this lane? */
    free(owner, lane, u, room = .2) { return held.every(h => h.owner === owner || h.lane !== lane || apart(h, u) >= room) },
    /** is the way from u0 to u1 clear of everybody else? */
    clear(owner, lane, u0, u1, room = .16) { const lo = min(u0, u1), hi = max(u0, u1); return held.every(h => h.owner === owner || h.lane !== lane || max(min(h.u, h.v) - hi, lo - max(h.u, h.v)) * lane.length >= room) },
    /** take u, arriving from `from` (default: where the owner is now, or u) */
    claim(owner, lane, u, room, from = null) { if (!register.free(owner, lane, u, room)) return false
      const h = held.find(q => q.owner === owner && q.lane === lane); if (h) h.u = u; else held.push({ owner, lane, u, v: from ?? u }); return true },
    /** the owner has moved along to u */
    at(owner, lane, u) { const h = held.find(q => q.owner === owner && q.lane === lane); if (h) h.v = u },
    /** let go of every spot but those on `keep`. */
    release(owner, keep = null) { for (let i = held.length - 1; i >= 0; i--) if (held[i].owner === owner && held[i].lane !== keep) held.splice(i, 1) },
    claimVine(owner, vine) { if (vine.owner && vine.owner !== owner) return false; vine.owner = owner; return true },
    /** one monkey at a time on a trunk */
    claimBark(owner, tree) { if (tree.climber && tree.climber !== owner) return false; tree.climber = owner; return true },
    freeBark(owner) { for (const t of trees) if (t.climber === owner) t.climber = null },
    leave(owner) { register.release(owner); register.freeBark(owner); for (const v of vines) if (v.owner === owner) v.owner = null },
    get held() { return held },
  }
  /** the bark of a climbing tree at a height (tree space) and bearing (0 = toward the neighbour): point and normal */
  function trunk(tree, y, ang, out, normal) {
    const r = trunkRadius(table, y, ang + tree.turn), c = Math.cos(ang), s = Math.sin(ang), slope = (trunkRadius(table, y + .03, ang + tree.turn) - trunkRadius(table, y - .03, ang + tree.turn)) / .06
    normal?.set(0, 0, 0).addScaledVector(tree.x, c).addScaledVector(tree.z, s).addScaledVector(tree.n, -slope).normalize()
    return tree.at(c * r, y, s * r, out)
  }
  function update(dt) {
    dt = min(dt, .05)
    for (const l of lanes) { // a soft give at the tip only, never more than .013
      l.vel += ((min(.011, l.load) - l.dip) * 90 - l.vel * 11) * dt; l.dip = max(-.003, min(.013, l.dip + l.vel * dt)); l.load = 0; if (art) art.boughs.dip[l.id] = l.dip }
    for (const v of vines) { if (!v.owner) { v.spin += (-v.angle * 14 - v.spin * 1.1) * dt; v.angle += v.spin * dt } poseVine(v) }
  }
  return { group, trees, lanes, vines, trunk, update, register, grip: (v, out) => gripAt(v, GRIP, out),
    dispose() { if (!art) return; disposeBoughs(art.boughs); art.vine.dispose(); art.mat.dispose(); group.clear(); art = null } }
}
const _x = V(), _y = V(), _m = new THREE.Matrix4()
/** a point `d` down the vine */
export const gripAt = (v, d, out) => out.copy(v.hook).addScaledVector(v.n, -Math.cos(v.angle) * d).addScaledVector(v.x, Math.sin(v.angle) * d)
function poseVine(v) {
  if (!v.mesh) return
  const c = Math.cos(v.angle), s = Math.sin(v.angle)
  _y.copy(v.n).multiplyScalar(c).addScaledVector(v.x, -s); _x.copy(v.x).multiplyScalar(c).addScaledVector(v.n, s)
  v.mesh.position.copy(v.hook); v.mesh.quaternion.setFromRotationMatrix(_m.makeBasis(_x, _y, v.z))
}
