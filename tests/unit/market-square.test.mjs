// node --test tests/unit — the market square (src/world/square.js): every slot on dry, flat ground off the path and the
// bridges, slots apart from each other, things with a front facing the well, the paving breaking up into the grass at the edge
import './_dom-stub.mjs'
import test from 'node:test'; import assert from 'node:assert/strict'
import { R, waterAt, seaDepth, onBridge, distToCurve, pathDir, height, around } from '../../src/world.js'
import { HOUSES, VILLAGE, B0, LAMPS, SPOTS, CATALOG_HOUSES, houseSpin, HB, onHouse } from '../../src/world/village.js'
import { crossesMarketFence, entranceRoad, SQUARE_C, SQUARE_R, SLOTS, SQUARE_LAMPS, PENDING, inSquare, squareEdge, studioSpot, slotPoint, slotCorners, slotColliders, stallStool, onSlot, spot, toPlane } from '../../src/world/square.js'
import { yardGate } from '../../src/home/yard.js'
import { CATALOG } from '../../src/props/kit.js'
import '../../src/props/items/market.js'
import { insideRoad, marketPaths } from '../../src/world/marketPaths.js'
import studio from '../../src/world/studioLayout.json' with { type: 'json' }
import { bakeryTables } from '../../src/world/bakeryTables.js'
import * as THREE from 'three'
import { railOff } from '../../src/world/railway.js'

const dry = (n) => !waterAt(n, -0.12) && seaDepth(n) === 0 && !onBridge(n) && Math.abs(railOff(n)) * R > 0.33 // rail verge and the moving train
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

test('the road clears the entrance landscaping and connects to the lantern gate', () => {
  const cottageGate = onHouse(0, ...yardGate().c), gate = SLOTS.gate
  assert.ok(cottageGate.angleTo(gate.n) * R < 4, 'the gates are a short walk apart')
  assert.ok(distToCurve(entranceRoad, pathDir, 2400) * R < .04, 'the way in meets the road')
  for (const p of studio.props.filter(p => p.id === 'fence' || p.id === 'flowerBush')) {
    const reach = p.id === 'fence' ? p.opts.len * .625 : 0
    for (let i = -4; i <= 4; i++) {
      const offset = i / 4 * reach
      const n = studioSpot(p.x + offset * Math.cos(p.yaw), p.z - offset * Math.sin(p.yaw))
      assert.ok(distToCurve(n, pathDir, 2400) * R > (reach ? .30 : .26 + .15 * p.scale), `${p.id} clears the road`)
    }
  }
  const colliders = slotColliders()
  for (let i = 0; i <= 20; i++) {
    const n = gate.n.clone().lerp(entranceRoad, i / 20).normalize()
    assert.ok(dry(n) && colliders.every(c => n.angleTo(c.n) > c.r + .12 / R), 'the gate approach is walkable')
  }
})

// footprints on the square's plane: a rect slot's corners and edge midpoints, or a house's circle
const outline = (s) => { if (!s.foot) return Array.from({ length: 16 }, (_, i) => [s.d * Math.cos(s.b) + (s.kind === 'house' ? .52 : s.r) * Math.cos(i / 16 * 6.283), s.d * Math.sin(s.b) + (s.kind === 'house' ? .52 : s.r) * Math.sin(i / 16 * 6.283)])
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
    if (id !== 'board') assert.ok(Math.min(...pts.map(p => distToCurve(p, pathDir, 600) * R)) > (id === 'gate' ? 0.12 : 0.25), `${id} on the path`)
    const hs = pts.map(height); assert.ok(Math.max(...hs) - Math.min(...hs) < (s.kind === 'house' ? 0.12 : 0.08), `${id} on a slope (${(Math.max(...hs) - Math.min(...hs)).toFixed(3)})`)
  }
  for (let i = 0; i < S.length; i++) for (let j = i + 1; j < S.length; j++) { const [a, A] = S[i], [b, B] = S[j]
    assert.ok(gap(A, B) > 0, `${a} overlaps ${b} (${gap(A, B).toFixed(2)})`) }
  assert.ok(SLOTS.well.d < .10, 'the well stays close to the centre')
  for (const k of ['aframe1', 'aframe2', 'aframe3']) assert.ok(SLOTS[k].kind === 'house' && SLOTS[k].style.startsWith('aframe-'), k) // all three A-frames
  assert.equal(new Set(['aframe1', 'aframe2', 'aframe3'].map(k => SLOTS[k].style)).size, 3)
  for (const k of ['kiko', 'daikichi', 'oharu', 'fuku', 'store', 'kiosk']) { assert.equal(SLOTS[k].kind, 'stall'); assert.ok(SLOTS[k].d < SQUARE_R + 1.0, `${k} on the rim`) }
  assert.equal(PENDING.length, 0, 'everything is built')
  // the houses (and the tea house) stand round the square: the only wide gap in the ring is the entrance side, toward the path
  const hb = S.filter(([, s]) => s.kind === 'house' || s.kind === 'building').map(([, s]) => s.b).sort((a, b) => a - b)
  const gaps = hb.map((b, i) => (i + 1 < hb.length ? hb[i + 1] : hb[0] + Math.PI * 2) - b), wide = gaps.indexOf(Math.max(...gaps))
  assert.ok(((SLOTS.gate.b - hb[wide]) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) < gaps[wide], 'the opening in the ring is the entrance')
  for (const s of Object.values(SLOTS)) if (s.prop) assert.ok(CATALOG[s.prop], s.prop)
})

test('the square\'s houses are the catalog houses, doors following the studio layout, and every prop has colliders', () => {
  assert.deepEqual(Object.entries(CATALOG_HOUSES).filter(([i]) => +i > 2).map(([, style]) => style).sort(), ['aframe-grey-birdhouse', 'aframe-sage-laundry', 'aframe-terracotta-woodpile', 'dustyrose-laundry', 'teal-flowerbox', 'terracotta-lantern'])
  for (const i of Object.keys(CATALOG_HOUSES)) {
    if (+i <= 2) {
      assert.equal(CATALOG_HOUSES[i], +i === 1 ? 'teal-flowerbox' : 'aframe-sage-laundry')
      const centre = HOUSES[i]
      assert.ok(centre.dot(B0.tan) * R < -B0.L / 2, 'cottage on village approach')
      const door = onHouse(+i, 0, .45)
      assert.ok(distToCurve(door, pathDir, 2400) * R < distToCurve(centre, pathDir, 2400) * R - .41, 'door faces pavement')
      continue
    }
    const p = HB(+i), door = new THREE.Vector3(0, 0, 1).applyQuaternion(p.q), want = S.find(([, s]) => s.style === CATALOG_HOUSES[i])[1].fwd
    assert.ok(door.dot(want) > 0.999, `house ${i} door follows the studio layout`)
    assert.notEqual(houseSpin(+i), +i * 1.3)
  }
  const C = slotColliders()
  for (const [id, s] of S) if (s.prop) assert.ok(C.some(c => c.n.angleTo(s.n) * R < Math.max(...s.foot.map(Math.abs)) + 0.1), `${id} has a collider`)
  const bake = (x,z) => slotPoint(SLOTS.kiko,x,z)
  const tables = bakeryTables(bake(-.26,.63), bake(.09,.67), bake(0,4))
  for (const t of tables) {
    assert.ok(t.n.angleTo(SLOTS.kiko.n) * R < 1.1, 'her tables stand out front of her stall')
    assert.ok(!onSlot(t.n), 'her tables clear of the stall')
  }
  for (const point of [bake(-.26,.63),bake(.09,.67),bake(.06,1.14),slotPoint(SLOTS.daikichi,-.10,.64)]) {
    assert.ok(!onSlot(point,.035), 'vendor activity clears stall fixtures')
  }
  assert.ok(!LAMPS.some(l => SQUARE_LAMPS.includes(l)), 'the market lamps are its own')
})

test('a stall owner sits on the stool of their own stall, clear of everything else', () => {
  const colliders = slotColliders()
  for (const id of ['daikichi', 'fuku']) {
    const n = stallStool(id), own = colliders.filter(c => c.what === 'stallStool' && c.n.angleTo(n) < 1e-6)
    assert.equal(own.length, 1); assert.ok(own[0].usable, 'its keeper may sit there')
    assert.ok(n.angleTo(SLOTS[id].n) * R < .6, `${id}: beside the stall`); assert.ok(!onSlot(n, .05), 'in front of the counter, not in it')
    assert.ok(n.top > .09 && n.top < .15, 'a seat they can reach')
    for (const c of colliders) if (c !== own[0]) assert.ok(n.angleTo(c.n) > c.r + .03 / R, 'nothing in the way of it')
  }
})

test('the stone paths are deterministic and keep clear of fixtures', () => {
  const { tiles, dirt } = marketPaths()
  assert.ok(tiles.length > 80 && tiles.length < 400)
  assert.equal(tiles.filter(tile => tile.raised).length, Math.round(tiles.length * .3))
  assert.ok(dirt.geometry.getAttribute('color').itemSize === 4, 'earth blends into the grass')
  for (const tile of tiles) {
    const n = tile.pos.clone().normalize()
    assert.ok(!onSlot(n,.03), 'stone clears furniture')
    assert.ok(!waterAt(n,-.12) && seaDepth(n) === 0, 'stone stays on dry ground')
  }
  assert.deepEqual(marketPaths().tiles.map(tile => tile.pos.x), tiles.map(tile => tile.pos.x))
})

test('the market sand and stones stop at the world path', () => {
  const { tiles, dirt } = marketPaths(), colour = dirt.geometry.getAttribute('color'), at = dirt.geometry.getAttribute('position')
  const inside = n => insideRoad(...toPlane(n.normalize()))
  assert.ok(inside(SLOTS.gate.n.clone()) > 1 && inside(SQUARE_C.clone()) > 3, 'the gate and the well are on the market side')
  for (const tile of tiles) assert.ok(inside(tile.pos.clone()) > .3, 'no stone on or across the path')
  for (let i = 0; i < at.count; i++) if (inside(tiles[0].pos.clone().fromBufferAttribute(at, i)) < -.11) assert.equal(colour.getW(i), 0, 'no sand across the path')
})

test('each fence run meets its own gatepost and leaves the passage open', () => {
  const gate = studio.props.find(p => p.id === 'market-lantern-string')
  const fences = studio.props.filter(p => p.id === 'fence')
  const ends = fences.map(p => [-1, 1].map(sign => {
    const reach = sign * p.opts.len * p.scale * .625
    return [p.x + Math.cos(p.yaw)*reach, p.z - Math.sin(p.yaw)*reach]
  }))
  for (const side of [-1, 1]) {
    const run = ends.filter(pair => pair.every(([x]) => side*x > 0))
    const post = [gate.x + side*.379*1.25*gate.scale, gate.z]
    let tip = post
    while (run.length) {
      const index = run.findIndex(pair => pair.some(p => Math.hypot(p[0]-tip[0],p[1]-tip[1]) < .012))
      assert.notEqual(index,-1,'fence continues from the gatepost to the outer verge')
      const [pair] = run.splice(index,1)
      tip = pair.find(p => Math.hypot(p[0]-tip[0],p[1]-tip[1]) >= .012)
    }
  }
  assert.ok(ends.every(([a,b]) => a[0]*b[0] > 0))
})

test('continuous fence contact blocks crossings from either side while the gate stays open',()=>{
  for(const p of studio.props.filter(p=>p.id==='fence')){
    const dx=Math.sin(p.yaw)*.32,dz=Math.cos(p.yaw)*.32
    const a=studioSpot(p.x-dx,p.z-dz), b=studioSpot(p.x+dx,p.z+dz)
    assert.ok(crossesMarketFence(a,b))
    assert.ok(crossesMarketFence(b,a))
  }
  assert.equal(crossesMarketFence(studioSpot(0,2.35),studioSpot(0,3.04)),false)
})
