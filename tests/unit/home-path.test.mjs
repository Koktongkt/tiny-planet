import test from 'node:test'
import assert from 'node:assert/strict'
import { makeGrid, route, pull, planWalk } from '../../src/home/path.js'

// a 2 x 2 room with a table (box) in the middle and a wall stub at the top
const R = 0.09
const boxes = [{ x0: -0.3, x1: 0.3, z0: -0.3, z1: 0.3 }, { x0: -1, x1: -0.2, z0: -0.75, z1: -0.65 }]
const free = (x, z, r = R) => Math.abs(x) < 1 - r && Math.abs(z) < 1 - r && !boxes.some(b => x > b.x0 - r && x < b.x1 + r && z > b.z0 - r && z < b.z1 + r)
const clear = (ax, az, bx, bz) => { const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.02); for (let i = 1; i <= n; i++) if (!free(ax + (bx - ax) * i / n, az + (bz - az) * i / n)) return false; return true }
const bounds = { x0: -1, x1: 1, z0: -1, z1: 1, cell: 0.05 }
const walkable = (sx, sz, pts) => { let a = [sx, sz]; for (const p of pts) { assert.ok(clear(a[0], a[1], p[0], p[1]), `leg ${a} -> ${p} is blocked`); a = p } }

test('path: straight when nothing is in the way', () => {
  const p = planWalk(-0.7, 0.6, 0.7, 0.6, { free, clear, bounds })
  assert.deepEqual(p, { points: [[0.7, 0.6]], snapped: false })
})

test('path: round the table, a few straight legs, ending where tapped', () => {
  const p = planWalk(0, 0.6, 0, -0.5, { free, clear, bounds })
  assert.ok(p && !p.snapped); walkable(0, 0.6, p.points)
  assert.deepEqual(p.points.at(-1), [0, -0.5]); assert.ok(p.points.length <= 4, `pulled tight: ${p.points.length} legs`)
  let len = 0, a = [0, 0.6]; for (const q of p.points) { len += Math.hypot(q[0] - a[0], q[1] - a[1]); a = q }
  assert.ok(len < 1.7, `short way round: ${len.toFixed(2)}`)
})

test('path: a tap on the table goes to the nearest floor she can reach', () => {
  const p = planWalk(0, 0.6, 0.05, 0.1, { free, clear, bounds }), end = p.points.at(-1)
  assert.ok(p.snapped && free(end[0], end[1])); assert.ok(Math.hypot(end[0] - 0.05, end[1] - 0.1) < 0.35)
  walkable(0, 0.6, p.points)
})

test('path: no corner cutting, and nothing when boxed in', () => {
  const g = makeGrid((x, z) => !(x > 0.02 && z > 0.02) || (x > 0.08 && z > 0.08), { x0: 0, x1: 0.1, z0: 0, z1: 0.1, cell: 0.05 })
  const r = route(g, 0.05, 0, 0.1, 0.1) // the only free way to (0.1, 0.1) would be the diagonal past a solid corner
  assert.ok(r.snapped, 'the goal past a corner is not reachable through it')
  const shut = makeGrid(() => false, bounds); assert.equal(route(shut, 0, 0, 0.5, 0.5).points.length, 0)
  assert.deepEqual(pull(0, 0, [[0.1, 0], [0.2, 0], [0.3, 0]], () => true), [[0.3, 0]])
})
