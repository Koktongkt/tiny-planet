import test from 'node:test'
import assert from 'node:assert/strict'
import {DOG_CFG} from '../../src/pets/dogConfig.js'
import {newFeet,stepFeet,gaitMix} from '../../src/pets/gait.js'
const hips=[[.04,.05],[-.04,.05],[.04,-.05],[-.04,-.05]]
const g=DOG_CFG.gait
test('Pip keeps the original slow walk and reduces fast trot cadence',()=>{
 const old={...g,pipRun:false}
 assert.deepEqual(gaitMix(old,.2),gaitMix(g,.2))
 const rate=(cfg,v)=>v*gaitMix(cfg,v).duty/gaitMix(cfg,v).stride
 assert.ok(rate(g,.98)<rate(old,.98)*.6)
 assert.ok(rate(g,2.4)>rate(g,.98))
})
for(const hz of [30,60,120])test('Pip planted paws, bounded swing and settle at '+hz+' Hz',()=>{
 for(const v of [.98,1.85,2.4,2.7]){
  const f=newFeet(hips),steps=Math.max(Math.ceil(120/hz),Math.ceil(v/hz/.032)),dt=1/hz/steps
  for(let i=0;i<hz*steps*2;i++){
   const prev=f.legs.map(l=>l.stance?l.z:null)
   stepFeet(f,hips,g,{v,w:0,dt})
   f.legs.forEach((l,k)=>{
    assert.ok(Math.abs(l.z-hips[k][1])<=g.reach)
    if(i&&l.stance&&prev[k]!=null)assert.ok(Math.abs(l.z-prev[k]+v*dt)<1e-8)
    if(l.stance)assert.equal(l.y,0)
   })
  }
  for(let i=0;i<hz*2;i++)stepFeet(f,hips,g,{v:0,w:0,dt:1/hz})
  assert.ok(f.legs.every((l,k)=>l.stance&&Math.abs(l.z-hips[k][1])<.002))
 }
})
