import test from 'node:test'
import assert from 'node:assert/strict'
import {advanceMotion, easeMovement, motionMemory, sampleMotion} from '../../src/animation/controller.js'
import {spring, SPR, boundedSpring} from '../../src/physics/springs.js'
import {settleHeight} from '../../src/physics/ground.js'

test('player keeps her established walk, short steps, run and reverse',()=>{
  for (const speed of [.22, .88, 1.51]) {
    const p = {phase:0, v:speed, move:0}
    const dt = 1/60
    for(let i=0;i<60;i++) advanceMotion(p,speed*dt,dt)
    const expected = speed===1.51 ? 10 : 7.4*(speed/.88)**.555
    assert.ok(Math.abs(p.phase-expected)<1e-10)
    assert.ok(Math.abs(p.stepK-Math.min(1,(speed/.88)**.445))<1e-10)
    assert.equal(p.runK,speed>1?1:0)
    for(let i=0;i<60;i++) advanceMotion(p,speed*dt,dt,null,-1)
    assert.ok(Math.abs(p.phase)<1e-10)
    for(let i=0;i<180;i++) advanceMotion(p,0,dt)
    assert.ok(p.v<1e-12)
    assert.equal(p.runK,0)
  }
})

test('pedals follow distance, movement weight eases independently of step speed',()=>{
  const p={phase:0,move:0}
  advanceMotion(p,.088,.05,null,1,true)
  advanceMotion(p,.151,.05,null,-1,true,true)
  assert.ok(Math.abs(p.phase+.26)<1e-10)
  assert.equal(p.runK,undefined)
  assert.equal(p.stepK,1)
  easeMovement(p,1,.05)
  easeMovement(p,0,.05)
  assert.ok(Math.abs(p.move-.165)<1e-10)
})

test('independent clocks track acceleration, braking and interrupted actions',()=>{
  const a=motionMemory(), b=motionMemory()
  const state={phase:1,move:1,act:'pick'}
  sampleMotion(a,state,.05)
  sampleMotion(b,state,.05)
  state.move=.5
  sampleMotion(a,state,.05)
  assert.equal(a.age,.05)
  assert.equal(a.acceleration,-10)
  assert.equal(a.brake,1)
  assert.equal(b.brake,0)
  state.act='fish'
  sampleMotion(a,state,.05)
  assert.equal(a.age,0)
})

test('player hair, scarf and gaze retain the previous impulse response',()=>{
  for(const hz of [1.7,2.2,3.0,5.0]){
    const state=SPR()
    let x=0,v=0
    for(let i=0;i<180;i++){
      const dt=[1/30,1/60,1/120][i%3],target=Math.sin(i*.1),push=i===22?-12:0
      const w=6.283185*hz,n=Math.ceil(dt*120),h=dt/n
      for(let j=0;j<n;j++){
        v+=(w*w*(target-x)-2*.42*w*v+push)*h
        x+=v*h
      }
      assert.equal(spring(state,target,hz,.42,dt,push),x)
    }
  }
  const cloth=boundedSpring(13,.62,1)
  assert.ok(Math.abs(cloth(10,1))<=1)
})

test('floor correction allows a jump, catches a descent and follows small rises',()=>{
  const p={h:0,vy:2}
  settleHeight(p,.5,.05)
  assert.ok(p.h>0 && p.h<.5)
  p.vy=-1
  settleHeight(p,.5,.05)
  assert.deepEqual(p,{h:.5,vy:0})
  settleHeight(p,.55,.05)
  assert.deepEqual(p,{h:.55,vy:0})
})
