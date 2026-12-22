import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,Vector3,Bone} from 'three'
import {familyLife,familyDress,stepBee,labelPair} from '../../src/animation/beeMotion.js'
import {installIdle} from '../../src/animation/idle.js'
import {installWork,workTime} from '../../src/animation/work.js'
import {liveMotion} from '../../src/animation/live.js'
import {makeWalk,walkProfile} from '../../src/animation/villagerWalk.js'

const up=new Vector3(0,1,0),forward=new Vector3(0,0,1)
const rig={hipY:.135,knY:.082,anY:.034}
for(const name of ['Mitsuki','Koharu']){
  test(name+' uses actual travel, rejects placement jumps and brakes to rest',()=>{
    const pilot=makeWalk(rig,walkProfile(name,1),name==='Mitsuki'?.995:.696)
    const s={contextual:true,t:0,phase:0,move:0,pilot,motionDriver:liveMotion(name,false)}
    installIdle(s,name,false,()=>0)
    installWork(s,name,false)
    const tick=d=>{s.t+=1/60;stepBee(s,1/60,d,up,forward,{flat:true})}
    for(let i=0;i<60;i++)tick(pilot.speed*1.55/60)
    assert.ok(Math.abs(s.travel-pilot.speed*1.55)<1e-6)
    assert.ok(s.fast>.99&&s.liftBoost>0)
    const before=s.phase
    tick(1)
    assert.equal(s.phase,before)
    assert.ok(s.brake>0)
    for(let i=0;i<60;i++)tick(0)
    assert.ok(s.move<.001)
    s.act='look'
    for(let i=0;i<60;i++)tick(0)
    assert.ok(s.idleTime>0)
    s.talking=true
    tick(0)
    assert.equal(s.idleTime,0)
  })
}
test('label inspection keeps the lift, hold and release boundaries',()=>{
  for(const t of [0,1,2.7,4])assert.equal(workTime('labelCheck',t,.75),t)
  assert.ok(workTime('labelCheck',.5,.75)>.5)
})
test('label transfer has one owner and releases on interruption or separation',()=>{
  const actor=d=>{
    const obj=new Group()
    obj.position.x=d*.132
    return {obj,palm:new Vector3(d*.017,.195,.055),act:'passLabel',move:0,actW:1}
  }
  const parent=actor(1),child=actor(-1),tag=new Group(),root=new Group()
  root.add(tag)
  const link=labelPair(root,parent,child)
  link.update(tag,1.6)
  assert.equal(tag.userData.owner,'parent')
  link.update(tag,1.75)
  assert.equal(tag.userData.owner,'child')
  assert.ok(Math.abs(tag.position.x)<1e-6)
  for(const change of [{talking:true},{actW:0},{move:1},{act:'look'}]){
    const old={...child}
    Object.assign(child,change)
    link.update(tag,1.75)
    assert.equal(tag.visible,false)
    Object.assign(child,old)
  }
  child.obj.position.x=-.3
  link.update(tag,1.8)
  assert.equal(tag.visible,false)
})
test('hop has an airborne apex, compression on landing and full recovery',()=>{
  const pose=familyLife(true)
  const height=actT=>{
    const b=Object.fromEntries('root chest thL thR shLn shRn ftL ftR upL upR'.split(' ').map(k=>[k,new Bone()]))
    pose(b,{move:0,act:'hop',actT},1/60,0,{}, {},null,rig)
    return b.root.position.y
  }
  assert.ok(height(.52)>.06)
  assert.ok(height(.8)<0)
  assert.equal(height(1.3),0)
})
test('separate pigtails settle without leaving an offset in the bag or sleeves',()=>{
  const refs=Object.fromEntries('tuftL tuftR farmBag bagStrap leftSleeve rightSleeve'.split(' ').map(k=>[k,new Group()]))
  const motion={pitch:.3,cloth:.4,roll:.6,settle:.1}
  const st={secondary:{motion},move:1,phase:Math.PI/2}
  familyDress(refs,st,1/60)
  assert.notEqual(Math.abs(refs.tuftL.rotation.z),Math.abs(refs.tuftR.rotation.z))
  assert.notEqual(refs.bagStrap.rotation.z,0)
  st.move=0
  for(const k in motion)motion[k]=0
  for(let i=0;i<180;i++)familyDress(refs,st,1/60)
  assert.ok(Math.abs(refs.tuftR.rotation.z)<1e-6)
  assert.equal(refs.leftSleeve.scale.y,1)
  assert.equal(refs.bagStrap.rotation.z,0)
})
