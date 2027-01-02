// Every story file: whole, true to its people and things, and it can be played to the end. Guide: docs/characters/village-stories.md
import test from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync } from 'node:fs'
import { cards, files } from '../../src/stories/index.js'
import { finish, jot, openSteps, over, ready, replies, entryOf } from '../../src/stories/rules.js'
import { answerStory, openStory, NOT_TODAY } from '../../src/stories/talk.js'
import { line } from '../../src/talk/chats/pick.js'
import { files as people } from '../../src/talk/chats/index.js'
import { PROFILES } from '../../src/talk/profiles.js'
import { ITEMS } from '../../src/game/items.js'
import '../../src/game/itemsB.js'
import '../../src/game/itemsC.js'
import '../../src/game/itemsHoney.js'
import { plan } from '../../src/collections/fieldPlus.js'
import { turns } from '../../src/stories/things/calendar.js'
import { emotions } from '../../src/audio/villagerVoices.js'
import { fresh } from '../../src/save/schema.js'
import { outfits } from '../../src/home/personal.js'
import { output, projects } from '../../src/making/projects.js'
import { meals } from '../../src/kitchen/meals.js'
import finds from '../../src/ui/bag/fieldIds.json' with { type: 'json' }
import { slot } from '../../src/ui/bag/artIndex.js'
import { things, SHAPE } from '../../src/stories/things/keepsakes.js'

const list = x => x == null ? [] : Array.isArray(x) ? x : [x]
const defs = Object.fromEntries(await Promise.all(Object.entries(files).map(async ([id, load]) => [id, (await load()).default])))
const grown = new Set(Object.values(plan).flatMap(x => x.split(' '))) // named once the field finds load (collections/fieldPass.js)
const steps = def => def.chapters.flatMap(c => c.steps.flatMap(s => s.any || [s]))

test('every file is listed once, and begins after one that exists', () => {
  assert.deepEqual(cards.map(c => c.id).sort(), Object.keys(files).sort())
  assert.equal(new Set(cards.map(c => c.id)).size, cards.length)
  const found = readdirSync(new URL('../../src/stories/', import.meta.url)).filter(f => !['index.js', 'rules.js', 'tidy.js', 'talk.js', 'guide.js', 'live.js'].includes(f) && f.endsWith('.js'))
  assert.equal(found.length, cards.length)
  for (const { from, who, title } of cards) { assert.ok(PROFILES[who] && title); if (from.after) assert.ok(defs[from.after[0]].chapters.length >= from.after[1]) }
})

for (const card of cards) test(`${card.title}: every chapter is whole`, () => {
  const def = defs[card.id], lines = [], tried = new Set() // one tin of flies for three evenings is said once
  const said = x => { for (const t of list(x)) {
    const l = line(t); lines.push(l.text)
    assert.ok(l.text.length <= 130 && !/^@|^\w+: /.test(l.text) && !/[—"']/.test(l.text), t)
    if (l.feel) assert.ok(l.feel === 'soft' || emotions.includes(l.feel), t)
    if (l.who && l.who !== '*') assert.ok(PROFILES[l.who], t)
  } }
  assert.equal(def.chapters.at(-1).hearts, 2)
  if (def.keep.wear) assert.ok(['head', 'bag'].includes(def.keep.wear[0]) && def.keep.wear[1])
  if (def.keep.gives) assert.ok(outfits[def.keep.gives.key.replace('prize:', '')]?.prize && def.keep.gives.text)
  for (const c of def.chapters) if (c.after) assert.ok(defs[c.after[0]].chapters.length >= c.after[1] && c.wait?.length <= 42 && /\.$/.test(c.wait), c.title)
  for (const c of def.chapters) { assert.ok(c.title && c.steps.length); for (const s of c.steps) assert.ok(/[.?]$/.test(s.todo), s.todo || c.title) }
  for (const s of steps(def)) {
    assert.ok(s.todo?.length <= 42 && !(s.hint?.length > 40), `short enough for the guide: ${s.todo}`)
    if (s.needs) assert.ok(s.hint || s.from, `where to find what she needs: ${s.todo}`)
    if (s.when?.stage) assert.ok(s.when.place, s.todo)
    for (const id of [...Object.keys(s.needs || {}), ...list(s.oneOf)]) assert.ok(ITEMS[id] || grown.has(id), id)
    if (s.when?.on) assert.ok(turns[s.when.on] && s.when.place, s.when.on)
    for (const k of list(s.when?.home)) assert.ok(PROFILES[k], k)
    if (s.starts) assert.ok(['race', 'lids', 'away', 'cart', 'album'].includes(s.starts), s.starts)
    for (const a of list(s.asks)) { assert.ok(a.lead && a.replies.length >= 2); said(a.lead); for (const r of a.replies) assert.ok(r.act && r.set && r.act.length <= 45 && !/[—"']/.test(r.act), r.act) }
    if (s.deed) { said(s.tell); said(s.walk); for (const r of list(s.replies)) assert.ok(r.act && r.set) ; continue }
    assert.ok(people[s.with], s.with)
    for (let part = s; part; part = part.next) {
      assert.ok(list(part.say).length); said(part.say)
      for (const r of list(part.replies)) { const label = r.you || r.act; assert.ok(label.length <= 35 && !/[—"']/.test(label), label); assert.ok(r.back); if (r.once) { if (tried.has(r)) continue; tried.add(r) } said(r.back); if (r.give) assert.ok(s.oneOf.includes(r.give)) }
    }
  }
  assert.equal(new Set(lines).size, lines.length, 'no line twice')
  const first = def.chapters[0].steps[0]
  assert.equal(first.with, card.who)
  // she can put it off, unless the first question is one that only she can answer
  assert.ok(first.replies.every(r => r.set) || first.replies.at(-1).you === NOT_TODAY && first.replies.at(-1).later)
})

// She plays them all, each on the first day it lets her, and picks a different answer each time round.
for (const pick of [0, 1, 2]) test(`all of them can be played to the end (${pick})`, () => {
  const s = { ...fresh(), day: 0 }, ctx = { stage: '', weather: 'clear', hearts: () => 2, near: () => true, on: name => ({ days: 0, period: turns[name][0] }) }
  s.inv = { jam: 9, wool: 9, wood: 9, berries: 9, acorn: 9, sunpetal: 1, lavender: 1, moonleaf: 1, herbs: 1, ginger: 1, salt: 1, glowmoss: 3, apricot: 1, stone: 3, driftwood: 1, wax: 1 }
  while (s.day < 50 && cards.some(c => s.stories[c.id]?.done == null)) {
    for (const period of ['morning', 'day', 'evening', 'night']) for (let n = 0; n < 60; n++) {
      const r = ready(s, cards, defs, { ...ctx, period })[0]; if (!r) break
      if (r.step.deed) { const c = replies(s, r.step)?.[pick % 3]; assert.ok(finish(s, r.id, r.def, r.n, c?.set)); continue }
      let L = openStory(PROFILES[r.step.with], r, s)
      for (let turn = 0; L.replies; turn++) { assert.ok(turn < 6); const choices = L.replies.map((x, i) => x.later ? -1 : i).filter(i => i >= 0); L = answerStory(L, choices[pick % choices.length]) }
      assert.ok(L.pages.length === L.emotions.length)
      assert.ok(finish(s, r.id, r.def, r.n, L.story.set, L.story.given), r.id)
    }
    s.day++
  }
  for (const c of cards) assert.ok(over(defs[c.id], entryOf(s, c.id)), `${c.id} is over`)
  assert.ok(s.day <= 37, `it took ${s.day} days`)
  assert.deepEqual(cards.map(c => jot(s, c, defs[c.id], ctx).kind), cards.map(() => 'over'))
  assert.equal(s.inv.jam, 7); assert.equal(s.inv.wool, 6); assert.equal(s.inv.wood, 8)
  for (const id of ['salt', 'glowmoss', 'apricot', 'stone', 'driftwood', 'wax']) assert.equal(s.inv[id], undefined, id)
})

test('not today ends the talk without the rest of it', () => {
  const def = defs.blanket, step = def.chapters[0].steps[0]
  const L = answerStory(openStory(PROFILES.grandma, { id: 'blanket', n: 0, step }, fresh()), 2)
  assert.equal(L.story.later, true); assert.equal(L.replies, null); assert.equal(L.pages.length, 3)
  assert.equal(L.pages.at(-1), 'Then I’ll guess. I’m a very good guesser.')
})

test('somebody else can say a page', () => {
  const step = defs.blanket.chapters[3].steps[0], L = openStory(PROFILES.grandma, { id: 'blanket', n: 0, step }, fresh())
  assert.deepEqual(L.who, [undefined, 'grandpa', undefined]); assert.equal(L.pages[1], 'That’s never my size.')
  assert.equal(openSteps(defs.blanket, entryOf(fresh(), 'blanket')).length, 1)
})

test('every story leaves its own thing on the shelf, with a line everybody has heard by then', () => {
  const shelf = cards.filter(c => c.thing); assert.deepEqual(cards.filter(c => !c.thing).map(c => c.id), ['last']) // her letter goes on the wall
  assert.equal(new Set(shelf.map(c => c.thing)).size, shelf.length); assert.equal(shelf.length, SHAPE.places)
  for (const card of cards) {
    const { keep, chapters } = defs[card.id], { feel, text } = line(keep.say)
    if (card.thing) assert.equal(typeof things[card.thing], 'function', card.thing)
    assert.ok(keep.what.length <= 30 && keep.end.length <= 100 && /[.]$/.test(keep.end), keep.what)
    assert.ok(feel === 'soft' || emotions.includes(feel), keep.say)
    const said = s => s ? [...list(s.say), ...said(s.next)] : [], heard = chapters.at(-1).steps.flatMap(said)
    assert.ok(heard.some(t => t.includes(text)), `${card.id}: ${text}`)
  }
})

test('every part she has done something for brings a thank-you from a neighbour’s own hands', () => {
  const known = id => ITEMS[id] || finds.includes(id) || projects.some(p => output(p.id) === id) || meals.some(m => m.makes === id)
  let n = 0
  for (const card of cards) { const { chapters } = defs[card.id]
    chapters.forEach((c, i) => {
      // saying yes earns nothing yet, and the last part leaves the keepsake
      if (!i && c.steps.length === 1 || i === chapters.length - 1) return assert.equal(c.thanks, undefined, `${card.id}: ${c.title}`)
      const [who, id, count] = c.thanks || []; n++
      assert.ok(PROFILES[who] && known(id) && slot(id) && count >= 1 && count <= 4, `${card.id}: ${c.title}`)
      assert.ok(who === card.who || c.steps.flatMap(s => s.any || [s]).some(s => s.with === who), `${who} has a part in ${c.title}`)
      // never the very thing the same story is about to ask for
      for (const s of chapters.slice(i + 1).flatMap(x => x.steps.flatMap(y => y.any || [y]))) assert.ok(!s.needs?.[id] && !s.oneOf?.includes(id), `${card.id} asks for ${id} later`)
    }) }
  assert.ok(n >= 60, String(n))
})
