// Walk round the baker's tables. An anchor walker heads straight for its spot; route() returns the waypoints (unit
// vectors on the planet, the goal last) that take it round any table in the way: a shortest path over the table's
// corners, pushed out by the walker's clearance. Plain JS (tested in node: tests/unit/bakery-layout.test.mjs).
import * as THREE from 'three'
import { R } from '../world.js'
import { TABLE_HW, TABLE_HD } from '../world/bakeryTables.js'

const CLEAR = 0.05 // how close a walker's centre may pass a table's edge (world units)
const CORNERS = [[1, 1], [-1, 1], [-1, -1], [1, -1]]
const MAX_VALUES = 1024 * 1024 / Float64Array.BYTES_PER_ELEMENT
const toSphere = (t, s, f) => t.n.clone().addScaledVector(t.side, s / R).addScaledVector(t.fwd, f / R).normalize()
// Synchronous scratch holds numbers only. Keep the subtraction, scaling
// and dot products in this order even for points near a slab boundary.
const offset = new THREE.Vector3()
const pair = new Float64Array(4)
function project(t, p, out, i) {
  offset.subVectors(p, t.n).multiplyScalar(R)
  out[i] = offset.dot(t.side)
  out[i + 1] = offset.dot(t.fwd)
}

// Clip the whole segment to both slabs. A parallel segment exactly on
// the edge passes, while a single-point intersection still blocks.
function blocked(t, ax, ay, bx, by) {
  let enter = 0, leave = 1
  for (let axis = 0; axis < 2; axis++) {
    const half = (axis ? t.hd ?? TABLE_HD : t.hw ?? TABLE_HW) + CLEAR
    const start = axis ? ay : ax
    const delta = (axis ? by : bx) - start
    if (Math.abs(delta) < 1e-10) {
      if (Math.abs(start) >= half) return false
      continue
    }
    const t0 = (-half - start) / delta, t1 = (half - start) / delta
    enter = Math.max(enter, Math.min(t0, t1))
    leave = Math.min(leave, Math.max(t0, t1))
    if (enter > leave) return false
  }
  return true
}
function clearOf(tables, p, q) {
  for (const t of tables) {
    project(t, p, pair, 0)
    project(t, q, pair, 2)
    if (blocked(t, pair[0], pair[1], pair[2], pair[3])) return false
  }
  return true
}
function inside(t, p) {
  project(t, p, pair, 0)
  return Math.abs(pair[0]) < (t.hw ?? TABLE_HW) + CLEAR && Math.abs(pair[1]) < (t.hd ?? TABLE_HD) + CLEAR
}

/** waypoints from a to b (unit vectors), round the tables ({ n, fwd, side }); the last one is b itself. A shortest path
 *  over every table's corners (pushed out past the clearance), skipping corners that fall in another table's way. */
export function route(a, b, tables) {
  b = b.clone().normalize()
  if (clearOf(tables, a, b)) return [b]
  const g = CLEAR + 0.02, nodes = [a, b]
  for (const t of tables) for (const [ss, ff] of CORNERS) {
    const c = toSphere(t, ss * ((t.hw ?? TABLE_HW) + g), ff * ((t.hd ?? TABLE_HD) + g))
    if (!tables.some(o => inside(o, c))) nodes.push(c)
  }
  const n = nodes.length, dist = new Array(n).fill(Infinity), prev = new Array(n).fill(-1), done = new Array(n).fill(false); dist[0] = 0

  // Store each local projection once for this search. Beyond 1 MiB
  // stream the same tests directly, keeping memory linear in the nodes.
  const stride = tables.length * 2
  const points = n * stride <= MAX_VALUES ? new Float64Array(n * stride) : null
  if (points) for (let i = 0; i < n; i++) {
    for (let j = 0; j < tables.length; j++) project(tables[j], nodes[i], points, i * stride + j * 2)
  }
  function clearEdge(u, v) {
    if (!points) return clearOf(tables, nodes[u], nodes[v])
    let i = u * stride, j = v * stride
    for (let k = 0; k < tables.length; k++, i += 2, j += 2) {
      if (blocked(tables[k], points[i], points[i + 1], points[j], points[j + 1])) return false
    }
    return true
  }
  for (;;) {
    let u = -1; for (let i = 0; i < n; i++) if (!done[i] && (u < 0 || dist[i] < dist[u])) u = i
    if (u < 0 || dist[u] === Infinity || u === 1) break
    done[u] = true
    for (let v = 0; v < n; v++) if (!done[v]) {
      // An equal or longer route cannot replace the first predecessor.
      // Only a strict improvement needs an obstacle check.
      const d = dist[u] + nodes[u].angleTo(nodes[v])
      if (d < dist[v] && clearEdge(u, v)) { dist[v] = d; prev[v] = u }
    }
  }
  if (prev[1] < 0) return [b] // no way round (a spot inside a table): walk straight as before
  const path = []; for (let v = 1; v > 0; v = prev[v]) path.unshift(nodes[v])
  return path
}
