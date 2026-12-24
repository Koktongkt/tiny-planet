// node --test tests/unit — the shore kit: the sea coast's grass lip, ink waterlines, sector chunks; and the coast's rocks
import './_dom-stub.mjs'
import test from 'node:test'; import assert from 'node:assert/strict'
import { budget } from './timing.mjs'
import * as THREE from 'three'
import { R, ZONES, zv, around, onBridgeDeck, JUMPS, height, SEA_W } from '../../src/world.js'
import { PIERS, LAKE_DOCK_B } from '../../src/world/zoneLayout.js'
import { inCove, shoreDist } from '../../src/world/shore.js'
import { turfBank } from '../../src/world/groundGeo.js'
import { buildShoreKit, chunkKit, KEEP_CLEAR } from '../../src/world/shoreKit.js'
import { coastRocks, coastReaches } from '../../src/world/coastRocks.js'
import { skerries } from '../../src/world/harbourPlan.js'

const kit = buildShoreKit(), tris = (g) => g ? g.index.count / 3 : 0
const dirs = (g) => { const p = g.attributes.position, out = []; for (let i = 0; i < p.count; i += 3) out.push(new THREE.Vector3().fromBufferAttribute(p, i).normalize()); return out }
const lip = dirs(kit.lip), ink = dirs(kit.ink)

test('the lip runs round the sea coast only, and not in the coves', () => {
  assert.ok(tris(kit.lip) > 1000 && tris(kit.lip) + tris(kit.ink) < 40000, `${tris(kit.lip)} + ${tris(kit.ink)} triangles`)
  assert.ok(!lip.some(n => inCove(n)), 'a lip in a cove'); assert.ok(!lip.some(turfBank), 'a lip on the river or the lake')
  for (const lon of [-2.6, -1.4, .3, 1.15, 2.4, 2.8]) assert.ok(lip.some(n => Math.abs(Math.atan2(n.x, n.z) - lon) < .1 && n.y < -.6), `no lip at longitude ${lon}`)
})

test('the ink waterline: only where the ground does not draw the bank', () => {
  const turf = ink.filter(turfBank).length
  assert.ok(turf < ink.length * .03, `${turf} of ${ink.length} points on a river bank`)
})

test('clear of bridge decks, piers, the lake dock and jump stones', () => {
  const lake = zv(ZONES.lake), dock = around(lake, ZONES.lake.r * 1.06, LAKE_DOCK_B)
  const nearSeg = (n, a, b, d) => { for (let t = 0; t <= 1; t += 0.05) if (a.clone().lerp(b, t).normalize().angleTo(n) * R < d) return true; return false }
  for (const n of [...lip, ...ink]) {
    assert.ok(!onBridgeDeck(n), `on a bridge deck`)
    for (const p of PIERS) assert.ok(!nearSeg(n, p.root, p.tip, 0.15), `on a pier`)
    assert.ok(dock.angleTo(n) * R > 0.15, `on the lake dock`)
    for (const j of JUMPS) assert.ok(j.c.angleTo(n) * R > 0.25, `on a jump stone`)
  }
  assert.ok(KEEP_CLEAR.length >= PIERS.length + 1)
})

test('chunks: one body and at most one outline per sector, all triangles kept', () => {
  const ch = chunkKit(kit)
  assert.ok(ch.length <= 24, `${ch.length} chunks`)
  for (const c of ch) assert.ok(Math.abs(c.n.length() - 1) < 1e-6, 'chunk centre for culling')
  assert.equal(ch.reduce((a, c) => a + tris(c.body), 0), tris(kit.lip) + tris(kit.ink))
  assert.equal(ch.reduce((a, c) => a + tris(c.hull), 0), tris(kit.lip))
})

test('build time', () => {
  const t0 = performance.now(); chunkKit(buildShoreKit()); const ms = performance.now() - t0
  assert.ok(ms < budget(300), `${ms.toFixed(0)} ms`)
})

test("the coast's rocks: in the water just off the bank, clear of the coves and the harbour's own", () => {
  for (const { n, s } of coastRocks) {
    const d = shoreDist(n)
    assert.ok(d < -.1 && d > -.6, `rock ${d.toFixed(2)} from the shore`); assert.ok(height(n) < SEA_W, 'rock on land')
    assert.ok(!inCove(n, s + .15), 'rock in a cove')
    assert.ok(skerries.every(k => k.n.angleTo(n) * R > 1), "rock among the harbour's")
  }
  const reaches = coastReaches(); assert.ok(reaches.length <= 6); assert.equal(reaches.reduce((a, r) => a + r.rocks.length, 0), coastRocks.length)
})
