import test from 'node:test'
import assert from 'node:assert/strict'
import { siblingCue, natsuActs, reactionLength } from '../../src/art/chibi/natsuActs.js'

test('Natsu reacts to the fumble, discovery and landing beats', () => {
  assert.equal(siblingCue('toss', .8, false), null)
  assert.equal(siblingCue('toss', .55, true), null)
  assert.equal(siblingCue('toss', .57, true), 'help')
  assert.equal(siblingCue('hops', .5), null)
  assert.equal(siblingCue('hops', .9), 'hop')
  for (const fid of ['inspect', 'bug']) assert.equal(siblingCue(fid, .7), 'discover')
  assert.equal(siblingCue('nap', 1), null)
})

test('the secret hop lifts off once and every reaction returns to rest', () => {
  const bones = () => Object.fromEntries(['head','chest','root','upL','upR','foL','foR','thL','thR','shLn','shRn'].map(k => [k, {position:{y:0},rotation:{x:0,y:0,z:0}}]))
  for (const [act,duration] of Object.entries(reactionLength)) {
    let flights = 0, airborne = false
    for (let t=0;t<duration+.05;t+=.02) {
      const b = bones()
      natsuActs({gy:0}, b, {sisterAct:act,sisterTime:t})
      if (b.root.position.y>0 && !airborne) flights++
      airborne = b.root.position.y>0
      if (t>=duration) assert.deepEqual(b,bones())
    }
    assert.equal(flights,act==='hop'?1:0)
  }
})
