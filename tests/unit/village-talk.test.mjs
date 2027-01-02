import test from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { answer, asks, fits, line, openChat, pickChat, PER_DAY, remember } from '../../src/talk/chats/pick.js'
import { files } from '../../src/talk/chats/index.js'
import { schedule, shown } from '../../src/talk/typing.js'
import { PROFILES } from '../../src/talk/profiles.js'
import { moments } from '../../src/npc/moments.js'
import { emotions } from '../../src/audio/villagerVoices.js'
import { delivery } from '../../src/audio/conversation.js'

const now = { day: 10, period: 'day', weather: 'clear', stage: 'sell', hearts: 0 }
const list = x => Array.isArray(x) ? x : [x]
import { cards, files as stored } from '../../src/stories/index.js'
const all = await Promise.all(Object.entries(files).map(async ([key, load]) => [key, (await load()).default]))

test('a chat only starts when what it says is true', () => {
  assert.ok(fits({ id: 'a', stage: ['sell', 'knead'], weather: 'clear' }, now, {}))
  assert.ok(!fits({ id: 'a', stage: 'knead' }, now, {}))
  assert.ok(!fits({ id: 'a', weather: 'rain' }, now, {}))
  assert.ok(!fits({ id: 'a', hearts: 2 }, now, {}))
  assert.ok(fits({ id: 'a', hearts: 2 }, { ...now, hearts: 2.5 }, {}))
  assert.ok(!fits({ id: 'a' }, now, { a: [10, 0] }), 'not twice on one day')
})

test('a story takes some talk away and brings some', () => {
  const ctx = ch => ({ ...now, stories: ch === undefined ? {} : { taste: { ch } } })
  const old = { id: 'a', until: 'taste' }, late = { id: 'b', until: ['taste', 3] }, brought = { id: 'c', since: ['taste', 4] }
  assert.deepEqual([undefined, 0, 3, 4].map(ch => [old, late, brought].filter(c => fits(c, ctx(ch), {})).map(c => c.id).join('')), ['ab', 'b', '', 'c'])
})

test('a callback follows the reply she gave, on a later day, once', () => {
  const back = { id: 'b', after: ['a', 1] }
  assert.ok(!fits(back, now, {}))
  assert.ok(!fits(back, now, { a: [10, 1] }), 'not on the same day')
  assert.ok(!fits(back, now, { a: [8, 0] }), 'she said something else')
  assert.ok(fits(back, now, { a: [8, 1] }))
  assert.ok(!fits(back, now, { a: [8, 1], b: [9, 0] }))
  assert.equal(pickChat('x', [{ id: 'a' }, { id: 'n', stage: 'sell' }, back], now, { a: [8, 1] }).id, 'b')
})

test('nothing comes back within a week while something else fits', () => {
  const chats = Array.from({ length: 16 }, (_, i) => ({ id: 'c' + i })), memory = {}
  for (let day = 0; day < 30; day++) for (let n = 0; n < PER_DAY; n++) {
    const chat = pickChat('x', chats, { ...now, day }, memory), last = memory[chat.id]
    if (last) assert.ok(day - last[0] >= 7, `${chat.id} after ${day - last[0]} days`)
    memory[chat.id] = [day, 0]
  }
  assert.equal(pickChat('x', chats, { ...now, day: 29 }, memory), null, 'two talks a day, then a passing remark')
})

test('the same day deals the same talk, another day another', () => {
  const chats = Array.from({ length: 12 }, (_, i) => ({ id: 'c' + i }))
  assert.equal(pickChat('x', chats, now, {}), pickChat('x', chats, now, {}))
  assert.ok(new Set(Array.from({ length: 12 }, (_, day) => pickChat('x', chats, { ...now, day }, {}).id)).size > 5)
})

test('a reply adds what they say back, may ask once more, and is remembered', () => {
  const chat = { id: 'a', say: ['laugh: One.', 'Two?'], replies: [{ you: 'Yes', back: 'happy: Good.', replies: [{ you: 'Why?', back: 'Because.' }] }, { you: 'No', back: ['Oh.', 'Well.'] }] }
  let L = openChat({ name: 'N', role: 'r' }, chat)
  assert.deepEqual([L.pages, L.emotions], [['One.', 'Two?'], ['laugh', undefined]])
  L = answer(L, 0)
  assert.deepEqual([L.pages.at(-1), L.emotions.at(-1), L.replies.length], ['Good.', 'happy', 1])
  L = answer(L, 0)
  assert.equal(L.replies, null)
  assert.deepEqual(remember({}, L, 4), { a: [4, 0] })
  assert.deepEqual(remember({}, answer(openChat({}, chat), 1), 4), { a: [4, 1] })
  assert.equal(answer(L, 0), null)
})

test('they carry on after her answer, and some talks never ask', () => {
  const long = { id: 'a', say: ['One.', 'Two?'], replies: [{ you: 'Yes', back: 'Good.' }, { you: 'No', back: 'Oh.', replies: [{ you: 'Well', back: 'Quite.' }, { act: 'Shrug', back: 'Ha.' }] }], next: { say: ['And then.', 'And you?'], replies: [{ you: 'Me too', back: 'There.' }], next: { say: 'Bye now.' } } }
  let L = answer(openChat({}, long), 0)
  assert.deepEqual(L.pages, ['One.', 'Two?', 'Good.', 'And then.', 'And you?'])
  assert.equal(L.yours[2].you, 'Yes', 'her words stand over the page that answers them')
  L = answer(L, 0)
  assert.deepEqual([L.pages.slice(5), L.replies, L.chose], [['There.', 'Bye now.'], null, 0])
  L = answer(openChat({}, long), 1); assert.deepEqual([L.pages.at(-1), L.replies.length], ['Oh.', 2])
  L = answer(L, 1); assert.deepEqual([L.pages.slice(3), L.replies.length, L.chose], [['Ha.', 'And then.', 'And you?'], 1, 1])
  const quiet = openChat({}, { id: 'q', say: ['So.', 'And so.'], next: { say: 'The end.' } })
  assert.deepEqual([quiet.pages, quiet.replies], [['So.', 'And so.', 'The end.'], null])
  assert.deepEqual([asks({ say: 'x' }), asks(long)], [0, 3])
})

// KT: being asked should stay a small surprise, so she never gets used to it
test('most talks only want listening to, and nobody asks her two days running', () => {
  for (const [key, chats] of all) {
    const seen = {}, asked = []
    let talks = 0
    for (let day = 0; day < 40; day++) for (let n = 0; n < PER_DAY; n++) {
      const chat = pickChat(key, chats, { ...now, stage: 'none', hearts: 5, period: n ? 'evening' : 'day', day }, seen)
      if (!chat) continue
      seen[chat.id] = [day, 0]; talks++
      if (asks(chat)) asked.push(day)
    }
    assert.ok(asked.length / talks <= 1 / 3, `${key} asks in ${asked.length} of ${talks}`)
    assert.ok(asked.length >= 3, `${key} does ask now and then: ${asked.length}`)
    assert.ok(asked.slice(0, 3).every((d, i) => !i || d - asked[i - 1] > 2), `${key} asks on ${asked}`)
  }
})

test('a quiet cue is an ordinary take, said softly', () => {
  assert.deepEqual(line('soft: Hush.'), { text: 'Hush.', feel: 'soft' })
  assert.deepEqual(delivery({ pages: ['Hush.'], emotions: ['soft'] }, 0), { feeling: 'chat', level: .86 })
})

test('a line types itself out quickly, with a breath at the stops', () => {
  const times = schedule('Hm. Well, yes.')
  assert.equal(shown(times, 0), 1)
  assert.equal(shown(times, 10), 14)
  assert.equal(shown(times, .1, 3), Math.max(3, shown(times, .1)))
  assert.ok(times[3] - times[2] > 3 * (times[1] - times[0]), 'a pause after the full stop')
  for (const [, chats] of all) for (const c of chats) for (const t of list(c.say)) { const at = schedule(line(t).text); assert.ok(at.at(-1) <= 2.4, t) }
  assert.ok(schedule('Did I ever tell you about me and the bear?').at(-1) < 1)
})

test('what is in their hands comes first, and talk of their usual work waits', () => {
  const chats = [{ id: 'a' }, { id: 'work', stage: 'sell' }, { id: 'pan', doing: 'tray' }], busy = { ...now, doing: 'tray' }
  assert.equal(pickChat('x', chats, busy, {}).id, 'pan')
  assert.ok(!fits(chats[1], busy, {}))
  assert.ok(!fits(chats[2], now, {}), 'not once it is over')
})

test('there is something to say about every moment', () => {
  for (const [key, chats] of all) {
    const m = moments[key] || {}, poses = [...m.usual || [], ...m.slip || [], ...m.carry || [], ...m.rare ? [m.rare] : []].map(r => r[0])
    // a second line for a moment is the one that a story puts in place of the first
    const said = chats.filter(c => c.doing), again = said.filter((c, i) => said.findIndex(o => o.doing === c.doing) < i)
    for (const c of again) assert.deepEqual(c.since, said.find(o => o.doing === c.doing).until, `${key}: ${c.id}`)
    assert.deepEqual(said.filter(c => !again.includes(c)).flatMap(c => c.doing).sort(), poses.sort(), key)
  }
})

test('talk about their work belongs to a stop that they really make', () => {
  const read = path => readFileSync(new URL('../../' + path, import.meta.url), 'utf8')
  const records = readdirSync(new URL('../village/record/', import.meta.url)).map(f => JSON.parse(read('tests/village/record/' + f)))
  // the shop and the bee farm keep their own clocks, and name their stops themselves
  const own = { masaru: read('src/npc/masaruCompany.js'), mitsuki: read('src/beefarm/Residents.jsx'), koharu: read('src/beefarm/Residents.jsx') }
  for (const [key, chats] of all) {
    const days = own[key] || JSON.stringify(records.find(r => r.villager === key))
    for (const c of chats) for (const s of list(c.stage || [])) assert.match(days, new RegExp(`\\b${s}\\b`), `${key}: ${c.id} waits for ${s}`)
    for (const s of Object.keys(PROFILES[key].lines)) if (!['any', 'morning', 'evening', 'night', 'walk'].includes(s)) assert.match(days, new RegExp(`\\b${s}\\b`), `${key} has a remark for ${s}`)
  }
})

test('every file is listed and belongs to a villager', () => {
  const found = readdirSync(new URL('../../src/talk/chats/', import.meta.url)).filter(f => !['index.js', 'pick.js'].includes(f))
  assert.equal(found.length, all.length)
  for (const [key] of all) assert.ok(PROFILES[key], key)
})

const stories = await Promise.all(cards.map(async c => ({ id: c.id, chapters: (await stored[c.id]()).default.chapters.length })))
const CUE_LEFT = /^\w+: /
const PERIODS = ['morning', 'day', 'evening', 'night'], SKIES = ['clear', 'breezy', 'cloudy', 'drizzle', 'rain']
for (const [key, chats] of all) test(`${PROFILES[key].name}: every chat is whole and can be reached`, () => {
  const ids = new Set(chats.map(c => c.id)), lines = []
  assert.equal(ids.size, chats.length, 'ids are used once')
  const said = x => { for (const t of list(x)) { const l = line(t); lines.push(l.text); assert.ok(l.text && !CUE_LEFT.test(l.text), t); assert.ok(l.text.length <= 130, `fits the box: ${t}`); if (l.feel) assert.ok(l.feel === 'soft' || emotions.includes(l.feel)) } }
  const replies = (rs, depth) => { if (!rs) return; assert.ok(rs.length >= 2 && rs.length <= 3 && depth < 2); for (const r of rs) { const label = r.you || r.act; assert.ok(label && !(r.you && r.act) && label.length <= 34, label); assert.ok(r.back, `${label} leads somewhere`); said(r.back); replies(r.replies, depth + 1) } }
  for (const c of chats) {
    for (let part = c, turn = 0; part; part = part.next, turn++) { said(part.say); replies(part.replies, 0); assert.ok(turn < 4) }
    assert.ok(c.replies || list(c.say).length >= 2, `${c.id} is more than a remark`)
    for (const p of list(c.period || [])) assert.ok(PERIODS.includes(p), p)
    for (const p of list(c.weather || [])) assert.ok(SKIES.includes(p), p)
    for (const point of [c.until, c.since]) if (point) { const [id, chapters = 0] = list(point), story = stories.find(s => s.id === id); assert.ok(story, `${c.id}: ${id}`); assert.ok(chapters <= story.chapters, `${c.id}: ${id} has ${story.chapters} chapters`) }
    if (c.after) { const [id, reply] = list(c.after), first = chats.find(x => x.id === id); assert.ok(first, `${c.id} follows ${id}`); if (reply !== undefined) assert.ok(first.replies[reply]) }
  }
  assert.equal(new Set(lines).size, lines.length, 'no line is said in two chats')
  // enough that fit any time, so a player who always comes at the same hour still hears something new
  assert.ok(chats.filter(c => !c.after && !c.hearts && !c.stage && !c.doing && !c.weather && !c.recent).length >= 4)
  assert.ok(chats.length >= 12)
  // one answer in a sitting at most, and more often than not there is nothing to answer
  for (const c of chats) assert.ok(asks(c) <= 1, `${c.id} asks ${asks(c)} times`)
  const quiet = chats.filter(c => !asks(c)).length / chats.length
  assert.ok(quiet >= .55, `${Math.round(quiet * 100)}% only want listening to`)
})
