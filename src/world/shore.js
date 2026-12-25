// Shorelines traced from the DRAWN ground (gameplay terrain is not changed): both river banks, the lake, the plunge pool
// under the waterfall and the sea coast (its harbour stretch flagged). Each run is a list of points on the waterline with
// the water level there and `out`, the unit direction (tangent to the sphere) pointing from water to land. Plus the sea
// coves, and shoreDist(n): world units to the nearest shoreline, negative on the water side. Pure (node-testable).
import * as THREE from 'three'
import { coveLons } from './harbourTerrain.js'
import { R, height, ZONES, zv, dir, LAKE_W, SEA_W, SEA_LAT, streamDir, streamHalf, streamNear } from '../world.js'
import { WATERFALL } from './zoneLayout.js'
import { railOff } from './railway.js'
import { WATER_DROP } from './shoreSetting.js'
export { WATER_DROP }

const TAU = Math.PI * 2, STEP = 0.05 // max spacing between points, world units
const ss = (a, b, t) => { t = Math.min(1, Math.max(0, (t - a) / (b - a))); return t * t * (3 - 2 * t) }

// the ground as Ground() draws it: gameplay height minus the carve under the river (moved here from App.jsx)
export function visualGround(n) {
  const sn = streamNear(n), gap = sn.d - sn.half
  const pool = WATERFALL && n.dot(WATERFALL.foot)>Math.cos(WATERFALL.poolR) ? .18*ss(WATERFALL.poolR,WATERFALL.poolR*.67,n.angleTo(WATERFALL.foot)) : 0
  return height(n) - pool - (gap < 0.04 ? 0.03 + 0.11 * ss(0.04, -0.3, gap) : 0)
}

const tangentOut = (n, from) => from.clone().addScaledVector(n, -n.dot(from)).normalize()
// march from c along bearing direction d (unit tangent at c) until the drawn ground rises above `level`
function march(c, d, level, maxA, stepA = 0.03 / R) { // stride, then bisect to the crossing (~1e-4 world units)
  const axis = new THREE.Vector3().crossVectors(c, d).normalize(), p = new THREE.Vector3()
  for (let a = stepA; a < maxA; a += stepA) {
    p.copy(c).applyAxisAngle(axis, a)
    if (visualGround(p) > level) { // refine the crossing between a - step and a
      let lo = a - stepA, hi = a; for (let k = 0; k < 10; k++) { const m = (lo + hi) / 2; p.copy(c).applyAxisAngle(axis, m); if (visualGround(p) > level) hi = m; else lo = m }
      const n = c.clone().applyAxisAngle(axis, hi).normalize(), out = d.clone().applyAxisAngle(axis, hi)
      return { n, out: tangentOut(n, out) }
    }
  }
  return null
}
const basis = (c) => { const e1 = new THREE.Vector3(0, 1, 0).cross(c); if (e1.lengthSq() < 1e-8) e1.set(1, 0, 0); e1.normalize(); return [e1, new THREE.Vector3().crossVectors(c, e1)] }
// a ring of marches around c; consecutive hits form runs, a miss (or a jump) splits them
function ring(c, level, maxA, count, extra, keep) {
  const [e1, e2] = basis(c), runs = []; let run = []
  for (let i = 0; i < count; i++) {
    const b = i / count * TAU, d = e1.clone().multiplyScalar(Math.cos(b)).addScaledVector(e2, Math.sin(b)), m = march(c, d, level, maxA), h = m && (!keep || keep(m.n)) ? m : null
    const prev = run[run.length - 1]
    if (h && (!prev || prev.n.angleTo(h.n) * R < 0.6)) run.push({ ...h, level, ...(extra ? extra(h.n) : {}) })
    else { if (run.length) runs.push(run); run = h ? [{ ...h, level, ...(extra ? extra(h.n) : {}) }] : [] }
  }
  if (run.length) runs.push(run)
  const closed = runs.length === 1 && runs[0].length === count
  if (!closed && runs.length > 1 && runs[0].length && run.length && runs[0][0].n.angleTo(runs[runs.length - 1].at(-1).n) * R < 0.6) runs[0] = [...runs.pop(), ...runs[0]] // wrap around
  return runs.map(pts => ({ pts, closed }))
}
// resample a run so no two neighbours are more than STEP apart (slerp between points; level and out lerped)
function resample(pts, closed) {
  const out = [], seq = closed ? [...pts, pts[0]] : pts
  for (let i = 0; i < seq.length - 1; i++) {
    const a = seq[i], b = seq[i + 1], k = Math.max(1, Math.ceil(a.n.angleTo(b.n) * R / STEP))
    for (let j = 0; j < k; j++) { const t = j / k, n = a.n.clone().lerp(b.n, t).normalize(); out.push({ ...a, n, level: a.level + (b.level - a.level) * t, ...(j && b.channel ? { channel: true } : {}), out: tangentOut(n, a.out.clone().lerp(b.out, t)) }) }
  }
  if (!closed) out.push(seq.at(-1))
  return out
}

const LAKE_C = zv(ZONES.lake), HARB_C = zv(ZONES.harbour), FOOT = WATERFALL ? WATERFALL.foot.clone().normalize() : null
const POOL_W = FOOT ? height(FOOT) + 0.012 : 0, FOOT_T = FOOT ? streamNear(FOOT).t : 0
const LAKE_CAP = ZONES.lake.r * 1.12 // the lake's drawn water: it lies over the first stretch of the channel below
const lakeR = ZONES.lake.r * 1.6, harbR = ZONES.harbour.r * 1.3

// Where the river, not the pool, the lake or the sea, owns the bank. The channel below the lake lies at sea level, so
// ground height alone reads all of it as open sea: there a bank stands wherever the ground just outside the edge is dry.
const LOWER = .63, SEA_FROM = { 1: .826, [-1]: .796 } // stations: the lake outlet, and where the coast takes over by the railway bridge
const POOL_END = { 1: .163, [-1]: .162 } // where each bank clears the plunge pool and its rocks (the rice terraces are on -1)
const dryOutside = (n, s) => visualGround(n.clone().addScaledVector(s, .2 / R).normalize()) > SEA_W + .015
// the lake's contour also runs on up both channels; those points are kept in the run but are not shoreline
const inChannel = (n) => { const s = streamNear(n); return s.d < s.half + (s.t > LOWER * TAU ? .3 : 0) }

function riverRuns() {
  const N = 2400, runs = []
  const wet = (n) => (n.angleTo(LAKE_C) < lakeR && visualGround(n) < LAKE_W + 0.01) || visualGround(n) < SEA_W + 0.01 || (FOOT && n.angleTo(FOOT) < WATERFALL.poolR * 1.15)
  for (const side of [-1, 1]) { let run = []
    for (let i = 0; i <= N; i++) {
      const t = i / N * TAU, c = streamDir(t).normalize(), c2 = streamDir(t + 0.002).normalize(), tan = c2.clone().sub(c).normalize()
      const s = new THREE.Vector3().crossVectors(tan, c).normalize().multiplyScalar(side), n = c.clone().addScaledVector(s, streamHalf(t) / R).normalize()
      const u = i / N, bank = u > LOWER && u < SEA_FROM[side] ? dryOutside(n, s) : (u > POOL_END[side] && u < .2) || !wet(n)
      if (!bank) { if (run.length > 1) runs.push({ kind: 'river', closed: false, pts: run }); run = []; continue }
      // the lake's water stands a little higher than the channel it lies over, so it meets the bank a little further out
      const over = u > LOWER ? Math.min(1, Math.max(0, (LAKE_CAP - n.angleTo(LAKE_C)) * R / .25)) : 0
      const level = over ? LAKE_W : height(n) - 0.012
      if (over) n.addScaledVector(s, .12 * over / R).normalize()
      run.push({ n, station: u, out: tangentOut(n, s), level }) // the ribbon is draped: its edge is the waterline
    }
    if (run.length > 1) runs.push({ kind: 'river', closed: false, pts: run }) }
  return runs
}
function seaRuns() { // march north from the south pole on every longitude
  const S = new THREE.Vector3(0, -1, 0), M = 720, runs = []; let run = []
  for (let i = 0; i < M; i++) {
    const lon = i / M * TAU, d = new THREE.Vector3(Math.sin(lon), 0, Math.cos(lon)), h = march(S, d, SEA_W, Math.PI / 2 + SEA_LAT + 0.5)
    const prev = run[run.length - 1], ok = h && streamNear(h.n).d > streamNear(h.n).half + 0.02
    if (ok && (!prev || prev.n.angleTo(h.n) * R < 0.6)) run.push({ ...h, level: SEA_W, harbour: h.n.angleTo(HARB_C) < harbR })
    else { if (run.length) runs.push(run); run = ok ? [{ ...h, level: SEA_W, harbour: h.n.angleTo(HARB_C) < harbR }] : [] }
  }
  if (run.length) runs.push(run)
  if (runs.length > 1 && runs[0][0].n.angleTo(runs.at(-1).at(-1).n) * R < 0.6) runs[0] = [...runs.pop(), ...runs[0]]
  const closed = runs.length === 1 && runs[0].length === M
  return runs.map(pts => ({ kind: 'sea', closed, pts }))
}

// Carry each river bank on to the pool's, lake's or sea's shore beside it, so the two banks meet in one line: the last
// stretch of both is dropped (the shore's own points are marked, not removed: its rocks are placed by index) and a
// curve through the corner takes their place. ROUND: how far back along the [river, shore] it starts, in world units.
const JOIN = .4, ROUND = { upper: [.34, .34], lower: [.28, .28] }
function joinBanks(raw) {
  const ends = []
  for (const { kind, closed, pts } of raw) {
    if (kind === 'river') continue
    const at = (i) => closed ? pts[(i + pts.length) % pts.length] : pts[i], shore = (i) => !!at(i) && !at(i).channel
    pts.forEach((end, i) => { if (shore(i) && shore(i - 1) !== shore(i + 1)) ends.push({ kind, end, i, step: shore(i - 1) ? -1 : 1, at }) })
  }
  const apart = (a, b) => a.n.angleTo(b.n) * R
  for (const { kind: water, pts } of raw) {
    if (water !== 'river') continue
    for (const side of [0, -1]) {
      const { station } = pts.at(side); let to = null, gap = JOIN
      for (const e of ends) { const d = apart(e.end, pts.at(side)); if (d < gap) { gap = d; to = e } }
      if (!to) continue
      const { kind, end, step, at } = to, [back, on] = ROUND[station > LOWER ? 'lower' : 'upper']; let i = to.i
      while (pts.length > 2 && apart(pts.at(side), end) < back) side ? pts.pop() : pts.shift()
      while (at(i + step) && apart(at(i), end) < on) { at(i).channel = true; i += step }
      const from = pts.at(side), last = at(i), drop = kind === 'lake' && station < LOWER ? 1 : 5 // where the curve takes the shore's level
      for (let k = 1; k <= 8; k++) {
        const t = k / 8, n = from.n.clone().lerp(end.n, t).lerp(end.n.clone().lerp(last.n, t), t).normalize()
        const along = end.n.clone().sub(from.n).multiplyScalar(1 - t).addScaledVector(last.n.clone().sub(end.n), t)
        const out = tangentOut(n, along.cross(n)); if (out.dot(from.out.clone().lerp(last.out, t)) < 0) out.negate()
        const p = { n, station, out, level: k < drop ? from.level : last.level }
        if (side) pts.push(p); else pts.unshift(p)
      }
    }
  }
  return raw
}

export const SHORE_RUNS = (() => {
  const raw = [
    ...ring(LAKE_C, LAKE_W, lakeR, 360, n => ({ channel: inChannel(n) })).map(r => ({ kind: 'lake', ...r })),
    // the pool's contour also runs on down the river bed (it sits below pool level); those points would draw a grass
    // lip and an ink line down the middle of the outflow, so below the foot the pool's shore stops at the river's banks
    ...(FOOT ? ring(FOOT, POOL_W, WATERFALL.poolR * 2.5, 96, null, n => { const s = streamNear(n); return s.d > s.half || s.t < FOOT_T }).map(r => ({ kind: 'pool', ...r })) : []),
    ...riverRuns(), ...seaRuns()]
  return joinBanks(raw).filter(r => r.pts.length > 1).map(r => ({ ...r, pts: resample(r.pts, r.closed) }))
})()

// ---- coves: small sandy breaks in the sea bank, where she can walk down into the wadeable shelf ----
const COVE_LONS = [1.95, ...coveLons] // past the harbour quays, then round the rest of the coast
const COVE_R = 0.45 / R
export const COVES = (() => {
  const sea = SHORE_RUNS.filter(r => r.kind === 'sea').flatMap(r => r.pts).filter(p => !p.harbour)
  return COVE_LONS.map(lon => { const t = dir(SEA_LAT, lon); let best = null, bd = 9; for (const p of sea) { const d = p.n.angleTo(t); if (d < bd) { bd = d; best = p } } return best })
    .filter(p => p && Math.abs(railOff(p.n)) * R >= 0.6).slice(0, 5).map(p => ({ n: p.n.clone(), r: COVE_R }))
})()
export const inCove = (n, padding = 0) => COVES.some(c => c.n.angleTo(n) < c.r + padding / R)
// how far n is outside the nearest cove, in world units (below 0 inside). The one by the quays keeps its own look.
const OPEN = COVES.filter(c => c.n.y > -.75)
export const fromCove = (n) => { let d = 9; for (const c of OPEN) d = Math.min(d, (c.n.angleTo(n) - c.r) * R); return d }

// ---- signed distance to the nearest shoreline point: exact within MAXD world units (all callers need: the fine band
// < 0.9, bank colours < 0.3, water shading < 0.6); beyond that ±1, signed by whether the point is under water ----
export const SHORE_POINTS = SHORE_RUNS.flatMap(r => r.pts.filter(p => !p.channel))
const MAXD = 0.9, CELL = 0.3, grid = new Map(), key = (i, j, k) => (i * 73856093) ^ (j * 19349663) ^ (k * 83492791)
SHORE_POINTS.forEach((p, i) => { const kk = key(Math.floor(p.n.x * R / CELL), Math.floor(p.n.y * R / CELL), Math.floor(p.n.z * R / CELL)); if (!grid.has(kk)) grid.set(kk, []); grid.get(kk).push(i) })
const FAR = MAXD, far = new Set()
for (const p of SHORE_POINTS) far.add(key(Math.floor(p.n.x * R / FAR), Math.floor(p.n.y * R / FAR), Math.floor(p.n.z * R / FAR)))
const _d = new THREE.Vector3(), _at = { d: 0, i: -1 }
export const shoreDist = (n) => shoreAt(n, _at).d
// d: that distance; i: the nearest point's index in SHORE_POINTS, or -1 beyond MAXD
export function shoreAt(n, out) {
  out.i = -1
  { const a = Math.floor(n.x * R / FAR), b = Math.floor(n.y * R / FAR), c = Math.floor(n.z * R / FAR); let any = false // nothing within MAXD?
    for (let x = -1; x <= 1 && !any; x++) for (let y = -1; y <= 1 && !any; y++) for (let z = -1; z <= 1 && !any; z++) if (far.has(key(a + x, b + y, c + z))) any = true
    if (!any) { out.d = isWaterFar(n) ? -1 : 1; return out } }
  const i = Math.floor(n.x * R / CELL), j = Math.floor(n.y * R / CELL), k = Math.floor(n.z * R / CELL)
  let best = -1, bd = Infinity
  for (let reach = 0; reach <= Math.ceil(MAXD / CELL); reach++) { // shells: only the cells at Chebyshev distance `reach`
    for (let x = -reach; x <= reach; x++) for (let y = -reach; y <= reach; y++) for (let z = -reach; z <= reach; z++) {
      if (Math.max(Math.abs(x), Math.abs(y), Math.abs(z)) !== reach) continue
      const cell = grid.get(key(i + x, j + y, k + z)); if (!cell) continue
      for (const q of cell) { const d = SHORE_POINTS[q].n.distanceToSquared(n); if (d < bd) { bd = d; best = q } }
    }
    if (best >= 0 && Math.sqrt(bd) * R <= reach * CELL) break // nothing in a further shell can be closer
  }
  if (best < 0 || Math.sqrt(bd) * R > MAXD) { out.d = isWaterFar(n) ? -1 : 1; return out }
  const d = Math.sqrt(bd) * R, p = SHORE_POINTS[best]; out.i = best; out.d = _d.copy(n).sub(p.n).dot(p.out) >= 0 ? d : -d; return out
}
// far from every shore the river carve doesn't apply, so gameplay height decides (cheaper than visualGround)
const isWaterFar = (n) => { const h = height(n); return h < SEA_W || (h < LAKE_W && n.angleTo(LAKE_C) < lakeR) }
