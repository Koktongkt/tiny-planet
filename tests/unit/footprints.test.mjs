import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3,Vector4} from 'three'
import {FITTED_LAND,fillWalkers,footfall,HER_LAND,printStrength} from '../../src/world/footfall.js'
import {contact,makeWalk,walkProfile} from '../../src/animation/villagerWalk.js'

test('each step prints once, left and right in turn, at any frame rate',()=>{
  for(const hz of [20,30,60,120])for(const land of [HER_LAND,FITTED_LAND]){
    const m={},sides=[]
    for(let i=0;i<=5*hz;i++){const s=footfall(m,7.4*i/hz,land);if(s)sides.push(s)}
    assert.ok(Math.abs(sides.length-5*7.4/Math.PI)<=1)
    for(let i=1;i<sides.length;i++)assert.equal(sides[i],-sides[i-1])
  }
  const m={};footfall(m,0,0)
  assert.equal(footfall(m,40,0),0,'a warp prints nothing')
  assert.equal(footfall(m,40,0),0,'standing still prints nothing')
  assert.equal(footfall(m,20,0),0,'walking backwards prints nothing')
})
test('a villager prints the boot that has just touched down',()=>{
  const p=walkProfile('Ren',.5),m={}
  for(let phase=0;phase<20;phase+=.02){
    const side=footfall(m,phase,FITTED_LAND)
    if(!side)continue
    const u=phase/(2*Math.PI)-.25,foot=contact({},side<0?u:u+.5,p.support,1,1)
    assert.ok(foot.z>.45&&foot.y<.02,JSON.stringify(foot))
  }
  assert.ok(makeWalk({hipY:.135,knY:.082,anY:.034},p,1).stride>0)
})
test('the four nearest walkers part the grass and the rest cost nothing',()=>{
  const slots=[0,0,0,0].map(()=>new Vector4()),near=new Vector3(0,1,0)
  const people=[.5,.1,.4,.2,.3,.05,2].map((d,i)=>({key:i,n:new Vector3(d,1,0)}))
  const used=fillWalkers(slots,near,people,1,(v,o)=>v.set(o.n.x,0,0,1))
  assert.equal(used,4)
  assert.deepEqual(slots.map(s=>s.x).sort(),[.05,.1,.2,.3])
  assert.equal(fillWalkers(slots,near,people,1,()=>{},()=>false),0)
})
test('prints need damp ground and fade in a downpour',()=>{
  assert.equal(printStrength(0,0),0);assert.equal(printStrength(.1,0),0)
  assert.equal(printStrength(1,0),1)
  assert.ok(printStrength(1,1)<.4&&printStrength(.4,0)>.4)
})
