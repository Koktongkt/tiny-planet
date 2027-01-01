import test from 'node:test'
import assert from 'node:assert/strict'
import { railAudio } from '../../src/audio/railAudio.js'
import { service } from '../../src/world/railMotion.js'
import { railwayMix, dwellSeconds } from '../../src/world/railLife.js'

const tour = service([52, 7, 22, 32, 41], 60, () => 1, dwellSeconds)

function rig() {
  const events = [], nodes = [], rolls = []
  const param = () => ({ value: 0, setTargetAtTime(v) { this.value = v } })
  function node(fields = {}) {
    const n = {
      ...fields,
      connect(dest) { this.dest = dest },
      disconnect() { this.off = true },
    }
    nodes.push(n)
    return n
  }
  const ctx = {
    currentTime: 0,
    createGain: () => node({ gain: param() }),
    createBiquadFilter: () => node({ frequency: param(), Q: param() }),
    createStereoPanner: () => node({ pan: param() }),
    createBufferSource: () => node({
      start(time, offset, duration) {
        assert.equal(offset, 1.4)
        assert.equal(duration, .18)
        assert.equal(this.dest.dest, wheels.bus)
        events.push({ time, name: this.buffer.name, volume: this.dest.gain.value, source: this })
      },
      stop() { this.stopped = true },
    }),
  }
  const wheels = {
    update(weight, pan, rate) { rolls.push({weight, pan, rate}) },
    stop() { this.stopped = true },
    dispose() { this.disposed = true },
  }
  const take = name => wheels.cold ? undefined : { buffer: { name }, offset: 1.4, duration: .18 }
  const amb = node()
  const audio = railAudio(ctx, amb, take, bus => { wheels.bus = bus; return wheels })
  function tick(time, night = 0, overrides = {}) {
    ctx.currentTime = time
    audio.tick({ train: 1, ...railwayMix(tour, time, night), ...overrides })
  }
  return { audio, events, nodes, rolls, wheels, tick, amb }
}

test('recorded station contacts follow each braking, eight-second dwell and departure', () => {
  for (const leg of tour.legs) {
    const { tick, events, rolls } = rig()
    for (let i = -20; i <= 100; i++) {
      tick(leg.start + i / 10)
      if (i >= 0 && i <= 80) assert.equal(rolls.at(-1).weight, 0)
    }
    const station = events.filter(e => e.name !== 'chuff')
    assert.deepEqual(station.map(e => e.name), ['brake', 'rail_open', 'bell', 'whistle', 'rail_close'])
    const [brake, open, bell, whistle, close] = station
    assert.ok(brake.time < leg.start)
    assert.ok(Math.abs(open.time - leg.start) < .11)
    assert.ok(Math.abs(bell.time - open.time - .08) < 1e-6)
    assert.ok(Math.abs(whistle.time - leg.start - 6.55) < .13)
    assert.ok(Math.abs(close.time - leg.start - 7.48) < .11)
    assert.ok(events.some(e => e.name === 'chuff' && e.time > leg.start + 8))
  }
})

test('rolling follows speed, proximity, attention and camera pan, then centres aboard and softens at night', () => {
  const { tick, rolls, wheels, events } = rig()
  const bus = wheels.bus, filter = bus.dest, pan = filter.dest.pan
  tick(10, 0, {trainSpeed:.3, train:.2, trainPan:-.55})
  const distant = filter.frequency.value
  assert.equal(pan.value, -.55)
  assert.ok(bus.gain.value > 0 && bus.gain.value < .2)
  tick(10.1, 0, {trainSpeed:1, trainPan:.4})
  assert.equal(pan.value, .4)
  assert.ok(filter.frequency.value > distant)
  assert.ok(rolls[1].rate > rolls[0].rate && rolls[1].weight > rolls[0].weight)
  assert.equal(rolls[1].weight, 1)
  const near = bus.gain.value
  tick(10.2, 0, {riding:1, trainPan:.7})
  assert.equal(pan.value, 0)
  assert.equal(bus.gain.value, near)
  tick(10.3, 1)
  assert.ok(Math.abs(bus.gain.value / near - .8) < 1e-6)
  tick(10.4, 0, {attention:.55})
  assert.equal(bus.gain.value, near * .55)
  tick(6.5, 1)
  tick(6.6, 1)
  assert.equal(events.at(-1).name, 'whistle')
  assert.ok(Math.abs(events.at(-1).volume - .12 * .62) < 1e-6)
})

test('cold, distant, paused and skipped cues are never replayed and shutdown releases voices and wheels', () => {
  const { tick, audio, rolls, wheels, events, nodes, amb } = rig()
  tick(6.5)
  wheels.cold = true
  tick(6.6)
  wheels.cold = false
  tick(6.6)
  tick(6.7)
  tick(7.6) // Skip past the door.
  tick(0)
  tick(6.5)
  tick(6.6, 0, {train:0})
  tick(6.7)
  tick(10, 0, {train:0})
  assert.equal(rolls.at(-1).weight, 0)
  assert.equal(events.length, 0)
  tick(6.5)
  tick(6.6)
  tick(6.6)
  assert.equal(events.length, 1)
  audio.stop()
  assert.ok(events[0].source.stopped && events[0].source.off && wheels.stopped)
  tick(7.6)
  assert.equal(events.length, 1)
  tick(6.5)
  tick(6.6)
  events[1].source.onended()
  audio.dispose()
  audio.dispose()
  tick(6.5)
  tick(6.6)
  assert.equal(events.length, 2)
  assert.ok(wheels.disposed && nodes.every(n => n === amb || n.off))
  assert.ok(!amb.off)
})

test('the comparison train uses speed transitions, without a whistle when joining mid-run', () => {
  const { audio, events } = rig()
  for (const trainSpeed of [1, .5, .29, 0, 0, .1, .3]) audio.tick({ train: 1, trainSpeed })
  assert.deepEqual(events.map(e => e.name), ['bell', 'brake', 'whistle'])
})

test('the cabin softens highs and trestle resonance follows the carriages across', () => {
  const { tick, rolls, wheels } = rig()
  const filter = wheels.bus.dest
  tick(10, 0, { trainSpeed: .6 })
  const track = filter.frequency.value
  tick(10.1, 0, { trainSpeed: .6, riding: 1 })
  const cabin = filter.frequency.value
  assert.ok(cabin < track)
  tick(10.2, 0, { trainSpeed: .6, riding: 1, rail: { bridge: .8 } })
  assert.ok(filter.frequency.value < cabin)
  assert.ok(rolls.at(-1).weight > rolls[0].weight)
  assert.equal(rolls.at(-1).rate, rolls[0].rate)
  tick(10.3, 0, { trainSpeed: .6 })
  assert.equal(filter.frequency.value, track)
})
