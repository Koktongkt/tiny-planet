// The birch grove (docs/birch-grove.md): its trees, its layout, and chopping, the only way to birch bark, logs and sap.
import './_dom-stub.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { R, onBridge, waterAt } from '../../src/world.js'
import { addBlockers, bodyRadius, insideBlocker } from '../../src/world/blockers.js'
import { fresh, migrate } from '../../src/save/schema.js'
import { CHOP, GIFTS, REST, birchLean, chopBirch, resting, swingAt } from '../../src/world/birchWork.js'
import { BIRCHES, BOULDERS, GROVE_BLOCKERS, grovePoint } from '../../src/world/birchGrove.js'
import { GROVE_PLANTS, groveFlowers } from '../../src/world/groveFlora.js'
import { extraSpots, plan, sources } from '../../src/collections/fieldPlus.js'
import { SPAWNS } from '../../src/game/recipes.js'
import { ZONES, zv } from '../../src/world.js'
import { byOutput, finish, output, projects } from '../../src/making/projects.js'
import { menu, portions } from '../../src/kitchen/meals.js'
import { DEF, render } from '../../src/audio/sfx.js'
import { GESTURE_DUR } from '../../src/game/actItems.js'
import { BIRCH_IDS } from '../../src/art/trees/birch.js'
import { treeGeo } from '../../src/art/trees/kit.js'
addBlockers('birchGrove', GROVE_BLOCKERS)

test('a birch gives once, then rests two days; the others stay ready and the record survives a reload', () => {
  const s = fresh()
  assert.deepEqual(chopBirch(s.taken, 3, 5), GIFTS)
  assert.equal(chopBirch(s.taken, 3, 5), null)
  assert.deepEqual([5, 6, 7].map(d => resting(s.taken, 3, d)), [REST, 1, 0])
  assert.equal(resting(s.taken, 4, 5), 0)
  assert.equal(resting(migrate(JSON.parse(JSON.stringify(s))).taken, 3, 6), 1)
  assert.ok(chopBirch(s.taken, 3, 7))
})
test('bark, logs and sap come only from chopping', () => {
  const ids = GIFTS.map(g => g[0])
  assert.deepEqual([...ids].sort(), [...sources.birch].sort())
  const lying = [...Object.values(plan).join(' ').split(' '), ...SPAWNS.map(s => s[1])]
  for (const id of ids) { assert.ok(!lying.includes(id), id); assert.equal(Object.values(sources).filter(l => l.includes(id)).length, 1) }
})
test('the tree, the sound and her swing meet at the same three moments', () => {
  assert.equal(GESTURE_DUR.chop, CHOP.dur)
  for (const hit of CHOP.hits) { assert.equal(swingAt(hit).swing, 1); assert.ok(swingAt(hit - .13).swing < .05); assert.ok(Math.abs(birchLean(hit)) < 1e-6 || hit > CHOP.hits[0]) }
  let most = 0; for (let t = 0; t < 6; t += .01) { const l = birchLean(t); assert.ok(Number.isFinite(l)); most = Math.max(most, Math.abs(l)) }
  assert.ok(most > .008 && most < .04, `lean ${most}`); assert.equal(birchLean(5), 0); assert.equal(birchLean(0), 0)
  assert.equal(swingAt(CHOP.dur).rest, 1)
  let peak = 0; for (const v of render('chop', 24000, 1)) { assert.ok(Number.isFinite(v)); peak = Math.max(peak, Math.abs(v)) }
  assert.ok(DEF.chop && peak > .05 && peak <= 1)
})
test('the grove stands on dry lawn, and there is room to reach every tree', () => {
  assert.equal(BIRCHES.length, 9); assert.equal(BOULDERS.length, 6); assert.deepEqual(BIRCHES.map(t => t.i), [0, 1, 2, 3, 4, 5, 6, 7, 8])
  for (const { n } of [...BIRCHES, ...BOULDERS, ...GROVE_PLANTS]) assert.ok(!waterAt(n) && !onBridge(n))
  for (const t of BIRCHES) {
    assert.ok(insideBlocker(t.n))
    const free = Array.from({ length: 12 }, (_, i) => grovePoint(t.x + .3 * Math.sin(i * .524), t.y + .3 * Math.cos(i * .524))).filter(n => !insideBlocker(n, { who: 'player', grow: bodyRadius.player }))
    assert.ok(free.length >= 8, `birch ${t.i} has ${free.length} open sides`)
  }
  for (const s of extraSpots(Object.fromEntries(Object.entries(ZONES).map(([k, v]) => [k, zv(v)]))).filter(s => s.zone === 'grove')) assert.ok(!insideBlocker(s.n, { grow: .1 }), s.id)
  const a = groveFlowers(), b = groveFlowers()
  assert.ok(a.length > 120 && a.length < 175); assert.deepEqual(a.map(f => f.pos.toArray()), b.map(f => f.pos.toArray()))
  for (const f of a) assert.ok(f.pos.length() > R - .5)
})
test('the birches are rooted, light, and cheaper with distance', () => {
  const tris = g => g ? (g.index ? g.index.count : g.attributes.position.count) / 3 : 0
  assert.equal(BIRCH_IDS.length, 3)
  for (const id of BIRCH_IDS) {
    const [near, mid, far, orbit] = [[0], [1], [2], [2, { orbit: true }]].map(a => treeGeo(id, ...a))
    assert.ok(tris(near.body) < 4500 && tris(near.body) > tris(mid.body) && tris(mid.body) > tris(far.body) && tris(far.body) > tris(orbit.body), id)
    assert.ok(tris(far.body) < 620 && tris(orbit.body) < 430, id)
    near.body.computeBoundingBox(); const { min, max } = near.body.boundingBox
    assert.ok(min.y < .02 && min.y > -.06 && max.y > 1.2, id)
    for (const g of [near, mid, far, orbit]) for (const k of ['position', 'normal']) assert.ok(g.body.attributes[k].array.every(Number.isFinite), id)
  }
})
test('birch planks are the wooden plank, and birch syrup sweetens what honey syrup did', () => {
  const s = fresh(), saw = projects.find(p => p.id === 'birch_board'); s.inv = { birch_log: 2 }
  assert.ok(finish(s, saw, saw.station, 2)); assert.deepEqual(s.inv, { board: 2 })
  assert.equal(output('birch_board'), 'board'); assert.equal(byOutput.get('board').id, 'board')
  const cup = menu.get('berrycup'); s.inv = { berries: 2, water: 2, syrup: 1, birch_syrup: 1 }; assert.equal(portions(s, cup), 2)
})
