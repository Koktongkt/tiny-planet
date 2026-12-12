// The walkable floor of Keeper's Peak, baked from the rock that is drawn there.
// The court slabs, the upstream bank slabs, the carved steps and the waterfall shoulders are rasterised once
// onto a grid in the trail's tangent-plane map (keeperTrail.js), keeping the highest surface in each cell.
// She stands on max(terrain, rock). Between cells she may climb or drop at most STEP: every taller edge is a
// rock wall, so the shrine shelf is reached only by the carved steps.
import { descentGeometry } from './keeperDescent.js'
import * as THREE from 'three'
import { R, height } from '../world.js'
import { OLD_WORLD } from './flag.js'
import { summit } from './keeperTrail.js'
import { CELL, X0, X1, Z0, Z1, NX, NZ, NONE, toMap, fromMap, rasterise, newGrid } from './keeperMap.js'
export { CELL, toMap, fromMap, rasterise }
import { courtShelf, SHRINE_AT, GATE_AT, GATE_POST, RUINS_AT, LANTERNS_AT, GUARDIANS_AT, OFFERING_AT } from './keeperShelf.js'
import { waterfallRocks } from './waterfallRocks.js'
import { WATERFALL as falls } from './zoneLayout.js'

export const STEP = .13 // the tallest edge she steps up or down; the carved risers are about .05
const FACE = 2 // cells either side that the face test looks across (.08: about her collision radius)

let grid = null
function bake() {
  const t0 = performance.now()
  const shelf = courtShelf(), toWorld = shelf.toWorld
  // the treads first: over them, the rock left standing more than ROOF above is the arch's roof, not floor
  const treads = newGrid(), rock = newGrid()
  rasterise(treads, shelf.treads, toWorld)
  const descent = newGrid()
  rasterise(descent, descentGeometry().treads)
  for (let k = 0; k < descent.length; k++) if (descent[k] > treads[k]) treads[k] = descent[k]
  rock.set(treads)
  rasterise(rock, shelf.bed, toWorld, treads)
  rasterise(rock, shelf.edges, toWorld, treads)
  const side = falls.lip.clone().cross(falls.fwd).normalize()
  const fq = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(side, falls.lip, falls.fwd))
  const fallsWorld = new THREE.Matrix4().compose(falls.lip.clone().multiplyScalar(falls.topR), fq, new THREE.Vector3(1, 1, 1))
  for (const r of waterfallRocks()) rasterise(rock, r.geometry, fallsWorld, treads)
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
    // The rear flight runs diagonally. A square probe can span two legal risers.
    // Check only the immediate neighbours on those treads, keeping the same STEP limit.
    const k = j * NX + i
    if (descent[k] !== NONE) hi = Math.max(floor[k-1], floor[k+1], floor[k-NX], floor[k+NX])
    face[k] = hi - floor[k] > STEP ? 1 : 0
  }
  grid = { rock, floor, face, descent, ms: performance.now() - t0 }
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
// The shrine, the gate posts, the fallen ruins and the court's lanterns, guardians and offering box as round colliders (the shared player collider list).
export function keeperColliders() {
  const { origin, q } = courtShelf(), at = (x, z, r) => ({ n: new THREE.Vector3(x, 0, z).applyQuaternion(q).add(origin).normalize(), r: r / R })
  const [gx, gz, yaw, gs] = GATE_AT, c = Math.cos(yaw), s = Math.sin(yaw)
  return [at(SHRINE_AT[0], SHRINE_AT[1], SHRINE_AT[4]),
    ...[-1, 1].map(k => at(gx + k * GATE_POST * gs * c, gz - k * GATE_POST * gs * s, .08)),
    ...RUINS_AT.map(([x, z]) => at(x, z, .17)),
    ...LANTERNS_AT.map(([x, z]) => at(x, z, .08)), ...GUARDIANS_AT.map(([x, z]) => at(x, z, .08)), at(OFFERING_AT[0], OFFERING_AT[1], .07)]
}
export const KEEPER_GRID = { X0, X1, Z0, Z1, NX, NZ, CELL, NONE }
