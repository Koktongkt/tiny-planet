// What she does on the dune beaches (docs/sandy-coast.md): the daily picking, the sandcastle and the new finds and recipes.
import './_dom-stub.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import { R, seaDepth, waterAt } from '../../src/world.js'
import { addBlockers, bodyRadius, insideBlocker, reach } from '../../src/world/blockers.js'
import { fresh, migrate } from '../../src/save/schema.js'
import { CASTLE, buildCastle, castleGrown, castlePose, castleStands, dollarSpot, pick, ready } from '../../src/world/beachWork.js'
import { BEACH_PICKS, castles, coastFinds } from '../../src/world/coastFinds.js'
import { duneFlora } from '../../src/world/duneFlora.js'
import { sandAt } from '../../src/world/sandyCoast.js'
import { extraSpots, plan, sources } from '../../src/collections/fieldPlus.js'
import { pickupSound } from '../../src/collections/activity.js'
import { gatherPlan } from '../../src/collections/gatherMotion.js'
import { GESTURE_DUR, gestureOf } from '../../src/game/actItems.js'
import { group, info, section } from '../../src/ui/bag/inventory.js'
import { menu, portions } from '../../src/kitchen/meals.js'
import { places } from '../../src/making/projects.js'
import { composeStatic, makeProp } from '../../src/props/kit.js'
import '../../src/props/items/dunes.js'
addBlockers('coast', coastFinds)
const free = (n) => !insideBlocker(n, { who: 'player', grow: bodyRadius.player }) && !waterAt(n) && !(seaDepth(n) > 0)
const around = (n, r) => { const e = new THREE.Vector3(0, 1, 0).cross(n).normalize(), f = n.clone().cross(e); return Array.from({ length: 24 }, (_, i) => n.clone().addScaledVector(e, r / R * Math.cos(i * Math.PI / 12)).addScaledVector(f, r / R * Math.sin(i * Math.PI / 12)).normalize()) }
const all = Object.values(BEACH_PICKS).flat()

test('each clump gives once a day, and a save keeps what she picked', () => {
  const s = fresh(); assert.ok(pick(s.taken, 'sea_holly', 2, 5)); assert.ok(!pick(s.taken, 'sea_holly', 2, 5)); assert.ok(pick(s.taken, 'beach_grass', 2, 5))
  const later = migrate(JSON.parse(JSON.stringify(s)))
  assert.ok(!ready(later.taken, 'sea_holly', 2, 5) && ready(later.taken, 'sea_holly', 2, 6) && ready(later.taken, 'sea_holly', 1, 5))
})
test('one sand dollar washes up a day, in a new place every morning, and in all of them over time', () => {
  const n = BEACH_PICKS.sand_dollar.length, seen = new Set()
  for (let day = 0; day < 80; day++) {
    const s = fresh(), spot = dollarSpot(day, n); seen.add(spot); assert.notEqual(spot, dollarSpot(day + 1, n), `day ${day}`)
    assert.ok(pick(s.taken, 'sand_dollar', spot, day, n)); assert.ok(BEACH_PICKS.sand_dollar.every((_, i) => !ready(s.taken, 'sand_dollar', i, day, n)))
  }
  assert.equal(seen.size, n)
})
test('a sandcastle stands until the next morning, and only she builds it', () => {
  const s = fresh(); assert.equal(castles.length, 2); assert.ok(!castleStands(s.taken, 0, 3)); assert.ok(buildCastle(s.taken, 0, 3)); assert.ok(!buildCastle(s.taken, 0, 3))
  assert.ok(castleStands(s.taken, 0, 3) && !castleStands(s.taken, 1, 3) && !castleStands(s.taken, 0, 4))
})
test('her hands meet the sand at each pat, and the castle rises a third with every one', () => {
  assert.equal(GESTURE_DUR.castle, CASTLE.dur); assert.equal(gestureOf('sandcastle'), 'castle')
  CASTLE.pats.forEach((p, i) => { assert.ok(castlePose(p).lift < .05, `pat ${i}`); assert.ok(castlePose(p - .13).lift > .9, `raised before pat ${i}`); assert.ok(Math.abs(castleGrown(p) - i / 3) < .02); assert.ok(Math.abs(castleGrown(p + .5) - (i + 1) / 3) < .02) })
  for (let t = 0; t < CASTLE.dur; t += .02) { const a = castlePose(t), b = castlePose(t + .02); assert.ok(Math.abs(a.lift - b.lift) < .4 && Math.abs(a.flag - b.flag) < .2, `smooth at ${t.toFixed(2)}`) }
})
test('the three finds come only from the beaches, with a sound, a motion and a place in the satchel of their own', () => {
  for (const id of sources.beach) { assert.ok(!Object.values(plan).join(' ').split(' ').includes(id), id); assert.equal(info(id).where, 'Sandy coast'); assert.equal(section(id), 'Shoreline'); assert.equal(group(id), 'Foraging'); assert.notEqual(gatherPlan(id).kind, 'pinch') }
  assert.deepEqual(sources.beach.map(id => pickupSound(null, id)), ['grass', 'grass', 'sand']); assert.ok(info('sand_dollar').rare && !info('sea_holly').rare)
})
test('every piece she chops off a birch has a sound as it goes into her satchel', () => assert.deepEqual(sources.birch.map(id => pickupSound(null, id)), ['twig', 'mallet', 'pour']))
test('the six beach recipes can be made from what the shore gives', () => {
  const s = fresh(); s.inv = { clam: 2, onion: 1, water: 1, pinecone: 2, salt: 1 }
  for (const id of ['clam_chowder', 'pine_nuts']) assert.ok(portions(s, menu.get(id)) >= 1, id)
  for (const id of ['beach_mat', 'dollar_mobile', 'holly_wreath', 'glass_lantern']) assert.ok(places.has(id), id)
})
test('everything she picks stands on dry sand within reach, clear of the plants and of each other', () => {
  const { marram, holly } = duneFlora()
  for (const [item, list] of Object.entries(BEACH_PICKS)) for (const p of list) {
    const name = `${item} ${p.i}`
    assert.ok(sandAt(p.n) > .5 && !waterAt(p.n) && !(seaDepth(p.n) > 0), `${name} on dry sand`); assert.ok(!insideBlocker(p.n), `${name} inside something solid`)
    assert.ok([.12, .2, .28, .34].flatMap(r => around(p.n, r)).filter(free).length >= 10, `${name} can be reached`)
    for (const o of all) assert.ok(o === p || o.n.angleTo(p.n) * R > .27, `${name} is too close to another`)
    for (const o of [...marram, ...holly]) assert.ok(o.n.angleTo(p.n) * R > .18, `${name} stands in the grass`)
  }
  for (const c of castles) { assert.ok(around(c.n, .285).filter(n => coastFinds.every(b => b.n === c.n || b.n.angleTo(n) * R > reach(b))).length >= 14, 'room to kneel by the castle') }
})
test('the shells, clams, pinecones and driftwood of the coast lie on the sand', () => {
  const spots = extraSpots({ lake: new THREE.Vector3(1, 0, 0), cliff: new THREE.Vector3(0, 1, 0) }).filter(s => s.zone === 'coast')
  assert.equal(spots.length, 8); for (const s of spots) assert.ok(sandAt(s.n) > .5, s.id)
})
test('the pieces stay light, and the ones without ink bring a rim for the cue', () => {
  const tris = (id, o) => { let n = 0; composeStatic(k => k.use(id, new THREE.Matrix4(), o)).traverse(m => { if (m.isMesh && !m.userData.outline) n += (m.geometry.index?.count ?? m.geometry.attributes.position.count) / 3 }); return n }
  for (const [id, cap] of [['marramTall', 1100], ['seaHollyTall', 2600], ['sandDollar', 1100], ['sandHeap', 1300], ['sandcastle', 8000]]) assert.ok(tris(id) <= cap, `${id}: ${tris(id)}`)
  assert.equal(tris('sandcastle', { part: 'sand' }) + tris('sandcastle', { part: 'flag' }), tris('sandcastle'))
  assert.ok(makeProp('marramTall', { rim: true }).children.find(m => m.userData.outline)?.geometry.attributes.position.count > 0)
})
