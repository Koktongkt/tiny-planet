import test from 'node:test'
import assert from 'node:assert/strict'
import { petVoice } from '../../src/audio/petVoice.js'

function setup() {
  const sources = [], levels = []
  const node = { connect(){}, disconnect(){} }
  const ctx = {
    createGain() {
      return { ...node, gain:{setTargetAtTime(v) { levels.push(v) }, setValueAtTime(){}, linearRampToValueAtTime(){}} }
    },
    createBufferSource() {
      const s = {...node, playbackRate:{setTargetAtTime(){}}, start(t){this.at=t}, stop(){this.done=true}}
      sources.push(s)
      return s
    },
  }
  const pet = petVoice(ctx, {}, .1, .25)
  pet.setLoop({})
  return { pet, sources, levels }
}
test('silent pets run no loop, brief pauses reuse a source and rest releases it', () => {
  const {pet,sources} = setup()
  pet.update(0,1,0)
  assert.equal(sources.length,0)
  pet.update(.5,1,1)
  pet.update(0,1,2)
  pet.update(.4,1,2.4)
  assert.equal(sources.length,1)
  pet.update(0,1,3)
  pet.update(0,1,5)
  assert.ok(sources[0].done)
  pet.update(.4,1,6)
  assert.equal(sources.length,2)
  pet.dispose()
  assert.ok(sources[1].done)
  pet.setLoop({})
  pet.update(.4,1,7)
  assert.equal(sources.length,2)
})
test('a delayed reply softens the loop only during the call and suppresses overlaps', () => {
  const {pet,sources,levels} = setup()
  pet.update(.5,1,0)
  pet.say({duration:.4},1,1,1)
  pet.say({duration:.4},1,1,1.1)
  pet.update(.5,1,.9)
  assert.deepEqual(levels,[.5])
  pet.update(.5,1,1.1)
  assert.equal(levels.at(-1),.16)
  pet.update(.5,1,1.5)
  assert.equal(levels.at(-1),.5)
  assert.equal(sources.length,2)
  pet.say({duration:.4},1,1,1.6)
  assert.equal(sources.length,3)
  pet.dispose()
  assert.ok(sources.every(x=>x.done))
})
