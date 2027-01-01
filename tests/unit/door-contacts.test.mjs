import test from 'node:test'
import assert from 'node:assert/strict'
import { ACT } from '../../src/act.js'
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
