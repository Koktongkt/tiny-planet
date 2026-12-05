// Walk round the baker's tables. An anchor walker heads straight for its spot; route() returns the waypoints (unit
// vectors on the planet, the goal last) that take it round any table in the way: a shortest path over the table's
// corners, pushed out by the walker's clearance. Plain JS (tested in node: tests/unit/bakery-layout.test.mjs).
import * as THREE from 'three'
import { R } from '../world.js'
import { TABLE_HW, TABLE_HD } from '../world/bakeryTables.js'

const CLEAR = 0.05 // how close a walker's centre may pass a table's edge (world units)
const toLocal = (t, p) => { const v = p.clone().sub(t.n).multiplyScalar(R); return [v.dot(t.side), v.dot(t.fwd)] }
const toSphere = (t, [s, f]) => t.n.clone().addScaledVector(t.side, s / R).addScaledVector(t.fwd, f / R).normalize()
// does the 2D segment a-b come within the table grown by `grow`?
function blocked(a, b, grow, t) {
  const hw = (t.hw ?? TABLE_HW) + grow, hd = (t.hd ?? TABLE_HD) + grow
  // Clip the whole segment to the two slabs; long walks can skip narrow fixtures when sampled.
  let enter = 0, leave = 1
  for (const [axis, half] of [[0, hw], [1, hd]]) {
    const delta = b[axis] - a[axis]
    if (Math.abs(delta) < 1e-10) {
      if (Math.abs(a[axis]) >= half) return false
      continue
    }
    const t0 = (-half - a[axis]) / delta, t1 = (half - a[axis]) / delta
    enter = Math.max(enter, Math.min(t0, t1))
    leave = Math.min(leave, Math.max(t0, t1))
    if (enter > leave) return false
  }
  return true
}
const inside = (t, p, grow) => { const [s, f] = toLocal(t, p); return Math.abs(s) < (t.hw ?? TABLE_HW) + grow && Math.abs(f) < (t.hd ?? TABLE_HD) + grow }
const clearOf = (tables, p, q) => tables.every(t => !blocked(toLocal(t, p), toLocal(t, q), CLEAR, t))

/** waypoints from a to b (unit vectors), round the tables ({ n, fwd, side }); the last one is b itself. A shortest path
 *  over every table's corners (pushed out past the clearance), skipping corners that fall in another table's way. */
export function route(a, b, tables) {
  b = b.clone().normalize()
  if (clearOf(tables, a, b)) return [b]
  const g = CLEAR + 0.02, nodes = [a, b]
  for (const t of tables) for (const [ss, ff] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) {
    const c = toSphere(t, [ss * ((t.hw ?? TABLE_HW) + g), ff * ((t.hd ?? TABLE_HD) + g)])
    if (!tables.some(o => inside(o, c, CLEAR))) nodes.push(c)
  }
  const n = nodes.length, dist = new Array(n).fill(Infinity), prev = new Array(n).fill(-1), done = new Array(n).fill(false); dist[0] = 0
  for (;;) {
    let u = -1; for (let i = 0; i < n; i++) if (!done[i] && (u < 0 || dist[i] < dist[u])) u = i
    if (u < 0 || dist[u] === Infinity || u === 1) break
    done[u] = true
    for (let v = 0; v < n; v++) if (!done[v] && clearOf(tables, nodes[u], nodes[v])) { const d = dist[u] + nodes[u].angleTo(nodes[v]); if (d < dist[v]) { dist[v] = d; prev[v] = u } }
  }
  if (prev[1] < 0) return [b] // no way round (a spot inside a table): walk straight as before
  const path = []; for (let v = 1; v > 0; v = prev[v]) path.unshift(nodes[v])
  return path
}
