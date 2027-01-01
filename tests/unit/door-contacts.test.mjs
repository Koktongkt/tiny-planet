import test from 'node:test'
import assert from 'node:assert/strict'
import { ACT } from '../../src/act.js'
import { hookGame } from '../../src/audio/hooks.js'
import { freshTutorial, mark, trackFirstWalk } from '../../src/systems/tutorial.js'
import { SPAWN, onHouse } from '../../src/world/village.js'
import { YARD } from '../../src/home/yard.js'
import { cottageDoor, reachDoor, swingGate } from '../../src/home/doors.js'
import { visit, finishVisit } from '../../src/pets/houseVisit.js'

function listen(t) {
  const heard = []
  globalThis.window = { __tpAudio: { play(name) { heard.push(name); return true } } }
  t.after(() => { delete globalThis.window; finishVisit(visit) })
  return heard
}

test('the reach is silent until contact, then each side of the cottage cut sounds once', async t => {
  const heard = listen(t), home = { inside: false }
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const push = reachDoor().then(() => cottageDoor(home, 1))
  assert.equal(ACT.kind, 'door')
  t.mock.timers.tick(299)
  await Promise.resolve()
  assert.deepEqual(heard, [])
  t.mock.timers.tick(1)
  await push
  assert.deepEqual(heard, ['door_open'])
  home.inside = true
  assert.equal(cottageDoor(home), true)
  cottageDoor(home, 0)
  for (let i = 0; i < 60; i++) assert.equal(cottageDoor(home), false)
  cottageDoor(home, 1)
  home.inside = false
  cottageDoor(home, 0)
  assert.deepEqual(heard, ['door_open', 'door_close', 'door_open', 'door_close'])
})

test('the first cottage exit is silent between contacts and never earns a walking chime', () => {
  const home = { inside: true, fade: 0 }, tutorial = freshTutorial()
  const heard = [], walked = trackFirstWalk()
  const { tick, act } = hookGame({ play: name => heard.push(name) },
    { __home: home, __game: { G: { ui: {}, s: { tutorial } } } })
  const n = SPAWN.clone(), doorstep = onHouse(0, 0, YARD.outZ)
  const sample = () => {
    if (!tutorial.done.move && walked(n, home)) mark(tutorial, 'move')
    tick({}, {}, 0)
  }
  sample()
  act('door_open')
  Object.assign(home, { inside: false, busy: true, fade: 1 })
  n.copy(doorstep)
  sample()
  act('door_close')
  home.busy = false
  sample()
  home.fade = 0
  sample()
  sample()
  assert.deepEqual(tutorial.done, {})
  assert.deepEqual(heard, ['door_open', 'door_close'])

  // Walk the same distance under player control once the iris has reopened.
  n.copy(SPAWN)
  sample()
  sample()
  assert.deepEqual(tutorial.done, { move: true })
  assert.deepEqual(heard, ['door_open', 'door_close', 'tut'])
})

test('tutorial updates during fades and museum transfers stay silent after arrival', () => {
  const home = {}, museum = {}, tutorial = freshTutorial(), heard = []
  const { tick } = hookGame({ play: name => heard.push(name) },
    { __home: home, __museum: museum, __game: { G: { ui: {}, s: { tutorial } } } })
  tick({}, {}, 0)
  home.fade = 1
  mark(tutorial, 'look')
  tick({}, {}, .1)
  home.fade = 0
  tick({}, {}, .2)
  museum.busy = true
  mark(tutorial, 'garden')
  tick({}, {}, .3)
  museum.busy = false
  tick({}, {}, .4)
  assert.deepEqual(heard, [])
  mark(tutorial, 'talk')
  tick({}, {}, .5)
  assert.deepEqual(heard, ['tut'])
})

test('Pip and the player share a single swinging door, even if their visits overlap', t => {
  const heard = listen(t), home = { inside: true }
  cottageDoor(home)
  visit.door = true
  cottageDoor(home)
  cottageDoor(home, 1)
  finishVisit(visit)
  assert.equal(cottageDoor(home), true)
  cottageDoor(home, 0)
  cottageDoor(home, 1)
  visit.door = true
  assert.equal(cottageDoor(home, 0), true)
  finishVisit(visit)
  assert.equal(cottageDoor(home), false)
  assert.deepEqual(heard, ['door_open', 'door_close', 'door_open', 'door_close'])
})

test('garden gate uses direction and repaired hinge, leaving clearance to the animation', t => {
  const heard = listen(t), home = { gateOpen: true, gatePassable: true }
  for (const mended of [false, true]) {
    swingGate(home, mended)
    assert.equal(home.gateOpen, false)
    assert.equal(home.gatePassable, false)
    swingGate(home, mended)
    assert.equal(home.gateOpen, true)
    assert.equal(home.gatePassable, false)
  }
  assert.deepEqual(heard, ['gate_close', 'gate_open', 'gate_fixed_close', 'gate_fixed_open'])
})
