// The bee farm's daily work (src/beefarm/work.js) and the honey items it feeds: chances, limits, honey that keeps, old saves.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { migrate, SAVE_VERSION } from '../../src/save/schema.js'
import { FRUIT_CHANCE, HIVE_COUNT, JAR_COINS, TREE_COUNT, TRIES, dropsFruit, fallen, hiveReady, leaveJar, pickFruit, shake, tableState, takeCoins, takeHoney, triesLeft } from '../../src/beefarm/work.js'
import { HIVES, TREES, LANDINGS, FARM_BLOCKERS, pt } from '../../src/beefarm/layout.js'
import { BLOCKERS, addBlockers, bodyRadius, insideBlocker } from '../../src/world/blockers.js'
import { ITEMS } from '../../src/game/items.js'
import '../../src/game/itemsHoney.js'
import '../../src/game/itemsF.js'
import { RECIPES } from '../../src/game/recipes.js'
import { reactionTo } from '../../src/systems/friendship.js'
import { eat, FOOD } from '../../src/systems/buffs.js'
import { RESTORE } from '../../src/systems/energy.js'
import { errandsFor } from '../../src/systems/errands.js'
addBlockers('beeFarm', FARM_BLOCKERS)
const src = (p) => fs.readFileSync(new URL('../../src/' + p, import.meta.url), 'utf8')

test('a tree gives three tries a day, then rests until morning', () => {
  const taken = {}
  for (let n = TRIES; n > 0; n--) { assert.equal(triesLeft(taken, 1, 7), n); assert.equal(shake(taken, 1, 7).left, n - 1) }
  assert.equal(shake(taken, 1, 7), null); assert.equal(triesLeft(taken, 2, 7), TRIES); assert.equal(triesLeft(taken, 1, 8), TRIES)
})
test('fruit comes by chance and never piles up', () => {
  let total = 0, most = 0, none = 0; const days = 2000
  for (let d = 0; d < days; d++) { let n = 0; for (let i = 0; i < TREE_COUNT; i++) for (let k = 0; k < TRIES; k++) n += dropsFruit(i, k, d); total += n; most = Math.max(most, n); none += n === 0 }
  const mean = total / days; assert.ok(Math.abs(mean - TREE_COUNT * TRIES * FRUIT_CHANCE) < .2, `mean ${mean}`); assert.ok(mean < 4.2); assert.ok(most <= 12); assert.ok(none / days < .04)
  for (let i = 0; i < TREE_COUNT; i++) for (let k = 0; k < TRIES; k++) { let n = 0; for (let d = 0; d < days; d++) n += dropsFruit(i, k, d); assert.ok(Math.abs(n / days - FRUIT_CHANCE) < .05, `tree ${i} try ${k}`) }
})
test('the result is fixed for the day, so coming back never rerolls it', () => {
  const a = {}, b = {}; for (let k = 0; k < TRIES; k++) assert.deepEqual(shake(a, 3, 12), shake(b, 3, 12))
})
test('a fallen persimmon waits in the grass, is picked once, and is gone next morning', () => {
  let day = 0; while (!dropsFruit(0, 0, day)) day++
  const taken = {}; assert.equal(shake(taken, 0, day).fruit, true); assert.deepEqual(fallen(taken, day), [{ i: 0, k: 0 }])
  assert.deepEqual(fallen(JSON.parse(JSON.stringify(taken)), day), [{ i: 0, k: 0 }]); assert.deepEqual(fallen(taken, day + 1).length, 0)
  assert.equal(pickFruit(taken, 0, 0, day), true); assert.equal(pickFruit(taken, 0, 0, day), false); assert.deepEqual(fallen(taken, day), [])
})
test('one hive fills each day in turn; a missed jar keeps but never doubles', () => {
  const taken = {}; for (let d = 0; d < 9; d++) { const ready = [0, 1, 2].filter(h => hiveReady(taken, h, d)); assert.deepEqual(ready, [d % HIVE_COUNT]); assert.ok(takeHoney(taken, ready[0], d)); assert.equal(takeHoney(taken, ready[0], d), false) }
  for (let h = 0; h < 3; h++) assert.equal(hiveReady({}, h, 40), true) // away for weeks: one jar in each, no more
  const late = {}; assert.ok(takeHoney(late, 1, 40)); assert.equal(hiveReady(late, 1, 41), false); assert.equal(hiveReady(late, 1, 43), true)
})
test('a jar on the table becomes coins next morning, however late she comes', () => {
  const taken = {}; assert.equal(tableState(taken, 4), 'empty'); assert.ok(leaveJar(taken, 4)); assert.equal(leaveJar(taken, 4), false); assert.equal(tableState(taken, 4), 'jar'); assert.equal(takeCoins(taken, 4), 0)
  assert.equal(tableState(taken, 9), 'coins'); assert.equal(leaveJar(taken, 9), false); assert.equal(takeCoins(taken, 9), JAR_COINS); assert.equal(takeCoins(taken, 9), 0); assert.equal(tableState(taken, 9), 'empty')
})
test('saves need no new fields: old ones load, and farm days survive', () => {
  const old = migrate({ v: SAVE_VERSION, day: 30, taken: { 'meadow-flower-1': 29 } }); assert.equal(old.v, SAVE_VERSION); assert.equal(triesLeft(old.taken, 0, old.day), TRIES); assert.equal(hiveReady(old.taken, 0, old.day), true)
  shake(old.taken, 0, 30); leaveJar(old.taken, 30); const back = migrate(JSON.parse(JSON.stringify(old))); assert.equal(triesLeft(back.taken, 0, 30), TRIES - 1); assert.equal(tableState(back.taken, 31), 'coins')
})
test('the rules match the farm: five persimmons, three hives, fruit landing on open grass in reach', () => {
  const trees = TREES.filter(t => t.id === 'treePersimmon'); assert.equal(trees.length, TREE_COUNT); assert.equal(HIVES.length, HIVE_COUNT); assert.equal(LANDINGS.length, TREE_COUNT)
  LANDINGS.forEach((spots, i) => { assert.equal(spots.length, TRIES); for (const [x, y] of spots) { const d = Math.hypot(x - trees[i].x, y - trees[i].y); assert.ok(d > .2 && d < .5, `tree ${i} ${d}`); assert.equal(insideBlocker(pt(x, y), { list: BLOCKERS, grow: .02 }), null, `tree ${i} ${x},${y}`)
    let near = 0; for (let a = 0; a < 16; a++) if (!insideBlocker(pt(x + .22 * Math.cos(a / 16 * 6.283), y + .22 * Math.sin(a / 16 * 6.283)), { list: BLOCKERS, grow: bodyRadius.player })) near++; assert.ok(near >= 4, `tree ${i} reach ${near}`) } })
})
test('honey is a real item: named, drawn, gifted, cooked and asked for', () => {
  assert.equal(ITEMS.honey.cat, 'meadow'); assert.equal(ITEMS.honey_persimmon.cat, 'food'); assert.ok(ITEMS.honey_persimmon_perfect)
  for (const id of ['honey', 'honey_persimmon']) assert.ok(src('game/icons.jsx').includes(`  ${id}: [`), id)
  assert.equal(reactionTo('baker', 'honey'), 'love'); assert.equal(reactionTo('grandma', 'honey'), 'like'); assert.equal(reactionTo('mother', 'honey_persimmon'), 'like')
  assert.deepEqual(RECIPES.find(r => r.id === 'honey_persimmon').needs, [['persimmon', 2], ['honey', 1]]); assert.equal(FOOD.honey_persimmon[0], 'cozy'); assert.equal(eat([], 'honey_persimmon_perfect', 0), 'cozy'); assert.ok(RESTORE.honey_persimmon > 0)
  const asked = new Set(); for (let d = 0; d < 200; d++) for (const e of errandsFor(d)) for (const w of e.wants) asked.add(w.itemId); assert.ok(asked.has('honey'))
})
