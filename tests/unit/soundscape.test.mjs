import test from 'node:test'
import assert from 'node:assert/strict'
import { spatial, focus, victim, directional } from '../../src/audio/spatial.js'
import { createSfx } from '../../src/audio/sfx.js'

test('planet audio follows camera orientation and arc distance including near a pole', () => {
  const n = { x: 0, y: 1, z: 0 }, source = { x: .1, y: 1, z: 0 }
  const a = spatial(n, source, [1,0,0], 10, 2)
  const b = spatial(n, source, [-1,1,0], 10, 2)
  assert.ok(a.pan > .8 && Math.abs(a.gain - .5) < .01)
  assert.equal(b.pan, -a.pan)
  assert.equal(b.gain, a.gain)
  assert.equal(spatial(n, source, [1,0,0], 10, .5).gain, 0)
  assert.equal(spatial(n, n, [1,0,0], 10).pan, 0)
  assert.equal(spatial(n, null, null, 10).gain, 0)
  assert.equal(directional({}, 7).input, 7)
})

test('speech takes precedence over fishing and footsteps cannot displace dialogue', () => {
  assert.ok(focus(true,true) < focus(false,true))
  assert.equal(focus(false,false), 1)
  const voices = [{priority:2},{priority:1},{priority:0},{priority:0}]
  assert.equal(victim(voices,'bite'), 2)
  assert.equal(victim(voices.slice(0,2),'step_wood'), -1)
  assert.equal(victim(voices,'tree_rustle'), 2)
})

test('effect cache evicts the least recently used variant and releases on disposal', () => {
  const bank = createSfx({createBuffer: (_,length) => ({length, getChannelData: () => new Float32Array(length)})}, {})
  const first = bank.get('keeper_resonance')
  for (let i = 1; i <= 19; i++) bank.get('keeper_resonance', i)
  assert.ok(bank.cacheBytes <= 5*1024*1024)
  assert.notEqual(bank.get('keeper_resonance'), first)
  bank.dispose()
  assert.equal(bank.cacheBytes, 0)
  assert.equal(bank.play('bite'), false)
})
