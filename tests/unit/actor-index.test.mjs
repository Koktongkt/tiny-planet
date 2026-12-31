import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {makeActorSpace} from '../../src/physics/actorSpace.js'

const flat=(x,z=0)=>new Vector3(x,0,z)

test('the first registered contact wins even when reached last on the step',()=>{
  const space=makeActorSpace()
  space.place('right',flat(.3),.09)
  space.place('left',flat(-.3),.09)
  space.place('walker',flat(-.7),.1)
  assert.ok(space.place('walker',flat(.7),.1,null,false))
  assert.equal(space.touched('walker'),'right')
  assert.ok(space.remove('right'))
  assert.equal(space.remove('right'),false)
  space.place('right',flat(.3),.09)
  space.place('walker',flat(-.7),.1)
  assert.ok(space.place('walker',flat(.7),.1,null,false))
  assert.equal(space.touched('walker'),'left')
})

test('position copies, wider bodies, rejected warps and removals take effect immediately',()=>{
  const space=makeActorSpace(), p=flat(-3)
  space.place('actor',p,.04)
  p.x=3
  assert.equal(space.available(flat(-3),.08),false)
  assert.equal(space.available(p,.08),true)
  for(let i=-8;i<=8;i++)space.place(i,flat(i*.3,1),.07)
  space.place('actor',p,.26)
  assert.equal(space.available(flat(2.7),.05),false)
  assert.equal(space.available(flat(2.69),.05),true)
  assert.equal(space.available(flat(-3),.08),true)
  // A warp whose entire replacement ring is blocked keeps its destination.
  assert.ok(space.place('actor',flat(-2.4,1),.1,()=>false))
  assert.equal(space.touched('actor'),null)
  space.remove(-8)
  assert.equal(space.available(flat(-2.4,1),.05),false)
  assert.equal(space.available(flat(3),.05),true)
  space.clear()
  assert.equal(space.available(flat(-2.4,1),.05),true)
  assert.equal(space.remove('actor'),false)
})

// A linear reference in registration order. Track accepted positions,
// including automatic slides and spawns, independently of the index.
function firstHit(bodies,owner,a,b,r,inv){
  const step=b.clone().sub(a), len=step.lengthSq()
  for(const [id,body] of bodies){
    if(id===owner)continue
    const rel=body.p.clone().sub(a), limit=(r+body.r)*inv
    const u=len?Math.max(0,Math.min(1,rel.dot(step)/len)):0
    if(rel.addScaledVector(step,-u).lengthSq()<limit*limit-1e-13)return id
  }
  return null
}

for(const sphere of [true,false])test('seeded live contacts and availability match a full scan on '+(sphere?'planet':'floor'),()=>{
  const R=sphere?10.4:1, inv=1/R, space=makeActorSpace(R,sphere), bodies=new Map()
  let seed=35193
  const random=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32
  const position=()=>{
    const p=flat(Math.round(random()*12-6)*.24,random()*2-1)
    return sphere?p.setY(R).normalize():p
  }
  let contacts=0,warps=0,occupied=0
  for(let i=0;i<1800;i++){
    const owner=Math.floor(random()*45)
    if(i===900){space.clear();bodies.clear()}
    if(i%7===0)assert.equal(space.remove(owner),bodies.delete(owner))
    const p=position(), r=.04+.145*random(), prev=bodies.get(owner)?.p??p
    const warp=prev.distanceTo(p)>1.5*inv
    const hit=firstHit(bodies,owner,warp?p:prev,p,r,inv)
    if(warp)warps++
    else if(hit!==null)contacts++
    assert.equal(space.place(owner,p,r,q=>q.z<.9*inv,i%2===0),hit!==null)
    assert.equal(space.touched(owner),warp?null:hit)
    bodies.set(owner,{p:p.clone(),r})
    const at=position(), free=firstHit(bodies,owner,at,at,.13,inv)===null
    assert.equal(space.available(at,.13,owner),free)
    if(!free)occupied++
  }
  assert.ok(contacts>100&&warps>100&&occupied>100)
})
