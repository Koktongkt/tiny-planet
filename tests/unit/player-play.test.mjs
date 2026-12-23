import test from 'node:test'
import assert from 'node:assert/strict'
import {opportunity,plays,brakeSpeed,remaining} from '../../src/animation/playerPlay.js'

function scene(fps,values=[]){
  const sample=opportunity(()=>values.shift()??.1)
  const s={footFrame:{},phase:1,turn:0,safePlay:()=>true}
  const tick=v=>{
    s.groundSpeed=v
    s.intent=v>0?1:0
    return sample(s,{mood:'happy'},1/fps)
  }
  function go(seconds,v){let c;for(let n=0;n<seconds*fps;n++)c=tick(v);return c}
  return {tick,s,go}
}
for(const fps of [30,60]){
 test('one-shot gesture selection, reset and protected actions at '+fps,()=>{
   const {tick,s,go}=scene(fps)
   assert.equal(plays.length,13)
   for(const [i,[id,,duration]] of plays.entries()){
     s.audition={index:i,serial:i,trigger:true}
     const v=i<2?0:i<8?.88:1.25
     assert.equal(tick(v).id,id)
     assert.equal(go(duration+.1,v),null)
     s.audition.trigger=true;s.act='sit'
     assert.equal(tick(v),null)
     s.act=null
   }
 })
 test('hard stops, safety, cooldown, and immediate steering at '+fps,()=>{
   for(const [roll,id] of [[.1,'brake'],[.65,'skid'],[.98,'skid']]){
     const {tick,s,go}=scene(fps,[.5,.1,roll])
     go(4,1.25);assert.equal(tick(0),null)
     go(5.2,1.25);s.safePlay=()=>false;assert.equal(tick(0),null)
     s.safePlay=()=>true
     go(5.2,1.25);const c=tick(0)
     assert.equal(c.id,id);assert.equal(c.side,1)
     assert.equal(tick(1.25),null)
     go(5.2,1.25);assert.equal(tick(0),null)
   }
   const {tick,go}=scene(fps,[0,.21])
   go(5.5,1.25);assert.equal(tick(0),null)
 })
 test('walk and run gestures use eligible context at '+fps,()=>{
   for(const [speed,extra,id] of [[.88,{bridge:true},'steps'],[.88,{fine:true},'skip'],[1.25,{pipBehind:true},'pip'],[1.25,{gust:true},'wind']]){
     const {go,s}=scene(fps,[0,.999])
     Object.assign(s,extra)
     assert.equal(go(speed===.88?12.3:20.25,speed)?.id,id)
   }
 })
}
for(const fps of [30,60]){
 test('playful braking slows continuously through a shorter second step at '+fps,()=>{
    const dt=1/fps,c={entry:.82,time:0}
    let previous=c.entry,first=0,second=0
    for(let i=0;i<fps;i++){
      const v=brakeSpeed(c,dt)
      assert.ok(v>=0&&v<=previous)
      if(c.time<.205)first+=v*dt
      else second+=v*dt
      c.time+=dt;previous=v
    }
    assert.equal(previous,0)
    assert.ok(second>.02&&second<first*.5)
    assert.ok(Math.abs(first+second-remaining(c,0))<1e-8)
 })
}
