import test from 'node:test'
import assert from 'node:assert/strict'
import { deedFor, finish, jot, kept, lacks, offered, openSteps, over, postpone, replies, RUNNING, staying, talkFor } from '../../src/stories/rules.js'
import { fresh, migrate, SAVE_VERSION } from '../../src/save/schema.js'

const loaf = { chapters: [
  { title: 'One', steps: [{ with: 'baker', todo: 'Talk to Kiko.', say: ['Hm.'] }] },
  { title: 'Two', steps: [{ with: 'grandma', when: { period: 'evening' }, todo: 'Ask Fuku in the evening.', say: ['Oh.'] }] },
  { title: 'Three', steps: [
    { with: 'baker', needs: { jam: 2 }, todo: 'Bring two jars.', say: ['Jam!'] },
    { any: [{ with: 'old lady', say: ['One.'] }, { with: 'postman', say: ['Two.'] }, { deed: 'peg', needs: { wood: 1 } }], todo: 'Take them round.' }] },
  { title: 'Four', hearts: 2, steps: [{ with: 'grandma', when: { near: 'grandpa', period: ['evening', 'night'] }, todo: 'Find them together.', say: ['Up you get.'] }] },
] }
const cards = [{ id: 'loaf', who: 'baker', title: 'Loaf', from: { day: 1 } }, { id: 'glove', who: 'masaru', title: 'Glove', from: { after: ['loaf', 2] } }]
const glove = { chapters: [{ title: 'Box', steps: [{ with: 'masaru', todo: 'See Masaru.', say: ['A fifth.'] }] }] }
const defs = { loaf, glove }
const save = (over = {}) => ({ ...fresh(), day: 1, ...over })
const ctx = (over = {}) => ({ period: 'day', hearts: () => 0, near: () => false, ...over })
const ask = (s, key, c = {}) => talkFor(s, cards, defs, key, ctx(c))

test('a story begins on its day, and the next one when its time comes', () => {
  assert.deepEqual(offered(save({ day: 0 }), cards), [])
  assert.deepEqual(offered(save(), cards).map(c => c.id), ['loaf'])
  assert.deepEqual(offered(save({ stories: { loaf: { ch: 2, step: 0, got: [], day: 1, asked: -1, set: {} } } }), cards).map(c => c.id), ['loaf', 'glove'])
  assert.equal(ask(save({ day: 0 }), 'baker'), null)
  assert.equal(ask(save(), 'baker').step.say[0], 'Hm.')
  assert.equal(ask(save(), 'grandma', { period: 'evening' }), null, 'it is not her turn yet')
})

test('no more than three run at once, and those already running go on', () => {
  const many = Array.from({ length: 5 }, (_, i) => ({ id: 's' + i, who: 'w' + i, title: '', from: {} }))
  const go = { ch: 1, step: 0, got: [], day: 0, asked: -1, set: {} }
  const s = save({ stories: { s1: go, s3: go, s4: go } })
  assert.equal(RUNNING, 3)
  assert.deepEqual(offered(s, many).map(c => c.id), ['s1', 's3', 's4'])
  assert.deepEqual(offered(save({ stories: { s1: go, s3: go } }), many).map(c => c.id), ['s1', 's3', 's0', 's2', 's4'], 'running ones first')
})

test('five new signs at the most, and the other half of a story that is under way always has room', () => {
  const many = Array.from({ length: 9 }, (_, i) => ({ id: 's' + i, who: 'w' + i, title: '', from: {} }))
  assert.equal(offered(save(), many).length, 5)
  const go = { ch: 2, step: 0, got: [], day: 0, asked: -1, set: {} }, pair = { id: 'half', who: 'x', title: '', from: { after: ['s8', 2] }, pair: true }
  assert.deepEqual(offered(save({ stories: { s6: go, s7: go, s8: go } }), [...many, pair]).map(c => c.id), ['s6', 's7', 's8', 'half'])
  assert.ok(!offered(save({ stories: { s6: go, s7: go, s8: { ...go, ch: 1 } } }), [...many, pair]).some(c => c.id === 'half'))
})

test('a chapter can wait for somebody else’s story', () => {
  const rock = { chapters: [{ title: 'A', steps: [{ with: 'baker', say: ['A.'] }] }, { title: 'B', after: ['loaf', 2], wait: 'The loaf first.', steps: [{ with: 'baker', todo: 'Go.', say: ['B.'] }] }] }
  const card = { id: 'rock', who: 'baker', title: 'Rock', from: {} }, e = { ch: 1, step: 0, got: [], day: 1, asked: -1, set: {} }
  const s = save({ day: 5, stories: { rock: e, loaf: { ...e } } }), one = [card], here = { ...defs, rock }
  assert.equal(talkFor(s, one, here, 'baker', ctx()), null)
  assert.deepEqual([jot(s, card, rock, ctx()).kind, jot(s, card, rock, ctx()).text, jot(s, card, rock, ctx()).other], ['other', 'The loaf first.', 'loaf'])
  s.stories.loaf.ch = 2
  assert.equal(talkFor(s, one, here, 'baker', ctx()).step.say[0], 'B.')
})

test('somebody still on the way to where they do it is not asked yet', () => {
  const run = { chapters: [{ title: 'Run', steps: [{ with: 'baker', when: { at: 'pier', place: 'on the pier' }, todo: 'Race.', say: ['Go!'] }] }] }, one = [{ id: 'run', who: 'baker', title: 'Run', from: {} }]
  const sees = at => talkFor(save(), one, { run }, 'baker', ctx({ at }))
  assert.equal(sees(() => false), null); assert.equal(sees(undefined), null)
  assert.equal(sees(p => p === 'pier').step.say[0], 'Go!')
})

test('one chapter a day, the next from the following morning', () => {
  const s = save()
  assert.deepEqual(finish(s, 'loaf', loaf, 0), { chapter: true, over: false })
  assert.equal(s.stories.loaf.ch, 1)
  assert.equal(ask(s, 'grandma', { period: 'evening' }), null, 'not on the same day')
  s.day = 2
  assert.equal(ask(s, 'grandma', { period: 'day' }), null, 'she only tells it in the evening')
  assert.equal(ask(s, 'grandma', { period: 'evening' }).step.say[0], 'Oh.')
})

test('"not today" waits until tomorrow and loses nothing', () => {
  const s = save()
  postpone(s, 'loaf')
  assert.equal(ask(s, 'baker'), null)
  assert.equal(s.stories.loaf.ch, 0)
  s.day = 2
  assert.equal(ask(s, 'baker').step.say[0], 'Hm.')
})

test('things she brings: no note without them, starred ones never count, and they are taken only at the end', () => {
  const s = save({ day: 5, stories: { loaf: { ch: 2, step: 0, got: [], day: 3, asked: -1, set: {} } } }), step = loaf.chapters[2].steps[0]
  s.inv.jam = 1
  assert.deepEqual(lacks(s, step), [['jam', 1]])
  assert.equal(ask(s, 'baker'), null)
  s.inv.jam = 2
  assert.equal(ask(s, 'baker').step, step)
  s.satchel.favourites.push('jam')
  assert.equal(ask(s, 'baker'), null, 'she starred the jam')
  s.satchel.favourites.pop()
  assert.equal(s.inv.jam, 2, 'asking takes nothing')
  s.inv.jam = 1
  assert.equal(finish(s, 'loaf', loaf, 0), null, 'she ate one while they were talking')
  assert.deepEqual([s.inv.jam, s.stories.loaf.step], [1, 0])
  s.inv.jam = 3
  assert.deepEqual(finish(s, 'loaf', loaf, 0, { mark: 'star' }), { chapter: false, over: false })
  assert.deepEqual([s.inv.jam, s.stories.loaf.step, s.stories.loaf.set.mark], [1, 1, 'star'])
})

test('several in any order: each once, and the chapter ends with the last', () => {
  const s = save({ day: 5, stories: { loaf: { ch: 2, step: 1, got: [], day: 3, asked: -1, set: {} } } })
  assert.equal(openSteps(loaf, s.stories.loaf).length, 3)
  assert.equal(ask(s, 'postman').n, 1)
  finish(s, 'loaf', loaf, 1)
  assert.equal(ask(s, 'postman'), null, 'not twice')
  s.day = 6 // a night in the middle changes nothing
  assert.equal(ask(s, 'old lady').n, 0)
  finish(s, 'loaf', loaf, 0)
  assert.equal(finish(s, 'loaf', loaf, 2), null, 'no wood for the peg')
  s.inv.wood = 1
  assert.deepEqual(finish(s, 'loaf', loaf, 2), { chapter: true, over: false })
  assert.deepEqual([s.stories.loaf.ch, s.stories.loaf.step, s.stories.loaf.got, s.inv.wood], [3, 0, [], undefined])
})

test('the last chapter waits for the hearts and for the two of them, and then the story is over', () => {
  const s = save({ day: 9, stories: { loaf: { ch: 3, step: 0, got: [], day: 7, asked: -1, set: {} } } })
  const both = { period: 'evening', near: k => k === 'grandpa' }
  assert.equal(ask(s, 'grandma', both), null, 'two hearts first')
  assert.equal(ask(s, 'grandma', { ...both, hearts: k => k === 'baker' ? 2 : 0 }).ch, 3, 'the hearts are with whose story it is')
  assert.equal(ask(s, 'grandma', { ...both, near: () => false, hearts: () => 2 }), null, 'he is not beside her')
  assert.deepEqual(finish(s, 'loaf', loaf, 0), { chapter: true, over: true })
  assert.ok(over(loaf, s.stories.loaf))
  assert.equal(finish(s, 'loaf', loaf, 0), null)
  assert.ok(!offered(s, cards).some(c => c.id === 'loaf'))
})

test('the journal says what to do, what is missing, and when to wait', () => {
  const s = save(), read = c => jot(s, cards[0], loaf, ctx(c))
  assert.deepEqual(read(), { kind: 'do', text: 'Talk to Kiko.', needs: [] })
  finish(s, 'loaf', loaf, 0)
  assert.equal(read().kind, 'tomorrow')
  s.day = 4; s.stories.loaf.ch = 2
  assert.deepEqual(read(), { kind: 'do', text: 'Bring two jars.', needs: [['jam', 0, 2]] })
  s.stories.loaf.ch = 3
  assert.equal(read().kind, 'hearts')
  assert.equal(read({ hearts: () => 2 }).text, 'Find them together.')
})

test('a story file that has become shorter never leaves her stuck', () => {
  const e = { ch: 2, step: 7, got: [], day: 3, asked: -1, set: {} }
  assert.equal(openSteps(loaf, e).length, 3, 'the last step there is')
  assert.ok(over({ chapters: loaf.chapters.slice(0, 1) }, e))
})

test('saves: version 13 starts everybody with no stories, and keeps only what makes sense', () => {
  assert.equal(SAVE_VERSION, 13)
  assert.deepEqual(migrate({ v: 12, day: 6, friends: { day: 6, list: { baker: { hearts: 3 } } } }).stories, {})
  const s = migrate({ v: 13, stories: { a: { ch: 1, step: 1, got: [0], day: 4, asked: -1, set: { mark: 'star' } }, b: 7, c: { ch: 'x', got: 'no' } } })
  assert.deepEqual(s.stories, { a: { ch: 1, step: 1, got: [0], day: 4, asked: -1, set: { mark: 'star' } }, c: { ch: 0, step: 0, got: [], day: -1, asked: -1, set: {} } })
})

test('an hour, a night in between, and one thing out of several', () => {
  const def = { chapters: [{ title: 'A', steps: [{ with: 'x', when: { hours: [5, 12.5] } }, { with: 'x', tomorrow: true, needs: { acorn: 1 }, oneOf: ['lavender', 'moonleaf'], replies: [{ act: 'a', give: 'lavender' }, { act: 'b', give: 'moonleaf' }] }] }] }
  const one = [{ id: 'a', who: 'x', title: 'A', from: {} }], at = (s, hour) => talkFor(s, one, { a: def }, 'x', ctx({ hour })), s = save()
  assert.equal(at(s, 13), null, 'she is home for lunch')
  assert.ok(at(s, 9))
  assert.deepEqual(finish(s, 'a', def, 0), { chapter: false, over: false })
  s.inv = { acorn: 1 }
  assert.equal(at(s, 9), null); assert.equal(jot(s, one[0], def, ctx()).kind, 'tomorrow')
  s.day++
  assert.equal(at(s, 9), null, 'no flower')
  assert.deepEqual(jot(s, one[0], def, ctx()).needs, [['acorn', 1, 1], ['lavender', 0, 1]])
  s.inv.moonleaf = 2
  assert.ok(at(s, 9)); assert.deepEqual(replies(s, def.chapters[0].steps[1]).map(r => r.give), ['moonleaf'])
  assert.equal(finish(s, 'a', def, 0, {}, 'lavender'), null, 'she has none')
  assert.deepEqual(finish(s, 'a', def, 0, { stripe: 'moonleaf' }, 'moonleaf'), { chapter: true, over: true })
  assert.deepEqual(s.inv, { moonleaf: 1 })
})

test('a story she has not begun is told apart from one she is in the middle of', () => {
  const s = save(), key = cards[0].who
  assert.equal(ask(s, key).fresh, true)
  postpone(s, cards[0].id); s.day++
  assert.equal(ask(s, key).fresh, true, 'after "Not today" it is still new')
  const story = [{ id: 'a', who: 'x', title: 'A', from: {} }], two = { chapters: [{ title: '1', steps: [{ with: 'x' }, { with: 'x' }] }, { title: '2', steps: [{ with: 'x' }] }] }
  const t = save(), next = () => talkFor(t, story, { a: two }, 'x', ctx())
  assert.equal(next().fresh, true)
  finish(t, 'a', two, 0); assert.equal(next().fresh, false, 'halfway through a chapter')
  finish(t, 'a', two, 0); t.day++; assert.equal(next().fresh, false, 'a later chapter is not a new story')
})

test('the shelf fills in the order she finished them, and only with finished ones', () => {
  const s = save(), one = (done, ch = 1) => ({ ch, step: 0, got: [], day: 9, asked: -1, set: {}, ...done && { done } })
  s.stories = { a: one(9), b: one(7), c: one() }
  assert.deepEqual(kept(s, ['a', 'c', 'b', 'd'].map(id => ({ id }))).map(x => x.id), ['b', 'a'])
})

// ---- the square and forest stories: two of four, at a place, at home, calls and calendars ----
const tea = { chapters: [
  { title: 'Cups', steps: [{ enough: 2, todo: 'Pour for two guests.', any: ['scholar', 'grandpa', 'grandma'].map(w => ({ with: w, by: 'pour', stays: true, when: { stage: 'drinkTea', on: 'tea ' + w }, say: [w] })) }, { with: 'baker', todo: 'Back.', say: ['So?'] }] },
  { title: 'Door', steps: [{ deed: 'jar', when: { period: 'night', home: ['ume', 'natsu'] }, todo: 'Carry it.' }, { with: 'ume', by: 'knock', when: { home: ['ume'] }, todo: 'Knock.', say: ['Well!'] }] },
] }
const teaCard = [{ id: 'tea', who: 'baker', title: 'Tea', from: {} }], at = (over = {}) => save({ stories: { tea: { ch: 0, step: 0, got: [], day: 0, asked: -1, set: {}, ...over } } })

test('two of four is enough, and it counts them', () => {
  const s = at({ got: [1] })
  assert.deepEqual(jot(s, teaCard[0], tea, ctx()).count, [1, 2]); assert.equal(jot(s, teaCard[0], tea, ctx()).parts, undefined)
  assert.deepEqual(finish(s, 'tea', tea, 0), { chapter: false, over: false })
  assert.equal(s.stories.tea.step, 1, 'the third guest is not needed')
})
test('a talk that begins at a place is not found by talking to them', () => {
  const s = at({ got: [1] }), c = ctx({ stage: 'drinkTea' })
  assert.equal(talkFor(s, teaCard, { tea }, 'scholar', c), null)
  assert.equal(deedFor(s, teaCard, { tea }, 'pour', key => ({ ...c, stage: key === 'grandma' ? 'drinkTea' : 'sell' })).step.with, 'grandma', 'the guest who is there')
  assert.equal(deedFor(s, teaCard, { tea }, 'pour', () => ({ ...c, stage: 'sell' })), null)
  assert.deepEqual(staying(s, teaCard, { tea }, () => c), ['scholar', 'grandma'])
})
test('a deed can wait for the night, and for people to be at home', () => {
  const s = at({ ch: 1 }), c = (period, home) => () => ctx({ period, home: k => home.includes(k) })
  assert.equal(deedFor(s, teaCard, { tea }, 'jar', c('day', ['ume', 'natsu'])), null)
  assert.equal(deedFor(s, teaCard, { tea }, 'jar', c('night', ['ume'])), null)
  assert.equal(deedFor(s, teaCard, { tea }, 'jar', c('night', ['ume', 'natsu'])).step.deed, 'jar')
  s.stories.tea.step = 1
  assert.equal(deedFor(s, teaCard, { tea }, 'knock', () => ctx({ indoors: true, home: () => true })).step.with, 'ume', 'she is indoors, and it is her door')
})
