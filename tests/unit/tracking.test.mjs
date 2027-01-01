import test from 'node:test'
import assert from 'node:assert/strict'
import { insects } from '../../src/collections/insects.js'
import { tableFish } from '../../src/game/fishStock.js'
import { meals, beginMeal } from '../../src/kitchen/meals.js'
import { projects, finish, output } from '../../src/making/projects.js'
import { fresh } from '../../src/save/schema.js'
import { furnishings } from '../../src/systems/museumGoods.js'
import { slot } from '../../src/ui/bag/artIndex.js'
import { book, fieldGuide, group, name, recipeById, relatedTo } from '../../src/ui/bag/inventory.js'
import { destination, foodKind, goalPage, targetPage, trackedPlan } from '../../src/ui/bag/tracking.js'

test('every plan leads from the ingredient pages to the real craft or cook and its resulting stack', () => {
  assert.equal(book.length, projects.length + meals.length)
  for (const r of [...projects, ...meals]) {
    const s = fresh(), id = r.makes || output(r.id)
    const empty = trackedPlan(s, r.id)
    assert.equal(empty.id, r.id)
    assert.deepEqual(goalPage(s, empty), { sec: 'recipes', page: 'recipe', id: r.id })
    assert.equal(empty.rows.length, r.needs.length)
    assert.ok(slot(empty.icon) && slot(empty.step.id), r.id)
    assert.ok(!empty.ready)
    for (const row of empty.rows) {
      assert.ok(row.hint && targetPage(s, row.id), r.id + ' ' + row.label)
      assert.ok(row.options.every(k => empty.relevant.has(k)))
    }
    s.unlocked['plan:' + r.id] = true
    for (const [ids, need] of r.needs) {
      const key = ids === 'fish' ? 'minnow' : output([ids].flat()[0])
      s.inv[key] = (s.inv[key] || 0) + need
    }
    const plan = trackedPlan(s, r.id)
    assert.ok(plan.ready && plan.rows.every(x => x.have >= x.need), r.id)
    assert.equal(plan.step.count, 'Ready')
    const item = trackedPlan(s, 'item:' + id)
    assert.equal(item.ready, false, id)
    assert.equal(item.type, 'item')
    assert.ok(slot(item.icon), id)
    if (r.makes) assert.equal(beginMeal(s, r).finish().item, id)
    else assert.ok(finish(s, r, r.station), id)
    assert.equal(trackedPlan(s, item.key).ready, true, id)
    assert.deepEqual(goalPage(s, item), { sec: 'satchel', page: 'item', id })
    assert.equal(trackedPlan(s, r.id).ready, false, r.id)
  }
})

test('Guide mysteries stay masked until observed, while ingredient clues keep their names', () => {
  for (const id of fieldGuide) {
    const s = fresh(), key = 'item:' + id
    const mystery = trackedPlan(s, key)
    assert.ok(mystery.hidden && mystery.step.hidden && mystery.rows[0].hidden, id)
    assert.equal(mystery.title, 'Still a mystery')
    assert.deepEqual(goalPage(s, mystery), targetPage(s, id))
    assert.ok(mystery.step.place && slot(mystery.icon), id)
    assert.deepEqual(targetPage(s, id), { sec: 'guide', page: 'entry', id })
    if (insects[id]) s.seen[id] = true
    else s.inv[id] = 1
    const found = trackedPlan(s, key)
    assert.ok(found.ready && !found.hidden && !found.step.hidden, id)
    assert.equal(found.title, name(id))
  }
  assert.equal(trackedPlan(fresh(), 'apple_pie').rows[0].label, name('apple'))
  for (const id of [...Object.keys(furnishings), 'net']) {
    const s = fresh()
    s.inv[id] = 1
    assert.ok(trackedPlan(s, 'item:' + id).ready, id)
  }
})

test('Apple pie follows the current shortage through the orchard, wheat, mill, stove and drawer', () => {
  const s = fresh()
  s.satchel.tracked = 'apple_pie'
  s.inv = { apple: 2, wheat: 1, flour: 1, honey: 1 }
  const check = (id, count, place) => {
    const before = structuredClone(s)
    const plan = trackedPlan(s)
    assert.deepEqual(s, before)
    assert.deepEqual([plan.step.id, plan.step.count, plan.step.place], [id, count, place])
    return plan
  }
  assert.ok(check('apple', '2/3', 'Apple orchard').relevant.has('wheat'))
  s.inv.apple++
  check('wheat', '1/2', 'Windmill Meadow')
  s.inv.wheat++
  check('flour', '1/2', 'Meadow mill table')
  const mill = projects.find(p => p.id === 'flour')
  assert.ok(finish(s, mill, mill.station))
  const ready = check('apple_pie', 'Ready', 'Cottage stove')
  assert.ok(ready.ready && !ready.relevant.has('wheat'))
  s.inv.apple--
  s.personal.drawer.apple = 1
  assert.equal(check('apple', '2/3', 'Cottage drawer').rows[0].stored, 1)
  assert.equal(trackedPlan(s, 'item:apple_pie').ready, false)
})

test('choice rows count mixed ingredients and point to the route that can be made', () => {
  const s = fresh()
  s.inv = { tea: 1, herbs: 1, water: 1 }
  assert.ok(trackedPlan(s, 'cup').ready)
  s.inv = { berries: 1, birch_sap: 3, water: 1 }
  const drink = trackedPlan(s, 'berrycup')
  assert.ok(drink.relevant.has('honey') && drink.relevant.has('birch_sap'))
  assert.equal(targetPage(s, drink.rows[1].id).id, 'birch_syrup')
  s.personal.drawer.syrup = 1
  assert.equal(trackedPlan(s, 'berrycup').step.place, 'Cottage drawer')
  s.inv = { board: 2, birch_log: 1, stone: 2 }
  const bench = trackedPlan(s, 'bench')
  assert.equal(targetPage(s, bench.rows[0].id).id, 'birch_board')
  assert.equal(bench.step.place, 'Meadow mill table')
  assert.ok(bench.relevant.has('wood') && bench.relevant.has('birch_log'))
  s.inv.board--
  s.inv.wood = 2
  assert.equal(trackedPlan(s, 'bench').step.place, 'Meadow mill table')
})

test('only eligible unstarred fish count for generic recipes, specific recipes use the named catch', () => {
  const s = fresh()
  s.inv = { koi: 2, pufferfish: 3, minnow: 1 }
  s.satchel.favourites = ['minnow']
  s.fish.sardine = { count: 10 }
  const grill = trackedPlan(s, 'grill')
  assert.equal(grill.rows[0].have, 0)
  assert.ok(!grill.relevant.has('minnow') && !grill.relevant.has('koi') && !grill.relevant.has('pufferfish'))
  assert.equal(targetPage(s, 'fish').id, 'sardine')
  s.inv.sardine = 1
  assert.ok(trackedPlan(s, 'grill').ready)
  s.satchel.favourites = [...tableFish]
  assert.equal(trackedPlan(s, 'grill').step.place, 'Favourites')
  assert.equal(targetPage(s, 'fish'), null)
  s.inv = { mackerel: 1, salt: 1, rice: 1 }
  s.unlocked['plan:mack'] = true
  assert.ok(trackedPlan(s, 'mack').ready)
})

test('the icon-only Food shelf covers every meal and drink including perfect results and aliases', () => {
  for (const r of meals) {
    for (const key of [r.makes, r.id, r.makes + '_perfect', r.id + '_perfect']) {
      assert.equal(foodKind(key), r.category)
      assert.equal(group(key), 'Food')
      assert.equal(recipeById(key).id, r.id)
      const s = fresh()
      s.inv[r.makes + (key.endsWith('_perfect') ? '_perfect' : '')] = 1
      assert.ok(trackedPlan(s, 'item:' + key).ready, key)
    }
  }
  for (const id of ['apple', 'skyberry', 'tea', 'honey', 'fish', 'flour', 'broth']) {
    assert.equal(foodKind(id), null)
    assert.notEqual(group(id), 'Food')
  }
})

test('old selections keep their plans, unknown IDs are ignored and lessons and owned tools take priority', () => {
  const s = fresh()
  for (const [key, id] of [['live-onigiri', 'ball'], ['live-soup_veg', 'veg'], ['live-jam_sky', 'skyjam'], ['onigiri_perfect', 'ball']]) {
    assert.equal(trackedPlan(s, key).key, id)
  }
  for (const key of ['live-nope', 'item:bogus', 'item:live-rod', '__proto__', null, 123]) assert.equal(trackedPlan(s, key), null)
  s.unlocked['lesson:tart:' + s.day] = true
  const tart = trackedPlan(s, 'tart')
  assert.deepEqual([tart.step.place, tart.step.count], ['Kiko', '1/2'])
  assert.match(tart.step.hint, /tomorrow/)
  s.tools.rod = true
  const rod = trackedPlan(s, 'rod')
  assert.ok(rod.owned && !rod.ready && !rod.relevant.size)
  assert.equal(rod.step.count, 'Owned')
  assert.ok(relatedTo('onigiri').some(r => r.id === 'carp'))
  assert.equal(destination(s, 'water'), 'Village well')
  assert.equal(trackedPlan(s, 'item:water').step.hint, 'Village well')
  assert.equal(trackedPlan(s, 'item:persimmon').step.hint, 'Bee farm')
})
