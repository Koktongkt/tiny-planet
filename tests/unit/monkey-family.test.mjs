import './_dom-stub.mjs'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {monkeyFamily,gatheringDay} from '../../src/world/monkeyFamily.js'
import {forestMonkey} from '../../src/world/forestMonkey.js'
import {monkeyDay,act} from '../../src/world/monkeyActs.js'
import {makePose} from '../../src/world/monkeyRig.js'
import {Vector3} from 'three'
import {northWalks} from '../../src/world/northWood.js'
import {gap} from '../../src/meadow/animalVisits.js'
const sky={rain:0,night:0}
test('the seven residents have different routines and alternate expressions',()=>{
  const sequences=new Set(),P=makePose(),spot={o:new Vector3(),f:new Vector3(0,0,1),n:new Vector3(0,1,0),gaze:null}
  for(let i=0;i<7;i++){
    const m=forestMonkey(i===4?'silver':'capuchin'),see=n=>m.root.getObjectByName(n).visible
    const list=Array.from({length:6},(_,j)=>monkeyDay(i,j))
    sequences.add(list.join(','))
    const visible=new Set()
    for(let j=0;j<70;j++){
      act(P,'eat',spot,j/10,7,i,i===4);m.set(P,.1,j/10)
      assert.notEqual(see('mouth'),see('smile'))
      visible.add(see('mouth'))
    }
    assert.equal(visible.size,2)
    for(const action of [...list,'wave'])if(action!=='roll'){
      act(P,action,spot,2,4,i,i===4);m.set(P,.05,2)
      assert.equal(see('persimmon'),action==='eat')
      assert.equal(see('maple'),action==='leaf')
    }
  }
  assert.equal(sequences.size,7)
})
test('six independent residents and one weather-gated Silver with a single reunion',()=>{
  const family=monkeyFamily()
  const player={n:northWalks[0].getPointAt(.71).normalize()}
  const live=()=>family.monkeys.filter(a=>a.active)
  assert.equal(family.monkeys.length,7)
  assert.ok(gatheringDay(18))
  family.update(.05,player,18,sky,'evening')
  assert.ok(live().length>=5&&[0,1,2,3,4].every(i=>live().some(a=>a.i===i)))
  const silver=live()[4].model
  for(let i=0;i<400;i++){
    family.update(.05,player,18,sky,'evening')
    for(const a of live())for(const b of live())if(a!==b)assert.ok(gap(a.n,b.n)>.215)
  }
  family.update(.05,player,18,{...sky,rain:.4},'evening')
  assert.equal(live().length,0)
  family.update(.05,player,18,sky,'evening')
  assert.equal(live()[4].model,silver)
  family.update(.05,player,19,sky,'day')
  assert.ok(!live().some(a=>a.i===4))
  family.hide()
})
test('a player interaction interrupts a routine once and hides safely at night',()=>{
  const f=monkeyFamily(),a=f.monkeys[0],p={n:a.points[1]}
  f.update(.05,p,1,sky,'day',false)
  assert.ok(f.greet(a,true))
  assert.equal(a.action,'eat')
  assert.ok(!f.greet(a,false))
  f.update(.05,p,1,sky,'night')
  assert.ok(!a.active)
  assert.ok(!f.greet(a,true))
})

test('Pip responds only during the shared encounter, then releases on departure',()=>{
  const f=monkeyFamily(),a=f.monkeys[0],p={n:a.points[1]}
  f.update(.05,p,1,sky,'day',false)
  const pip=a.points[2]
  f.dog(pip)
  f.update(.05,p,1,sky,'day')
  assert.equal(f.dog(pip),a)
  assert.ok(!f.greet(a,false))
  f.hide()
  assert.equal(f.dog(pip),null)
})

test('paired actions respect the shared cooldown and hide when rain starts',()=>{
  const f=monkeyFamily()
  const p={n:northWalks[0].getPointAt(.72).normalize()}
  f.update(.05,p,18,sky,'evening')
  const pair=f.monkeys.filter(a=>a.partner)
  assert.equal(pair.length,2)
  assert.equal(pair[0].partner,pair[1])
  assert.equal(pair[0].action,'eat')
  assert.ok(!f.greet(pair[0],true))
  f.update(.05,p,18,{...sky,kind:'drizzle'},'evening')
  assert.ok(f.monkeys.every(a=>!a.active&&!a.partner))
})

test('a clear trunk route takes the monkey up and back to a seated pose',()=>{
  const path=northWalks[1],point=path.getPointAt(.162).normalize()
  const tangent=path.getTangentAt(.162).cross(point).normalize()
  const tree={n:point.clone().addScaledVector(tangent,.065).normalize(),s:1,role:'edge'}
  const f=monkeyFamily([tree]),a=f.monkeys[0]
  assert.ok(a.climb)
  const p={n:point}
  let climbed=false,landed=false
  for(let j=0;j<450;j++){
    f.update(.05,p,1,sky,'day',false)
    if(a.bark>0)climbed=true
    if(climbed&&!a.bark&&a.action==='peek')landed=true
  }
  assert.ok(climbed&&landed)
  f.hide()
})
