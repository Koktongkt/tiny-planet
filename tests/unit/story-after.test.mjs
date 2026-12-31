import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh } from '../../src/save/schema.js'
import { ITEMS } from '../../src/game/items.js'
import '../../src/game/itemsB.js'
import '../../src/game/itemsC.js'
import '../../src/game/itemsHoney.js'
import { bowlToday, buy, forecast, gossip, gossipToday, loafToday, POST, postToday, shelf, spoonCard, talkedAbout, teaOnBoard, whisper } from '../../src/stories/things/after.js'
import { cards } from '../../src/stories/index.js'
import { PREFS } from '../../src/systems/friendship.js'
import { name } from '../../src/ui/bag/inventory.js'
import { things } from '../../src/systems/social.js'
import { lessons } from '../../src/collections/fieldLessons.js'

const done = (ids, day = 5) => Object.fromEntries(ids.map(id => [id, { ch: 9, step: 0, got: [], day, asked: -1, set: {}, done: day }]))
const save = (o = {}) => ({ ...fresh(), day: 10, ...o })

test('a loaf comes the morning after rain or a tiring day, once, and only after Kiko’s story', () => {
  const wet = d => d === 9
  assert.equal(loafToday(save(), wet), false)
  const s = save({ stories: done(['stone-bread']) })
  assert.equal(loafToday(s, wet), true)
  assert.equal(loafToday(s, () => false), false)
  s.taken.tired = 9
  assert.equal(loafToday(s, () => false), true)
  s.taken.oops = 10
  assert.equal(loafToday(s, wet), false)
})
test('letters come every third day, each once, from people whose stories are finished', () => {
  assert.equal(postToday(save({ stories: done(['stone-bread']) })), null, 'Tanabe’s story comes first')
  const s = save({ stories: done(['gate-letter', 'stone-bread']) }), got = []
  for (; s.day < 60; s.day++) { const p = postToday(s); if (p) { got.push([p.id, s.day]); s.taken.post = s.taken['post:' + p.id] = s.day } }
  assert.deepEqual(got, [['kiko', 10], ['tanabe', 13], ['kiko-2', 16]])
  for (const p of POST) {
    assert.ok(cards.some(c => c.id === p.after), p.id); assert.ok(ITEMS[p.gift[0]], p.gift[0])
    for (const line of p.text) assert.ok(line.length <= 130, line)
  }
})
test('the shelf has three different things a week, and coins buy each once', () => {
  for (let w = 0; w < 60; w++) { const ids = shelf(save({ day: w * 7 })).map(x => x.id); assert.equal(new Set(ids).size, 3); for (const id of ids) assert.ok(ITEMS[id], id) }
  assert.notDeepEqual(shelf(save({ day: 7 })), shelf(save({ day: 14 })))
  const s = save({ inv: { coin: 5 } }), [a] = shelf(s)
  assert.equal(buy(s, 'rod'), false)
  assert.equal(buy(s, a.id), true)
  assert.equal(s.inv.coin || 0, 5 - a.price)
  assert.equal(buy(s, a.id), false, 'it has gone')
  assert.equal(shelf(s)[0].sold, true)
  s.inv.coin = 0
  assert.equal(buy(s, shelf(s)[1].id), false)
  assert.equal(shelf({ ...s, day: 700 }).some(x => x.sold), false)
})
test('Suzu knows every sky the game has', () => {
  for (const k of ['clear', 'breezy', 'cloudy', 'drizzle', 'rain']) assert.match(forecast(k, 9), /^Tomorrow\?/)
})

test('Daikichi hands her a bowl when she is worn out, once a day, after his story', () => {
  assert.equal(bowlToday(save({ energy: 10 })), false)
  const s = save({ stories: done(['taste']), energy: 10 })
  assert.equal(bowlToday(s), true)
  assert.equal(bowlToday({ ...s, energy: 60 }), false)
  s.taken.bowl = 10
  assert.equal(bowlToday(s), false)
})
test('the tea on the board and the card in the museum are the ones she chose', () => {
  assert.equal(teaOnBoard(save()), null)
  const s = save({ stories: done(['marmalade', 'duck']) })
  assert.equal(teaOnBoard(s).name, 'First Warm Day')
  s.stories.marmalade.set.tea = 'snow'; assert.equal(teaOnBoard(s).name, 'Snow From Indoors')
  s.stories.duck.set.card = 'ishi'; assert.equal(spoonCard(s)[0], '“Ask Ishi.”')
})
test('Granny Ume tells one new thing a day about somebody she has met, and it goes in the journal', () => {
  const s = save(), met = { hearts: 1, giftedToday: false }
  s.friends.list.cook = { ...met }; s.friends.list['yukata lady'] = { ...met, seen: { tea: 'love', flower: 'love' } }
  assert.equal(gossipToday(s, PREFS), false, 'her story comes first')
  s.stories = done(['moths'])
  assert.deepEqual(talkedAbout(s, PREFS), ['cook'], 'nothing left to tell about Shizuka, and she has not met the others')
  const button = () => things(s, 'old lady', 'Granny Ume', lessons(undefined, s)).some(t => t.id === 'gossip')
  assert.equal(button(), true)
  assert.equal(gossip(s, 'baker', PREFS), null)
  assert.equal(gossip(s, 'cook', PREFS), 'soup')
  assert.equal(s.friends.list.cook.seen.soup, 'love')
  assert.equal(gossip(s, 'cook', PREFS), null, 'one a day'); assert.equal(button(), false)
  s.day++; assert.equal(gossip(s, 'cook', PREFS), 'carrot')
  s.day++; assert.equal(gossipToday(s, PREFS), false)
  for (const [key, p] of Object.entries(PREFS)) for (const id of p.love) assert.ok(name(id) && name(id) !== id, `${key}: ${id}`)
  for (let day = 0; day < 5; day++) assert.ok(whisper({ day }, 'Mr. Tanabe', 'Honey persimmon').length <= 130)
})
