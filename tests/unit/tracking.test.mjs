import test from 'node:test'
import assert from 'node:assert/strict'
import { lessons } from '../../src/collections/fieldLessons.js'
import { insects } from '../../src/collections/insects.js'
import { tableFish } from '../../src/game/fishStock.js'
import { meals, beginMeal } from '../../src/kitchen/meals.js'
import { projects, finish, output } from '../../src/making/projects.js'
import { fresh, migrate } from '../../src/save/schema.js'
import taste from '../../src/stories/daikichi.js'
import { finish as finishStory } from '../../src/stories/rules.js'
import { giftLesson, shareMeal } from '../../src/systems/social.js'
import { furnishings } from '../../src/systems/museumGoods.js'
import { slot } from '../../src/ui/bag/artIndex.js'
import { book, fieldGuide, group, name, recipeById, relatedTo } from '../../src/ui/bag/inventory.js'
import { destination, foodKind, goalPage, ingredientRoutes, remainingRows, targetPage, trackedPlan } from '../../src/ui/bag/tracking.js'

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

test('all 45 special lessons show their next action without awarding anything, then disappear on learning', () => {
  const counts = { gift: 0, study: 0, quest: 0 }
  for (const r of book.filter(r => r.gift || r.study || r.quest)) {
    const s = fresh(), before = structuredClone(s)
    const p = trackedPlan(s, r.id), lesson = p.lesson
    assert.deepEqual(s, before)
    assert.ok(lesson.title && lesson.hint && lesson.progress && slot(lesson.id), r.id)
    assert.equal(lesson.done, 0)
    assert.ok(lesson.total > 0)
    assert.equal(p.step.hint, lesson.hint)
    counts[lesson.kind]++
    const live = lessons(undefined, s)
    if (r.gift) giftLesson(live, r.gift[0], lesson.id, s.day)
    if (r.study) live.study(r.study[0])
    if (r.quest) for (let i = 0; !live.known.has(r.id) && i < lesson.total; i++) live.progress(r.id, i)
    const learned = trackedPlan(s, r.id)
    assert.ok(!learned.locked && !learned.lesson, r.id)
  }
  assert.deepEqual(counts, { gift: 19, study: 17, quest: 9 })
})

test('gift lessons respect drawer storage, favourites, perfect grades, the daily limit and distinct days', () => {
  const s = fresh(), live = lessons(undefined, s)
  const gift = () => trackedPlan(s, 'carp').lesson
  s.personal.drawer.onigiri = 1
  assert.equal(gift().place, 'Cottage drawer')
  s.inv.onigiri_perfect = 1
  assert.equal(gift().id, 'onigiri_perfect')
  assert.equal(gift().to.id, 'ball')
  s.satchel.favourites = ['onigiri_perfect', 'onigiri']
  assert.equal(gift().place, 'Favourites')
  s.friends.list.angler = { giftedToday: true }
  assert.match(gift().hint, /tomorrow/)
  giftLesson(live, 'Kiko', 'jam_perfect', s.day)
  giftLesson(live, 'Kiko', 'jam', s.day)
  let tart = trackedPlan(s, 'tart')
  assert.equal(tart.lesson.progress, '1 of 2 days')
  assert.equal(tart.lesson.to.id, 'jam')
  assert.match(tart.lesson.hint, /tomorrow/)
  const reload = migrate(JSON.parse(JSON.stringify(s)))
  reload.day++
  tart = trackedPlan(reload, 'tart')
  assert.equal(tart.lesson.done, 1)
  assert.doesNotMatch(tart.lesson.hint, /tomorrow/)
  giftLesson(lessons(undefined, reload), 'Kiko', 'jam', reload.day)
  assert.equal(trackedPlan(reload, 'tart').lesson, null)
})

test('studies distinguish tutor visits, donations, the monkey and actions at landing', () => {
  const s = fresh()
  s.museum.donated.relic_lens = 0
  assert.equal(trackedPlan(s, 'lens').step.place, 'Professor Hoshino')
  s.inv.cicada_shell = 1
  s.satchel.favourites.push('cicada_shell')
  assert.equal(trackedPlan(s, 'album').step.place, 'Sota')
  s.inv.monkey_cache = 1
  assert.match(trackedPlan(s, 'badge').lesson.hint, /Return/)
  s.satchel.favourites.push('monkey_cache')
  assert.match(trackedPlan(s, 'badge').lesson.hint, /Unstar/)
  s.museum.donated.koi = 0
  s.inv.lake_lord = 1
  assert.match(trackedPlan(s, 'koiwrap').lesson.hint, /photo/)
  assert.match(trackedPlan(s, 'print').lesson.hint, /Release/)
  assert.match(trackedPlan(s, 'puffer').lesson.hint, /Release/)
})

test('distinct gates, lake catches, time of catch and tea guests use the actual saved tokens', () => {
  const s = fresh(), live = lessons(undefined, s)
  assert.match(trackedPlan(s, 'loaf').lesson.hint, /Meet Genji/)
  s.friends.list.genji = { metDay: 0 }
  assert.match(trackedPlan(s, 'loaf').lesson.hint, /mill sails/)
  s.friends.list.farmer = { metDay: 0 }
  for (const gate of [0, 2, 2]) live.progress('goldbowl', gate)
  const gates = trackedPlan(s, 'goldbowl').lesson
  assert.equal(gates.progress, '2 of 4 gates')
  assert.match(gates.hint, /gate 2/)
  live.catchFish('catfish', 'lake', 'night', 'c1')
  live.catchFish('catfish', 'lake', 'night', 'c1')
  assert.equal(trackedPlan(s, 'pier').lesson.progress, '1 of 3 catches')
  assert.match(trackedPlan(s, 'hotpot').lesson.hint, /evening/)
  live.catchFish('catfish', 'river', 'evening', 'c2')
  assert.equal(trackedPlan(s, 'hotpot').lesson, null)
  s.inv = { teacup: 2, pine_tea_perfect: 1 }
  assert.ok(shareMeal(s, 'baker', 'teacup', live))
  s.day++
  assert.ok(shareMeal(s, 'baker', 'teacup', live))
  const tea = trackedPlan(s, 'springcup').lesson
  assert.equal(tea.id, 'pine_tea_perfect')
  assert.equal(tea.progress, '1 of 2 neighbours')
  assert.match(tea.hint, /besides Kiko/)
  assert.ok(shareMeal(s, 'angler', 'pine_tea_perfect', live))
  assert.equal(trackedPlan(s, 'springcup').lesson, null)
})

test('Harbour bowl follows the actual story chapters and waits without moving the Journal', () => {
  const s = fresh(), lesson = () => trackedPlan(s, 'harbourbowl').lesson
  s.errands.track = 'other'
  assert.match(lesson().hint, /day 5/)
  s.day = 4
  assert.match(lesson().hint, /soup/)
  const complete = given => assert.ok(finishStory(s, 'taste', taste, 0, {}, given))
  complete()
  assert.match(lesson().hint, /tomorrow/)
  s.day++
  s.inv.berries = 1
  assert.equal(lesson().id, 'berries')
  complete('berries')
  s.day++
  assert.equal(lesson().place, 'Kiko')
  complete()
  assert.equal(lesson().place, 'Gonta')
  complete()
  s.day++
  assert.match(lesson().hint, /two hearts/)
  s.friends.list.cook = { hearts: 2 }
  assert.equal(lesson().id, 'salt')
  assert.equal(lesson().progress, '3 of 4 chapters')
  assert.equal(s.errands.track, 'other')
})

test('all expanded ingredients have real destinations, exact routes and scaled nested rows', () => {
  const s = fresh()
  for (const r of book) for (const row of trackedPlan(s, r.id).rows.filter(x => x.expandable)) {
    const routes = ingredientRoutes(s, row)
    assert.ok(routes.length, r.id)
    for (const route of routes) {
      assert.ok(route.hint && route.place && slot(route.icon), route.id)
      assert.equal(route.to.id, route.id)
      for (const x of route.rows) assert.equal(typeof x.expandable, 'boolean')
    }
  }
  const bread = () => ingredientRoutes(s, trackedPlan(s, 'toast').rows[0])[0]
  assert.equal(bread().lesson.title, 'Genji')
  assert.ok(trackedPlan(s, 'toast').relevant.has('wheat'))
  const flour = () => ingredientRoutes(s, bread().rows[0])[0]
  assert.equal(flour().rows[0].need, 4)
  s.personal.drawer.flour = 1
  assert.equal(flour().amount, 1)
  assert.equal(flour().rows[0].need, 2)
  s.personal.drawer.flour++
  assert.ok(trackedPlan(s, 'toast').relevant.has('wheat'), 'Genji still needs wheat')
  giftLesson(lessons(undefined, s), 'Genji', 'wheat', s.day)
  assert.ok(!trackedPlan(s, 'toast').relevant.has('wheat'))
})

test('plank and syrup patterns stay separate, herbs can mix, and only eligible catches reveal their names', () => {
  const s = fresh()
  const routes = (key, i = 0) => ingredientRoutes(s, trackedPlan(s, key).rows[i])
  s.inv.board = 1
  assert.deepEqual(routes('bench').map(x => [x.to.id, x.rows[0].id, x.rows[0].need]),
    [['board', 'wood', 4], ['birch_board', 'birch_log', 2]])
  s.inv.birch_log = 2
  assert.equal(routes('bench')[0].to.id, 'birch_board')
  assert.deepEqual(routes('berrycup', 1).map(x => x.to.id), ['syrup', 'birch_syrup'])
  s.inv.herbs = 1
  assert.deepEqual(routes('cup').map(x => [x.id, x.amount]), [['herbs', 1], ['tea', 1]])
  s.satchel.favourites = ['minnow']
  s.seen.sardine = true
  const fish = routes('grill')
  assert.deepEqual(fish.map(x => x.id), tableFish.filter(id => id !== 'fish' && id !== 'minnow'))
  assert.equal(fish.find(x => x.id === 'sardine').title, name('sardine'))
  assert.ok(fish.filter(x => x.id !== 'sardine').every(x => x.hidden && x.title === 'Unseen catch'))
})

test('HUD and Bookmarks share shortages without exposing lessons or turning items into checklists', () => {
  const s = fresh()
  const before = JSON.stringify(s)
  for (const { id } of book) {
    const plan = trackedPlan(s, id)
    const missing = remainingRows(plan)
    assert.deepEqual(missing, plan.lesson || plan.owned ? [] : plan.rows.filter(r => r.have < r.need), id)
    for (const row of missing) assert.ok(row.next, id)
    assert.deepEqual(remainingRows({ ...plan, owned: true }), [])
    assert.deepEqual(remainingRows({ ...plan, lesson: {} }), [])
  }
  assert.deepEqual(remainingRows(trackedPlan(s, 'item:apple')), [])
  assert.deepEqual(remainingRows(null), [])
  assert.equal(JSON.stringify(s), before)
})
