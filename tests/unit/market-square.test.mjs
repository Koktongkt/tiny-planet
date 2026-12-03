// node --test tests/unit — the market square (src/world/square.js): every slot on dry, flat ground off the path and the
// bridges, slots apart from each other, things with a front facing the well, the paving breaking up into the grass at the edge
import './_dom-stub.mjs'
import test from 'node:test'; import assert from 'node:assert/strict'
import { R, waterAt, seaDepth, onBridge, distToCurve, pathDir, height, around } from '../../src/world.js'
import { HOUSES, VILLAGE, LAMPS, SPOTS, CATALOG_HOUSES, houseSpin, HB, onHouse } from '../../src/world/village.js'
import { SQUARE_C, SQUARE_R, SLOTS, SQUARE_LAMPS, PENDING, inSquare, squareEdge, towardWell, slotCorners, slotColliders, onSlot, spot } from '../../src/world/square.js'
import { yardGate } from '../../src/home/yard.js'
import { CATALOG } from '../../src/props/kit.js'
import '../../src/props/items/market.js'
import { pavingLayout } from '../../src/world/cobbles.js'
import { BAKER_SPOTS, bakeryTables } from '../../src/world/bakeryTables.js'
import * as THREE from 'three'
import { railOff } from '../../src/world/railway.js'

const dry = (n) => !waterAt(n, -0.12) && seaDepth(n) === 0 && !onBridge(n) && Math.abs(railOff(n)) * R > 0.9 // (and off the railway)
const ring = (c, d, k = 12) => Array.from({ length: k }, (_, i) => around(c, d, i / k * Math.PI * 2))
const S = Object.entries(SLOTS)

test('the square sits in the meadow west of her yard, back from the river, the path and the railway', () => {
  assert.ok(VILLAGE.angleTo(SQUARE_C) < 1e-9)
  // the main path runs north of the square (the entrance side): it may come near the rim there, never cross into it
  for (const p of ring(SQUARE_C, SQUARE_R / R, 48)) {
    assert.ok(dry(p), 'cobbles in water')
    assert.ok(distToCurve(p, pathDir, 600) * R > 0.15, 'the path crosses the square')
  }
  assert.ok(distToCurve(SQUARE_C, pathDir, 600) * R > SQUARE_R + 0.15)
  const h0 = height(SQUARE_C)
  for (const p of ring(SQUARE_C, SQUARE_R / R, 24)) assert.ok(Math.abs(height(p) - h0) < 0.2, 'the square is flat')
})

test('the lantern gate faces the cottage exit and has a clear approach from the road', () => {
  const cottageGate = onHouse(0, ...yardGate().c), gate = SLOTS.gate
  const toCottage = cottageGate.clone().addScaledVector(gate.n, -cottageGate.dot(gate.n)).normalize()
  assert.ok(toCottage.dot(gate.fwd) < -0.98, 'the gate opens toward the cottage')
  assert.ok(cottageGate.angleTo(gate.n) * R < 4, 'the gates are a short walk apart')
  assert.ok(distToCurve(SLOTS.bus.n, pathDir, 600) * R < 0.08, 'the bus stop is at the road')
  const colliders = slotColliders()
  for (let d = gate.d; d <= SLOTS.bus.d; d += 0.08) {
    const n = spot(d, gate.b)
    assert.ok(dry(n) && colliders.every(c => n.angleTo(c.n) > c.r + 0.12 / R), 'the gate approach is walkable')
  }
})

// footprints on the square's plane: a rect slot's corners and edge midpoints, or a house's circle
const outline = (s) => { if (!s.foot) return Array.from({ length: 16 }, (_, i) => [s.d * Math.cos(s.b) + s.r * Math.cos(i / 16 * 6.283), s.d * Math.sin(s.b) + s.r * Math.sin(i / 16 * 6.283)])
  const c = slotCorners(s, 0, true); return [...c, ...c.map((p, i) => [(p[0] + c[(i + 1) % 4][0]) / 2, (p[1] + c[(i + 1) % 4][1]) / 2])] }
const toN = ([x, y]) => spot(Math.hypot(x, y), Math.atan2(y, x))
// separating-axis gap between two footprints (negative: they overlap)
function gap(A, B) {
  const pa = outline(A), pb = outline(B), axes = []
  for (const [S, P] of [[A, pa], [B, pb]]) { if (S.foot) { const c = slotCorners(S, 0, true); for (const i of [0, 1]) { const dx = c[i + 1][0] - c[i][0], dy = c[i + 1][1] - c[i][1], l = Math.hypot(dx, dy); axes.push([dx / l, dy / l]) } } }
  const ca = [A.d * Math.cos(A.b), A.d * Math.sin(A.b)], cb = [B.d * Math.cos(B.b), B.d * Math.sin(B.b)], dl = Math.hypot(cb[0] - ca[0], cb[1] - ca[1]) || 1; axes.push([(cb[0] - ca[0]) / dl, (cb[1] - ca[1]) / dl])
  let best = -1e9
  for (const ax of axes) { const a = pa.map(p => p[0] * ax[0] + p[1] * ax[1]), b = pb.map(p => p[0] * ax[0] + p[1] * ax[1]); best = Math.max(best, Math.min(...b) - Math.max(...a), Math.min(...a) - Math.max(...b)) }
  return best
}

test('every slot is dry, level, off the path and clear of the others', () => {
  for (const [id, s] of S) {
    const pts = outline(s).map(toN); pts.push(s.n)
    for (const p of pts) assert.ok(dry(p), `${id} in water`)
    if (id !== 'bus' && id !== 'board') assert.ok(Math.min(...pts.map(p => distToCurve(p, pathDir, 600) * R)) > (id === 'gate' ? 0.12 : 0.25), `${id} on the path`)
    const hs = pts.map(height); assert.ok(Math.max(...hs) - Math.min(...hs) < (s.kind === 'house' ? 0.12 : 0.08), `${id} on a slope (${(Math.max(...hs) - Math.min(...hs)).toFixed(3)})`)
    if (s.d) assert.ok(towardWell(s.n).dot(SQUARE_C.clone().sub(s.n).normalize()) > 0.97, `${id} faces the well`) // (the tangent against the chord)
  }
  for (let i = 0; i < S.length; i++) for (let j = i + 1; j < S.length; j++) { const [a, A] = S[i], [b, B] = S[j]
    assert.ok(gap(A, B) > 0.05, `${a} overlaps ${b} (${gap(A, B).toFixed(2)})`) }
  assert.ok(SLOTS.well.d === 0, 'the well in the middle')
  for (const k of ['aframe1', 'aframe2', 'aframe3']) assert.ok(SLOTS[k].kind === 'house' && SLOTS[k].style.startsWith('aframe-'), k) // all three A-frames
  assert.equal(new Set(['aframe1', 'aframe2', 'aframe3'].map(k => SLOTS[k].style)).size, 3)
  for (const k of ['kiko', 'daikichi', 'oharu', 'fuku', 'store', 'kiosk']) { assert.equal(SLOTS[k].kind, 'stall'); assert.ok(SLOTS[k].d < SQUARE_R + 0.5, `${k} on the rim`) }
  assert.equal(PENDING.length, 0, 'everything is built')
  // the houses (and the tea house) stand round the square: the only wide gap in the ring is the entrance side, toward the path
  const hb = S.filter(([, s]) => s.kind === 'house' || s.kind === 'building').map(([, s]) => s.b).sort((a, b) => a - b)
  const gaps = hb.map((b, i) => (i + 1 < hb.length ? hb[i + 1] : hb[0] + Math.PI * 2) - b), wide = gaps.indexOf(Math.max(...gaps))
  assert.ok(Math.max(...gaps) < 2.2, `a gap in the ring of houses (${Math.max(...gaps).toFixed(2)})`)
  assert.ok(((SLOTS.gate.b - hb[wide]) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) < gaps[wide], 'the opening in the ring is the entrance')
  for (const s of Object.values(SLOTS)) if (s.prop) assert.ok(CATALOG[s.prop], s.prop)
})

test('the square\'s houses are the catalog houses, doors to the well, and every prop has colliders', () => {
  assert.deepEqual(Object.values(CATALOG_HOUSES).sort(), ['aframe-grey-birdhouse', 'aframe-sage-laundry', 'aframe-terracotta-woodpile', 'dustyrose-laundry', 'teal-flowerbox', 'terracotta-lantern'])
  for (const i of Object.keys(CATALOG_HOUSES)) {
    const p = HB(+i), door = new THREE.Vector3(0, 0, 1).applyQuaternion(p.q), want = towardWell(HOUSES[+i])
    assert.ok(door.dot(want) > 0.999, `house ${i} door faces the well`)
    assert.notEqual(houseSpin(+i), +i * 1.3)
  }
  const C = slotColliders()
  for (const [id, s] of S) if (s.prop) assert.ok(C.some(c => c.n.angleTo(s.n) * R < Math.max(...s.foot.map(Math.abs)) + 0.1), `${id} has a collider`)
  const tables = bakeryTables(spot(...BAKER_SPOTS.oven), spot(...BAKER_SPOTS.stall), SQUARE_C)
  for (const t of tables) { assert.ok(t.n.angleTo(SLOTS.kiko.n) * R < 1.1, 'her tables stand out front of her stall'); assert.ok(!onSlot(t.n), 'her tables clear of the stall') }
  for (const k of ['oven', 'stall', 'front']) assert.ok(!onSlot(spot(...BAKER_SPOTS[k]), 0.08), `Kiko's ${k} spot clear of the stalls`)
  const cook = spot(SLOTS.daikichi.d - 0.65, SLOTS.daikichi.b), stove = spot(SLOTS.daikichi.d - 0.65 - 0.22, SLOTS.daikichi.b) // as npc/routines.js COOK (node can't load that module)
  assert.ok(!onSlot(cook, 0.08) && !onSlot(stove, 0.05), 'Daikichi stands out front of his cart')
  assert.ok(SPOTS.bus === SLOTS.bus.n && !LAMPS.some(l => SQUARE_LAMPS.includes(l)), 'the market lamps are its own')
})

test('paving: worn rings, whole inside, breaking up into the grass, never far out', () => {
  const P = pavingLayout(), C = P.tiles, out = SQUARE_R + 0.55, d = C.map(c => c.pos.clone().normalize().angleTo(SQUARE_C) * R)
  assert.ok(C.length > 80 && C.length < 400, `${C.length} tiles`)
  assert.ok(P.tufts.length > 10 && P.tufts.length < 200, `${P.tufts.length} tufts`)
  assert.ok(d.every(x => x < out + 0.05), 'a tile far out in the grass')
  assert.ok(d.every(x => x > 0.45), "a tile under the well")
  assert.ok(C.every(c => !onSlot(c.pos.clone().normalize(), -0.02)), 'a tile under a stall')
  const inner = d.filter(x => x < 1.5).length / (Math.PI * (1.5 ** 2 - 0.4 ** 2)), outer = d.filter(x => x > SQUARE_R + 0.1).length / (Math.PI * (out ** 2 - (SQUARE_R + 0.1) ** 2))
  assert.ok(outer < inner * 0.4, 'the edge breaks up')
  assert.deepEqual(pavingLayout().tiles.map(c => c.pos.x), C.map(c => c.pos.x), 'same layout every load')
  for (const c of [...C, ...P.tufts]) assert.ok(dry(c.pos.clone().normalize()), 'paving in water')
  assert.ok(inSquare(SQUARE_C) && !inSquare(HOUSES[0]))
  assert.ok(Math.abs(squareEdge(SQUARE_C) - SQUARE_R) < 0.4)
})
