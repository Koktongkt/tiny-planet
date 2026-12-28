import {wearDistance} from './coastWalk.js'
// The planet's ground mesh (look A, "clay diorama"): one welded icosphere so light rolls smoothly over the hills, painted
// in her yard's warm greens; rock (the cliff faces) keeps flat facets. Pure: App.jsx passes the colour rules it owns.
// Spec: docs/superpowers/specs/2026-11-25-ground-water-look-design.md
import * as THREE from 'three'
import { weld } from '../memory/paintedBatch.js'
import { R, ZONES, zv, pathDir, distToCurve, streamDir } from '../world.js'
import { OLD_WORLD } from './flag.js'
import { visualGround, shoreAt, SHORE_RUNS, SHORE_POINTS, WATER_DROP } from './shore.js'
import { mulberry32 } from './scatter.js'
import { keeperRockiness } from './keeperLayout.js'
import { sandAt, sandColour, sandy, wideSand } from './sandyCoast.js'

const ss = (a, b, t) => { t = Math.min(1, Math.max(0, (t - a) / (b - a))); return t * t * (3 - 2 * t) }
const SUN = new THREE.Color('#b8dc62'), GRASS = new THREE.Color('#82c34a'), SHADE = new THREE.Color('#5aa26a')
// slow painted patches (two octaves of sin noise on the unit sphere)
const patch = (v) => Math.sin(v.x * 7.1 + Math.sin(v.z * 5.3) * 1.4) * Math.cos(v.z * 6.7 - v.x * 2.1) * 0.6 + Math.sin(v.y * 13 + v.x * 9) * Math.sin(v.z * 11) * 0.4

// warm grass: sunny yellow-green on tops, cool blue-green in hollows, soft patches between
export function grassColour(v, out, h = visualGround(v)) {
  const p = patch(v)
  return out.copy(SHADE).lerp(GRASS, ss(-0.12, 0.25, h + 0.14 * p)).lerp(SUN, ss(0.3, 1.1, h + 0.18 * p))
}

// the meadow's green beside water (the ground's own tint there: groundPaint in App.jsx)
const WATERSIDE = new THREE.Color('#6aa95a'), _turf = new THREE.Color()
const TRAIL = new THREE.Color('#dfc58f')
const SOIL = new THREE.Color('#d08f55'), SOIL_LO = new THREE.Color('#a8673a')
// the same bank under the sandy edge of the open coast (sandyCoast.js)
const SAND_BANK = new THREE.Color('#dfb980'), SAND_LO = new THREE.Color('#bd9058'), _sand = new THREE.Color()
// under Keeper's Peak the river cuts through rock, so its bank wall is wet stone rather than orange soil
const STONE = new THREE.Color('#77736a'), STONE_LO = new THREE.Color('#4e4b46'), _stone = new THREE.Color(), _soil = new THREE.Color()
// The sea's bank (and the rock under Keeper's Peak), as an offset from the drawn ground at signed shore distance w (world
// units, + on land): a rounded lip (~0.03) just inland, then a steep rounded wall down past the drawn water.
// Fades out by w = -0.6 (under water) so the band's edge never shows.
export function bankOffset(w) {
  if (w > 0.6 || w < -0.6) return 0
  const fade = ss(-0.6, -0.45, w)
  return 0.03 * Math.exp(-(((w - 0.06) / 0.03) ** 2)) - (WATER_DROP + 0.09) * ss(0.035, -0.02, w) * fade
}
// By the south station the rows of the ground's mesh lie along the shore, so the soil's upper edge moved a whole row at a
// time and left wide square blocks. There (0 to 1) it wavers and fades, to match the streaks on the rest of the coast.
const blocky = (n) => ss(.68, .5, Math.abs(Math.atan2(n.x, n.z) + 1.45))
const waver = (n) => { const lon = Math.atan2(n.x, n.z); return .015 * (Math.sin(lon * 215 + 2 * Math.sin(lon * 37)) + .4 * Math.sin(lon * 83)) }
export const bankIsSoil = (w) => w < 0.035 && w > -0.05

// The river's, the pool's and the lake's bank: the meadow slopes down to the waterline and on under the water, with
// pebbles along most of it and turf to the water between them. bankEdge.js draws both. KT, 24 December 2026.
const TAU = Math.PI * 2
// where the ground draws its own edge: every bank but the sea's and the rock under Keeper's Peak
export const turfBank = (n) => { const { i } = shoreAt(n, _at); return i >= 0 && bankTable().sea[i] < .5 && keeperRockiness(n) < .1 }
// Where the river's two banks end and the coast begins, by the railway bridge. The coast takes on its own look over the
// first SEA_JOIN world units from there.
const SEA_JOIN = [.15, .7]
export const RIVER_ENDS = SHORE_RUNS.filter(r => r.kind === 'river').map(r => r.pts.at(-1)).filter(p => p.station > .75).map(p => p.n)
const fromRiver = (n) => Math.min(...RIVER_ENDS.map(e => e.angleTo(n))) * R
const bend = (u) => { const [a, b, c] = [-.018, 0, .018].map(d => streamDir(Math.min(1, Math.max(0, u + d)) * TAU).normalize()), run = a.distanceTo(c); return a.add(c).addScaledVector(b, -2).divideScalar(run) }
// for each shoreline point: sea, how far it is the coast's bank (1) rather than the river's (0), and pebbly, 0 to 1.
// Pebbles line most of the river and the lake; short grassy breaks interrupt them at uneven intervals, longest on the
// outside of a bend, where a river cuts its bank, and shortest on the inside, where it drops its stones. Own seed.
let table
export function bankTable() {
  if (table) return table
  const sea = Float32Array.from(SHORE_POINTS, p => p.harbour === undefined ? 0 : ss(...SEA_JOIN, fromRiver(p.n))), pebbly = new Float32Array(sea.length), rng = mulberry32(2416)
  let i = 0
  for (const run of SHORE_RUNS) {
    const pts = run.pts.filter(p => !p.channel), at = [0]; for (let k = 1; k < pts.length; k++) at.push(at[k - 1] + pts[k].n.angleTo(pts[k - 1].n) * R)
    const end = at.at(-1), breaks = []
    if (run.kind === 'river' || run.kind === 'lake') for (let from = .5 + 1.4 * rng(); from < end;) {
      const p = pts[at.findIndex(d => d >= from)], inside = p.station === undefined ? 0 : bend(p.station).dot(p.out)
      const long = (.3 + .75 * rng()) * Math.max(.5, Math.min(1.9, 1 - 4 * inside))
      if (from + long < end - .3) breaks.push([from, from + long])
      from += long + 1.2 + 1.9 * rng() ** 1.3
    }
    pts.forEach((p, k) => { const d = at[k]; pebbly[i + k] = (1 - sea[i + k]) * breaks.reduce((v, [a, b]) => v * (1 - ss(a - .12, a + .14, d) * ss(b + .12, b - .14, d)), 1) })
    i += pts.length
  }
  return table = { sea, pebbly }
}
// height above the drawn water at distance w from the waterline
const slope = (w, pebbly) => w > 0 ? .062 * (1 - Math.exp(-w / (.055 + .03 * pebbly))) : w * (.55 - .2 * pebbly)
const _at = { d: 0, i: -1 }, _bank = { off: 0, sea: 0, pebbly: 0 }
// the drawn bank at n: off (from the drawn ground vg), sea (0 river, 1 coast) and pebbly
function bankShape(n, w, i, vg, out) {
  out.off = bankOffset(w); out.sea = 1; out.pebbly = 0
  if (i < 0 || Math.abs(w) >= .6) return out
  const p = SHORE_POINTS[i], { sea, pebbly } = bankTable(); out.sea = sea[i]; if (out.sea === 1) return out
  out.pebbly = pebbly[i]
  let to = p.level - WATER_DROP + slope(w, out.pebbly)
  if (w < 0) to += (Math.min(to, vg - .14) - to) * ss(0, -.06, w) // the draped water can stand lower in mid river than at one bank
  const reach = w > 0 ? ss(.32 + .16 * out.pebbly, .04, w) : ss(-.59, -.45, w), soft = (1 - out.sea) * (1 - ss(0, .1, keeperRockiness(n)))
  out.off += ((to - vg) * reach - out.off) * soft
  return out
}
// height of the drawn ground above R, banks included
export function drawnGround(n) { const { d, i } = shoreAt(n, _at), vg = visualGround(n); return vg + bankShape(n, d, i, vg, _bank).off }
// two-pass refinement near water: an edge splits when its midpoint is within 0.6 of a shoreline and it is longer than
// 0.05 world units. The decision is per edge (shared by both its triangles), so the result has no T-junctions.
// sd, near: signed shore distance and nearest shoreline point per vertex, carried through the passes (computed once per vertex)
// Closely sample the stepped fields as well, so a coarse grass triangle cannot cut across a flooded tread.
const meadowCentre = zv(ZONES.meadow)
const terraceCentre = zv(ZONES.terraces)
const terraceLimit = Math.cos(ZONES.terraces.r + .025)
// Equivalent chord threshold for unit vectors, avoiding an acos for every candidate edge.
const minEdgeSquared = 4 * Math.sin(.05 / (2 * R)) ** 2
// Sized arrays, no growing lists or keyed maps: the lists and their keys were the largest garbage of the whole load.
function refine([g, sd, near]) {
  const p = g.attributes.position, idx = g.index.array, a = new THREE.Vector3(), b = new THREE.Vector3()
  // The mesh is closed, so two triangles share each edge. Edges are chained from their lower vertex.
  const most = idx.length / 2, head = new Int32Array(p.count).fill(-1), next = new Int32Array(most), far = new Int32Array(most), split = new Int32Array(most)
  const P = new Float32Array(most * 3), SD = new Float64Array(most), NEAR = new Int32Array(most) // the new points
  let edges = 0, added = 0
  // An endpoint is shared by several edges. Sample the road once per vertex.
  const trailAt = new Uint8Array(p.count)
  const mid = (i, j) => {
    const lo = i < j ? i : j, hi = i < j ? j : i
    for (let e = head[lo]; e >= 0; e = next[e]) if (far[e] === hi) return split[e]
    let m = -1
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, j)
    const onFarm = !OLD_WORLD && a.dot(terraceCentre) > terraceLimit
    if (!trailAt[i]) {
      const meadowPath = !OLD_WORLD && a.dot(meadowCentre) > .71 && distToCurve(a, pathDir, 420) * R < .40
      trailAt[i] = meadowPath || wearDistance(a) < .56 || !OLD_WORLD && wideSand(a) ? 2 : 1
    }
    const trail = trailAt[i] === 2
    if ((trail || onFarm || Math.min(Math.abs(sd[i]), Math.abs(sd[j])) < 0.9) && a.distanceToSquared(b) > minEdgeSquared) {
      const c = a.add(b).normalize(), { d, i: at } = shoreAt(c, _at)
      if (trail || onFarm || Math.abs(d) < 0.6) { m = p.count + added; c.toArray(P, added * 3); SD[added] = d; NEAR[added++] = at }
    }
    far[edges] = hi; split[edges] = m; next[edges] = head[lo]; head[lo] = edges++
    return m
  }
  const mids = new Int32Array(idx.length); let size = idx.length
  for (let t = 0; t < idx.length; t += 3) for (let k = 0; k < 3; k++) if ((mids[t + k] = mid(idx[t + k], idx[t + (k + 1) % 3])) >= 0) size += 3
  const out = new Uint32Array(size); let w = 0
  const tri = (x, y, z) => { out[w++] = x; out[w++] = y; out[w++] = z }
  for (let t = 0; t < idx.length; t += 3) {
    const k = (mids[t] >= 0) + (mids[t + 1] >= 0) + (mids[t + 2] >= 0)
    // rotate so the split edges come first
    let r = 0; if (k === 1 || k === 2) while (!(mids[t + r] >= 0 && (k === 1 || mids[t + (r + 1) % 3] >= 0))) r++
    const s = (r + 1) % 3, u = (r + 2) % 3, A = idx[t + r], B = idx[t + s], C = idx[t + u], m0 = mids[t + r], m1 = mids[t + s], m2 = mids[t + u]
    if (k === 0) tri(A, B, C)
    else if (k === 1) { tri(A, m0, C); tri(m0, B, C) }
    else if (k === 2) { tri(A, m0, C); tri(m0, B, m1); tri(m0, m1, C) }
    else { tri(A, m0, m2); tri(m0, B, m1); tri(m2, m1, C); tri(m0, m1, m2) }
  }
  const joined = (Type, from, extra, each) => { const to = new Type((p.count + added) * each); to.set(from); to.set(extra.subarray(0, added * each), p.count * each); return to }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.BufferAttribute(joined(Float32Array, p.array, P, 3), 3)); o.setIndex(new THREE.BufferAttribute(out, 1))
  return [o, joined(Float64Array, sd, SD, 1), joined(Int32Array, near, NEAR, 1)]
}

// paint(v, colour, drawnHeight): the per-point colour rules (v is the unit direction). isRock(v, faceNormal): rock triangles stay
// faceted. rockPaint(v, faceNormal, colour), optional: recolours rock vertices with the face normal.
let seedGround
export function buildGround({ fine = false, paint, isRock, rockPaint } = {}) {
  if (!seedGround) {
    let g = new THREE.IcosahedronGeometry(1, 64); g.deleteAttribute('normal'); g.deleteAttribute('uv'); g = weld(g, 1e-6)
    const sd = new Float32Array(g.attributes.position.count), near = new Int16Array(sd.length), v = new THREE.Vector3()
    for (let i = 0; i < sd.length; i++) { shoreAt(v.fromBufferAttribute(g.attributes.position, i), _at); sd[i] = _at.d; near[i] = _at.i }
    seedGround = [g, sd, near]
  }
  // Refinement reads the unit mesh. Painting displaces only a private copy.
  const [g, sd, near] = fine ? refine(refine(seedGround)) : [seedGround[0].clone(), seedGround[1], seedGround[2]]
  const p = g.attributes.position, n = new THREE.Vector3(), bankAt = new Float32Array(p.count * 2), col = new Float32Array(p.count * 3), c = new THREE.Color(), coast = new THREE.Color()
  for (let i = 0; i < p.count; i++) {
    n.fromBufferAttribute(p, i).normalize(); const vg = visualGround(n); paint(n, c, vg)
    const w = sd[i], byWater = Math.abs(w) < .6, { off, sea, pebbly } = bankShape(n, w, near[i], vg, _bank), rock = byWater ? keeperRockiness(n) : 0
    bankAt[i * 2] = 1
    if (byWater && (sea > 0 || rock >= .1)) {
      coast.copy(c)
      const even = w > 0 && sea === 1 ? blocky(n) : 0, edge = even ? w + even * waver(n) : w, t = ss(-0.03, 0.03, w)
      let bare = bankIsSoil(w) ? 1 : 0; if (even) bare += (ss(.056, .018, edge) - bare) * even
      if (bare < 1 && edge > 0.03 && edge < 0.1) coast.lerp(SUN, 0.25 * (1 - Math.abs(edge - 0.06) / 0.04)) // the lip catches the light
      if (bare) { _soil.copy(SOIL_LO).lerp(SOIL, t); if (rock > 0) _soil.lerp(_stone.copy(STONE_LO).lerp(STONE, t), rock); coast.lerp(_soil, bare) }
      // the open coast's bank is sand all the way down and on under the water
      if (sea === 1 && w < .04) coast.lerp(_sand.copy(SAND_LO).lerp(SAND_BANK, t), sandy(Math.atan2(n.x, n.z)) * ss(.04, .015, w))
    }
    if (byWater && rock < .1 && sea < 1) {
      // the meadow's colour runs on under the water; the ground's shader draws the bank over it, fading into the coast
      bankAt[i * 2] = w + 2 * rock; bankAt[i * 2 + 1] = sea > 0 ? -sea : pebbly
      if (w < .06 && w > -.2) c.lerp(grassColour(n, _turf, vg).lerp(WATERSIDE, .28), ss(.06, .02, w))
      if (sea > 0) c.lerp(coast, sea)
    } else if (byWater) c.copy(coast)
    if (!OLD_WORLD && w > .015) { const sand = sandAt(n); if (sand) c.lerp(sandColour(n, _sand), sand * ss(.015, .04, w)) }
    if (w > .04) {
      const d = wearDistance(n)
      if (d < .26) {
        const grain = Math.sin(n.x*185+n.z*88)*Math.sin(n.y*196-n.z*94)
        c.lerp(TRAIL, (.75+.065*grain)*ss(.229+.017*grain,.06,d)*ss(.04,.19,w))
      }
    }
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b
    n.multiplyScalar(R + vg + off); p.setXYZ(i, n.x, n.y, n.z)
  }
  g.setAttribute('bankAt', new THREE.BufferAttribute(bankAt, 2))
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals()
  return facetRock(g, isRock, rockPaint)
}

// rock triangles get their own vertices with the face normal (flat facets), everything else stays shared and smooth
function facetRock(g, isRock, rockPaint) {
  const p = g.attributes.position, nr = g.attributes.normal, cl = g.attributes.color, idx = g.index.array
  const a = new THREE.Vector3(), b = new THREE.Vector3(), cc = new THREE.Vector3(), f = new THREE.Vector3(), mid = new THREE.Vector3(), col = new THREE.Color()
  const rock = new Uint8Array(idx.length / 3), out = new Uint32Array(idx.length); let next = p.count, count = p.count
  for (let t = 0; t < idx.length; t += 3) {
    a.fromBufferAttribute(p, idx[t]); b.fromBufferAttribute(p, idx[t + 1]); cc.fromBufferAttribute(p, idx[t + 2])
    mid.copy(a).add(b).add(cc).normalize(); f.copy(b).sub(a).cross(cc.sub(a)).normalize()
    if (isRock(mid, f)) { rock[t / 3] = 1; count += 3 }
  }
  const grown = (from, size) => { const to = new Float32Array(count * size); to.set(from); return to }
  const P = grown(p.array, 3), N = grown(nr.array, 3), C = grown(cl.array, 3), W = grown(g.attributes.bankAt.array, 2)
  for (let t = 0; t < idx.length; t += 3) {
    if (!rock[t / 3]) { out[t] = idx[t]; out[t + 1] = idx[t + 1]; out[t + 2] = idx[t + 2]; continue }
    a.fromBufferAttribute(p, idx[t]); b.fromBufferAttribute(p, idx[t + 1]); cc.fromBufferAttribute(p, idx[t + 2])
    f.copy(b).sub(a).cross(cc.sub(a)).normalize()
    for (let k = 0; k < 3; k++) {
      const i = idx[t + k]; P.set([p.getX(i), p.getY(i), p.getZ(i)], next * 3); N.set([f.x, f.y, f.z], next * 3)
      col.fromBufferAttribute(cl, i); if (rockPaint) rockPaint(a.fromBufferAttribute(p, i).normalize(), f, col); C.set([col.r, col.g, col.b], next * 3)
      W[next * 2] = 1; out[t + k] = next++
    }
  }
  const o = new THREE.BufferGeometry()
  o.setAttribute('position', new THREE.BufferAttribute(P, 3)); o.setAttribute('normal', new THREE.BufferAttribute(N, 3)); o.setAttribute('color', new THREE.BufferAttribute(C, 3))
  o.setAttribute('bankAt', new THREE.BufferAttribute(W, 2))
  o.setIndex(new THREE.BufferAttribute(out, 1)); return o
}

export { chunkGround } from './spatialChunks.js'
