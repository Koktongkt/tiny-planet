// The shared bubble's tiles: short words, names kept for people and animals, and a fixed F, G, T order.
import test from 'node:test'
import assert from 'node:assert/strict'
import { rowOf, tileWord } from '../../src/game/prompt/words.js'

test('a tile uses the short word, or the verb when it is already short', () => {
  assert.deepEqual(tileWord({ verb: 'Sleep', name: 'till morning' }), { word: 'Sleep', name: null })
  assert.deepEqual(tileWord({ verb: 'Switch off', name: 'the desk lamp' }), { word: 'Lamp off', name: null })
  assert.deepEqual(tileWord({ verb: 'Other dish' }), { word: 'Next dish', name: null })
})
test('people and animals keep their name', () => {
  assert.deepEqual(tileWord({ verb: 'Talk to', name: 'Kiko' }), { word: 'Talk to', name: 'Kiko' })
  assert.deepEqual(tileWord({ verb: 'Pet', name: 'Pip' }), { word: 'Pet', name: 'Pip' })
})
test('the other actions come in F, G, T order and gaps are skipped', () => {
  const alt = { verb: 'Nap', key: 'F' }, extra = { verb: 'Rest', key: 'G' }, tidy = { verb: 'Tidy bed', key: 'T' }
  assert.deepEqual(rowOf({ alt, extra, tidy }), [alt, extra, tidy])
  assert.deepEqual(rowOf({ alt, extra: null, tidy }), [alt, tidy])
  assert.deepEqual(rowOf({}), [])
})
