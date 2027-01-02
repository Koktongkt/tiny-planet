import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh, migrate } from '../../src/save/schema.js'
import { book, fieldGuide, foodKind, outputId, withStock } from '../../src/ui/bag/inventory.js'
import { savedKeys, track } from '../../src/ui/bag/bookmarks.js'
import { rowHint, nextHint, stepText } from '../../src/ui/bag/focus.js'
import { trackedPlan, ingredientRoutes, targetPage } from '../../src/ui/bag/tracking.js'
import { cookingFish } from '../../src/ui/bag/guidance.js'
import { furnishings } from '../../src/systems/museumGoods.js'
import { tableFish } from '../../src/game/fishStock.js'

test('all items, perfect dishes, finds and plans round-trip without changing the quest', () => {
  const s = fresh()
  s.errands.track = 'existing'
  const items = new Set([...fieldGuide, ...book.map(r => outputId(r.id)), ...Object.keys(furnishings),
    ...book.filter(r => foodKind(r.id)).map(r => outputId(r.id) + '_perfect'), 'fish', 'net'])
  const keys = [...Array.from(items, id => 'item:' + id), ...book.map(r => r.id)]
  for (const key of keys) track(s, key)
  const copy = migrate(JSON.parse(JSON.stringify(s)))
  assert.deepEqual(new Set(savedKeys(copy)), new Set(keys))
  for (const key of keys) assert.equal(trackedPlan(copy, key).key, key)
  assert.equal(copy.errands.track, 'existing')
  assert.deepEqual(copy.seen, {})
})

test('Natural hides the location in the tracker, the bag and nested recipe hints', () => {
  const s = fresh()
  s.satchel.guidance = 'natural'
  const moon = trackedPlan(s, 'item:moon_crystal')
  const text = rowHint(s, moon.rows[0])
  assert.equal(text, stepText(moon.step, nextHint(s, moon)).place)
  assert.doesNotMatch(text, /peak|night/i)
  const flour = trackedPlan(s, 'apple_pie').rows.find(x => x.id === 'flour')
  assert.equal(rowHint(s, flour), 'Meadow wheat 0/4 · In open grassland')
  s.satchel.guidance = 'gentle'
  assert.match(rowHint(s, flour), /Windmill Meadow/)
})

test('opening and returning from a plank pattern recounts carried and stored quantities', () => {
  const s = fresh(), slot = trackedPlan(s, 'bench').rows[0]
  const before = ingredientRoutes(s, slot)
  assert.equal(before.length, 2)
  assert.equal(before[0].amount, 3)
  s.inv.board = 1
  s.personal.drawer.board = 1
  const back = withStock(s, slot)
  assert.deepEqual([back.have, back.stored, ingredientRoutes(s, back)[0].amount], [1, 1, 1])
  assert.equal(s.inv.board, 1)
})

test('generic fish link respects the current time and the same exclusions as the Guide', () => {
  const s = fresh()
  s.clock.a = Math.PI
  s.satchel.favourites = tableFish.slice(0, 6)
  assert.equal(targetPage(s, 'fish').id, cookingFish(s))
  s.satchel.favourites = [...tableFish]
  assert.equal(targetPage(s, 'fish'), null)
  assert.equal(trackedPlan(s, 'grill').rows[0].have, 0)
})

test('item tracking is open-ended, with quantities reserved for recipe checklists and actual stacks', () => {
  const s = fresh()
  for (const id of [...fieldGuide, ...book.map(r => outputId(r.id)), ...Object.keys(furnishings), 'fish', 'net']) {
    const key = 'item:' + id
    assert.equal(trackedPlan(s, key).step.count, '', key)
    s.inv[id] = 3
    const full = trackedPlan(s, key)
    assert.equal(full.step.count, '', key)
    assert.equal(full.icon, id)
    delete s.inv[id]
  }
  s.inv.apple = 2
  assert.equal(nextHint(s, trackedPlan(s, 'item:apple')).area, 'orchard')
  assert.equal(trackedPlan(s, 'apple_pie').step.count, '2/3')
})
