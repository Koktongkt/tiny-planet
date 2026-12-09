// The tangent-plane map of Keeper's Peak (keeperTrail.js) as a raster: a grid over the peak, and the highest
// surface of a mesh in each cell, measured along the planet radius. Shared by the walk floor and the stair builder.
import * as THREE from 'three'
import { R } from '../world.js'
import { axisX, axisZ, datum, summit } from './keeperTrail.js'

export const CELL = .04
export const X0 = -4.6, X1 = 4.6, Z0 = -2.6, Z1 = 9.4
export const NX = Math.round((X1 - X0) / CELL), NZ = Math.round((Z1 - Z0) / CELL)
export const NONE = -1e9

// world direction <-> tangent-plane map (x across the river, z downstream)
export function toMap(n) {
  const up = summit.dot(n)
  if (up < .5) return null
  return [axisX.dot(n) * datum / up, axisZ.dot(n) * datum / up]
}
export function fromMap(x, z) { return summit.clone().multiplyScalar(datum).addScaledVector(axisX, x).addScaledVector(axisZ, z).normalize() }

// limit: where a cell already holds a walk surface (a tread), skip anything more than ROOF above it: the
// rock left over the passage under the arch is a roof, not a floor.
export const ROOF = .3
export function rasterise(top, geometry, matrix, limit = null) {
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
      if (limit && limit[k] !== NONE && h > limit[k] + ROOF) continue
      if (h > top[k]) top[k] = h
    }
  }
}

export const newGrid = () => new Float32Array(NX * NZ).fill(NONE)
// the raster's height at map (x, z), blended from the four nearest cells (NONE where any is empty)
export function sample(top, x, z) {
  const fi = (x - X0) / CELL - .5, fj = (z - Z0) / CELL - .5, i = Math.floor(fi), j = Math.floor(fj)
  if (i < 0 || j < 0 || i >= NX - 1 || j >= NZ - 1) return NONE
  const u = fi - i, v = fj - j, k = j * NX + i, a = top[k], b = top[k + 1], c = top[k + NX], d = top[k + NX + 1]
  if (a === NONE || b === NONE || c === NONE || d === NONE) return Math.max(a, b, c, d)
  return a * (1 - u) * (1 - v) + b * u * (1 - v) + c * (1 - u) * v + d * u * v
}
