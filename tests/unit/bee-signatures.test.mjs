import test from 'node:test'
import assert from 'node:assert/strict'
import {Bone,Group,Vector3} from 'three'
import {familyLife} from '../../src/animation/beeMotion.js'
import {makeSignature,signatureSpeed,signatures} from '../../src/animation/beeSignatures.js'
import {installIdle} from '../../src/animation/idle.js'
import {installWork} from '../../src/animation/work.js'
import {liveMotion} from '../../src/animation/live.js'
import {makeWalk,walkProfile} from '../../src/animation/villagerWalk.js'

function fixture(){
  const obj=new Group(),B={},S={hipY:.135,knY:.082,anY:.034,lr:[.042]}
  function joint(name,parent,x=0,y=0){
    const b=B[name]=new Bone()
    parent.add(b)
    b.position.set(x,y,0)
  }
  joint('root',obj)
  joint('chest',B.root,0,.19)
  joint('head',B.chest,0,.12)
  for(const side of ['L','R']){
    const x=side==='L'?-.06:.06
    joint('up'+side,B.chest,x,.05)
    joint('fo'+side,B['up'+side],0,-.06)
    S['el'+side]=new Vector3(x,.18,0)
    S['hd'+side]=new Vector3(x,.12,0)
    joint('th'+side,B.root,x,.135)
    joint('sh'+side+'n',B['th'+side],0,-.053)
    joint('ft'+side,B['sh'+side+'n'],0,-.048)
  }
  const refs={},scene=new Group()
  for(const name of ['visitor','jar','cloth','hive','fruit','flower','bloom','farmHat','farmBag','farmDress','bagStrap']){
    const node=refs[name]=new Group()
    scene.add(node)
    node.position.set(.08,.19,.1)
  }
  return {obj,B,S,refs}
}

for(const [id,[title,length]] of Object.entries(signatures)){
  test(id+' '+title,()=>{
    const {obj,B,S,refs}=fixture()
    const kid=id.startsWith('C'),name=kid?'Koharu':'Mitsuki'
    const pilot=makeWalk(S,walkProfile(name,1),kid?.696:.995)
    const s={obj,pilot,contextual:true,t:0,move:0,phase:0,motionDriver:liveMotion(name,false)}
    installIdle(s,name,false,()=>0)
    installWork(s,name,false)
    const clip=makeSignature(id,refs),pose=familyLife(kid)
    const samples=new Set(),bones=Object.values(B)
    let distance=0,air=0,above=false
    for(let frame=0;frame<=length*20;frame++){
      const t=frame/20,d=signatureSpeed(id,t,s)/20
      distance+=d
      clip.step(s,t,.05,d)
      for(const b of bones)b.rotation.set(0,0,0)
      B.root.position.set(0,0,0)
      pose(B,s,.05,t,refs,null,null,S)
      const values=bones.flatMap(b=>b.quaternion.toArray().concat(b.position.toArray()))
      assert.ok(values.every(Number.isFinite))
      samples.add(values.map(x=>x.toFixed(3)).join())
      if(B.root.position.y>.002&&!above)air++
      above=B.root.position.y>.002
      if(id==='C8'&&frame===30)assert.equal(s.life.open,0)
      if(id==='C9'){
        const hand=B.foR.localToWorld(S.hdR.clone().sub(S.elR))
        assert.ok(hand.distanceTo(refs.flower.position)<1e-6)
      }
    }
    assert.ok(samples.size>15)
    assert.equal(distance>0,['C1','C3','C5'].includes(id))
    assert.equal(air,id==='C5'?3:id==='C6'?1:0)
    assert.equal(s.act==='sit',id==='B8'||id==='C7')
    s.talking=true
    for(const b of bones)b.rotation.set(0,0,0)
    pose(B,s,.05,2,refs,null,null,S)
    assert.ok(bones.every(b=>b.quaternion.w===1))
  })
}
