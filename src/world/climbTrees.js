// The camphors the monkeys live in: which trees carry boughs, which of them link up into twos, threes and fours by a
// swinging vine, where a monkey can be on them, and who is there now. Placement is pure and seeded by the wood itself,
// after every approved pass: no tree moves (docs/camphor-forest.md).
//   chooseClimbTrees(trees, o)   chains of two to four neighbours with clear air between them, and single trees
//   canopy(groups)               lanes (boughs), trunks, vines, their meshes and the one register of who holds what
import * as THREE from 'three'
import { R, height, place, pathDir } from '../world.js'
import { BLOCKERS, insideBlocker } from './blockers.js'
import { northWalks } from './northWood.js'
import { walks as groveWalks } from './forestLayout.js'
import { boughCurve, boughRadius, buildBoughs, disposeBoughs, give, SOLO } from '../art/trees/boughs.js'
import { climbMaterial } from '../art/trees/climbers.js'
import { swingVineGeo } from '../art/trees/vines.js'
import { trunkTable, trunkRadius } from '../art/trees/bark.js'

const V = () => new THREE.Vector3(), { max, min, hypot, atan2, abs, cos, sin, PI } = Math
export const GAP = .44, VINE = .76, HOOK = .62, GRIP = .5 // between tips; the vine, its hook above the tips, and the hold
const isCamphor = t => t.id === 'treeCamphor' || t.role === 'edge'
const trunkR = t => .16 * t.s
export const SIZES = { 4: 2, 3: 3, 2: 7, 1: 15 } // the most groups of each size
const NEAR = 1.36, FAR = 1.95, SWING = 1.25 // linked trunks' distance; the least angle between two linking boughs (radians)

/** trees: every trunk ({ n, s, spin, id | role }). avoid: a Set of trees other animals use.
 *  Returns [{ trees: [t…] in chain order, high: [bearing | null…], main }]: bearings are unit vectors along the ground. */
export function chooseClimbTrees(trees, { avoid = new Set(), sizes = SIZES } = {}) {
  if (!northWalks.length || !trees.length) return []
  const solid = BLOCKERS.filter(b => b.kind !== 'tree' && b.what !== 'camphorLog')
  const all = trees.map((t, i) => ({ t, i, up: t.n.clone().normalize(), o: t.n.clone().normalize().multiplyScalar(R + height(t.n) - .02) }))
  const road = Array.from({ length: 720 }, (_, i) => pathDir(i / 720 * PI * 2).normalize())
  const walks = [...northWalks, ...groveWalks].flatMap(w => w.getSpacedPoints(90)).map(p => p.normalize()).concat(road)
  const big = all.filter(({ t }) => isCamphor(t) && t.s > .85), picks = big.filter(({ t }) => !avoid.has(t))
  // the stretches of path that run through the wood
  const path = walks.filter(w => big.some(({ up }) => up.distanceToSquared(w) < (1.7 / R) ** 2))
  const gapTo = (list, n) => { let d = 9; for (const p of list) d = min(d, p.distanceToSquared(n)); return Math.sqrt(d) * R }
  // a point keeps clear of every other trunk, of saplings' low crowns, and of buildings and stones
  const open = (p, a, b, room) => { for (const q of all) if (q !== a && q !== b && q.o.distanceToSquared(p) <= ((q.t.role === 'sapling' ? .34 : trunkR(q.t)) + room) ** 2) return false; return true }
  const p = V(), n = V()
  function clearLink(a, b, d) {
    n.addVectors(a.o, b.o).normalize(); if (gapTo(path, n) > 2.6) return false
    const bough = (d - GAP) / 2
    for (let k = 1; k < 12; k++) {
      p.lerpVectors(a.o, b.o, k / 12); n.copy(p).normalize(); const s = d * k / 12
      if (!open(p, a, b, .2) || insideBlocker(n, { list: solid, grow: .12 })) return false
      // villagers walk under the vine, never under a bough where a monkey might hang
      if ((s < bough || s > d - bough) && gapTo(walks, n) <= .24) return false
    }
    return true
  }
  const along = (a, b) => b.o.clone().sub(a.o).projectOnPlane(a.up).normalize()
  const links = []
  for (let i = 0; i < picks.length; i++) for (let j = i + 1; j < picks.length; j++) {
    const a = picks[i], b = picks[j], d = a.o.distanceTo(b.o)
    if (d < NEAR || d > FAR || abs(a.o.length() - b.o.length()) > .2 || !clearLink(a, b, d)) continue
    links.push({ a, b, d, mid: a.o.clone().add(b.o).multiplyScalar(.5) })
  }
  const linkOf = (a, b) => links.find(l => l.a === a && l.b === b || l.a === b && l.b === a)
  const from = a => links.flatMap(l => l.a === a ? [l.b] : l.b === a ? [l.a] : [])
  // how near two links pass each other: their monkeys must never meet in the air
  const apart = (k, l) => { let d = 9; const q = V()
    for (let i = 0; i <= 8; i++) { p.lerpVectors(k.a.o, k.b.o, i / 8); for (let j = 0; j <= 8; j++) d = min(d, p.distanceTo(q.lerpVectors(l.a.o, l.b.o, j / 8))) } return d }
  // every chain of this many trees that turns gently enough at each tree for two boughs side by side
  function chains(size) {
    const out = []
    const grow = line => {
      if (line.length === size) { if (line[0].i < line[size - 1].i) out.push(line); return }
      const end = line[line.length - 1], last = line[line.length - 2]
      for (const next of from(end)) {
        if (line.includes(next)) continue
        if (last && along(end, last).angleTo(along(end, next)) < SWING) continue
        const l = linkOf(end, next); if (line.slice(0, -2).some((q, k) => apart(l, linkOf(q, line[k + 1])) < .6)) continue
        grow([...line, next])
      }
    }
    for (const a of picks) grow([a]); return out
  }
  const used = new Set(), taken = [], groups = []
  const free = (a, dir, reaches, skip) => reaches.every(r => { p.copy(a.o).addScaledVector(dir, r * a.t.s); n.copy(p).normalize()
    return open(p, a, null, .2) && !insideBlocker(n, { list: solid, grow: .1 }) && gapTo(walks, n) > .2 && taken.every(l => skip.includes(l) || lineGap(l, p) > .45) })
  const lineGap = (l, q) => { let d = 9; for (let i = 0; i <= 8; i++) d = min(d, p2.lerpVectors(l.a.o, l.b.o, i / 8).distanceTo(q)); return d }, p2 = V()
  // the bearing with the most room round it, well away from the boughs already on this tree
  function bearing(a, others, reaches, wide) {
    const e = V().set(0, 1, 0).cross(a.up).normalize(), f = e.clone().cross(a.up); let best = null
    const own = taken.filter(l => l.a === a || l.b === a)
    for (let k = 0; k < 16; k++) { const dir = e.clone().multiplyScalar(cos(k * PI / 8)).addScaledVector(f, sin(k * PI / 8)), turn = min(PI, ...others.map(o => o.angleTo(dir)))
      if (turn < wide || !free(a, dir, reaches, own)) continue
      if (!best || turn > best.turn + 1e-6) best = { dir, turn } }
    return best?.dir ?? null
  }
  function add(line, main = null) {
    const own = line.slice(1).map((b, k) => linkOf(line[k], b)); taken.push(...own); for (const a of line) used.add(a)
    groups.push({ line, trees: line.map(a => a.t), main, mid: line.reduce((v, a) => v.add(a.o), V()).divideScalar(line.length), high: null })
  }
  for (const size of [4, 3, 2]) {
    const all = sizes[size] ? chains(size).map(line => { const own = line.slice(1).map((b, k) => linkOf(line[k], b))
      return { line, own, mid: own.reduce((v, l) => v.add(l.mid), V()).divideScalar(own.length), fit: own.reduce((x, l) => x + abs(l.d - 1.65), 0) / own.length } }) : []
    for (let left = sizes[size] || 0; left > 0; left--) {
      let best = null
      for (const c of all) {
        if (c.line.some(a => used.has(a)) || c.own.some(l => taken.some(k => apart(l, k) < .6))) continue
        // spread out: far from the others, further still from those of its own size
        let far = 5, kin = 7; for (const g of groups) { const d = g.mid.distanceTo(c.mid); far = min(far, d); if (g.line.length === size) kin = min(kin, d) }
        const score = c.fit - .25 * far - .15 * kin; if (!best || score < best.score - 1e-9) best = { score, c }
      }
      if (!best) break
      add(best.c.line)
    }
  }
  // single trees fill the paths that still have no climbing tree close by
  const reach = path.map(w => { let d = 9; for (const a of used) d = min(d, a.up.distanceTo(w) * R); return d }), tried = new Set(used)
  for (let left = sizes[1] || 0; left > 0;) {
    let best = null
    for (const a of picks) { if (tried.has(a)) continue; let gain = 0, near = 9
      for (const b of used) near = min(near, a.o.distanceTo(b.o)); if (near < 1.4) continue
      for (let i = 0; i < path.length; i++) if (reach[i] > 1.4) gain += max(0, reach[i] - max(1.4, a.up.distanceTo(path[i]) * R))
      if (gain > .5 && (!best || gain > best.gain)) best = { a, gain } }
    if (!best) break
    tried.add(best.a); const main = bearing(best.a, [], [.3, .5, SOLO + .1], 0); if (!main) continue
    add([best.a], main); left--; path.forEach((w, i) => { reach[i] = min(reach[i], best.a.up.distanceTo(w) * R) })
  }
  for (const g of groups) g.high = g.line.map((a, k) => bearing(a, g.main ? [g.main] : [g.line[k - 1], g.line[k + 1]].filter(Boolean).map(b => along(a, b)), [.3, .5], 1.15))
  return groups.map(({ trees, main, high }) => ({ trees, main, high }))
}

const N = 32, VIEW = (8.5 / R) ** 2 // samples along a bough; how far one shows over the planet's edge
// a bough's centreline, sampled evenly along it in its own frame. Every higher bough shares one set
const higher = { points: null, length: 0 }
function sampled(high, reach) {
  if (high && higher.points) return higher
  const curve = boughCurve(high, reach); curve.arcLengthDivisions = 64
  const out = { points: curve.getSpacedPoints(N), length: curve.getLength() }
  return high ? Object.assign(higher, out) : out
}
/** One bough in planet space, in its tree's own bearings. u runs from the trunk (0) to the tip (1). */
function makeLane(tree, high, dir, reach, id) {
  const { points, length: long } = sampled(high, reach), pts = [], rad = [], sag = [], v = V(), away = [], z = dir.clone().cross(tree.n).normalize(), x = tree.n.clone().cross(z).normalize()
  const at = (a, b, c) => V().copy(tree.o).addScaledVector(x, a * tree.s).addScaledVector(tree.n, b * tree.s).addScaledVector(z, c * tree.s)
  for (let i = 0; i <= N; i++) { v.copy(points[i]); const d = hypot(v.x, v.z)
    away.push(d * tree.s); sag.push(give(d) * tree.s); rad.push(boughRadius(i / N, high ? .042 : .047, high ? .017 : .021) * tree.s); pts.push(at(v.x, v.y, v.z)) }
  const length = long * tree.s, lane = { id, tree, high, length, reach, dip: 0, vel: 0, load: 0, link: null, dir: pts[N].clone().sub(pts[8]).projectOnPlane(tree.n).normalize() }
  lane.matrix = new THREE.Matrix4().makeBasis(x, tree.n, z).scale(v.set(tree.s, tree.s, tree.s)).setPosition(tree.o)
  lane.ang = atan2(lane.dir.dot(tree.z), lane.dir.dot(tree.x)) // its bearing round the trunk, as trunk() counts them
  // the nearest a monkey's ears, or a hanging body, may come to the trunk
  const first = room => { for (let i = 0; i <= N; i++) if (away[i] > trunkR(tree) + room) return i / N; return .6 }
  lane.sit = first(high ? .15 : .125); lane.stand = first(.17) // on all fours, head toward the trunk
  lane.hang = first(.13)
  /** the bough at u, `lift` radii above its centre (negative: below) */
  lane.at = (u, lift, out) => { const f = max(0, min(1, u)) * N, i = min(N - 1, f | 0), k = f - i
    out.lerpVectors(pts[i], pts[i + 1], k)
    return out.addScaledVector(tree.n, (rad[i] + (rad[i + 1] - rad[i]) * k) * lift - lane.dip * (sag[i] + (sag[i + 1] - sag[i]) * k)) }
  tree.lanes.push(lane); return lane
}
/** any big camphor's frame, +x toward `other`: enough for trunk() and scramble() */
export const trunkFrame = (t, other) => makeTree(t, other, -1)
function makeTree(t, toward, i) {
  const { pos: o, q } = place(t.n, -.02, t.spin), n = o.clone().normalize(), p = place(toward, -.02).pos, x = p.sub(o).projectOnPlane(n).normalize(), z = x.clone().cross(n).normalize()
  const local = x.clone().applyQuaternion(q.clone().invert())
  return { i, t, group: -1, climber: null, lanes: [], o, n, x, z, s: t.s, turn: atan2(local.z, local.x), at: (a, b, c, out) => out.copy(o).addScaledVector(x, a * t.s).addScaledVector(n, b * t.s).addScaledVector(z, c * t.s) }
}
/** The living canopy: meshes, lanes, vines and the register of who holds which spot. */
export function canopy(groups) {
  const group = new THREE.Group(), trees = [], lanes = [], vines = [], table = trunkTable()
  group.name = 'canopy'
  const grow = (tree, high, dir, reach) => { const l = makeLane(tree, high, dir, reach, lanes.length); lanes.push(l); return l }
  groups.forEach(({ trees: line, main, high }, k) => {
    const own = line.map((t, i) => { const tree = makeTree(t, line.length > 1 ? (line[i + 1] || line[i - 1]).n : t.n.clone().addScaledVector(main, .1), trees.length); tree.group = k; tree.size = line.length; trees.push(tree); return tree })
    for (let i = 0; i + 1 < own.length; i++) {
      const A = own[i], B = own[i + 1], d = A.o.distanceTo(B.o), to = (a, b) => b.o.clone().sub(a.o).projectOnPlane(a.n).normalize()
      const la = grow(A, false, to(A, B), (d - GAP) / 2 / A.s), lb = grow(B, false, to(B, A), (d - GAP) / 2 / B.s)
      const tipA = la.at(.97, 0, V()), tipB = lb.at(.97, 0, V()), hook = tipA.clone().add(tipB).multiplyScalar(.5), n = hook.clone().normalize(), x = tipB.clone().sub(tipA).projectOnPlane(n).normalize()
      hook.addScaledVector(n, HOOK)
      const vine = { k: vines.length, hook, n, x, z: x.clone().cross(n), lanes: [la, lb], angle: 0, spin: 0, owner: null, mesh: null, length: d }; vines.push(vine)
      la.link = { to: lb, vine }; lb.link = { to: la, vine }
    }
    if (own.length === 1) grow(own[0], false, main, SOLO)
    own.forEach((tree, i) => { if (high[i]) grow(tree, true, high[i], 1) })
  })
  let art = null
  if (lanes.length) {
    const boughs = buildBoughs(lanes), vine = swingVineGeo(VINE), mat = climbMaterial()
    group.add(...boughs.meshes)
    for (const v of vines) { v.mesh = new THREE.Mesh(vine, mat); v.mesh.name = 'swingVine'; group.add(v.mesh); poseVine(v) }
    art = { boughs, vine, mat }
  }
  // who holds which stretch of bough: from where a monkey is (v) to where it is going (u)
  const held = [] // { owner, lane, u, v }
  const apart = (h, u) => max(min(h.u, h.v) - u, u - max(h.u, h.v), 0) * h.lane.length
  const register = {
    guests: new Map(), // songbirds sitting on a bough: lane to bird. They leave when it gets busy (forestWildlife.js)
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
    /** has anybody a claim on this bough, or a hand on its trunk? */
    busy(lane) { return !!lane.tree.climber || held.some(h => h.lane === lane) || !!lane.link?.vine.owner },
    leave(owner) { register.release(owner); register.freeBark(owner); for (const v of vines) if (v.owner === owner) v.owner = null },
    get held() { return held },
  }
  /** the bark of a climbing tree at a height (tree space) and bearing (0 = toward the neighbour): point and normal */
  function trunk(tree, y, ang, out, normal) {
    const r = trunkRadius(table, y, ang + tree.turn), c = Math.cos(ang), s = Math.sin(ang), slope = (trunkRadius(table, y + .03, ang + tree.turn) - trunkRadius(table, y - .03, ang + tree.turn)) / .06
    normal?.set(0, 0, 0).addScaledVector(tree.x, c).addScaledVector(tree.z, s).addScaledVector(tree.n, -slope).normalize()
    return tree.at(c * r, y, s * r, out)
  }
  let near = null, inView = null; const frustum = new THREE.Frustum(), eye = new THREE.Matrix4()
  /** where she is: what lies beyond the planet's edge from there is not drawn. null (from the sky): all of it */
  function see(from, camera = null) { near = from; inView = null
    if (camera) { eye.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(group.matrixWorld); inView = frustum.setFromProjectionMatrix(eye) } }
  function update(dt) {
    dt = min(dt, .05)
    for (const l of lanes) { // a soft give at the tip only, never more than .013
      l.vel += ((min(.011, l.load) - l.dip) * 90 - l.vel * 11) * dt; l.dip = max(-.003, min(.013, l.dip + l.vel * dt)); l.load = 0 }
    art?.boughs.update(near, inView)
    for (const v of vines) { if (!v.owner) { v.spin += (-v.angle * 14 - v.spin * 1.1) * dt; v.angle += v.spin * dt }
      if (v.mesh) v.mesh.visible = !near || near.distanceToSquared(v.n) < VIEW; poseVine(v) }
  }
  return { group, trees, lanes, vines, trunk, update, see, register, grip: (v, out) => gripAt(v, GRIP, out),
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
