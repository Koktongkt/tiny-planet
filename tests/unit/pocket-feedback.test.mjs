import test from 'node:test'
import assert from 'node:assert/strict'
import { createSfx, feedback } from '../../src/audio/sfx.js'
import { effectLayer } from '../../src/audio/layers.js'
import { detail } from '../../src/audio/detailIndex.js'
import { spans } from '../../src/audio/contactIndex.js'

test('Soft Cloud gestures have short interface recordings and obey mute', () => {
  let enabled = false
  const played = []
  const ctx = {
    currentTime: 1,
    createGain: () => ({gain:{},connect(){},disconnect(){}}),
    createBufferSource: () => ({playbackRate:{},connect(){},stop(){},start(...args){played.push(args)}})
  }
  const fx = createSfx(ctx, {}, {}, id => {
    const [offset,duration] = detail[id] || spans[id][0]
    return {buffer:{},offset,duration}
  }, () => enabled)
  for (const name of ['ui_turn','ui_pin','ui_back','ui_pop']) {
    assert.equal(effectLayer(name),'interface')
    assert.ok(feedback[name][1] < .1)
    enabled = false
    assert.equal(fx.play(name),false)
    enabled = true
    assert.equal(fx.play(name),true)
  }
  assert.equal(played.length,4)
  fx.dispose()
  assert.equal(fx.play('ui_pop'),false)
})
