// The apple orchard (docs/orchard.md): its trees and layout, shaking for apples, pulling hay and hopping onto a bale.
import './_dom-stub.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import { R, distToCurve, onBridge, pathDir, waterAt } from '../../src/world.js'
import { addBlockers, bodyRadius, depth, insideBlocker } from '../../src/world/blockers.js'
import { fresh, migrate } from '../../src/save/schema.js'
import { HOP, hopAt } from '../../src/world/hop.js'
import { TRIES, drops, hasHay, pullHay, shakeApple, triesLeft } from '../../src/world/orchardWork.js'
import { APPLE_TREES, BALES, BIG_TREES, ORCHARD_BLOCKERS, PIECES, RAILS, orchardPoint } from '../../src/world/orchardLayout.js'
import { ORCHARD_PLANTS, orchardFlowers } from '../../src/world/orchardFlora.js'
import { leaveMarketSeat, takeMarketSeat } from '../../src/world/marketSeat.js'
import { plan, sources } from '../../src/collections/fieldPlus.js'
import { gestureOf } from '../../src/game/actItems.js'
import { group, info } from '../../src/ui/bag/inventory.js'
import { menu, portions } from '../../src/kitchen/meals.js'
import { places } from '../../src/making/projects.js'
import { APPLE_IDS } from '../../src/art/trees/apple.js'
import { treeGeo } from '../../src/art/trees/kit.js'
import { composeStatic } from '../../src/props/kit.js'
import '../../src/props/items/hay.js'
import '../../src/props/items/orchard.js'
addBlockers('orchard', ORCHARD_BLOCKERS)
const free = (n) => !insideBlocker(n, { who: 'player', grow: bodyRadius.player })

test('each big tree has its tries for the day, and a reload never rerolls them', () => {
  const s = fresh()
  for (let n = TRIES; n > 0; n--) { assert.equal(triesLeft(s.taken, 2, 6), n); const got = shakeApple(s.taken, 2, 6); assert.equal(got.left, n - 1); assert.equal(got.item, drops(2, TRIES - n, 6)) }
  assert.equal(shakeApple(s.taken, 2, 6), null)
  const later = migrate(JSON.parse(JSON.stringify(s)))
  assert.equal(triesLeft(later.taken, 2, 6), 0); assert.equal(triesLeft(later.taken, 2, 7), TRIES); assert.equal(triesLeft(later.taken, 3, 6), TRIES)
})
test('about seven apples a day, and a golden one now and then', () => {
  let red = 0, gold = 0; const days = 3000
  for (let d = 0; d < days; d++) for (const t of BIG_TREES) for (let k = 0; k < TRIES; k++) { const x = drops(t.i, k, d); red += x === 'apple'; gold += x === 'gold_apple' }
  assert.ok(red / days > 6 && red / days < 8, `${red / days}`); assert.ok(gold / days > .2 && gold / days < .4, `${gold / days}`)
})
test('a bale gives one bundle a day', () => {
  const s = fresh(); assert.ok(pullHay(s.taken, 1, 3)); assert.ok(!pullHay(s.taken, 1, 3)); assert.ok(!hasHay(s.taken, 1, 3) && hasHay(s.taken, 0, 3) && hasHay(s.taken, 1, 4))
})
test('apples and hay come only from the orchard, and each has its place in the satchel', () => {
  for (const id of sources.orchard) { assert.ok(!Object.values(plan).join(' ').split(' ').includes(id), id); assert.equal(info(id).where, 'Apple orchard') }
  assert.deepEqual(sources.orchard.map(group), ['Ingredients', 'Ingredients', 'Materials']); assert.ok(info('gold_apple').rare && !info('apple').rare)
  assert.deepEqual([gestureOf('apple_tree'), gestureOf('hay')], ['shake', 'pull'])
  const s = fresh(); s.inv = { apple: 7, flour: 4, honey: 2 }; assert.equal(portions(s, menu.get('apple_pie')), 2)
  assert.ok(places.has('hay_seat'))
})
test('the orchard stands on dry lawn off the path, and she can reach every tree and bale', () => {
  assert.equal(APPLE_TREES.length, 9); assert.deepEqual(APPLE_TREES.map(t => t.i), [...Array(9).keys()]); assert.equal(BIG_TREES.length, 7); assert.ok(BIG_TREES.every((t, i) => t.i === i))
  for (const { n } of [...APPLE_TREES, ...BALES, ...PIECES, ...RAILS, ...ORCHARD_PLANTS]) assert.ok(!waterAt(n) && !onBridge(n) && distToCurve(n, pathDir, 360) * R > .35)
  const round = (o, r) => Array.from({ length: 16 }, (_, i) => orchardPoint(o.x + r * Math.sin(i * .3927), o.y + r * Math.cos(i * .3927)))
  for (const t of BIG_TREES) assert.ok(round(t, .33).filter(free).length >= 6, `tree ${t.i} has ${round(t, .33).filter(free).length} open sides`)
  for (const b of BALES) { const box = ORCHARD_BLOCKERS.filter(o => o.what === 'hayBale')[b.i], near = [.3, .36, .42, .48].flatMap(r => round(b, r)).filter(n => free(n) && -depth(box, n) < .27); assert.ok(near.length >= 4, `bale ${b.i} has ${near.length}`) }
})
test('no two bales run into each other', () => {
  const boxes = ORCHARD_BLOCKERS.filter(b => b.what === 'hayBale')
  for (const b of boxes) for (const o of boxes) if (o !== b) for (const x of [-1, 0, 1]) for (const z of [-1, 0, 1]) assert.ok(depth(o, b.n.clone().addScaledVector(b.side, x * b.hw / R).addScaledVector(b.fwd, z * b.hd / R).normalize()) < 0, `${boxes.indexOf(b)} in ${boxes.indexOf(o)}`)
})
test('the fence bays meet end to end and leave a gap to walk through', () => {
  for (const r of ORCHARD_BLOCKERS.filter(b => b.what === 'railBay')) assert.ok(Math.abs(r.side.length() - 1) < 1e-6 && Math.abs(r.side.dot(r.fwd)) < 1e-6)
  const boxes = ORCHARD_BLOCKERS.filter(b => b.what === 'railBay')
  assert.ok(boxes[0].side.dot(boxes[1].side) > .99)
  const gap = Array.from({ length: 9 }, (_, i) => orchardPoint(-.67, -1.5 + i * .1)); assert.ok(gap.every(free), 'the gap is open')
})
test('flowers keep their seed and stay out of the trees and bales', () => {
  const a = orchardFlowers(), b = orchardFlowers()
  assert.ok(a.length > 80 && a.length < 135, `${a.length}`); assert.deepEqual(a.map(f => f.pos.toArray()), b.map(f => f.pos.toArray()))
  for (const f of a) assert.ok(!insideBlocker(f.pos.clone().normalize()))
})
test('a hop starts on the ground, clears the bale and lands on it', () => {
  const at = k => ({ ...hopAt(k, .5) })
  assert.deepEqual([at(0).along, at(0).high], [0, 0]); assert.equal(at(1).along, 1); assert.ok(Math.abs(at(1).high - .5) < 1e-9 && Math.abs(at(1).bend) < 1e-9)
  let most = 0; for (let k = 0; k <= 1; k += .02) most = Math.max(most, at(k).high); assert.ok(most > .55 && most < .5 + HOP.arc + .01, `${most}`)
})
test('a seat with its own way down keeps her until she is on the ground', () => {
  const V = (x, y, z) => new THREE.Vector3(x, y, z), P = { n: V(0, 1, 0), fwd: V(0, 0, 1), face: V(0, 0, 1) }; let asked = 0
  takeMarketSeat(P, { n: V(.03, 1, 0).normalize(), bench: P.n, fwd: V(0, 0, 1), top: .5, leave: () => { asked++ } })
  leaveMarketSeat(P); assert.equal(asked, 1); assert.ok(P.marketSeat && P.n.x > .02)
  delete P.marketSeat.leave; leaveMarketSeat(P); assert.equal(P.marketSeat, null); assert.ok(P.n.x < 1e-9)
})
test('the trees are rooted, light, and cheaper with distance', () => {
  const tris = g => (g.index ? g.index.count : g.attributes.position.count) / 3
  for (const id of APPLE_IDS) {
    const [near, mid, far, orbit] = [[0], [1], [2], [2, { orbit: true }]].map(a => treeGeo(id, ...a))
    assert.ok(tris(near.body) > tris(mid.body) && tris(mid.body) > tris(far.body) && tris(far.body) > tris(orbit.body), id)
    near.body.computeBoundingBox(); const { min } = near.body.boundingBox; assert.ok(min.y < .02 && min.y > -.09, `${id} ${min.y}`)
  }
})
test('the hay, fence and fruit pieces stay light', () => {
  const tris = id => { let n = 0; composeStatic(k => k.use(id, new THREE.Matrix4(), {})).traverse(m => { if (m.isMesh) n += (m.geometry.index?.count ?? m.geometry.attributes.position.count) / 3 }); return n }
  for (const [id, cap] of [['hayBale', 3500], ['railBay', 3500], ['appleBasket', 10000], ['appleCrate', 10500], ['pickLadder', 4000]]) assert.ok(tris(id) < cap, `${id} ${tris(id)}`)
})
