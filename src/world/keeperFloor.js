// The walkable floor of Keeper's Peak, baked from the rock that is drawn there.
// The court slabs, the upstream bank slabs, the carved steps and the waterfall shoulders are rasterised once
// onto a grid in the trail's tangent-plane map (keeperTrail.js), keeping the highest surface in each cell.
// She stands on max(terrain, rock). Between cells she may climb or drop at most STEP: every taller edge is a
// rock wall, so the shrine shelf is reached only by the carved steps.
import * as THREE from 'three'
import { R, height } from '../world.js'
import { OLD_WORLD } from './flag.js'
import { summit } from './keeperLayout.js'
import { axisX, axisZ, datum } from './keeperTrail.js'
import { courtShelf, SHRINE_AT, GATE_AT, GATE_POST, RUINS_AT } from './keeperShelf.js'
import { waterfallRocks } from './waterfallRocks.js'
import { WATERFALL as falls } from './zoneLayout.js'

export const STEP = .13 // the tallest edge she steps up or down; the carved risers are about .05
export const CELL = .04
const FACE = 2 // cells either side that the face test looks across (.08: about her collision radius)
const X0 = -4.6, X1 = 4.6, Z0 = -2.6, Z1 = 9.4
const NX = Math.round((X1 - X0) / CELL), NZ = Math.round((Z1 - Z0) / CELL)
const NONE = -1e9

// world direction <-> tangent-plane map (x across the river, z downstream)
export function toMap(n) {
  const up = summit.dot(n)
  if (up < .5) return null
  return [axisX.dot(n) * datum / up, axisZ.dot(n) * datum / up]
}
export function fromMap(x, z) { return summit.clone().multiplyScalar(datum).addScaledVector(axisX, x).addScaledVector(axisZ, z).normalize() }

function rasterise(top, geometry, matrix) {
  const p = geometry.attributes.position, idx = geometry.index, v = new THREE.Vector3(), pts = [[], [], []]
  const count = idx ? idx.count : p.count
  for (let i = 0; i < count; i += 3) {
    let skip = false
    for (let k = 0; k < 3; k++) {
      v.fromBufferAttribute(p, idx ? idx.getX(i + k) : i + k)
      if (matrix) v.applyMatrix4(matrix)
      const r = v.length(), m = toMap(v.normalize())
      if (!m) { skip = true; break }
      pts[k][0] = (m[0] - X0) / CELL; pts[k][1] = (m[1] - Z0) / CELL; pts[k][2] = r - R
    }
    if (skip) continue
    const [a, b, c] = pts
    const det = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1])
    if (Math.abs(det) < 1e-9) continue // seen edge-on: a wall face, its top edge is covered by the faces above it
    const i0 = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0]))), i1 = Math.min(NX - 1, Math.ceil(Math.max(a[0], b[0], c[0])))
    const j0 = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1]))), j1 = Math.min(NZ - 1, Math.ceil(Math.max(a[1], b[1], c[1])))
    for (let j = j0; j <= j1; j++) for (let ii = i0; ii <= i1; ii++) {
      const x = ii + .5, z = j + .5
      const l1 = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (z - c[1])) / det
      const l2 = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (z - c[1])) / det, l3 = 1 - l1 - l2
      if (l1 < -1e-6 || l2 < -1e-6 || l3 < -1e-6) continue
      const h = l1 * a[2] + l2 * b[2] + l3 * c[2], k = j * NX + ii
      if (h > top[k]) top[k] = h
    }
  }
}

let grid = null
function bake() {
  const t0 = performance.now()
  const rock = new Float32Array(NX * NZ).fill(NONE)
  const shelf = courtShelf()
  const toWorld = new THREE.Matrix4().compose(shelf.origin, shelf.q, new THREE.Vector3(1, 1, 1))
  rasterise(rock, shelf.bed, toWorld)
  rasterise(rock, shelf.steps, toWorld)
  const side = falls.lip.clone().cross(falls.fwd).normalize()
  const fq = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(side, falls.lip, falls.fwd))
  const fallsWorld = new THREE.Matrix4().compose(falls.lip.clone().multiplyScalar(falls.topR), fq, new THREE.Vector3(1, 1, 1))
  for (const r of waterfallRocks()) rasterise(rock, r.geometry, fallsWorld)
  // the floor in each cell: terrain at the cell centre, or the rock above it
  const floor = new Float32Array(NX * NZ)
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const k = j * NX + i, g = height(fromMap(X0 + (i + .5) * CELL, Z0 + (j + .5) * CELL))
    floor[k] = Math.max(g, rock[k])
  }
  // A rock face: within FACE cells the floor rises more than a step above this cell. Rims round over
  // gradually, so a cell-to-cell test alone would let her climb one in small steps. The top of every rim
  // stays open (she can walk to the brink); the cells down its side are the face, from above or below.
  const face = new Uint8Array(NX * NZ)
  for (let j = FACE; j < NZ - FACE; j++) for (let i = FACE; i < NX - FACE; i++) {
    let hi = -Infinity
    for (let dj = -FACE; dj <= FACE; dj++) for (let di = -FACE; di <= FACE; di++) {
      const f = floor[(j + dj) * NX + i + di]; if (f > hi) hi = f
    }
    face[j * NX + i] = hi - floor[j * NX + i] > STEP ? 1 : 0
  }
  grid = { rock, floor, face, ms: performance.now() - t0 }
  return grid
}
export function keeperGrid() { return grid || bake() }

const near = (n) => !OLD_WORLD && summit.dot(n) > .76
function cellOf(n) {
  const m = toMap(n); if (!m) return null
  const fi = (m[0] - X0) / CELL, fj = (m[1] - Z0) / CELL
  if (fi < 1 || fj < 1 || fi >= NX - 1 || fj >= NZ - 1) return null
  return { fi, fj, i: Math.floor(fi), j: Math.floor(fj) }
}
// The rock she stands on above the terrain at n (0 off the rock). Inside a cell the floor blends only with
// neighbours she could step to, so a wall never lifts her part-way up its face.
export function keeperLift(n) {
  if (!near(n)) return 0
  const c = cellOf(n); if (!c) return 0
  const { floor, rock } = keeperGrid(), k = c.j * NX + c.i
  if (rock[k] === NONE && rock[k + 1] === NONE && rock[k + NX] === NONE && rock[k - 1] === NONE && rock[k - NX] === NONE) return 0
  const base = floor[k], u = c.fi - c.i - .5, v = c.fj - c.j - .5
  const at = (di, dj) => { const f = floor[k + di + dj * NX]; return Math.abs(f - base) <= STEP ? f : base }
  const sx = u < 0 ? -1 : 1, sz = v < 0 ? -1 : 1, au = Math.abs(u), av = Math.abs(v)
  const f = base * (1 - au) * (1 - av) + at(sx, 0) * au * (1 - av) + at(0, sz) * (1 - au) * av + at(sx, sz) * au * av
  return Math.max(0, f - height(n))
}
// A move from a to b crosses an edge taller than a step (up or down) somewhere between their cells.
// foot is her height above the terrain at a: stuck inside the rock (an old save, a teleport) she may walk out.
export function keeperBlocked(a, b, foot = 0) {
  if (!near(a) && !near(b)) return false
  const ca = cellOf(a), cb = cellOf(b)
  if (!ca || !cb) return false
  const { floor, face } = keeperGrid(), F = (i, j) => floor[j * NX + i]
  if (F(ca.i, ca.j) - (height(a) + foot) > STEP) return false
  // off a face she may only go down or across it (out of a wall she was put in), never up onto it
  const pass = (i, j, ni, nj) => face[j * NX + i] ? F(ni, nj) - F(i, j) <= STEP : !face[nj * NX + ni] && Math.abs(F(ni, nj) - F(i, j)) <= STEP
  const steps = Math.max(1, Math.ceil(4 * Math.hypot(cb.fi - ca.fi, cb.fj - ca.fj)))
  let i = ca.i, j = ca.j
  for (let s = 1; s <= steps; s++) {
    const ni = Math.floor(ca.fi + (cb.fi - ca.fi) * s / steps), nj = Math.floor(ca.fj + (cb.fj - ca.fj) * s / steps)
    if (ni === i && nj === j) continue
    if (ni !== i && nj !== j) { // a corner: one of the two ways round it must be open
      if (!(pass(i, j, ni, j) && pass(ni, j, ni, nj)) && !(pass(i, j, i, nj) && pass(i, nj, ni, nj))) return true
    } else if (!pass(i, j, ni, nj)) return true
    i = ni; j = nj
  }
  return false
}
// Against a face, turn the move along it: the closest heading that is open, at the matching fraction of the step.
export function keeperSlide(a, b, foot = 0) {
  const d = b.clone().sub(a)
  for (const t of [.5, -.5, 1, -1, 1.35, -1.35]) {
    const c = a.clone().add(d.clone().applyAxisAngle(a, t).multiplyScalar(Math.cos(t))).normalize()
    if (!keeperBlocked(a, c, foot)) return c
  }
  return null
}
// The shrine, the gate posts and the fallen ruins as round colliders (the shared player collider list).
export function keeperColliders() {
  const { origin, q } = courtShelf(), at = (x, z, r) => ({ n: new THREE.Vector3(x, 0, z).applyQuaternion(q).add(origin).normalize(), r: r / R })
  const [gx, gz, yaw, gs] = GATE_AT, c = Math.cos(yaw), s = Math.sin(yaw)
  return [at(SHRINE_AT[0], SHRINE_AT[1], SHRINE_AT[4]),
    ...[-1, 1].map(k => at(gx + k * GATE_POST * gs * c, gz - k * GATE_POST * gs * s, .08)),
    ...RUINS_AT.map(([x, z]) => at(x, z, .17))]
}
export const KEEPER_GRID = { X0, X1, Z0, Z1, NX, NZ, CELL, NONE }
