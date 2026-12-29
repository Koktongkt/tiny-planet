import test from 'node:test'
import assert from 'node:assert/strict'
import { due, moved, quietEvening } from '../../src/npc/trips.js'

test('the first trip that names a person wins, inside its own time only', () => {
  const trips = [['a', 'day', d => d % 2 === 0, .2, .5, { ume: 'tea' }], ['b', 'day', () => true, 0, 1, { ume: 'walk', momo: 'play' }]]
  assert.equal(due(trips, 'ume', 0, 'day', .3), 'tea')
  assert.equal(due(trips, 'ume', 1, 'day', .3), 'walk')
  assert.equal(due(trips, 'ume', 0, 'day', .2), 'walk', 'a trip begins just after its `from`')
  assert.equal(due(trips, 'ume', 0, 'day', .5), 'tea')
  assert.equal(due(trips, 'momo', 0, 'day', .3), 'play')
  assert.equal(due(trips, 'momo', 0, 'night', .3), null)
  assert.equal(due(trips, 'ishi', 0, 'day', .3), null)
})
test('a day that is taken is made up on the next one, and no turn is lost', () => {
  const wish = d => d % 4 === 3, plan = moved(wish, quietEvening); let asked = 0, kept = 0
  for (let d = 0; d < 840; d++) { asked += wish(d); if (plan(d)) { kept++; assert.ok(!quietEvening(d), `day ${d}`) } }
  assert.equal(kept, asked)
})
