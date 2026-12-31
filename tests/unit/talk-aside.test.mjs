// She turns to a card or a gift in the middle of a talk, and comes back to the same line.
import { test, beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import { TALK } from '../../src/talk/state.js'
import { comeBack, dropAside, stepAside } from '../../src/talk/aside.js'

const kiko = () => ({ key: 'baker', ready: true, w: { talking: false } })
beforeEach(() => { TALK.open = TALK.beside = TALK.aside = null })

test('the neighbour waits while a card is open, and the talk comes back once', () => {
  const npc = kiko(), kept = { npc, lines: { pages: ['a', 'b'] }, page: 1, choice: 2 }
  TALK.beside = npc; stepAside(kept)
  assert.ok(npc.w.talking)
  assert.equal(comeBack(true), null)
  assert.ok(npc.w.talking && TALK.aside, 'still waiting behind the card')
  assert.equal(comeBack(false), kept)
  assert.equal(comeBack(false), null)
})
test('a thank-you is heard first', () => {
  const npc = kiko(); TALK.beside = npc; stepAside({ npc, page: 0 }); TALK.open = npc
  assert.equal(comeBack(false), null)
  TALK.open = null
  assert.equal(comeBack(false).npc, npc)
})
test('somebody who has left, or was unloaded, is let go', () => {
  for (const gone of [n => { TALK.beside = null }, n => { n.ready = false }]) {
    const npc = kiko(); TALK.beside = npc; stepAside({ npc, page: 0 }); gone(npc)
    assert.equal(comeBack(false), null)
    assert.equal(npc.w.talking, false); assert.equal(TALK.aside, null)
  }
})
test('ending the talk for good drops it', () => {
  const npc = kiko(); TALK.beside = npc; stepAside({ npc, page: 0 }); dropAside(); dropAside()
  assert.equal(npc.w.talking, false); assert.equal(comeBack(false), null)
})
