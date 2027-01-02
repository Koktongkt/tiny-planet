import { test } from 'node:test'
import assert from 'node:assert/strict'

// Use the real day and pickup hooks. Only browser settings and the clock are stubbed.
globalThis.location = { search: '?nosave' }
globalThis.window = { __home: { inside: false } }
globalThis.document = { documentElement: { style: { setProperty() {} } } }
const { G, add, count, setPanel, toast, setNear, actionHint, bagCue } = await import('../../src/game/store.js')
const { newFind, openFind } = await import('../../src/ui/bag/records.js')
const { recentActivity } = await import('../../src/talk/state.js')

test('quiet mornings, targeted hints and bonus items share no message queue', async t => {
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval'] })
  const { SB } = await import('../../src/systems/live.js')
  const tick = ms => t.mock.timers.tick(ms)
  const day = G.s.day
  SB.nextDay()
  assert.equal(G.s.day, day + 1)
  assert.ok(G.s.errands.list.length)
  for (const ms of [0, 1800, 1800, 3600]) {
    tick(ms)
    assert.equal(G.ui.notice, null)
  }
  setNear({ id: 'well-lower' })
  actionHint('Need a watering can', 'can')
  assert.equal(G.ui.hint.target, 'well-lower')
  assert.equal(G.ui.notice, null)
  setNear({ id: 'well-lower' })
  assert.equal(G.ui.hint.icon, 'can')
  setNear(null)
  setNear({ id: 'well-lower' })
  assert.equal(G.ui.hint, null)
  actionHint('Need a watering can', 'can')
  setPanel('bag')
  assert.equal(G.ui.hint, null)
  setPanel(null)

  const n = count('apple')
  add('apple')
  G.onGather('apple')
  assert.equal(count('apple'), n + 1)
  assert.equal(recentActivity().kind, 'gather')
  assert.equal(newFind(G.s, 'apple'), true)
  openFind(G.s, 'apple')
  assert.equal(G.ui.bagCue, null)
  assert.equal(G.ui.notice, null)

  SB.Bf.eat(G.s.buffs, 'jam', SB.now())
  const lucky = SB.Bf.BUFFS.lucky
  const chance = lucky.bonus
  lucky.bonus = 1
  try {
    G.onGather('apple')
    tick(299)
    assert.equal(count('apple'), n + 1)
    assert.equal(G.ui.bagCue, null)
    tick(1)
    assert.equal(count('apple'), n + 2)
    assert.equal(newFind(G.s, 'apple'), false)
    assert.equal(G.ui.bagCue.icon, 'apple')
    assert.equal(G.ui.bagCue.amount, 1)
    tick(1199)
    assert.ok(G.ui.bagCue)
    tick(1)
    assert.equal(G.ui.bagCue, null)

    G.onGather('apple')
    setPanel('journal')
    setPanel(null)
    tick(300)
    assert.equal(count('apple'), n + 3)
    assert.equal(G.ui.bagCue, null)
    G.onGather('apple')
    window.__home.alt = 'museum'
    tick(300)
    assert.equal(count('apple'), n + 4)
    assert.equal(G.ui.bagCue, null)
    window.__home.alt = null
  } finally { lucky.bonus = chance }

  bagCue('apple')
  tick(800)
  bagCue('apple')
  tick(400)
  assert.equal(G.ui.bagCue.amount, 2)
  toast('Waiting', 'clock', 1000)
  toast('To the lamp!', null, 2200, 'dock boy')
  tick(1000)
  assert.equal(G.ui.notice.face, 'dock boy')
  assert.equal(G.ui.bagCue, null)
  tick(1200)
  assert.equal(G.ui.notice, null)
})

test('world deposits show the credited amount at the bag without a toast', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const before = count('wood')
  add('wood', 1, 'pickup')
  assert.equal(G.ui.bagCue.icon, 'wood')
  assert.equal(G.ui.bagCue.amount, 1)
  t.mock.timers.tick(600)
  add('wood', 2, 'pickup')
  assert.equal(G.ui.bagCue.amount, 3)
  assert.equal(count('wood'), before + 3)
  t.mock.timers.tick(600)
  assert.equal(G.ui.bagCue.amount, 3)
  add('shell', 1, 'pickup')
  assert.equal(G.ui.bagCue.icon, 'shell')
  assert.equal(G.ui.bagCue.amount, 1)
  assert.equal(G.ui.notice, null)
  t.mock.timers.tick(1200)
  assert.equal(G.ui.bagCue, null)
  setPanel('bag')
  add('wood', 1, 'pickup')
  assert.equal(count('wood'), before + 4)
  assert.equal(G.ui.bagCue, null)
  setPanel(null)
})
