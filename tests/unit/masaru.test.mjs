import test from 'node:test'
import assert from 'node:assert/strict'
import {Object3D,Vector3} from 'three'
import {cues,duration,masaruLife,masaruPause} from '../../src/animation/masaru.js'
import {handoffOwner,handoffPoint} from '../../src/animation/handoff.js'
import {response,secondaryMotion} from '../../src/animation/secondary.js'

function pose(act,t,mem={},extra={}){
  const B=Object.fromEntries(['head','chest','upL','upR','foL','foR'].map(k=>[k,new Object3D()]))
  const st={act,actionTime:t,move:0,...extra}
  masaruLife(B,st,.05,t,{},mem)
  return {B,f:st.life,c:st.masaru}
}
const checks={
  glasses:({c})=>c.adjust===1,
  pockets:({c})=>c.pat===1,
  look:({B})=>B.head.rotation.y>.3,
  wave:({B})=>B.upR.rotation.z<-.65&&B.foR.rotation.z>.4,
  bow:({B})=>B.chest.rotation.x>.38&&B.head.rotation.x>.15,
  listen:({B})=>B.head.rotation.x>.13&&B.head.rotation.y>.2,
  sit:({B})=>B.head.rotation.y>.2,
  content:({f})=>f.arc===1,
  focus:({f})=>f.brow<0&&f.squint>.4&&f.gy===-1,
  confused:({B,f})=>f.brow>.004&&B.head.rotation.z>.15,
  surprise:({B,f})=>f.wide===1&&B.chest.rotation.x<0,
  shy:({c,f})=>c.scratch===1&&f.blush===2,
  sleepy:({B,f})=>!f.open&&B.foL.rotation.x< -1,
  laugh:({f,B})=>f.arc===1&&f.blush===1&&B.chest.rotation.x!==pose('laugh',1.2).B.chest.rotation.x,
  ledger:({c})=>c.book===1&&c.write===1&&c.pen===1,
  pencil:({c})=>c.scratch===1&&c.face==='surprise'&&!c.pen,
  note:()=>handoffOwner('note',1.5)==='parent'&&handoffOwner('note',1.8)==='child',
}
for(const [name,end] of Object.entries(duration)){
  test('Masaru / '+name,()=>{
    assert.ok(checks[name](pose(name,({sleepy:1.6,pencil:6,ledger:4.5})[name]||1)))
    const {c}=pose(name,end)
    for(const k of ['weight','book','pen','left','right','write','adjust','pat','scratch','scan'])assert.equal(c[k],0,k)
  })
}
test('Missing pencil follows the search, discovery and return in order',()=>{
  const at=t=>cues('pencil',t)
  assert.equal(at(1.5).book,1)
  assert.equal(at(2.3).pat,1)
  assert.equal(at(4).scan,1)
  assert.deepEqual([5.6,6.1,7.1,7.85,11.4,15].map(t=>at(t).face),['confused','surprise','shy','laugh','focus','content'])
  for(let i=0;i<1580;i++){
    const c=at(i/100)
    if(c.write)assert.ok(c.left===1&&c.right===1&&c.book===1&&c.pen===1)
    if(c.pat||c.scratch)assert.equal(c.pen,0)
  }
})
test('The note stays in the receiving hand after the exchange',()=>{
  const at=t=>handoffPoint(new Vector3(),'note',t,new Vector3(),new Vector3(1,0,0)).x
  assert.equal(at(1),0)
  assert.ok(Math.abs(at(1.75)-.5)<1e-6)
  assert.equal(at(4),1)
})
test('Quiet pauses respect interruption and the five-minute pencil cooldown',()=>{
  const choose=masaruPause(()=>0)
  assert.equal(choose(0,false),null)
  assert.equal(choose(0,true),'pencil')
  assert.equal(choose(10,true),null)
  assert.equal(choose(60,true),'glasses')
  assert.equal(choose(301,true),'pencil')
  const mem={choose:()=> 'pencil'}
  for(let i=0;i<40;i++)pose(null,i*.05,mem)
  assert.equal(mem.pauseAction,'pencil')
  assert.equal(pose(null,2,mem,{move:.6}).c.book,0)
  assert.equal(mem.pauseAction,null)
})
test('Breeze reaches hair, sleeves, apron and sash through the shared springs',()=>{
  const drive=secondaryMotion('Masaru')
  const refs=Object.fromEntries(['hair','leftSleeve','rightSleeve','apron','sashEnds'].map(k=>[k,new Object3D()]))
  response('Masaru',drive(.04,0,0,0,1,0)).dress(refs)
  for(const ref of Object.values(refs))assert.ok(Math.abs(ref.rotation.x)>0)
})
