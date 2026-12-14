import test from 'node:test'
import assert from 'node:assert/strict'
import {installIdle} from '../../src/animation/idle.js'

const cues = [
  ['Ren','look'],['Ume','look'],['Momo','play'],
  ['Tetsuo','look'],['Sachi','look'],['Shizuka','teaIdle'],
]
for(const [name,act] of cues)test(name+' only plays once per cue, interrupted by conversation',()=>{
  const st={contextual:true,act,move:0,actW:1}
  const cleanup=installIdle(st,name,false,()=>0)
  const tick=(seconds,near=true,busy=false)=>{
    let hits=0
    for(let i=0;i<seconds*20;i++){
      st.stepIdle(.05,busy,near,'look',true)
      hits+=Number(st.idleTime>0)
    }
    return hits
  }
  if(name==='Momo'||name==='Shizuka')assert.equal(tick(2,false),0)
  assert.ok(tick(1)>0)
  assert.equal(tick(1,true,true),0)
  st.act='sit'
  assert.equal(tick(1),0)
  st.act=act
  assert.equal(tick(2),0)
  st.act='chat'
  tick(40)
  st.act=act
  const count=tick(80)
  assert.ok(count>0 && count<90)
  cleanup()
  assert.equal(st.stepIdle,undefined)
})
test('Ume chooses once for each scheduled stop and preserves stretches',()=>{
  const st={contextual:true}
  let roll=0
  installIdle(st,'Ume',false,()=>roll)
  assert.equal(st.pathPause(true,'stretch'),'look')
  roll=.95
  assert.equal(st.pathPause(true,'stretch'),'look')
  st.pathPause(false,'stretch')
  assert.equal(st.pathPause(true,'stretch'),'stretch')
})
test('Momo yields to acorn gestures and responds at market stalls',()=>{
  const st={contextual:true,act:'play',move:0,life:{fid:'toss'}}
  installIdle(st,'Momo',false,()=>0)
  for(let i=0;i<30;i++)st.stepIdle(.05,false,true,'play',true)
  assert.equal(st.idleTime,0)
  st.act='look'
  st.life.fid=null
  for(let i=0;i<30;i++)st.stepIdle(.05,false,false,'browse',true)
  assert.ok(st.idleTime>0)
})
