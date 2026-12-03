// node --test tests/unit — the market square (src/world/square.js): every slot on dry, flat ground off the path and the
// bridges, slots apart from each other, things with a front facing the well, the paving breaking up into the grass at the edge
import test from 'node:test'; import assert from 'node:assert/strict'
import { R, waterAt, seaDepth, onBridge, distToCurve, pathDir, height, around } from '../../src/world.js'
import { HOUSES, VILLAGE, LAMPS, SPOTS, CATALOG_HOUSES, houseSpin, HB } from '../../src/world/village.js'
import { SQUARE_C, SQUARE_R, SLOTS, SQUARE_LAMPS, PENDING, inSquare, squareEdge, towardWell } from '../../src/world/square.js'
import { pavingLayout } from '../../src/world/cobbles.js'
import { BAKER_SPOTS, bakeryTables } from '../../src/world/bakeryTables.js'
import * as THREE from 'three'

const dry = (n) => !waterAt(n, -0.12) && seaDepth(n) === 0 && !onBridge(n)
const ring = (c, d, k = 12) => Array.from({ length: k }, (_, i) => around(c, d, i / k * Math.PI * 2))
const S = Object.entries(SLOTS)

test('the square sits south of her gate, beside her yard, off the path', () => {
  assert.ok(VILLAGE.angleTo(SQUARE_C) < 1e-9)
  assert.ok(SQUARE_C.angleTo(HOUSES[0]) * R < 6, 'square beside her cottage')
  // the main path runs along the north rim (the entrance): it may touch the rim there, never cross into the square
  for (let k = 0; k < 48; k++) { const b = k / 48 * Math.PI * 2, p = around(SQUARE_C, SQUARE_R / R, b), dp = distToCurve(p, pathDir, 600) * R
    assert.ok(dry(p), 'cobbles in water'); assert.ok(dp > 0.15, 'the path crosses the square'); if (dp < 0.6) assert.ok(b > 1.2 && b < 2.8, `path by the rim away from the north (${b.toFixed(2)})`) }
  assert.ok(distToCurve(SQUARE_C, pathDir, 600) * R > SQUARE_R + 0.15)
  const h0 = height(SQUARE_C)
  for (const p of ring(SQUARE_C, SQUARE_R / R, 24)) assert.ok(Math.abs(height(p) - h0) < 0.2, 'the square is flat')
})

test('every slot is dry, flat, off the path and clear of the others', () => {
  for (const [id, s] of S) {
    const pts = [s.n, ...ring(s.n, s.r / R)]
    for (const p of pts) assert.ok(dry(p), `${id} in water`)
    if (id !== 'bus' && id !== 'gateW' && id !== 'gateE' && id !== 'board') assert.ok(Math.min(...pts.map(p => distToCurve(p, pathDir, 600) * R)) > 0.25, `${id} on the path`)
    const hs = pts.map(height); assert.ok(Math.max(...hs) - Math.min(...hs) < 0.25, `${id} on a slope`)
    if (s.d) assert.ok(towardWell(s.n).dot(SQUARE_C.clone().sub(s.n).normalize()) > 0.98, `${id} faces the well`)
  }
  for (let i = 0; i < S.length; i++) for (let j = i + 1; j < S.length; j++) {
    const [a, A] = S[i], [b, B] = S[j]; if ((a === 'gateW' && b === 'gateE') || A.d === 0 || B.d === 0) continue
    assert.ok(A.n.angleTo(B.n) * R > A.r + B.r, `${a} overlaps ${b}`)
  }
  assert.ok(SLOTS.well.d === 0, 'the well in the middle')
  for (const k of ['aframe1', 'aframe2', 'aframe3']) assert.equal(SLOTS[k].kind, 'house') // three A-frame house slots, assets to come
  for (const k of ['kiko', 'daikichi', 'oharu', 'fuku', 'store']) { assert.equal(SLOTS[k].kind, 'stall'); assert.ok(SLOTS[k].d < SQUARE_R) }
  assert.ok(PENDING.some(p => p.id === 'tea') && PENDING.some(p => p.id === 'aframe3'))
})

test('the square\'s cottages are the catalog houses, doors to the well', () => {
  assert.deepEqual(Object.values(CATALOG_HOUSES).sort(), ['dustyrose-laundry', 'teal-flowerbox', 'terracotta-lantern'])
  for (const i of Object.keys(CATALOG_HOUSES)) {
    const p = HB(+i), door = new THREE.Vector3(0, 0, 1).applyQuaternion(p.q), want = towardWell(HOUSES[+i])
    assert.ok(door.dot(want) > 0.999, `house ${i} door faces the well`)
    assert.notEqual(houseSpin(+i), +i * 1.3)
  }
})

test('lamps, bus stop and Kiko\'s tables', () => {
  for (const l of SQUARE_LAMPS) { assert.ok(LAMPS.includes(l)); assert.ok(dry(l)); for (const [id, s] of S) assert.ok(l.angleTo(s.n) * R > s.r + 0.05, `lamp on ${id}`) }
  assert.ok(SPOTS.bus === SLOTS.bus.n)
  const sq = (d, b) => around(SQUARE_C, d / R, b), tables = bakeryTables(sq(...BAKER_SPOTS.oven), sq(...BAKER_SPOTS.stall), SQUARE_C)
  for (const t of tables) assert.ok(t.n.angleTo(SLOTS.kiko.n) * R < SLOTS.kiko.r + 0.1, 'her tables stand in her stall slot')
})

test('paving: worn rings, whole inside, breaking up into the grass, never far out', () => {
  const P = pavingLayout(), C = P.tiles, out = SQUARE_R + 0.55, d = C.map(c => c.pos.clone().normalize().angleTo(SQUARE_C) * R)
  assert.ok(C.length > 180 && C.length < 400, `${C.length} tiles`)
  assert.ok(P.tufts.length > 20 && P.tufts.length < 200, `${P.tufts.length} tufts`)
  assert.ok(d.every(x => x < out + 0.05), 'a tile far out in the grass')
  assert.ok(d.every(x => x > 0.35), 'a tile under the well')
  const inner = d.filter(x => x < 1.5).length / (Math.PI * (1.5 ** 2 - 0.4 ** 2)), outer = d.filter(x => x > SQUARE_R + 0.1).length / (Math.PI * (out ** 2 - (SQUARE_R + 0.1) ** 2))
  assert.ok(outer < inner * 0.4, 'the edge breaks up')
  assert.deepEqual(pavingLayout().tiles.map(c => c.pos.x), C.map(c => c.pos.x), 'same layout every load')
  for (const c of [...C, ...P.tufts]) assert.ok(dry(c.pos.clone().normalize()), 'paving in water')
  assert.ok(inSquare(SQUARE_C) && !inSquare(HOUSES[0]))
  assert.ok(Math.abs(squareEdge(SQUARE_C) - SQUARE_R) < 0.4)
})
