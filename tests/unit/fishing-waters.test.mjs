// node --test tests/unit/fishing-waters.test.mjs — a bigger fish that comes for the one on the line, and what each water teaches
import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {handSession,handStep,autoHands,CHASE,HANDS} from '../../src/systems/handline.js'
import {FISH,RARE,rollChaser,CHASERS} from '../../src/systems/fish.js'
import {makeShoal,newStalker,stalk,temperOf,gap} from '../../src/systems/shoal.js'
import {riverNear,riverDir} from '../../src/world/river.js'
import {fishingCue} from '../../src/ui/fish/fishingCue.js'

const dt=1/60,big={fishId:'tuna',size:120,where:'sea'}
const hooked=o=>Object.assign(handSession('sardine',4,15),{state:'reel',prog:.4,runs:[],lurker:big},o)
const still={turn:0,lean:0,drag:0,pull:0},wind={...still,turn:dt*1.2}
const until=(s,i,ok,most=20)=>{for(let t=0;t<most&&!ok();t+=dt)handStep(s,dt,i??autoHands(s,dt));return ok()}
const ctx={season:'summer',period:'day',kind:'clear',summerArchive:true}

test('winding on lands the small one, and the big one gives up',()=>{
  const s=hooked();handStep(s,dt,wind);assert.equal(s.chase.fishId,'tuna')
  assert.ok(until(s,wind,()=>s.state!=='reel'));assert.equal(s.state,'lift');assert.equal(s.fishId,'sardine');assert.equal(s.chase,null);assert.equal(s.took,null)
})
test('holding still lets it take the small one, and a flick hooks it for a fight of its own',()=>{
  const s=hooked();assert.ok(until(s,still,()=>s.state==='bite',4));assert.equal(s.took.fishId,'tuna')
  handStep(s,dt,{...still,strike:true})
  assert.equal(s.state,'reel');assert.equal(s.fishId,'tuna');assert.equal(s.size,120);assert.equal(s.fight,'bolt');assert.ok(s.prog<.2&&s.runs.length>=2&&!s.chase&&!s.lurker)
  assert.ok(until(s,null,()=>s.state==='caught',200))
})
test('too slow, and both are gone; longer timing windows help',()=>{
  for(const gentle of [false,true]){
    const s=hooked({gentle});until(s,still,()=>s.state==='bite',4)
    until(s,still,()=>s.state!=='bite',CHASE.strike*1.2);assert.equal(s.state,gentle?'bite':'slipped')
  }
})
test('it never costs her anything she did not choose',()=>{
  // The thumb lifting between two circles is not waiting, and no run or slack line can end the choice.
  const s=hooked({runs:[.41,.5]});handStep(s,dt,wind)
  for(let t=0;t<4&&s.chase;t+=dt){handStep(s,dt,t%1<.6?wind:still);assert.equal(s.state,'reel');if(s.chase)assert.ok(!s.run)}
  const auto=Object.assign(hooked(),{auto:true});until(auto,null,()=>auto.state==='caught',120)
  assert.equal(auto.fishId,'sardine')
  assert.ok(CHASE.dare<HANDS.slackS)
})
test('what comes is much bigger, lives there, and is never a legend',()=>{
  for(const where of Object.keys(CHASERS))for(let k=0;k<300;k++){
    const small={fishId:'x',size:8+k%30},c=rollChaser(where,small,ctx,Math.random,true);if(!c)continue
    assert.ok(c.size>=small.size*1.5&&c.size>=24&&c.size<=FISH[c.fishId].size[1],where+c.fishId+c.size);assert.ok(FISH[c.fishId].spots.includes(where)&&RARE[FISH[c.fishId].rarity]<3)
  }
  assert.equal(rollChaser('sea',{size:180},ctx,Math.random,true),null);assert.equal(rollChaser('falls',{size:5},ctx,()=>.9),null)
  assert.ok(CHASERS.sea>CHASERS.harbour&&CHASERS.harbour>CHASERS.lake)
})
test('the shadow closes in while she waits, and fades when she winds on',()=>{
  const b=newStalker(),c=new Vector3(.3,.8,.5).normalize();for(let i=0;i<240;i++)stalk(b,c,0,true,dt)
  const off=gap(b.n,c);assert.ok(b.show>.9&&off>.8&&off<1.1);assert.ok(Math.abs(b.dir.dot(b.n))<1e-6)
  for(let i=0;i<200;i++)stalk(b,c,1,true,dt);assert.ok(gap(b.n,c)<.55)
  for(let i=0;i<240;i++)stalk(b,c,0,false,dt);assert.ok(b.show<.02)
})
test('the lake’s fish pretend to bite, the others’ hardly ever',()=>{
  const her=new Vector3(0,1,0)
  const seen=(where,fishId)=>{const n=[];for(let k=0;k<40;k++){const s=makeShoal({water:()=>true,roll:()=>({fishId,size:20,where})});for(let i=0;i<60;i++)s.update(dt,her);n.push(...s.fish.map(f=>f.bluffs))}return n}
  assert.equal(temperOf('koi'),'shy');assert.ok(Math.min(...seen('lake','koi'))>=1);assert.equal(Math.max(...seen('river','trout')),0);assert.ok(Math.max(...seen('harbour','flounder'))<=1)
})
test('the river knows which way it runs',()=>{
  const out={flow:new Vector3()}
  for(const u of [.3,.45,.6,.8]){const n=riverDir(u).clone(),on=riverDir(u+.004).clone().sub(n).normalize();riverNear(n,out);assert.ok(out.flow.dot(on)>.95,String(u))}
})
test('both moments have a caption',()=>{for(const e of ['lurk','snatch'])assert.ok(fishingCue(e,{}).caption)})
