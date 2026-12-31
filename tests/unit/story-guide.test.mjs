// The quest guide: what it says about each story under way, and which one it shows first.
import test from 'node:test'
import assert from 'node:assert/strict'
import { guide, pages } from '../../src/stories/guide.js'
import { quests } from '../../src/ui/glass/quest.js'
import { STEPS } from '../../src/systems/tutorial.js'
import { quests as journal } from '../../src/systems/journalPages.js'
import { fresh } from '../../src/save/schema.js'

const names = { baker: 'Kiko', grandma: 'Grandma Fuku', grandpa: 'Grandpa Ishi', 'old lady': 'Granny Ume', postman: 'Tanabe' }
const T = { npcName: id => names[id] || id, itemName: id => ({ jam: 'Berry Jam' })[id] || id }
const def = { chapters: [
  { title: 'One', steps: [{ with: 'baker', when: { stage: 'sell', place: 'at the bakery' }, todo: 'See Kiko.' }] },
  { title: 'Two', steps: [{ with: 'grandma', when: { period: 'evening', near: 'grandpa' }, todo: 'Ask Fuku.' }] },
  { title: 'Three', steps: [{ with: 'baker', needs: { jam: 2 }, todo: 'Bring two jars.', hint: 'Cook it', from: 'meadow' }, { any: [{ with: 'old lady', todo: 'Take a slice to Ume' }, { with: 'postman', todo: 'Take a slice to Tanabe' }], todo: 'Take them round.' }] },
  { title: 'Four', hearts: 2, steps: [{ deed: 'gate', when: { hours: [5, 12] }, todo: 'Mend the gate.' }] },
] }
const card = { id: 'loaf', who: 'baker', title: 'Stone bread', from: {} }, defs = { loaf: def, other: def }
const save = (e, more) => ({ ...fresh(), day: 9, stories: { loaf: { ch: 0, step: 0, got: [], day: 3, asked: -1, set: {}, ...e } }, ...more })
const about = (over = {}) => () => ({ period: 'day', hour: 14, stage: 'sell', weather: 'clear', hearts: () => 1.5, near: () => false, ...over })
const one = (e, c, more) => guide(save(e, more), [card], defs, about(c), T)[0]

test('nothing is shown for a story that has not begun, or is over', () => {
  assert.equal(guide(save({}), [card], defs, about(), T).length, 0)
  assert.equal(guide(save({ ch: 4, done: 8 }), [card], defs, about(), T).length, 0)
})
test('it says what to do, how far the story is, and where to go', () => {
  const q = one({ ch: 2 }, {}, { inv: { jam: 2 } })
  assert.deepEqual([q.title, q.progress, q.who, q.ready, q.goal], ['Stone bread', '3/4', 'baker', true, [{ with: 'baker' }]])
  assert.deepEqual(q.lines, [{ text: 'Bring two jars.', state: 'now' }, { text: 'Berry Jam', count: '2/2', state: 'done' }])
})
test('while something is missing it counts, and does not send her off', () => {
  const q = one({ ch: 2 }, {}, { inv: { jam: 1 } })
  assert.deepEqual([q.lines[1].count, q.lines[1].state, q.goal, q.ready, q.hint], ['1/2', 'now', [{ at: 'meadow' }], false, 'Cook it'])
})
test('it says when, if now is not the time', () => {
  assert.equal(one({ ch: 1 }).wait, 'In the evening, when Ishi is there')
  assert.equal(one({ ch: 1 }, { period: 'evening' }).wait, 'When Ishi is there')
  assert.equal(one({ ch: 1 }, { period: 'evening', near: () => true }).wait, undefined)
  assert.equal(one({ ch: 3 }, { hearts: () => 2 }).wait, 'In the morning')
  assert.equal(one({ ch: 0, got: [0] }, { stage: 'stroll' }).wait, 'When Kiko is at the bakery')
})
test('from too far off to see what somebody is doing, it goes by the time of day alone and shows the way', () => {
  const far = { away: true, stage: undefined }
  const q = one({ ch: 0, got: [0] }, far)
  assert.deepEqual([q.wait, q.ready, q.goal], [undefined, true, [{ with: 'baker' }]])
  assert.equal(one({ ch: 1 }, far).wait, 'In the evening')
  assert.equal(one({ ch: 1 }, { ...far, period: 'evening' }).wait, undefined)
})
test('somebody who has gone indoors is waited for, and not pointed at as if she could be met', () => {
  const q = one({ ch: 0, got: [0] }, { indoors: true })
  assert.deepEqual([q.wait, q.ready], ['When Kiko is outside again', false])
  assert.equal(one({ ch: 1 }, { indoors: true }).wait, 'In the evening')
})
test('several at once: what is left, and everybody it could be', () => {
  const q = one({ ch: 2, step: 1, got: [0] })
  assert.deepEqual(q.lines, [{ text: 'Take a slice to Ume', state: 'done' }, { text: 'Take a slice to Tanabe', state: 'now' }])
  assert.deepEqual([q.goal, q.who], [[{ with: 'postman' }], 'postman'])
})
test('a night in between, and hearts that are still missing', () => {
  assert.deepEqual(one({ ch: 1, day: 9 }).lines, [{ text: 'More of this story tomorrow.', state: 'todo' }])
  assert.deepEqual(one({ ch: 3 }).lines, [{ text: 'Get to know Kiko a little better. A gift helps.', count: '1.5/2 ♥', state: 'now' }])
})
test('the one she can do now comes first, and waiting ones last', () => {
  const other = { ...card, id: 'other' }, s = save({ ch: 1, day: 9 }); s.stories.other = { ch: 2, step: 0, got: [], day: 3, asked: -1, set: {} }; s.inv = { jam: 2 }
  assert.deepEqual(guide(s, [card, other], defs, about(), T).map(q => q.id), ['other', 'loaf'])
})
test('stories stand between Grandma’s first days and a favour from the board', () => {
  const s = save({ ch: 1 }); s.errands = { list: [{ id: 'e', npcId: 'postman', wants: [{ itemId: 'jam', count: 1 }], accepted: true }] }; s.inv = { jam: 1 }
  const stories = guide(s, [card], defs, about(), T), all = quests(s, { steps: STEPS, ...T, stories })
  assert.deepEqual(all.map(q => q.kind), ['tutorial', 'story', 'errand'])
  assert.deepEqual(all[2].goal, [{ with: 'postman' }], 'she has it: now it is a matter of finding him')
})
test('the journal ticks off the chapters she has heard, and keeps finished stories', () => {
  const s = save({ ch: 2 }); s.stories.other = { ch: 4, step: 0, got: [], day: 6, asked: -1, set: {}, done: 6 }
  const rows = journal(s, { ...T, stories: () => pages(s, [card, { ...card, id: 'other' }], defs, about(), T) }).filter(q => q.kind === 'story')
  assert.deepEqual(rows.map(q => [q.id, q.state, q.desc]), [['loaf', 'active', 'Bring two jars.'], ['other', 'done', 'Finished on day 7']])
  assert.deepEqual(rows[0].lines.map(l => [l.text, l.ok]), [['One', true], ['Two', true], ['Bring two jars.', false], ['Berry Jam', false]])
  assert.equal(rows[1].lines.length, 4)
})

// ---- days that come round, doors, and two of four ----
const days = { chapters: [
  { title: 'Tree', steps: [{ with: 'grandpa', when: { stage: 'contemplate', place: 'by the great camphor', on: 'quiet' }, todo: 'Find Ishi.' }] },
  { title: 'Cups', steps: [{ enough: 2, todo: 'Pour for two guests.', any: [['baker', 'tea a'], ['grandma', 'tea b']].map(([w, on]) => ({ with: w, by: 'pour', when: { period: 'day', stage: 'drinkTea', place: 'at the tea house', on } })) }] },
  { title: 'Door', steps: [{ deed: 'jar', when: { period: 'night', home: ['grandma', 'old lady'] }, todo: 'Carry it.' }] },
  { title: 'Duck', steps: [{ todo: 'Look.', any: ['morning', 'evening'].map(p => ({ deed: 'duck ' + p, when: { period: p }, todo: p })) }] },
] }
const day = (ch, c, e = {}) => guide(save({ ch, ...e }), [{ ...card, who: 'grandpa' }], { loaf: days }, about(c), T)[0]
test('it says which day somebody comes, and in which part of it', () => {
  const on = (days, period) => () => ({ days, period })
  assert.equal(day(0, { on: on(3, 'evening'), got: [0] }, { got: [0] })?.wait, 'Ishi is by the great camphor in 3 days, in the evening')
  assert.equal(day(0, { on: on(1, 'evening') }, { got: [0] }).wait, 'Ishi is by the great camphor tomorrow, in the evening')
  assert.equal(day(0, { on: on(0, 'evening') }, { got: [0] }).wait, 'Ishi is by the great camphor this evening')
  assert.equal(day(0, { on: on(0, 'evening'), period: 'evening' }, { got: [0] }).wait, 'When Ishi is by the great camphor')
  assert.equal(day(0, { on: on(3, 'evening'), stage: 'contemplate' }, { got: [0] }).wait, undefined, 'he is there now, whatever the calendar says')
})
test('two guests are counted, and the next one to come is named', () => {
  const on = name => ({ days: name === 'tea a' ? 2 : 1, period: 'day' }), q = day(1, { on })
  assert.deepEqual(q.lines, [{ text: 'Pour for two guests.', count: '0/2', state: 'now' }])
  assert.equal(q.wait, 'Fuku is at the tea house tomorrow, in the daytime')
  assert.deepEqual(day(1, { on, stage: 'drinkTea' }).goal, [{ deed: 'pour' }, { deed: 'pour' }])
})
test('a door waits until they are home, and the sooner part of the day is named', () => {
  assert.equal(day(2, { home: () => false }).wait, 'At night, when Fuku is at home')
  assert.equal(day(2, { home: k => k === 'grandma', period: 'night' }).wait, 'When Ume is at home')
  assert.equal(day(3, {}).wait, 'In the evening')
  assert.equal(day(3, { period: 'night' }).wait, 'In the morning')
})
