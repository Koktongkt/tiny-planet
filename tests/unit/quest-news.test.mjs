// The quest card that opens by itself: what it says, in which order, and for how long.
import test from 'node:test'
import assert from 'node:assert/strict'
import { SECONDS, band, chime, done, forget, news, shown, tell } from '../../src/ui/glass/questNews.js'

const one = (id, kind, more) => ({ id, kind, title: id, who: 'baker', ...more })
test('one at a time, in the order they happened, each for its own while', () => {
  forget(); tell(one('a', 'start')); tell(one('b', 'start'))
  const a = news(); assert.equal(a.id, 'a'); assert.equal(shown(a, SECONDS.start - 1), false); assert.equal(news(), a)
  assert.equal(shown(a, 1), true); assert.equal(news().id, 'b'); done(news()); assert.equal(news(), null)
})
test('a part that is done before she has seen the story begin is told once, with everything she was given', () => {
  forget(); tell(one('a', 'start', { gifts: [['coin', 1]] })); tell(one('b', 'start')); tell(one('a', 'part', { part: 1, parts: 4, gifts: [['shell', 2]] }))
  assert.equal(news().id, 'b'); done(news())
  assert.deepEqual([news().kind, news().gifts], ['part', [['coin', 1], ['shell', 2]]]); done(news()); assert.equal(news(), null)
  // one that is on the screen already is not pulled away
  tell(one('a', 'start')); news().heard = true; tell(one('a', 'part')); assert.equal(news().kind, 'start'); done(news()); assert.equal(news().kind, 'part')
})
test('what the band says, and which chime goes with it', () => {
  assert.equal(band(one('a', 'start')), 'New story'); assert.equal(band(one('a', 'part', { part: 2, parts: 5 })), 'Part 2 of 5 done'); assert.equal(band(one('a', 'end')), 'Story finished')
  assert.equal(band(one('e', 'start', { favour: true })), 'New favour'); assert.equal(band(one('e', 'end', { favour: true })), 'Favour done')
  assert.deepEqual([one('a', 'start'), one('a', 'part'), one('a', 'end'), one('e', 'end', { favour: true })].map(chime), ['story_start', 'story_part', 'story_end', 'story_part'])
})
