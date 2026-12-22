import test from 'node:test'
import assert from 'node:assert/strict'
import {socialClips,owner,requestSocial,observe,releaseIdle} from '../../src/animation/playerSocial.js'
import {playerIdles} from '../../src/animation/playerIdle.js'
const memory=()=>({rnd:()=>.2,idle:5,waveU:9,dodgeU:9})
test('the seven shared social poses are individually reachable',()=>{
 assert.equal(socialClips.length,7)
 for(const [id,,duration] of socialClips){
  const L=memory()
  assert.equal(requestSocial({},L,id,0),'Accepted')
  assert.equal(playerIdles.fidgets[L.fid],duration)
 }
})
test('cooldown and consecutive repeat suppression are separate',()=>{
 const L=memory()
 requestSocial({},L,'reply',0);L.fid=null
 assert.equal(requestSocial({},L,'curious',8),'Cooldown')
 assert.equal(requestSocial({},L,'reply',40),'Repeat skipped')
 assert.equal(requestSocial({},L,'curious',41),'Accepted')
})
test('input, protected gestures, locomotion, foot recovery and rest retain priority',()=>{
 for(const patch of [{act:'water'},{cartGrips:{}},{fishing:true},{carryYarn:true},{intent:.2},{air:.1},{collision:true},{turn:2},{talking:true},{furniture:{k:.8}}]){
  const L=memory()
  assert.ok(owner(patch,L))
  assert.notEqual(requestSocial(patch,L,'reply',0),'Accepted')
  assert.ok(!L.fid)
 }
 for(const patch of [{play:{id:'skid'}},{waveU:.2},{sit:1},{ww:.3}]){
  assert.ok(owner({},{...memory(),...patch}))
 }
})
for(const hz of [30,60,120])test('smooth movement release, partner separation and immediate tool priority at '+hz,()=>{
 for(const cause of [{intent:1},{partnerGone:()=>true},{act:'water'}]){
  const L=memory()
  observe({socialCue:()=> 'helloPip'},L,1/hz,{})
  assert.equal(L.fid,'helloPip')
  const tick=()=>{observe(cause,L,1/hz,{});releaseIdle(cause,L,1/hz)}
  tick()
  if(cause.act)assert.equal(L.fid,null)
  else assert.ok(L.release>0&&L.release<1)
  for(let i=0;i<hz*.2;i++)tick()
  assert.equal(L.fid,null)
 }
})
