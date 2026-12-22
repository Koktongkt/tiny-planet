import {approvedWalk} from '../../src/animation/villagerWalk.js'
import {liveMotion} from '../../src/animation/live.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {Bone,Vector3} from 'three'
import {walkAccents,walkingPersonality} from '../../src/animation/walkPersonality.js'
import {NPCS} from '../../src/talk/state.js'
import {cast} from '../../src/characters/villagers/cast.js'

const n=new Vector3(0,1,0),right=new Vector3(1,0,0)
function rig(){
  return Object.fromEntries(['head','chest','upL','upR','foL','foR'].map(key=>[key,new Bone()]))
}
function walk(name,flags={}){
  const st={batch:{},move:1,phase:1,...flags}
  const driver=walkingPersonality(name,false,()=>0)
  return (frames,active=true)=>{
    for(let i=0;i<frames;i++)driver.step(st,.05,active,n,right)
    const B=rig()
    driver.pose(B,st)
    return B
  }
}
test('only reviewed accents are enabled and reduced motion bypasses all',()=>{
  assert.deepEqual(Object.keys(walkAccents).sort(),Object.keys(cast).sort())
  assert.deepEqual(walkAccents,{
    Hana:'B',Daikichi:'C',Natsu:'B',Momo:'C',Oharu:'B',Ishi:'B',
    Koharu:'B',Mitsuki:'B',Yui:'B',Kenta:'B',Sota:'C',Aiko:'A',Mina:'B',Jiro:'B',Ren:'A',Tanabe:'B',
    Hoshino:'B',Masaru:'B',Mio:'B',Nagi:'B',Tetsuo:'B',Sachi:'B',Gonta:'B',Genji:'B',Suzu:'C',Kiko:'B',
    Shizuka:'B',Fuku:'B',Ume:'A',
  })
  assert.ok(Object.isFrozen(walkAccents))
  for(const name in cast){
    assert.equal(!!walkingPersonality(name,false),Object.hasOwn(walkAccents,name))
    assert.equal(walkingPersonality(name,true),null)
  }
})
test('a playful arm spread yields immediately to contact and has a cooldown',()=>{
  const step=walk('Momo')
  assert.equal(step(20).upR.rotation.z,0)
  assert.ok(step(57).upR.rotation.z>1)
  assert.equal(step(1,false).upR.rotation.z,0)
  assert.equal(step(80).upR.rotation.z,0)
  for(const flags of [{act:'play'},{greeting:true},{idleTime:1},{life:{fid:'look'}},{move:0},{life:{skip:1}},{life:{skid:1}}]){
    assert.equal(walk('Momo',flags)(77).chest.rotation.x,0)
  }
})
test('family glances follow a nearby partner and preserve grips',()=>{
  assert.equal(walk('Oharu')(77).head.rotation.y,0)
  const o={key:'fisherman',ready:true,n:new Vector3(.05,1,0).normalize()}
  NPCS.push(o)
  try{
    const B=walk('Oharu',{catchProp:{visible:true}})(77)
    assert.ok(B.head.rotation.y>0)
    assert.equal(B.upR.rotation.z,0)
    assert.equal(B.chest.rotation.x,0)
    assert.equal(walk('Natsu')(77).head.rotation.y,0)
    o.key='toddler'
    o.n.x*=-1
    assert.ok(walk('Natsu')(77).head.rotation.y<0)
    o.n.copy(right)
    assert.equal(walk('Natsu')(77).head.rotation.y,0)
    assert.equal(walk('Daikichi',{tool:'spatula'})(77).upR.rotation.z,0)
  }finally{NPCS.pop()}
})
test('basket stays level and the upward gaze resolves',()=>{
  const basket=new Bone()
  const B=walk('Hana',{life:{props:{basket}}})(77)
  assert.equal(B.chest.rotation.z+basket.rotation.z,0)
  assert.ok(B.head.rotation.x>.2)
  const step=walk('Ishi')
  assert.ok(step(77).head.rotation.x<0)
  assert.equal(step(60).head.rotation.y,0)
})

test('the final pass reaches both rig families, preserving each reviewed peak yaw',()=>{
  const other={key:'toddler',ready:true,n:new Vector3(-.06,1,0).normalize()}
  NPCS.push(other)
  try{
    const degrees={Hana:-18,Daikichi:-33,Natsu:-32,Momo:0,Oharu:-18,Ishi:-18,
      Yui:-24,Kenta:-24,Sota:-43.56,Aiko:-13,Mina:-28,Ren:-3,Tanabe:-26,Hoshino:-14,
      Tetsuo:-28,Gonta:-20,Genji:-10,Suzu:-36,Kiko:-24,Shizuka:-18,Fuku:-22,Ume:-6}
    for(const name in cast){
      other.key=name==='Natsu'?'toddler':'fisherman'
      const st={batch:!approvedWalk[name],life:{props:{basket:new Bone()}}}
      if(name==='Genji'||name==='Suzu'){
        st.act='millWalk'
        st.millCarry=name==='Genji'?'sack':'can'
      }
      // Tanabe and Kiko turn earlier than Sota's second look.
      const B=walk(name,st)(['Kiko','Tanabe'].includes(name)?75:77)
      for(const bone of Object.values(B))assert.ok(bone.quaternion.toArray().every(Number.isFinite),name)
      if(name in degrees)assert.ok(Math.abs(B.head.rotation.y*180/Math.PI-degrees[name])<1e-6,name)
      else assert.ok(B.head.rotation.y*(name==='Jiro'?1:-1)>0,name)
    }
  }finally{NPCS.pop()}
})

test('mill poses reserve the loaded arm and exclude other carrying actions',()=>{
  for(const [name,load] of [['Genji','sack'],['Suzu','can']]){
    const st={act:'millWalk',millCarry:load,move:1,phase:1,batch:{}}
    const driver=liveMotion(name,false)
    const f=new Vector3(0,0,1)
    const sample=()=>{
      driver.step(st,.05,n,f,true,true,false,false,'clear')
      const B=rig()
      B.upR.rotation.set(-.48,0,-.33)
      driver.finishWalk(B,st)
      assert.equal(B.upR.rotation.x,-.48)
      assert.equal(B.upR.rotation.z,-.33)
      return B.head.rotation.y
    }
    let moved=false
    for(let i=0;i<240;i++)if(sample())moved=true
    assert.ok(moved,name)
    st.millCarry='cart'
    for(let i=0;i<300;i++)assert.equal(sample(),0)
  }
})
