import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Group, Mesh, SphereGeometry, Box3 } from 'three'
import { newRestPose, stepRest, bendLeg, poseRest } from '../../src/pets/pipRest.js'
import { DOG_CFG } from '../../src/pets/dogConfig.js'

const awake = { lie:1, eyes:1 }, nap = { lie:1, eyes:0 }
function run(r, goal, seconds, hz=60, speed=0) {
  for(let i=0;i<Math.round(seconds*hz);i++) stepRest(r,goal,speed,1/hz)
  return r
}

test('Pip lowers his chest before his chin and lifts his head before walking', () => {
  for(const hz of [20,30,60,120]) {
    const r = run(newRestPose(),nap,.8,hz)
    assert.equal(r.fold,1)
    assert.ok(r.chin>0 && r.chin<.8)
    run(r,nap,1,hz)
    assert.equal(r.chin,1)
    run(r,awake,.4,hz)
    assert.equal(r.chin,0)
    assert.equal(r.fold,1)
    run(r,{},.25,hz,1.1)
    assert.equal(r.fold,0)
    assert.equal(r.age,0)
  }
})

test('dreams require sustained sleep, are independent and stop on interruption', () => {
  const r = run(newRestPose(),nap,5.3)
  assert.ok(r.dream>.99 && r.shift===1)
  const awakeRig = run(newRestPose(),awake,5.3)
  assert.equal(awakeRig.dream,0)
  const b = r.breath
  run(r,nap,.3)
  assert.notEqual(r.breath,b)
  run(r,awake,.05)
  assert.ok(r.shift*r.chin>.8)
  stepRest(r,nap,0,1/60,true)
  assert.equal(r.fold+r.chin+r.dream,0)
  assert.equal(run(r,{...nap,pant:1},6).chin,0)
  assert.equal(run(r,{...nap,roll:1},1).fold,0)
})

test('flexing never mutates borrowed geometry or uploads a steady pose again', () => {
  const source=new SphereGeometry(1,12,10), copy=source.clone()
  const pos=copy.attributes.position
  bendLeg(copy,source,true,1)
  assert.notDeepEqual(pos.array,source.attributes.position.array)
  const version=pos.version
  bendLeg(copy,source,true,1)
  assert.equal(pos.version,version)
  bendLeg(copy,source,true,0)
  assert.deepEqual(pos.array,source.attributes.position.array)
})

test('the four soles stay on the floor under tilt and only the dreaming paw lifts', () => {
  const source=new SphereGeometry(.4,12,10).translate(0,-.6,0)
  const skin={front:source.clone(),hind:source.clone()}
  const keys=['legFL','legFR','legRL','legRR']
  for(const t of [2,4,5.3,6]) {
    const r=run(newRestPose(),nap,t)
    const rig={body:new Group(),head:new Group(),torso:new Group(),curl:new Group()}
    rig.body.position.y=.043
    rig.body.rotation.x=.04
    for(const k of keys){
      const leg=rig[k]=new Group(), surface=new Group()
      rig.body.add(leg)
      leg.add(surface)
      surface.scale.set(.015,.067,.015)
      surface.add(new Mesh(k[3]==='F'?skin.front:skin.hind))
      leg.rotation.x=-1.3
    }
    poseRest(r,rig,DOG_CFG,skin,source)
    rig.body.updateMatrixWorld(true)
    for(const k of keys){
      const y=new Box3().setFromObject(rig[k],true).min.y
      assert.ok(Math.abs(y-(k==='legFL'?.007*r.dream:0))<1e-6,k)
    }
  }
})
