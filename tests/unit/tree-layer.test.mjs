import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import { buildTrees, TREE_PLAN } from '../../src/world/treeLayer.js'

function around(c, d, b) { c = c.clone().normalize(); const e1 = new THREE.Vector3(0, 1, 0).cross(c); if (e1.lengthSq() < 1e-6) e1.set(1, 0, 0); e1.normalize(); const e2 = new THREE.Vector3().crossVectors(c, e1); return c.multiplyScalar(Math.cos(d)).addScaledVector(e1, Math.sin(d) * Math.cos(b)).addScaledVector(e2, Math.sin(d) * Math.sin(b)).normalize() }
const dir = (lat, lon) => new THREE.Vector3(Math.cos(lat) * Math.sin(lon), Math.sin(lat), Math.cos(lat) * Math.cos(lon))
const R = 10
const regions = [['peak', 1.38, 0, 0.2], ['cliff', 1.0, 0.35, 0.11], ['terraces', 0.72, 0.75, 0.18], ['village', 0.35, 0.35, 0.1], ['lake', -0.15, 0.85, 0.2], ['ruins', -0.12, 0.75, 0.08],
  ['museum', 0.02, 1.05, 0.05], ['harbour', -0.72, 1.6, 0.2], ['forest', 0.25, 2.6, 0.3], ['giant', 0.4, 2.4, 0.1], ['meadow', 0.3, 4.6, 0.3], ['mills', 0.55, 4.3, 0.15]].map(([id, la, lo, r]) => ({ id, c: dir(la, lo), r }))
const AV = [dir(0.0, 3.0), dir(-0.3, 5.5)], YARD = dir(0.32, 0.2), WATER = (n) => n.angleTo(regions[4].c) < 0.2 || n.y < -0.85
const env = (o = {}) => ({ seed: 9, R, around, regions, ok: (n) => !WATER(n), avoid: AV, avoidR: 0.6 / R,
  keepOut: [{ c: YARD, r: 2.6 / R }, { c: dir(1.38, 0), r: 0.05 }, { c: dir(0.4, 2.4), r: 1.6 / R }, { c: dir(0, 3.6), r: 0.15 }], camphors: [dir(0.25, 2.6), dir(0.3, 2.7)], targetCount: 420, ...o })
const reg = (id) => regions.find(g => g.id === id)
const inR = (t, id) => t.n.angleTo(reg(id).c) < reg(id).r

test('trees: deterministic per seed', () => {
  const a = buildTrees(env()).wild, b = buildTrees(env()).wild, c = buildTrees(env({ seed: 10 })).wild
  assert.deepEqual(a.map(t => t.n.toArray()), b.map(t => t.n.toArray()))
  assert.notDeepEqual(a.slice(0, 10).map(t => t.n.toArray()), c.slice(0, 10).map(t => t.n.toArray()))
})
test('trees: about today\'s count', () => { const n = buildTrees(env()).wild.length; assert.ok(n > 420 * 0.85 && n < 420 * 1.15, n) })
test('trees: never on gathering spots, water, keep-outs, camphors, or on top of each other', () => {
  const w = buildTrees(env()).wild
  for (const t of w) {
    assert.ok(!WATER(t.n)); for (const a of AV) assert.ok(t.n.angleTo(a) >= 0.6 / R)
    for (const k of env().keepOut) assert.ok(t.n.angleTo(k.c) >= k.r)
    for (const c of env().camphors) assert.ok(t.n.angleTo(c) >= 0.35 / R)
  }
  for (let i = 0; i < w.length; i++) for (let j = i + 1; j < w.length; j++) assert.ok(w[i].n.angleTo(w[j].n) >= 0.3 / R, 'trees overlap')
})
test('trees: regional kinds follow the plan', () => {
  const w = buildTrees(env()).wild
  for (const t of w.filter(t => inR(t, 'peak') || inR(t, 'cliff'))) assert.equal(t.id, 'treeFir')
  const harb = w.filter(t => t.n.angleTo(reg('harbour').c) < reg('harbour').r * 1.45 && t.role === 'harbour'); assert.ok(harb.length > 0 && harb.length <= 12); for (const t of harb) assert.equal(t.id, 'treePine')
  const vil = w.filter(t => inR(t, 'village')); for (const t of vil) assert.ok(['treePersimmon', 'treeSakura', 'treePuffy'].includes(t.id), t.id)
  assert.ok(vil.filter(t => t.id === 'treeSakura').length <= 1)
  for (const t of w.filter(t => inR(t, 'meadow'))) assert.ok(['lone', 'row'].includes(t.role), t.role)
  for (const t of w.filter(t => inR(t, 'mills') || inR(t, 'ruins') || inR(t, 'giant'))) assert.fail('tree in ' + t.role)
  const forest = w.filter(t => inR(t, 'forest')); assert.ok(forest.length > 10); for (const t of forest) assert.ok(['treeMaple', 'treeChestnut', 'treeFir'].includes(t.id), t.id)
  assert.ok(Object.keys(TREE_PLAN).includes('default'))
})
test('trees: in-between lawns grow in groves (neighbours close by), not an even scatter', () => {
  const g = buildTrees(env()).wild.filter(t => t.role === 'grove')
  assert.ok(g.length > 100)
  const near = g.map(t => g.filter(u => u !== t && u.n.angleTo(t.n) < 1.4 / R).length)
  assert.ok(near.reduce((a, b) => a + b, 0) / near.length >= 2, 'avg neighbours ' + near.reduce((a, b) => a + b, 0) / near.length)
})
test('trees: byId groups every wild tree', () => {
  const { wild, byId } = buildTrees(env()); assert.equal(Object.values(byId).reduce((a, l) => a + l.length, 0), wild.length)
})

// the real world blocks the inside of terraces / cliff (zoneBusy) and the village houses' ring (busy)
const busyLike = (n) => WATER(n) || n.angleTo(reg('terraces').c) < reg('terraces').r + 0.02 || n.angleTo(reg('cliff').c) < reg('cliff').r + 0.035
  || n.angleTo(reg('village').c) < reg('village').r * 1.02 && n.angleTo(reg('village').c) > 0.4 / R || n.angleTo(reg('meadow').c) < reg('meadow').r * 0.75
test('review fix: every plan rule plants trees even where the world blocks the inside of a region', () => {
  const w = buildTrees(env({ ok: (n) => !busyLike(n) })).wild, roles = new Set(w.map(t => t.role))
  for (const r of ['terraces', 'cliff', 'row', 'lone', 'village', 'peak', 'forest', 'harbour', 'lake']) assert.ok(roles.has(r), 'no trees for ' + r)
  assert.ok(w.some(t => t.id === 'treePersimmon'), 'no persimmons')
  assert.equal(w.filter(t => t.role === 'row').length, 6)
})
test('review fix: the village sakura stands clear of the square (0.7+ world from its centre)', () => {
  const s = buildTrees(env()).wild.filter(t => t.id === 'treeSakura' && t.role === 'village')
  for (const t of s) assert.ok(t.n.angleTo(reg('village').c) >= 0.7 / R)
})
