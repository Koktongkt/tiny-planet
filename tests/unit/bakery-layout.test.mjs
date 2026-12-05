// Kiko's corner of the square: her spots stay clear of her tables, and every walk between them (routed by
// src/npc/route.js) goes round the tables instead of through them.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import { R, around } from '../../src/world.js'
import { VILLAGE } from '../../src/world/village.js'
import { BAKER_SPOTS, bakeryTables, TABLE_HW, TABLE_HD } from '../../src/world/bakeryTables.js'
import { route } from '../../src/npc/route.js'

const SQ = around(VILLAGE, 0, 0), sq = ([d, b]) => around(SQ, d / R, b)
const tables = bakeryTables(sq(BAKER_SPOTS.oven), sq(BAKER_SPOTS.stall), SQ)
// distance (world units) from a point to a table's rectangle; negative inside
function rectD(t, p) {
  const v = p.clone().sub(t.n).multiplyScalar(R), a = v.dot(t.fwd), s = v.dot(t.side)
  const dx = Math.max(Math.abs(s) - TABLE_HW, 0), dy = Math.max(Math.abs(a) - TABLE_HD, 0)
  return dx || dy ? Math.hypot(dx, dy) : -Math.min(TABLE_HW - Math.abs(s), TABLE_HD - Math.abs(a))
}
const spots = { ...Object.fromEntries(Object.entries(BAKER_SPOTS).map(([k, v]) => [k, sq(v)])),
  chatA: sq([0.2, 2.6]), bench: sq([0.42, 0.55]), sweep: sq([0.55, 3.9]), grandpaAm: sq([0.3, 1.6]), hanaS1: sq([0.34, 1.75]), hanaS2: sq([0.5, 5.3]), stall2: sq([0.62, 1.1]), sweep2: sq([0.7, 1.4]) }

test('every spot in the square is clear of both tables (she stands behind her own)', () => {
  for (const [k, p] of Object.entries(spots)) for (const t of tables) {
    const d = rectD(t, p), need = k === 'oven' || k === 'stall' ? 0.05 : 0.06
    assert.ok(d >= need, `${k} is ${d.toFixed(3)} from the ${t.kind} table`)
  }
})

test('routes between her spots, and the neighbours\' walks, go round the tables', () => {
  const names = Object.keys(spots)
  for (const a of names) for (const b of names) {
    if (a === b) continue
    const pts = [spots[a], ...route(spots[a], spots[b], tables)]
    assert.ok(pts.length <= 6, `${a}->${b}: ${pts.length - 1} legs`)
    assert.ok(pts.at(-1).distanceTo(spots[b]) < 1e-9, `${a}->${b} ends at the goal`)
    for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k <= 40; k++) {
      const p = pts[i].clone().lerp(pts[i + 1], k / 40).normalize()
      for (const t of tables) assert.ok(rectD(t, p) >= 0.03, `${a}->${b} leg ${i} passes ${rectD(t, p).toFixed(3)} from the ${t.kind} table`)
    }
  }
})

test('a clear walk is left straight', () => {
  const far = route(spots.bench, spots.grandpaAm, tables)
  assert.equal(far.length, 1)
})

test('a long approach detours around a narrow market fixture between sampling points', () => {
  const n = new THREE.Vector3(0, 1, 0), side = new THREE.Vector3(1, 0, 0), fwd = new THREE.Vector3(0, 0, 1)
  const fixture = { n, side, fwd, hw: .025, hd: .09 }
  const point = x => new THREE.Vector3(x / R, Math.sqrt(1 - (x / R) ** 2), 0)
  const goal = point(5.6)
  const path = route(point(-5.2), goal, [fixture])
  assert.ok(path.length > 1)
  assert.ok(path.at(-1).distanceTo(goal) < 1e-9)
})
