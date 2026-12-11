import test from 'node:test'
import assert from 'node:assert/strict'
import {handoffClock,stallAction} from '../../src/npc/fishStall.js'

test('both spouses can observe completion even after the first steps away',()=>{
  const s={}
  assert.equal(handoffClock(s,'morning',true,10),0)
  assert.equal(handoffClock(s,'morning',false,12),0)
  assert.equal(handoffClock(s,'morning',true,20),0)
  assert.equal(handoffClock(s,'morning',true,24),4)
  assert.equal(handoffClock(s,'morning',false,25),4)
  assert.equal(handoffClock(s,'evening',true,110),0)
})
test('a returning visitor interrupts work and receives one welcome per visit',()=>{
  const s={}
  assert.equal(stallAction(s,4,null),'fishStraighten')
  assert.equal(stallAction(s,.1,'Hana'),'fishWelcome')
  assert.equal(stallAction(s,3,'Hana'),null)
  assert.equal(stallAction(s,14,'Hana'),null)
  stallAction(s,.1,null)
  assert.equal(stallAction(s,.1,'Hana'),'fishWelcome')
})
