import test from 'node:test'
import assert from 'node:assert/strict'
import {Bone,Group,Vector3} from 'three'
import {advanceMotion} from '../../src/animation/controller.js'
import {footVelocity} from '../../src/animation/playerGait.js'
import {makePlayerContact} from '../../src/animation/playerContact.js'
import {terrainSupport} from '../../src/physics/support.js'

for(const fps of [30,60]){
  const dt=1/fps
  for(const limit of [1.35,1.25]){
    test('distance, light pressure, brake and blocking '+fps+' / '+limit,()=>{
      const st={phase:0}
      let v=0
      for(let i=0;i<fps*2;i++) v=footVelocity(v,.25,false,dt,limit)
      assert.ok(Math.abs(v-.22)<.0001)
      for(let i=0;i<fps*2;i++) v=footVelocity(v,1,true,dt,limit)
      assert.ok(Math.abs(v-limit)<.0001)
      const advance=d=>advanceMotion(st,d,dt,null,1,false,true,limit)
      for(let i=0;i<fps;i++) advance(limit*dt)
      assert.ok(Math.abs(st.phase-(limit===1.35?9.5:9.1))<1e-6)
      assert.equal(st.runK,1)
      const before=st.phase
      for(let i=0;i<fps;i++) advance(0)
      assert.equal(st.phase,before)
      assert.ok(st.stepK<.0001)
      let coast=0
      for(let i=0;i<fps;i++){v=footVelocity(v,0,false,dt,limit);coast+=v*dt}
      assert.ok(coast<.105)
      assert.equal(v,0)
    })
  }
  for(const speed of [.88,1.25]){
    test('planted boot stays against the same mark '+fps+' / '+speed,()=>{
      const frame=new Group(), B={}, pose=makePlayerContact()
      const add=(key,parent,x,y,z)=>{const bone=B[key]=new Bone();parent.add(bone);bone.position.set(x,y,z)}
      frame.scale.setScalar(1)
      const rig=new Group();rig.scale.setScalar(.89);frame.add(rig)
      add('root',rig,0,0,0);add('hips',B.root,0,.16,0);add('chest',B.hips,0,.05,0)
      for(const k of ['L','R']){
        const side=k==='L'?-1:1
        add('th'+k,B.hips,.03*side,-.01904,.004)
        add('sh'+k+'n',B['th'+k],.001*side,-.05088,.003)
        add('ft'+k,B['sh'+k+'n'],.001*side,-.04608,-.003)
      }
      const st={phase:0,footFrame:frame,stepK:1}
      const z=new Vector3()
      let prev=null,count=0,worst=0
      for(let i=0;i<fps*6;i++){
        frame.position.z+=speed*dt
        advanceMotion(st,speed*dt,dt,null,1,false,true,1.25)
        pose(B,st,{})
        const a=st.phase/(Math.PI*2)
        const planted=Math.abs(a-Math.round(a))<.5*.09696*.36*.89/st.stepLength
        const here=B.ftL.getWorldPosition(z).z
        if(planted && prev!=null){count++;worst=Math.max(worst,Math.abs(here-prev))}
        prev=planted?here:null
      }
      assert.ok(count>=2 && worst<.001)
      // Rotate in place through the middle of stance, then release to sit.
      st.phase=0
      st.footFrame=null
      pose(B,st,{})
      st.footFrame=frame
      pose(B,st,{})
      const mark=B.ftL.getWorldPosition(new Vector3())
      frame.rotation.y=.12
      pose(B,st,{})
      assert.ok(B.ftL.getWorldPosition(z).distanceTo(mark)<.001)
      st.footGround=terrainSupport((z,x)=>.12*z+.05*x,{x:.89,y:.89,z:.89})
      pose(B,st,{})
      assert.ok(B.ftL.getWorldPosition(z).toArray().every(Number.isFinite))
      B.thL.rotation.x=.42
      st.act='sit'
      pose(B,st,{})
      assert.equal(B.thL.rotation.x,.42)
    })
  }
}
