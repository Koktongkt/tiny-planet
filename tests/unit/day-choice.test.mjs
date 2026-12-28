import './_dom-stub.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { register } from 'node:module'
register('./_jsx-loader.mjs', import.meta.url)
globalThis.location ??= { search: '?nosave' }
const c = await import('../../src/npc/dayChoice.js')

const plan = { morning: 'morning', day: 'stall', evening: 'evening', night: 'night' }
const ask = (w, per, o = {}) => c.itinerary({ plan, ...w }, per, o.farmDay ?? 0, o.dock, o.visiting, o.repair, o.delivery, o.forest)

test('the more important part of a day always wins', () => {
  const w = { marketVisit: 'market', repairRound: 'repair', eveningDelivery: 'delivery', quietEvening: 'closing' }
  assert.equal(ask(w, 'day', { dock: 'dock', visiting: true, repair: true, forest: 'forest' }), 'dock')
  assert.equal(ask(w, 'day', { visiting: true, repair: true, forest: 'forest' }), 'repair')
  assert.equal(ask(w, 'day', { visiting: true, forest: 'forest' }), 'market')
  assert.equal(ask(w, 'day', { forest: 'forest' }), 'forest')
  assert.equal(ask(w, 'day'), 'stall')
  assert.equal(ask(w, 'evening', { delivery: true, forest: 'forest' }), 'delivery')
  assert.equal(ask(w, 'evening', { forest: 'forest' }), 'closing')
})
test('Oharu opens her stall in the morning, and farmers follow the rice year', () => {
  assert.equal(ask({ key: 'fishwife', fishRoute: true }, 'morning'), 'stall')
  assert.equal(ask({ key: 'fishwife', fishRoute: true }, 'morning', { dock: 'dock' }), 'dock')
  assert.equal(ask({ key: 'fisherman', fishRoute: true }, 'morning'), 'morning')
  assert.equal(ask({ farmDay: (day, per) => per + day }, 'day', { farmDay: 3 }), 'day3')
})
test('outings fall on their own days and nowhere else', () => {
  const days = f => Array.from({ length: 12 }, (_, d) => d).filter(f)
  assert.deepEqual(days(d => c.marketDay({ marketVisit: [] }, d, 'day')), [0, 3, 6, 9])
  assert.deepEqual(days(d => c.marketDay({ marketVisit: [], visitEvery: 6, visitOn: 2 }, d, 'day')), [2, 8])
  assert.deepEqual(days(d => c.marketDay({ marketVisit: [] }, d, 'evening')), [])
  assert.deepEqual(days(d => c.marketDay({}, d, 'day')), [])
  assert.deepEqual(days(d => c.repairDay({ repairRound: [] }, d, 'day')), [2, 6, 10])
  assert.deepEqual(days(d => c.deliveryEvening({ fishRoute: true }, d, 'evening')), [1, 4, 7, 10])
  assert.ok(c.seaTripTime(2, 'day', .45) && !c.seaTripTime(1, 'day', .45) && !c.seaTripTime(2, 'day', .5))
})
test('a drizzle day counts as wet before any rain falls, and the harbour morning belongs to the new day', () => {
  assert.ok(c.isWet(0, 'drizzle') && c.isWet(.2, 'clear') && !c.isWet(.08, 'cloudy') && !c.isWet(undefined, 'breezy'))
  assert.equal(c.harbourRain(undefined, 'clear'), 0); assert.equal(c.harbourRain(.1, 'drizzle'), .4); assert.equal(c.harbourRain(.6, 'drizzle'), .6)
  const beforeDawn = 3 * Math.PI * 2 + 4.4
  assert.equal(c.coastDay('morning', beforeDawn, 3), 4); assert.equal(c.coastDay('day', beforeDawn, 3), 3)
})
