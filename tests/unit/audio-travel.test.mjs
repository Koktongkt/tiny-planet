import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { travelDetail } from '../../src/audio/travelDetail.js'
import { mooringContacts, wavePeriod } from '../../src/world/harbourSwell.js'
import { bankSeat, guestBank, pebble, skipStone, skipContacts, impacts } from '../../src/world/lakeBank.js'

function rig(ground) {
  const hits = []
  const node = { connect(to) { this.to = to }, disconnect() { this.off = true } }
  const ctx = {
    currentTime: 0,
    createGain: () => ({ ...node, gain: { setTargetAtTime(x) { this.value = x } } }),
    createBufferSource: () => ({
      ...node, playbackRate: {}, start(t, offset, duration) {
        assert.equal(offset, 1)
        assert.equal(duration, .5)
        hits.push(this)
      },
      stop(t) {
        assert.ok(t > ctx.currentTime && t <= ctx.currentTime + .05)
        this.onended()
      },
    }),
  }
  const take = name => ({ buffer: name, offset: 1, duration: .5 })
  const audio = travelDetail(ctx, {}, take, ground)
  function tick(p, bike, dt = .1) { ctx.currentTime += dt; audio.tick(p, bike) }
  return { hits, tick, audio }
}

test('bicycle rolls only with the wheels, stopping on a pause, dismount or lost contact', () => {
  const { hits, tick, audio } = rig()
  const bike = { mounted: true, distance: 2 }
  function ride(frames, step = .2, h = 0) {
    for (let j = 0; j < frames; j++) {
      bike.distance += step
      tick({ h }, bike)
    }
  }
  ride(12)
  assert.deepEqual(hits.map(h => h.buffer), ['bicycle'])
  ride(1, 0)
  assert.ok(hits[0].off && hits[0].to.off)
  ride(9, .2, .05)
  assert.equal(hits.length, 1)
  ride(9)
  bike.mounted = false
  ride(1)
  assert.ok(hits[1].off)
  bike.mounted = true
  ride(9)
  audio.stop()
  assert.ok(hits[2].off)
})

test('reversing the trolley rattles on stone and rolls quietly off the square', () => {
  let surface = 'stone'
  const { hits, tick } = rig(() => surface)
  const cartGrips = { spin: 0 }, player = { moveTrolley: true, cartGrips }
  const push = step => {
    for (let i = 0; i < 12; i++) { cartGrips.spin += step; tick(player) }
  }
  push(-.59)
  assert.equal(hits[0].buffer, 'cart')
  const gain = hits[0].to.gain.value
  push(0)
  assert.ok(hits[0].off)
  surface = 'grass'
  push(.59)
  assert.ok(hits[1].to.gain.value < gain)
  player.moveTrolley = false
  tick(player)
  assert.ok(hits[1].off)
})

test('oar recovery drips once per stroke and never after a seek or fold', () => {
  const { hits, tick } = rig()
  const rowing = { phase: 0, fold: 0, castOff: 1, power: 1 }
  function row(phase) { rowing.phase = phase; tick({ rowing }) }
  for (const at of [0, .6, 1.45, 1.85, 2.2]) row(at)
  assert.deepEqual(hits.map(h => h.buffer), ['drip'])
  rowing.fold = 1
  row(2.4)
  assert.ok(hits[0].off)
  rowing.fold = 0
  row(33)
  assert.equal(hits.length, 1)
})

test('a powered turn catches the canopy once and the offshore wake stops at dock', () => {
  const { hits, tick } = rig()
  const skiff = { elapsed: 5, yaw: 0, mode: 'helm', v: .96 }
  function sail() { skiff.elapsed += .1; tick({ sailing: true, skiff }) }
  sail()
  skiff.yaw = -.73
  sail()
  assert.equal(hits[0].buffer, 'sail')
  hits[0].onended()
  for (let i = 0; i < 26; i++) sail()
  assert.deepEqual(hits.map(h => h.buffer), ['sail', 'wake'])
  skiff.mode = 'dock'
  sail()
  assert.ok(hits[1].off)
})

test('only a tied hull sounds on selected passing crests and strong waves tap the fender', () => {
  const n = new Vector3(), state = { x: 0, y: .021 }, moor = mooringContacts()
  const events = []
  function sample(x, tied) {
    state.x = x * wavePeriod
    moor(n,state,tied,(k,o) => { assert.equal(o.source,n); events.push(k) })
  }
  for (let i = -10; i < 600; i++) sample(i / 100, i < 300)
  assert.deepEqual(events, ['rope', 'harbour_knock'])
  sample(7.99,true)
  sample(8.2,true)
  assert.equal(events.length,2)
})

test('player and guest skips sound once at each ring, even inside ordinary splash cooldowns', () => {
  const hits = [], play = (id,o) => { assert.equal(id,'skip'); hits.push(o) }
  for (const seat of [bankSeat,guestBank]) {
    hits.length = 0
    const trigger = skipContacts(seat)
    assert.ok(skipStone(seat === bankSeat ? 5 : 10, seat === guestBank))
    for (const age of impacts) { trigger(age, play); trigger(age, play) }
    assert.equal(hits.length, 3)
    for (let i = 1; i < 3; i++) {
      assert.ok(hits[i].source.angleTo(seat.n) > hits[i-1].source.angleTo(seat.n))
      assert.ok(hits[i].vol < hits[i-1].vol)
    }
  }
  pebble.busy = true
  assert.equal(skipStone(13),false)
  pebble.busy = false
  const trigger = skipContacts(bankSeat)
  assert.ok(skipStone(15))
  trigger(.75, null)
  trigger(1.55, play)
  assert.equal(hits.length, 3)
})
