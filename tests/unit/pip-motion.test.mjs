import { test } from 'node:test'
import assert from 'node:assert/strict'
import { leaveGround, drivePip, scent, dig, rub, shake, greet, fuss } from '../../src/pets/pipMotion.js'
import { idleAttention } from '../../src/pets/gaze.js'

test('settling never starts with a player check, tracking, or a turn behind him',()=>{
  const dog={}, goal={tailWag:0}
  const tick=(bearing)=>idleAttention(dog,goal,'sit',1,.05,bearing,()=>0)
  tick(.6)
  assert.equal(dog.gz.mode,'away')
  dog.gz.t=10
  tick(1.8)
  assert.equal(dog.gz.mode,'away')
  dog.gz.t=10
  tick(.6)
  assert.equal(dog.gz.mode,'her')
  for(let i=0;i<6;i++) tick(-.7)
  assert.equal(goal.headYaw,.6)
  dog.gz=null
  for(let i=0;i<165;i++){
    tick(-.7)
    assert.notEqual(dog.gz.mode,'her')
  }
})

test('directed attention stays occasional, including with the player always in view',()=>{
  for(const pose of ['sit','lie','pant']){
    const actor={}, g={tailWag:0}
    let seed=47, frames=0, checks=0
    const rnd=()=> (seed=seed*16807%2147483647)/2147483647
    for(let i=0;i<72000;i++){
      const prev=actor.gz
      idleAttention(actor,g,pose,i*.05,.05,.5,rnd)
      if(actor.gz.mode==='her'){
        if(prev!==actor.gz) checks++
        frames++
      }
    }
    console.log(pose,checks,'glances per simulated hour', (frames/720).toFixed(2)+'%')
    assert.ok(checks>10 && frames<72000*.05)
  }
})

test('turn input, braking and head lead stay bounded across frame rates',()=>{
  for(const hz of [20,30,60,120]){
    const st={speed:2.7}
    for(let i=0;i<hz;i++)drivePip(st,7/hz,1/hz)
    assert.ok(st.look>.35 && st.look<=.36)
    st.speed=0
    drivePip(st,0,1/hz)
    assert.equal(st.a,-6)
    for(let i=0;i<hz;i++) drivePip(st,0,1/hz)
    assert.ok(st.look<.001)
  }
})

test('action envelopes finish and digging has a pause between bursts',()=>{
  const g={}
  rub(g,.5)
  assert.ok(g.roll>.8)
  rub(g,1)
  assert.equal(g.roll,0)
  assert.equal(g.lie,0)
  assert.equal(dig(g,.5),true)
  assert.equal(dig(g,1.3),false)
  shake(g,.9,.9)
  assert.ok(!g.headTilt && !g.bodyYaw)
  greet(g,.31)
  const hop=g.hop
  greet(g,1.1)
  assert.ok(hop>g.hop && g.hop>0)
  fuss(g,2.6)
  assert.equal(g.eyes,1)
  scent(g,.55)
  assert.ok(g.headYaw<0)
  scent(g,1.3)
  assert.ok(g.headYaw>0)
})

test('a room, ride or photo handoff drops the old stride and gaze without rearming a glance',()=>{
  for (const hz of [20,30,60,120]) {
    const outdoor={speed:1.5,feet:{ph:.5},spr:{},ps:{sit:{x:1,v:2}}}
    const dog={gz:{mode:'her',t:.3,dur:1},glanceCD:10}
    const indoor={speed:0}
    drivePip(outdoor,.1,1/hz)
    drivePip(indoor,0,1/hz)
    leaveGround(outdoor,dog)
    leaveGround(outdoor,dog)
    assert.equal(indoor.loco,true)
    assert.equal(outdoor.loco,false)
    assert.equal(outdoor.feet,null)
    assert.equal(outdoor.spr,null)
    assert.equal(outdoor.ps,null)
    assert.equal(dog.gz,null)
    outdoor.speed=0
    drivePip(outdoor,0,1/hz)
    assert.equal(outdoor.look,0)
    assert.equal(outdoor.a,0)
    idleAttention(dog,{tailWag:0},'sit',0,1/hz,.4,()=>0)
    assert.equal(dog.gz.mode,'away')
    assert.ok(dog.glanceCD>9)
  }
})
