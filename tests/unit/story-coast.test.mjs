// What the finished stories of the lake's dock and the harbour leave behind (src/stories/things/afterCoast.js)
import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh } from '../../src/save/schema.js'
import { freeToday, heard, hearOut, HUMS, landed, letHome, LIST, find, mayorTonight, PRICE, scratches, TAKEN, throwBack, todays } from '../../src/stories/things/afterCoast.js'
import { PROFILES } from '../../src/talk/profiles.js'
import { emotions } from '../../src/audio/villagerVoices.js'

const done = (id, set = {}) => ({ [id]: { ch: 9, step: 0, got: [], day: 5, asked: -1, set, done: 5 } })
const save = (stories = {}, o = {}) => ({ ...fresh(), day: 10, stories, ...o })

test('the Mayor comes up in the evening, once, and only after Jiro’s story', () => {
  assert.equal(mayorTonight(save(), 'evening'), false)
  const s = save(done('mayor'))
  assert.equal(mayorTonight(s, 'day'), false)
  assert.equal(mayorTonight(s, 'evening'), true)
  s.taken.mayor = 10
  assert.equal(mayorTonight(s, 'evening'), false)
})

test('the one that goes home costs two coins, once a day, and she carries one at a time', () => {
  const s = save(done('margaret'), { inv: { coin: PRICE + 1 } })
  assert.equal(throwBack(save({}, { inv: { coin: 9 } })), null, 'not before the story is over')
  const bought = throwBack(s)
  assert.equal(bought.kind, todays(s)); assert.equal(s.inv.coin, 1); assert.equal(TAKEN(s), bought.kind)
  assert.equal(freeToday(s), false)
  s.day = 11; assert.equal(freeToday(s), false, 'the first one is still in the bucket')
  assert.ok(letHome(s, 'lake')); assert.equal(TAKEN(s), null); assert.equal(freeToday(s), true)
  assert.equal(throwBack(s), null, 'one coin is not enough'); assert.equal(s.inv.coin, 1)
  assert.equal(letHome(s, 'lake'), null, 'nobody is in the bucket')
})

test('the fish have heard about it the next day, in that water only', () => {
  const s = save(done('margaret'), { inv: { coin: PRICE } })
  throwBack(s); letHome(s, 'lake')
  assert.equal('coin' in s.inv, false, 'an empty purse holds no coins at all')
  assert.equal(heard(s, 'lake'), false)
  s.day = 11; assert.equal(heard(s, 'lake'), true); assert.equal(heard(s, 'harbour'), false)
  s.day = 12; assert.equal(heard(s, 'lake'), false)
})

test('Mina’s list grows at four far places, once each, and begins with taking somebody', () => {
  const s = save(done('buoy', { sound: 'snow' }))
  assert.equal(find(save(), 'falls'), false, 'not before the story is over')
  const first = LIST(s.stories.buoy.set).length
  for (const id of ['falls', 'peak', 'ruin', 'giant']) { assert.equal(find(s, id), true); assert.equal(find(s, id), false) }
  assert.equal(find(s, 'bakery'), false)
  const list = LIST(s.stories.buoy.set)
  assert.equal(list.length, first + 4); assert.match(list[0], /Take somebody/); assert.equal(new Set(list).size, list.length)
})

test('a float has one scratch for every fish since she was given it', () => {
  const s = save(done('float', { from: 7 }), { fish: { carp: { count: 6 }, minnow: { count: 4 } } })
  assert.equal(landed(s), 3); assert.match(scratches(3), /^3 scratches/); assert.match(scratches(1), /one scratch/)
  assert.notEqual(scratches(0), scratches(1)); assert.match(scratches(206), /as many as his/)
  assert.equal(landed(save()), 0)
})

test('everybody who ends the tune is somebody, and the first time in a day counts', () => {
  for (const [key, [words, feel]] of Object.entries(HUMS)) { assert.ok(PROFILES[key], key); assert.ok(words.length <= 90, words); assert.ok(feel === 'soft' || emotions.includes(feel), feel) }
  const s = save(done('tune'))
  assert.equal(hearOut(s), true); assert.equal(hearOut(s), false)
  s.day = 11; assert.equal(hearOut(s), true)
})
