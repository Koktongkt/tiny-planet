import test from 'node:test'
import assert from 'node:assert/strict'
import {Bone,Vector3} from 'three'
import {approvedWalk} from '../../src/animation/villagerWalk.js'
import {batches} from '../../src/art/chibi/batches.js'
import {cast} from '../../src/characters/villagers/cast.js'
import {installIdle} from '../../src/animation/idle.js'
import {liveMotion} from '../../src/animation/live.js'

const names=[...Object.keys(approvedWalk), ...batches.flat().map(row=>row[1])]
test('both rig loaders have exactly one profile per villager',()=>{
  assert.equal(names.length,24)
  assert.deepEqual(Object.keys(cast).sort(),[...names].sort())
})

for(const name of names)test(name+' responds at a pause and yields to contact',()=>{
  const st={contextual:true,act:cast[name].beats[0],move:0,phase:0,t:0,actW:1}
  const clear=installIdle(st,name,false,()=>0)
  const tick=()=>st.stepIdle(.1,false,true,name==='Momo'?'browse':null,true)
  for(let i=0;i<10;i++)tick()
  assert.ok(st.idleTime>0)
  st.familyLink={}
  tick()
  assert.equal(st.idleTime,0)
  clear()
  assert.equal(st.stepIdle,undefined)

  function nod(reduced,flags){
    const driver=liveMotion(name,reduced)
    const B={root:new Bone(),head:new Bone()}
    new Bone().add(B.root)
    const n=new Vector3(0,1,0),f=new Vector3(0,0,1)
    const state={...st,act:'sit',familyLink:null,...flags}
    for(let i=0;i<35;i++)driver.step(state,1/60,n,f,true,true,false,false,'breezy')
    driver.pose(B,{hpL:{x:-.04}},state)
    assert.equal(B.root.position.length(),0)
    const hair=new Bone()
    driver.secondary.dress({hair})
    assert.ok(hair.quaternion.toArray().every(Number.isFinite))
    return B.head.rotation.x
  }
  const normal=nod(false)
  assert.ok(normal>0)
  assert.equal(nod(true),normal*.25)
  for(const flag of ['cartGrips','familyLink','holdBale','fishAction','sisterAct']){
    assert.equal(nod(false,{[flag]:true}),0)
  }
})
