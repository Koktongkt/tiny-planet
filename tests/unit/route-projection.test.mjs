import test from 'node:test'
import assert from 'node:assert/strict'
import { Quaternion, Vector3 } from 'three'
import { R } from '../../src/world.js'
import { TABLE_HW, TABLE_HD } from '../../src/world/bakeryTables.js'
import { route } from '../../src/npc/route.js'

// Independent reference for the pre-optimization search. Project both ends
// anew for every edge, including edges which cannot improve the route.
function reference(a, b, tables) {
  function local(t, p) {
    const v = p.clone().sub(t.n).multiplyScalar(R)
    return [v.dot(t.side), v.dot(t.fwd)]
  }
  function blocked(t, p, q) {
    const x = local(t, p), y = local(t, q)
    let enter = 0, leave = 1
    for (const [axis, half] of [[0, (t.hw ?? TABLE_HW) + .05], [1, (t.hd ?? TABLE_HD) + .05]]) {
      const delta = y[axis] - x[axis]
      if (Math.abs(delta) < 1e-10) {
        if (Math.abs(x[axis]) >= half) return false
      } else {
        const lo = (-half - x[axis]) / delta, hi = (half - x[axis]) / delta
        enter = Math.max(enter, Math.min(lo, hi))
        leave = Math.min(leave, Math.max(lo, hi))
        if (enter > leave) return false
      }
    }
    return true
  }
  const clear = (p, q) => tables.every(t => !blocked(t, p, q))
  b = b.clone().normalize()
  if (clear(a, b)) return [b]
  const nodes = [a, b], grow = .05 + .02
  for (const t of tables) for (const [x, y] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) {
    const c = t.n.clone().addScaledVector(t.side, x * ((t.hw ?? TABLE_HW) + grow) / R)
      .addScaledVector(t.fwd, y * ((t.hd ?? TABLE_HD) + grow) / R).normalize()
    if (!tables.some(o => {
      const [s, f] = local(o, c)
      return Math.abs(s) < (o.hw ?? TABLE_HW) + .05 && Math.abs(f) < (o.hd ?? TABLE_HD) + .05
    })) nodes.push(c)
  }
  const dist = nodes.map(() => Infinity), prev = nodes.map(() => -1), done = new Set()
  dist[0] = 0
  for (;;) {
    let u = -1
    for (let i = 0; i < nodes.length; i++) if (!done.has(i) && (u < 0 || dist[i] < dist[u])) u = i
    if (u < 0 || dist[u] === Infinity || u === 1) break
    done.add(u)
    for (let v = 0; v < nodes.length; v++) if (!done.has(v) && clear(nodes[u], nodes[v])) {
      const d = dist[u] + nodes[u].angleTo(nodes[v])
      if (d < dist[v]) { dist[v] = d; prev[v] = u }
    }
  }
  const path = []
  for (let v = 1; v > 0; v = prev[v]) path.unshift(nodes[v])
  return path
}

// Exact local coordinates for a table at +Z.
const at = (x, y) => new Vector3(x / R, y / R, Math.sqrt(1 - (x / R) ** 2 - (y / R) ** 2))
function box(x, y, hw, hd, angle = 0) {
  const n = at(x, y), rotation = new Quaternion().setFromUnitVectors(at(0, 0), n)
  const side = new Vector3(1, 0, 0).applyQuaternion(rotation).applyAxisAngle(n, angle)
  return { n, side, fwd: n.clone().cross(side), hw, hd }
}

test('parallel edges, single-corner contact, sub-Float32 differences and narrow fixtures', () => {
  const table = box(0, 0, .2, .2)
  const line = (y, z = y) => route(at(-1, y), at(1, z), [table])
  assert.equal(line(.25).length, 1)
  assert.equal(line(.25 + 1e-12).length, 1)
  assert.ok(line(.25 - 1e-12).length > 1)
  assert.equal(line(.25, .25 - 8e-11).length, 1)
  assert.ok(line(.25, .25 - 1.2e-10).length > 1)
  assert.ok(route(at(-.75, .25), at(.25, -.75), [table]).length > 1)
  assert.ok(route(at(-4, 0), at(4, 0), [box(.71, 0, .001, .02)]).length > 1)
})

test('preserve symmetric tie order, normalized fallback and unchanged input vectors', () => {
  const a = at(-1, 0), b = at(1, 0), table = box(0, 0, .2, .2)
  const path = route(a, b, [table])
  assert.deepEqual(path, reference(a, b, [table]))
  assert.equal(path.length, 3)
  assert.ok(path[0].y > 0 && path[1].y > 0)
  const inside = table.n.clone().multiplyScalar(2)
  assert.deepEqual(route(a, inside, [table]), [table.n])
  assert.deepEqual(route(a, b, []), [b.clone().normalize()])
  assert.deepEqual([a, b, inside], [at(-1, 0), at(1, 0), new Vector3(0, 0, 2)])
})

test('exact waypoints for seeded overlapping, rotated and moving obstacles', () => {
  let seed = 76193
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32
  let detours = 0
  for (let i = 0; i < 100; i++) {
    const a = at(-2, random() - .5), b = at(2, random() - .5)
    const tables = [box(0, 0)]
    for (let k = 0; k < i % 9; k++) {
      tables.push(box(random() * 3 - 1.5, random() - .5, .3 * random(), .25 * random(), random() * Math.PI))
    }
    for (let pass = 0; pass < 2; pass++) {
      const path = route(a, b, tables)
      assert.deepEqual(path, reference(a, b, tables), 'case ' + i + ', pass ' + pass)
      if (path.length > 1) detours++
      Object.assign(tables[0], box(0, .45, .02, .08, 1.3))
    }
  }
  assert.ok(detours > 50)
})

test('a walk larger than the projection budget still goes round the same corners', () => {
  const a = at(-1, 0), b = at(1, 0), front = box(0, 0, .2, .2)
  // 131 separate boxes with four valid corners each exceed 1 MiB of projections.
  const tables = [front]
  for (let y = 0; y < 10; y++) for (let x = -6; x <= 6; x++) {
    tables.push(box(x * .32, 1.2 + y * .32, .02, .02))
  }
  assert.deepEqual(route(a, b, tables), reference(a, b, [front]))
})
