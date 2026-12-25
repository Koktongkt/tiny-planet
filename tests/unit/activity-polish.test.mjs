import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {activityBank,clips} from '../../src/audio/activities.js'
import {projectSound,cookingSound,pickupSound,anglingCues,calmer} from '../../src/collections/activity.js'
import {gatherPlan} from '../../src/collections/gatherMotion.js'
import {fieldResponse,rareSource} from '../../src/collections/fieldResponse.js'
import {projects} from '../../src/making/projects.js'
import {meals,steps} from '../../src/kitchen/meals.js'
import {fishStep,newReel,REEL} from '../../src/systems/fish.js'
import {fresh,migrate} from '../../src/save/schema.js'

test('named cuts cover the live workshop and kitchen, including drinks',()=>{
 assert.equal(projects.length+meals.length,122)
 for(const p of projects)assert.ok(clips.has(projectSound(p)),p.name)
 for(const m of meals)for(const step of steps(m).slice(1))assert.ok(clips.has(cookingSound(m,step)),m.name+' '+step)
 assert.equal(clips.size,13)
 assert.ok(readFileSync('src/audio/activities.mp3').length<110000)
 let last=0
 for(const {offset,duration} of clips.values()){
   assert.ok(offset>=last&&duration>0)
   last=offset+duration
 }
 assert.ok(last<10.3)
})
test('material cues follow the gesture and a firefly stays silent',()=>{
 for(const [item,expected] of Object.entries({wool:'wool',rice:'grass',water:'pour',relic_tile:'stone',wood:'twig',crystal:'stone',honey:'bowl',lotus:'water',firefly:null,flower:'leaf'}))
  assert.equal(pickupSound(gatherPlan(item).kind,item),expected,item)
})
test('field responses respect weather, repeated grabs, motion settings and the daily visitor limit',()=>{
 const sp={id:'f7'},plan=gatherPlan('flower')
 const day=Array.from({length:19},(_,i)=>i).find(d=>rareSource(d,sp.id))
 assert.notEqual(day,undefined)
 const sample=(opts={},p=plan)=>fieldResponse(sp,p,{day,rain:0,night:0,...opts})
 assert.equal(sample().type,'wings')
 assert.equal(sample({night:1}).type,'glow')
 assert.equal(sample({rareDay:day}).type,'petal')
 assert.equal(sample({rain:.5}).type,'dew')
 assert.equal(sample({rain:.8},gatherPlan('stone')),null)
 assert.equal(sample({calm:true}),null)
 assert.equal(sample({},gatherPlan('flower',null,{repeat:true})),null)
 assert.equal(sample({rareDay:day},gatherPlan('wheat')).type,'chaff')
 assert.equal(sample({},gatherPlan('stone')).type,'grit')
})
test('fishing cues fire on crossings and winding stops on release',()=>{
 const heard=[],cue=anglingCues(k=>heard.push(k))
 const s=newReel('koi')
 const tick=(dt,held)=>{const prior=s.state;fishStep(s,dt,held);cue(s,prior,REEL.castS)}
 tick(.9);tick(.2);tick(1);tick(5);tick(.1,true);tick(.1,true)
 tick(.7,false)
 assert.deepEqual(heard,['cast','water','water','reel'])
 s.prog=.999
 tick(.05,true)
 assert.equal(s.state,'caught')
 assert.deepEqual(heard,['cast','water','water','reel','water'])
})
test('longer input windows are opt-in, Quiet still requires reeling',()=>{
 for(const gentle of [true,false]){
  const s={...newReel('koi'),state:'bite',gentle}
  fishStep(s,2.6,false)
  assert.equal(s.state,gentle?'bite':'slipped')
 }
 const s={...newReel('koi'),state:'bite',quiet:true,gentle:true}
 fishStep(s,.6,false);fishStep(s,6.2,false)
 assert.equal(s.state,'reel');assert.equal(s.prog,0)
 for(let i=0;i<140;i++)fishStep(s,.05,true)
 assert.equal(s.state,'caught')
})
test('preferences survive reload without enabling them on old or malformed saves',()=>{
 const s=fresh()
 for(const k of ['gentleTiming','quietFishing','autoFish','toggleReel','reduceMotion','activityCaptions']){
  assert.ok(!s.settings[k])
  s.settings[k]=true
  assert.equal(migrate(JSON.parse(JSON.stringify(s))).settings[k],true)
  s.settings[k]='false'
  assert.ok(!migrate(JSON.parse(JSON.stringify(s))).settings[k])
 }
 assert.ok(calmer({reduceMotion:true}))
})
test('one decoded bank uses the effects bus and bounds overlapping sounds',async()=>{
 let active=true,connected=0
 const nodes=[],bus={}
 const ctx={currentTime:1,state:'running',
  createGain:()=>({gain:{},connect(x){assert.equal(x,bus);connected++},disconnect(){connected--}}),
  createBufferSource(){const source={connect(){},disconnect(){},start(...args){source.args=args},stop(){source.stopped=true}};nodes.push(source);return source}}
 const bank=activityBank(ctx,bus,()=>active,async()=>({}))
 assert.ok(!bank.play('cast'));await bank.ready
 assert.ok(bank.play('cast'));assert.ok(!bank.play('cast'))
 active=false;assert.ok(!bank.play('leaf'));active=true
 for(const id of ['stone','leaf','water'])assert.ok(bank.play(id))
 assert.ok(!bank.play('reel'))
 assert.equal(connected,4)
 nodes[0].onended()
 assert.ok(bank.play('reel'))
 bank.silence()
 assert.equal(connected,0)
 bank.dispose()
 assert.ok(!bank.play('leaf'))
})
