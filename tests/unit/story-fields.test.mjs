// The stories of the rice farm, the mill, the bee farm and the lake: where they happen, and what they leave behind.
import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh } from '../../src/save/schema.js'
import { ITEMS } from '../../src/game/items.js'
import '../../src/game/itemsB.js'
import '../../src/game/itemsC.js'
import { outfits } from '../../src/home/personal.js'
import { R, underWater, waterAt } from '../../src/world.js'
import { fits } from '../../src/stories/rules.js'
import { line } from '../../src/talk/chats/pick.js'
import { FIELDS, WATER, CART_WAY, BEE_WAY } from '../../src/stories/things/fields.js'
import { GOODBYE, MUD, ashore, forWater, greeting, honeyToday, humTonight, mudToday, setAfloat, takeAshore, wardrobe, wearNext, wears } from '../../src/stories/things/afterFields.js'

const done = (id, day = 5, set = {}) => ({ [id]: { ch: 4, step: 0, got: [], day, asked: -1, set, done: day } })
const save = (o = {}) => ({ ...fresh(), day: 10, ...o })
const story = async name => (await import(`../../src/stories/${name}.js`)).default
const units = (a, b) => a.angleTo(b) * R
const deed = (def, name) => def.chapters.flatMap(c => c.steps.flatMap(s => s.any || [s])).find(s => s.deed === name)

test('everybody stands on dry ground, near enough to what they look at', () => {
  for (const [name, site] of Object.entries(FIELDS)) {
    for (const who of ['n', 'stand', 'tetsuo', 'yui', 'genji', 'suzu', 'mitsuki', 'koharu']) if (site[who]) assert.ok(!underWater(site[who]), `${name}: ${who} is in the water`)
    const people = ['n', 'tetsuo', 'yui', 'genji', 'suzu', 'mitsuki', 'koharu'].filter(k => site[k]).map(k => k === 'n' ? site.stand || site.n : site[k])
    people.forEach((a, i) => people.slice(i + 1).forEach(b => assert.ok(units(a, b) > .32, `${name}: two people in one place`)))
    assert.ok(site.place && site.reach && units(site.n, site.at || site.n) < 4, name)
  }
})
test('the petal, the bee and the cart come all the way, a line of the story at a time', async () => {
  const petal = deed(await story('yui'), 'petal').walk, bee = deed(await story('mitsuki'), 'bee').walk
  assert.equal(WATER.filter(p => p.say).length, petal.length); assert.equal(BEE_WAY.filter(p => p.say).length, bee.length)
  assert.equal(line(bee[2]).who, 'genji')
  for (const [way, most] of [[WATER.map(p => p.n), 1.6], [BEE_WAY.map(p => p.n), 4.9], [CART_WAY, 1.2]]) way.slice(1).forEach((n, i) => assert.ok(units(n, way[i]) < most, `${i}: ${units(n, way[i])}`))
  assert.ok(units(WATER[0].n, FIELDS.petal.at) < .3 && units(BEE_WAY[0].n, FIELDS.bee.n) < .05)
  const ways = [...BEE_WAY.map(p => p.n), ...CART_WAY]
  for (const n of ways) assert.ok(!underWater(n), 'she can walk there')
  assert.ok(typeof waterAt === 'function')
})
test('a step for one day of the week waits for that day, and for that part of it', () => {
  const step = { when: { on: 'mend', place: 'by the scarecrow' } }, ctx = { period: 'day', hearts: () => 2, near: () => true }
  assert.equal(fits(step, { ...ctx, on: () => ({ days: 0, period: 'day' }) }), true)
  assert.equal(fits(step, { ...ctx, period: 'morning', on: () => ({ days: 0, period: 'day' }) }), false)
  assert.equal(fits(step, { ...ctx, on: () => ({ days: 2, period: 'day' }) }), false)
  assert.equal(fits(step, { ...ctx, on: () => null }), false)
})

test('the scarecrow borrows whatever she owns, one after another, and then has his own things back', () => {
  const s = save({ stories: done('boot') })
  assert.deepEqual([wears(s), wears(save())], ['own', 'own'])
  assert.deepEqual(wardrobe(s), ['own', 'denim', 'meadow', 'plum'])
  const seen = []; for (let i = 0; i < 4; i++) { const text = wearNext(s); seen.push(wears(s)); assert.ok(text.length <= 130 && !/[—"']/.test(text)) }
  assert.deepEqual(seen, ['denim', 'meadow', 'plum', 'own'])
  s.unlocked['prize:festival'] = true; assert.ok(wardrobe(s).includes('festival'))
  assert.ok(outfits.festival)
  const names = new Set(); for (let i = 0; i < 9; i++) { wearNext(s); names.add(greeting(s, 'morning')) }
  assert.equal(names.size, 9); assert.match(greeting(s, 'evening'), /^Evening, /)
})
test('the mud gives something back every fourth day, and never a hat', () => {
  assert.equal(mudToday(save()), null)
  const s = save({ stories: done('boot', 6) }), got = []
  for (; s.day < 60; s.day++) { const m = mudToday(s); if (m) { got.push(s.day); s.taken.mud = s.day } }
  assert.deepEqual(got.slice(0, 3), [10, 14, 18])
  for (const [id, n, text] of MUD) { assert.ok(ITEMS[id] && n > 0, id); assert.ok(text.length <= 130 && !/\bhat\b/.test(text) && !/[—"']/.test(text), text) }
  s.taken.mud = 0; const first = mudToday(s); s.day++; assert.deepEqual(mudToday(s), first, 'it is the same thing until she takes it')
})
test('a flower she puts in at the bottom is at the top by morning, and every third brings something', () => {
  assert.equal(forWater(save({ inv: { flower: 1 } })), null)
  const s = save({ stories: done('petal', 5, { petal: 'yellow' }), inv: { flower: 7 } }), extra = []
  for (let i = 0; i < 7; i++) {
    assert.equal(forWater(s), 'flower'); assert.equal(setAfloat(s, 'flower'), true); assert.equal(setAfloat(s, 'flower'), false)
    assert.equal(ashore(s), null, 'not on the same day'); s.day++
    const got = ashore(s); assert.equal(got.id, 'flower'); assert.ok(got.text.length <= 130 && !/[—"']/.test(got.text)); if (got.with) { assert.ok(ITEMS[got.with], got.with); extra.push(got.with) }
    takeAshore(s); assert.equal(ashore(s), null)
  }
  assert.equal(s.inv.flower, undefined); assert.equal(s.stories.petal.set.petal, 'yellow')
  assert.deepEqual(extra, ['shell', 'coin'])
  s.inv.lavender = 1; s.satchel.favourites = ['lavender']; assert.equal(forWater(s), null, 'not one she keeps')
  for (const t of GOODBYE) assert.ok(t.length <= 130 && !/[—"']/.test(t))
})
test('the label on the honey says what she has been growing', () => {
  const s = save({ stories: done('late-bee', 5) }), grow = (...ids) => { s.garden.plots = ids.map((cropId, id) => ({ id, cropId })); return honeyToday(s).label }
  assert.equal(grow('turnip', 'turnip', null), 'Mostly Turnip')
  assert.equal(grow('turnip', 'turnip', 'carrot'), 'Mostly Turnip, Some Carrot')
  assert.equal(grow('herb', 'carrot'), 'Herbs and Carrot')
  assert.equal(grow(null), 'Fresh Air, and a Bit of Gate')
  s.taken.honey = 7; assert.equal(honeyToday(s), null); s.day = 12; assert.ok(honeyToday(s))
  assert.equal(honeyToday(save()), null)
})
test('they hum in the evening, and she can join in once', () => {
  const s = save({ stories: done('song') })
  assert.equal(humTonight(s, 'evening'), true); assert.equal(humTonight(s, 'day'), false); assert.equal(humTonight(save(), 'evening'), false)
  s.taken.hum = 10; assert.equal(humTonight(s, 'evening'), false)
})
