import { test } from 'node:test'
import assert from 'node:assert/strict'
import { connectLayers, effectLayer, getLayers, levels, setLayer } from '../../src/audio/layers.js'
import { feedback } from '../../src/audio/sfx.js'

test('old profiles keep full layer levels and corrupt controls cannot amplify the mix', () => {
  assert.deepEqual(levels({ animals: -1, interface: 4, villagers: null, music: 0 }),
    { ambience: 1, animals: 0, villagers: 1, footsteps: 1, interface: 1 })
  const snapshot = getLayers()
  snapshot.animals = 0
  assert.equal(getLayers().animals, 1)
})

test('dialogue, pets, foot contacts and UI avoid the music path', () => {
  for (const [name, expected] of Object.entries({ bark: 'animals', meow: 'animals', talk: 'villagers',
    hmm2: 'villagers', step_wood: 'footsteps', step_wet: 'footsteps', ui_pop: 'interface', cook: 'sfx' }))
    assert.equal(effectLayer(name), expected)
  for (const name of Object.keys(feedback)) assert.equal(effectLayer(name), 'interface')
})

test('indoor and outdoor wildlife follow one slider independently of weather and footsteps', () => {
  const ctx = { currentTime: 0, createGain: () => ({
    gain: { setTargetAtTime(v) { this.value = v } }, connect(out) { this.out = out },
  }) }
  const master = {}, filter = {}, sounds = {}, outdoor = ctx.createGain()
  const { buses, wildlife, apply } = connectLayers(ctx, master, filter, sounds, outdoor)
  assert.equal(wildlife.out, filter)
  assert.equal(buses.animals.out, sounds)
  assert.equal(buses.ambience.out, master)
  try {
    setLayer('animals', 0)
    setLayer('ambience', .4)
    apply()
    assert.equal(wildlife.gain.value, 0)
    assert.equal(buses.animals.gain.value, 0)
    assert.equal(buses.footsteps.gain.value, 1)
    assert.equal(buses.ambience.gain.value, .4)
    assert.equal(outdoor.gain.value, .4)
  } finally {
    setLayer('animals', 1)
    setLayer('ambience', 1)
  }
})
