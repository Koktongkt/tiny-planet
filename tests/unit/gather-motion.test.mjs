import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {gatherPlan,repeatNearby,shapeGather,GATHER_PACE} from '../../src/collections/gatherMotion.js'
import {samplePickup,pickupAttempt} from '../../src/collections/contact.js'
import {ACT,startAct,tickAct} from '../../src/act.js'
import {fits} from '../../src/collections/stance.js'

const ids='bonnet shelf_mushroom ring_dust heather white_heather cloudberry hay mushroom acorn flower shell berries herbs persimmon bamboo_shoot ginger rice bamboo wheat reed wood driftwood stone crystal clay honey firefly wool lotus water relic_tile'.split(' ')
test('D13–16 motions stay reversible, have a valid stand and allow exactly one deposit',()=>{
  for(const id of ids)for(const options of [{},{first:true},{repeat:true}]){
    const p=gatherPlan(id,null,options)
    assert.ok(fits[p.item],id)
    assert.ok(0<p.contact&&p.contact<p.carry&&p.carry<p.stow&&p.stow<p.deposit&&p.deposit<1,id)
    const f={},m={},held=[]
    const a=pickupAttempt(p,()=>held.push('grip'),()=>held.push('bag'))
    for(let t=0;t<p.duration+.16;t+=.085){
      samplePickup(p,t,f)
      shapeGather(p,f,m)
      assert.ok(Object.values(m).every(Number.isFinite),id)
      a.step(f,true,true)
    }
    assert.deepEqual(held,['grip','bag'],id)
    const frame=samplePickup(p,p.duration*.48)
    assert.deepEqual(shapeGather(p,frame,m),shapeGather(p,frame,{}))
  }
})
test('Any familiar find picked soon after another nearby is quicker, tools and careful cups aside',()=>{
  const prev={item:'flower',pos:new Vector3(),time:1000}, sp={item:'flower',pos:new Vector3(1,0,0)}
  assert.equal(repeatNearby(prev,sp,2000),true)
  for(const time of [0,5200,6000])assert.equal(repeatNearby(prev,sp,time),false)
  assert.equal(repeatNearby(prev,{...sp,item:'mushroom'},2000),true)
  assert.equal(repeatNearby(prev,{...sp,pos:new Vector3(1.5,0,0)},2000),false)
  const plan=(id,opts)=>gatherPlan(id,null,opts)
  assert.ok(plan('flower',{repeat:true}).duration<plan('flower').duration)
  assert.ok(plan('flower',{repeat:true,first:true}).duration>plan('flower').duration)
  for(const id of ['stone','wood']){
    assert.ok(plan(id,{repeat:true}).duration<plan(id).duration)
    assert.ok(plan(id,{first:true}).duration>=plan(id).duration)
  }
  for(const id of ['rice','crystal','clay','honey','water'])assert.equal(plan(id,{repeat:true}).duration,plan(id).duration)
})
test('Tool tasks reserve one hand and never award an interrupted pickup',()=>{
  for(const [id,tool] of Object.entries({crystal:'pick',clay:'trowel',rice:'sickle',reed:'sickle',relic_tile:'trowel'})){
    const p=gatherPlan(id)
    assert.equal(p.tool,tool)
    assert.equal(p.hand,'L')
    let held=false
    const a=pickupAttempt(p,()=>{held=true},()=>assert.fail(id))
    a.step(samplePickup(p,(p.contact+.01)*p.duration),true,false)
    assert.ok(held)
    a.cancel()
    a.step(samplePickup(p,p.duration),true,true)
  }
})
test('Every pickup plays its motion in 70% of the authored time',()=>{
  assert.ok(Math.abs(GATHER_PACE-1/.7)<1e-9)
  const run=dt=>{
    const stow={elapsed:0,duration:1.4,pace:GATHER_PACE,sampleAction(){}}
    startAct('pick',{stow,dur:stow.duration,sound:false})
    let t=0
    while(ACT.kind&&t<5){tickAct({},dt);t+=dt}
    return t
  }
  assert.ok(Math.abs(run(1/60)-1.4*.7)<.02)
  // A long frame never skips past the grip.
  assert.ok(run(.2)>1.4)
})
test('What she picks at the nature sites has a motion of its own, not the fallback pinch',()=>{
  for(const id of ['bonnet','shelf_mushroom','ring_dust','heather','white_heather','cloudberry','hay'])assert.notEqual(gatherPlan(id).kind,'pinch',id)
})
