// The heather rocks (docs/heather-rocks.md): their layout, the climb, the daily picking and the new finds.
import './_dom-stub.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import { R, distToCurve, onBridge, pathDir, waterAt } from '../../src/world.js'
import { addBlockers, bodyRadius, insideBlocker } from '../../src/world/blockers.js'
import { fresh, migrate } from '../../src/save/schema.js'
import { pick, ready, whiteSpot } from '../../src/world/heatherWork.js'
import { CLIMB, GORSE, HEATH, HEATH_BLOCKERS, HEATH_TREES, STACKS, TORS, WAYS, heathPoint } from '../../src/world/heatherLayout.js'
import { CLOUDBERRIES, HEATH_PLANTS, PEBBLES, SPRIGS, WHITES, bluebellDrifts, heatherDrifts } from '../../src/world/heatherFlora.js'
import { plan, sources } from '../../src/collections/fieldPlus.js'
import { gestureOf } from '../../src/game/actItems.js'
import { group, info, section } from '../../src/ui/bag/inventory.js'
import { menu, portions } from '../../src/kitchen/meals.js'
import { places } from '../../src/making/projects.js'
import { composeStatic } from '../../src/props/kit.js'
import { plantGeo } from '../../src/art/vegetation/kit.js'
import '../../src/props/items/heather.js'
addBlockers('heather', HEATH_BLOCKERS)
const free = (n) => !insideBlocker(n, { who: 'player', grow: bodyRadius.player })
const round = (o, r) => Array.from({ length: 24 }, (_, i) => heathPoint(o.x + r * Math.sin(i * Math.PI / 12), o.y + r * Math.cos(i * Math.PI / 12)))

test('each clump gives once a day, and a save keeps what she picked', () => {
  const s = fresh(); assert.ok(pick(s.taken, 'heather', 2, 5)); assert.ok(!pick(s.taken, 'heather', 2, 5)); assert.ok(pick(s.taken, 'cloudberry', 2, 5))
  const later = migrate(JSON.parse(JSON.stringify(s)))
  assert.ok(!ready(later.taken, 'heather', 2, 5) && ready(later.taken, 'heather', 2, 6) && ready(later.taken, 'heather', 1, 5))
})
test('one white heather flowers a day, in a new place every morning, and in all of them over time', () => {
  const n = WHITES.length, seen = new Set()
  for (let day = 0; day < 60; day++) {
    const s = fresh(), spot = whiteSpot(day, n); seen.add(spot); assert.notEqual(spot, whiteSpot(day + 1, n), `day ${day}`)
    assert.equal(WHITES.filter((_, i) => ready(s.taken, 'white_heather', i, day, n)).length, 1)
    assert.ok(pick(s.taken, 'white_heather', spot, day, n)); assert.ok(WHITES.every((_, i) => !ready(s.taken, 'white_heather', i, day, n)))
  }
  assert.equal(seen.size, n)
})
test('the three finds come only from the rocks, and each has its place in the satchel', () => {
  for (const id of sources.heather) { assert.ok(!Object.values(plan).join(' ').split(' ').includes(id), id); assert.equal(info(id).where, 'Heather rocks'); assert.equal(section(id), 'Flora & field'); assert.equal(gestureOf(id), 'pluck') }
  assert.deepEqual(sources.heather.map(group), ['Foraging', 'Foraging', 'Ingredients']); assert.ok(info('white_heather').rare && !info('heather').rare)
  const s = fresh(); s.inv = { cloudberry: 6, flour: 2, honey: 2, heather: 2, water: 1 }
  for (const id of ['cloud_jam', 'cloud_shortcake', 'heather_tea']) assert.ok(portions(s, menu.get(id)) >= 1, id)
  for (const id of ['heather_broom', 'heather_blanket', 'white_frame']) assert.ok(places.has(id), id)
})
test('the rocks stand on dry lawn, well off the path', () => {
  for (const o of [...TORS, ...STACKS, ...GORSE, ...HEATH_TREES, ...SPRIGS, ...CLOUDBERRIES, ...WHITES, ...PEBBLES, ...HEATH_PLANTS, ...heatherDrifts(), ...bluebellDrifts()]) {
    assert.ok(!waterAt(o.n) && !onBridge(o.n) && distToCurve(o.n, pathDir, 360) * R > .6, `${o.id ?? ''} ${o.x},${o.y}`)
  }
})
test('she can reach every clump and both first stones', () => {
  for (const s of [...SPRIGS, ...CLOUDBERRIES, ...WHITES]) { assert.ok(!insideBlocker(s.n), 'no clump grows inside something solid'); assert.ok([.05, .12, .2, .28, .34].flatMap(r => round(s, r)).filter(free).length >= 6, `clump ${s.x},${s.y}`) }
  for (const [i, way] of WAYS.entries()) {
    const near = Array.from({ length: 24 }, (_, k) => way[0].n.clone().addScaledVector(new THREE.Vector3(0, 1, 0).cross(way[0].n).normalize().applyAxisAngle(way[0].n, k * Math.PI / 12), (way[0].r + .18) / R).normalize())
    assert.ok(near.filter(free).length >= 6, `stack ${i}`)
  }
})
test('she can walk between the stones from the south to the north', () => {
  const step = .1, key = (x, y) => `${Math.round(x / step)},${Math.round(y / step)}`, seen = new Set([key(0, -1.8)]), queue = [[0, -1.8]]
  while (queue.length) { const [x, y] = queue.pop(); for (const [a, b] of [[step, 0], [-step, 0], [0, step], [0, -step]]) { const X = x + a, Y = y + b, k = key(X, Y); if (Math.abs(X) < 1.6 && Math.abs(Y) < 2 && !seen.has(k) && free(heathPoint(X, Y))) { seen.add(k); queue.push([X, Y]) } } }
  assert.ok(seen.has(key(.4, 1.5)) && seen.has(key(.45, .6)) && seen.has(key(-.9, .5)), 'the lawn between the stacks is open')
})
test('nothing solid stands inside something else', () => {
  const solid = [...TORS, ...STACKS, ...GORSE, ...HEATH_TREES]
  for (const a of solid) for (const b of solid) if (a !== b) assert.ok(a.n.angleTo(b.n) * R > a.r + b.r - .03, `${a.id ?? 'gorse'} ${a.x},${a.y} and ${b.id ?? 'gorse'} ${b.x},${b.y}`)
})
test('the way up is a string of hops she could make, each a little higher', () => {
  const tops = [0, ...CLIMB.map(c => c[2])], at = CLIMB.map(c => [c[0], c[1]])
  for (let i = 1; i < tops.length; i++) { const rise = tops[i] - tops[i - 1]; assert.ok(rise > .15 && rise < .3, `step ${i} rises ${rise}`) }
  for (let i = 1; i < at.length; i++) assert.ok(Math.hypot(at[i][0] - at[i - 1][0], at[i][1] - at[i - 1][1]) < .5)
  const stone = composeStatic(k => k.use('heathTor', new THREE.Matrix4())), ray = new THREE.Raycaster(), down = new THREE.Vector3(0, -1, 0); stone.traverse(m => { if (m.isMesh) m.material = new THREE.MeshBasicMaterial() })
  for (const [x, z, top] of CLIMB) { ray.set(new THREE.Vector3(x, 2, z), down); const hit = ray.intersectObjects(stone.children, false)[0]; assert.ok(Math.abs(hit.point.y - top) < .025, `the stone's top at ${x},${z} is ${hit.point.y.toFixed(3)}, not ${top}`) }
})
test('heather is mostly lilac, and the drifts leave the stones and the clumps clear', () => {
  const a = heatherDrifts(), b = heatherDrifts(), pink = a.filter(p => p.pink).length; assert.deepEqual(a.map(p => p.n.toArray()), b.map(p => p.n.toArray()))
  assert.ok(a.length > 38 && a.length < 70, `${a.length}`); assert.ok(pink > 3 && pink < a.length * .25, `${pink} of ${a.length} are pink`)
  for (const p of [...a, ...bluebellDrifts()]) assert.ok(!insideBlocker(p.n) && [...SPRIGS, ...CLOUDBERRIES, ...WHITES].every(s => Math.hypot(s.x - p.x, s.y - p.y) >= .15))
})
test('the plants get much lighter with distance, and the stones stay light', () => {
  const count = (g) => (g.index?.count ?? g.attributes.position.count) / 3, caps = { heathHeather: [2900, 710, 260], heathBluebell: [1200, 650, 330], heathGorse: [2800, 1300, 600], cloudberryLeaves: [1100, 850, 600] }
  for (const [id, list] of Object.entries(caps)) list.forEach((cap, tier) => assert.ok(count(plantGeo(id, tier).body) <= cap, `${id} ${tier}: ${count(plantGeo(id, tier).body)}`))
  // computers draw tier 0 close up and phones tier 1, both with their ink outline: a plant without one there stops the game drawing
  for (const id of Object.keys(caps)) for (const tier of [0, 1]) assert.ok(plantGeo(id, tier).outline, `${id} ${tier} has no outline`)
  const tris = (id) => { let n = 0; composeStatic(k => k.use(id, new THREE.Matrix4())).traverse(m => { if (m.isMesh && !m.userData.outline) n += count(m.geometry) }); return n }
  for (const [id, cap] of [['heathTor', 12500], ['heathStack', 4200], ['heathPebbles', 1250], ['heathSprigs', 2900], ['heathWhite', 2900], ['cloudberries', 6500]]) assert.ok(tris(id) <= cap, `${id}: ${tris(id)}`)
})
