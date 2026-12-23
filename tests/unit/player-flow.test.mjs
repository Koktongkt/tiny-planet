import test from 'node:test'
import assert from 'node:assert/strict'
import {Bone,Group,Vector3} from 'three'
import {advanceMotion} from '../../src/animation/controller.js'
import {footVelocity} from '../../src/animation/playerGait.js'
import {makePlayerContact} from '../../src/animation/playerContact.js'
import {playerFlow,followThrough} from '../../src/animation/playerFlow.js'

for(const fps of [30,60]){
  const dt=1/fps
  test('jog, turn, braking, recovery and protected actions at '+fps,()=>{
    const frame=new Group(), B={}, flow=playerFlow(), contact=makePlayerContact()
    const rig=new Group();rig.scale.setScalar(.89);frame.add(rig)
    const bone=(name,parent,x=0,y=0,z=0)=>{
      B[name]=new Bone();parent.add(B[name]);B[name].position.set(x,y,z)
    }
    bone('root',rig);bone('hips',B.root,0,.16);bone('chest',B.hips);bone('head',B.chest)
    for(const k of ['L','R']){
      const side=k==='L'?-1:1
      bone('up'+k,B.chest);bone('fo'+k,B['up'+k])
      bone('th'+k,B.hips,.03*side,-.01904,.004)
      bone('sh'+k+'n',B['th'+k],.001*side,-.05088,.003)
      bone('ft'+k,B['sh'+k+'n'],.001*side,-.04608,-.003)
    }
    const st={footFrame:frame,phase:0,stepK:0,turn:0},L={}
    const hair=new Float32Array(12)
    let v=0, prev=null, count=0, maxClosure=0
    function tick(input,run){
      for(const b of Object.values(B))b.rotation.set(0,0,0)
      B.root.position.y=B.hips.position.x=0
      v=footVelocity(v,input,run,dt)
      frame.position.z+=v*dt
      advanceMotion(st,v*dt,dt,null,1,false,run,1.25)
      const phase=st.phase
      L.flow=flow(B,st,L,dt)
      contact(B,st,L)
      followThrough({},L.flow,hair.fill(0))
      assert.equal(st.phase,phase)
      assert.ok(Math.abs(hair[8])<=.003001)
      assert.ok(Number.isFinite(B.ftL.getWorldPosition(new Vector3()).z))
      return L.flow
    }
    for(let i=0;i<fps*2;i++)tick(1,false)
    for(let i=0;i<fps*5;i++){
      tick(1,true)
      const a=st.phase/(Math.PI*2)
      const here=B.ftL.getWorldPosition(new Vector3())
      if(Math.abs(a-Math.round(a))<.5*.09696*.36*.89/st.stepLength){
        if(prev){count++;assert.ok(here.distanceTo(prev)<.001)}
        prev=here
      }else prev=null
    }
    assert.ok(count>=2)
    st.turn=7
    for(let i=0;i<fps/4;i++)tick(1,true)
    assert.ok(L.flow.turn>.5)
    st.turn=0
    for(let i=0;i<fps;i++)maxClosure=Math.max(maxClosure,tick(0,false).closing)
    assert.ok(maxClosure>.8 && L.flow.closing===0 && v===0)
    for(let i=0;i<fps;i++)tick(1,true)
    while(!L.flow.closing && v>0)tick(0,false)
    for(let i=0;i<fps/5;i++)tick(1,true)
    assert.equal(L.flow.closing,0)
    for(const act of ['sit','ride_bike','cast','water']){
      st.act=act
      assert.equal(tick(0,false),null)
    }
    st.act=null;L.skid=1
    assert.equal(tick(1,true),null)
    L.skid=0;L.skip=1
    assert.equal(tick(1,true),null)
    L.skip=0;st.refined=false
    assert.equal(tick(1,true),null)
  })
}
