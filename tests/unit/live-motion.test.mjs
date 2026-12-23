import test from 'node:test'
import assert from 'node:assert/strict'
import {Bone,Vector3} from 'three'
import {approvedWalk} from '../../src/animation/villagerWalk.js'
import {batches} from '../../src/art/chibi/batches.js'
import {cast} from '../../src/characters/villagers/cast.js'
import {installIdle} from '../../src/animation/idle.js'
import {liveMotion} from '../../src/animation/live.js'

const names=['Mitsuki','Koharu','Masaru','Mio','Nagi',...Object.keys(approvedWalk), ...batches.flat().map(row=>row[1])]
test('both rig loaders have exactly one profile per villager',()=>{
  assert.equal(names.length,29)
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

for(const name of ['Mio','Nagi'])test(name+' shares the gust envelope, settles and keeps the grip fixed',()=>{
  function sample(reduced,talking=false){
    const driver=liveMotion(name,reduced)
    const st={act:'look',move:0,phase:0,t:0,actW:1,seaGust:1,shop:{action:'gust',u:.5}}
    const n=new Vector3(0,1,0),f=new Vector3(0,0,1)
    const rig={hair:new Bone(),leftSleeve:new Bone(),rightSleeve:new Bone(),apron:new Bone(),foR:new Bone()}
    function step(){
      for(let i=0;i<120;i++)driver.step(st,1/60,n,f,true,true,talking,false,'clear')
      rig.hair.rotation.set(0,0,0)
      driver.secondary.dress(rig)
      assert.equal(rig.foR.rotation.x,0)
      return [rig.hair.rotation.z,rig.leftSleeve.rotation.x,rig.rightSleeve.rotation.x,rig.apron.rotation.x]
    }
    const gust=step()
    st.seaGust=0
    assert.ok(step().every(v=>Math.abs(v)<.001))
    return gust
  }
  const normal=sample(false)
  assert.ok(normal.every(v=>Math.abs(v)>.001))
  assert.deepEqual(sample(true),normal.map(v=>v*.25))
  assert.ok(sample(false,true).every(v=>v===0))
})
