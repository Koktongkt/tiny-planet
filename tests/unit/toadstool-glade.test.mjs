// The toadstool glade (docs/toadstool-glade.md): its layout, picking, the night dust, sitting and bouncing.
import './_dom-stub.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import { R, distToCurve, onBridge, pathDir, waterAt } from '../../src/world.js'
import { addBlockers, bodyRadius, depth, insideBlocker } from '../../src/world/blockers.js'
import { fresh, migrate } from '../../src/save/schema.js'
import { BOUNCE, bounceAt } from '../../src/world/hop.js'
import { dustReady, pick, ready, shine } from '../../src/world/gladeWork.js'
import { BIG_TOADS, GLADE, GLADE_BLOCKERS, GLADE_TREES, LOGS, RING, RING_R, STUMPS, TOADSTOOLS, gladePoint } from '../../src/world/gladeLayout.js'
import { BONNETS, GLADE_PLANTS, SHELVES, gladeFlowers } from '../../src/world/gladeFlora.js'
import { plan, sources } from '../../src/collections/fieldPlus.js'
import { gestureOf } from '../../src/game/actItems.js'
import { group, info, section } from '../../src/ui/bag/inventory.js'
import { menu, portions } from '../../src/kitchen/meals.js'
import { places } from '../../src/making/projects.js'
import { composeStatic } from '../../src/props/kit.js'
import { KINDS, shiningParts } from '../../src/props/items/glade.js'
addBlockers('glade', GLADE_BLOCKERS)
const free = (n) => !insideBlocker(n, { who: 'player', grow: bodyRadius.player })
const round = (o, r) => Array.from({ length: 24 }, (_, i) => gladePoint(o.x + r * Math.sin(i * Math.PI / 12), o.y + r * Math.cos(i * Math.PI / 12)))

test('each clump is there once a day, and a save keeps what she picked', () => {
  const s = fresh(); assert.ok(pick(s.taken, 'bonnet', 2, 5)); assert.ok(!pick(s.taken, 'bonnet', 2, 5)); assert.ok(pick(s.taken, 'shelf_mushroom', 2, 5))
  const later = migrate(JSON.parse(JSON.stringify(s)))
  assert.ok(!ready(later.taken, 'bonnet', 2, 5) && ready(later.taken, 'bonnet', 2, 6) && ready(later.taken, 'bonnet', 1, 5))
})
test('the ring dust settles once a night, only after dark', () => {
  const s = fresh(); assert.ok(!dustReady(s.taken, 3, 0) && !dustReady(s.taken, 3, .4)); assert.ok(dustReady(s.taken, 3, 1))
  pick(s.taken, 'ring_dust', 0, 3); assert.ok(!dustReady(s.taken, 3, 1)); assert.ok(dustReady(s.taken, 4, 1))
  assert.equal(shine(0, 1), 0); assert.ok(shine(1, 0) > .6 && shine(1, 1) > shine(1, 0) && shine(1, 1) <= 1)
})
test('the three finds come only from the glade, and each has its place in the satchel', () => {
  for (const id of sources.glade) { assert.ok(!Object.values(plan).join(' ').split(' ').includes(id), id); assert.equal(info(id).where, 'Toadstool glade'); assert.equal(section(id), 'Fungi') }
  assert.deepEqual(sources.glade.map(group), ['Foraging', 'Ingredients', 'Foraging']); assert.ok(info('ring_dust').rare && !info('bonnet').rare); assert.equal(info('ring_dust').when, 'Night')
  assert.deepEqual(sources.glade.map(id => gestureOf(id)), ['pluck', 'pluck', 'scoop'])
  const s = fresh(); s.inv = { shelf_mushroom: 5, mushroom: 1, flour: 4, herbs: 1 }; assert.equal(portions(s, menu.get('mushroom_pie')), 1); assert.equal(portions(s, menu.get('shelf_grill')), 1)
  for (const id of ['toad_stool', 'toad_lamp', 'toad_garland', 'fairy_jar']) assert.ok(places.has(id), id)
})
test('the glade stands on dry lawn, off the path, and south of the railway', () => {
  for (const o of [...TOADSTOOLS, ...BIG_TOADS, ...LOGS, ...STUMPS, ...BONNETS, ...GLADE_TREES, ...GLADE_PLANTS]) {
    assert.ok(!waterAt(o.n) && !onBridge(o.n) && distToCurve(o.n, pathDir, 360) * R > 1)
    assert.ok(o.y === undefined || o.y < 2.1 - .3 * Math.max(0, o.x), `${o.id ?? o.kind} ${o.x},${o.y}`)
  }
})
test('she can walk into the ring by its gap and all over its lawn', () => {
  assert.equal(RING.length, 13)
  const walk = Array.from({ length: 23 }, (_, i) => { const q = i * .05; return gladePoint(Math.sin(3.55) * q, Math.cos(3.55) * q) }); assert.ok(walk.every(free), 'the gap is open')
  for (const q of [0, .2, .4]) assert.ok(round({ x: 0, y: 0 }, q).every(free), `the lawn at ${q}`)
  for (const t of RING) assert.ok(Math.abs(Math.hypot(t.x, t.y) - RING_R) < .08)
})
test('she can reach every clump, log and big toadstool', () => {
  for (const s of [...BONNETS, ...SHELVES]) { const near = [.12, .2, .28, .34].flatMap(r => Array.from({ length: 24 }, (_, i) => s.n.clone().applyAxisAngle(side(s.n), r / R).applyAxisAngle(s.n, i * Math.PI / 12))).filter(free); assert.ok(near.length >= 4, `clump ${s.i} has ${near.length}`) }
  const boxes = GLADE_BLOCKERS.filter(b => b.what === 'gladeLog')
  for (const l of LOGS) assert.ok([.26, .34, .42, .5].flatMap(r => round(l, r)).filter(n => free(n) && -depth(boxes[l.i], n) < .27).length >= 6, `log ${l.i}`)
  for (const b of BIG_TOADS) assert.ok(round(b, b.r + .15).filter(free).length >= 6, `big ${b.i}`)
  assert.ok(BONNETS.every(b => !insideBlocker(b.n)), 'no clump grows inside something solid')
})
const side = (n) => new THREE.Vector3(0, 1, 0).cross(n).normalize()
test('nothing solid stands inside something else', () => {
  const solid = [...TOADSTOOLS.map(t => ({ ...t, r: KINDS[t.kind].w * 1.25 * t.s })), ...BIG_TOADS.map(t => ({ ...t, r: .1 })), ...STUMPS, ...GLADE_TREES]
  for (const a of solid) for (const b of solid) if (a !== b) assert.ok(a.n.angleTo(b.n) * R > a.r + b.r, `${a.kind ?? a.id ?? 'stump'} ${a.x},${a.y} and ${b.x},${b.y}`)
  const logs = GLADE_BLOCKERS.filter(b => b.what === 'gladeLog'); for (const l of logs) for (const o of solid) assert.ok(-depth(l, o.n) > o.r, `log and ${o.x},${o.y}`)
})
test('flowers keep their seed, and leave the ring and the clumps clear', () => {
  const a = gladeFlowers(), b = gladeFlowers(); assert.ok(a.length > 35 && a.length < 71, `${a.length}`); assert.deepEqual(a.map(f => f.pos.toArray()), b.map(f => f.pos.toArray()))
  for (const f of a) { const n = f.pos.clone().normalize(); assert.ok(n.angleTo(GLADE) * R > RING_R + .2 && !insideBlocker(n)) }
})
test('a bounce sinks into the cap, flies up, and each one goes higher', () => {
  const at = (k, i) => ({ ...bounceAt(k, i) }), top = i => Math.max(...Array.from({ length: 51 }, (_, j) => at(j / 50, i).lift))
  for (const i of [0, 1, 2]) { assert.ok(at(0, i).press < 1e-9 && at(0, i).lift < 1e-9 && Math.abs(at(1, i).lift) < 1e-9); assert.ok(at(BOUNCE.sink / 2, i).press > .5 && at(BOUNCE.sink / 2, i).press <= 1) }
  assert.ok(top(0) < top(1) && top(1) < top(2)); assert.equal(top(2), top(7))
})
test('the pieces stay light, and only the cap, gills and spots shine', () => {
  const tris = (id, o) => { let n = 0; composeStatic(k => k.use(id, new THREE.Matrix4(), o)).traverse(m => { if (m.isMesh) n += (m.geometry.index?.count ?? m.geometry.attributes.position.count) / 3 }); return n }
  for (const [id, cap, o] of [['toadRound', 1100, { tier: 1 }], ['toadParasol', 1050, { tier: 1 }], ['toadButton', 850, { tier: 1 }], ['toadBig', 2700], ['gladeLog', 7500], ['gladeStump', 5500], ['gladeShelf', 1100], ['gladeBonnet', 2500]]) assert.ok(tris(id, o) < cap, `${id} ${tris(id, o)}`)
  for (const kind of Object.keys(KINDS)) assert.equal(shiningParts({ kind }).length, KINDS[kind].spots + 2)
})
