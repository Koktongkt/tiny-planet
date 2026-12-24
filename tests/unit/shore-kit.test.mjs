// node --test tests/unit — the shore kit: the ink waterline on sand and rock; sector chunks
import test from 'node:test'; import assert from 'node:assert/strict'
import { budget } from './timing.mjs'
import * as THREE from 'three'
import { R, ZONES, zv, around, onBridgeDeck, JUMPS } from '../../src/world.js'
import { PIERS, LAKE_DOCK_B } from '../../src/world/zoneLayout.js'
import { turfBank } from '../../src/world/groundGeo.js'
import { buildShoreKit, chunkKit, KEEP_CLEAR } from '../../src/world/shoreKit.js'

const ink = buildShoreKit(), tris = (g) => g.index.count / 3
const dirs = (() => { const p = ink.attributes.position, out = []; for (let i = 0; i < p.count; i += 3) out.push(new THREE.Vector3().fromBufferAttribute(p, i).normalize()); return out })()

test('a light line, only where the ground does not draw its own', () => {
  assert.ok(tris(ink) > 200 && tris(ink) < 6000, `${tris(ink)} triangles`)
  const turf = dirs.filter(n => turfBank(n)).length
  assert.ok(turf < dirs.length * .03, `${turf} of ${dirs.length} points on a turf bank`)
})

test('clear of bridge decks, piers, the lake dock and jump stones', () => {
  const lake = zv(ZONES.lake), dock = around(lake, ZONES.lake.r * 1.06, LAKE_DOCK_B)
  const nearSeg = (n, a, b, d) => { for (let t = 0; t <= 1; t += 0.05) if (a.clone().lerp(b, t).normalize().angleTo(n) * R < d) return true; return false }
  for (const n of dirs) {
    assert.ok(!onBridgeDeck(n), `ink on a bridge deck`)
    for (const p of PIERS) assert.ok(!nearSeg(n, p.root, p.tip, 0.15), `ink on a pier`)
    assert.ok(dock.angleTo(n) * R > 0.15, `ink on the lake dock`)
    for (const j of JUMPS) assert.ok(j.c.angleTo(n) * R > 0.25, `ink on a jump stone`)
  }
  assert.ok(KEEP_CLEAR.length >= PIERS.length + 1)
})

test('chunks: a few sectors, all triangles kept', () => {
  const ch = chunkKit(ink)
  assert.ok(ch.length <= 20, `${ch.length} chunks`)
  for (const c of ch) assert.ok(Math.abs(c.n.length() - 1) < 1e-6, 'chunk centre for culling')
  assert.equal(ch.reduce((a, c) => a + tris(c.body), 0), tris(ink))
})

test('build time', () => {
  const t0 = performance.now(); chunkKit(buildShoreKit()); const ms = performance.now() - t0
  assert.ok(ms < budget(300), `${ms.toFixed(0)} ms`)
})
