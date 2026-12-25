// Attached only to the active float. Borrow the same animal meshes as the
// museum. The private effects are released together on cancel or landing.
import * as T from 'three'
import {buildFishGeometry} from './geometry.js'
import {fishMaterial,fishInkMaterial,fishHullGeometry} from './material.js'
import {fishSwim,newSwim} from '../../systems/handline.js'

// The try-out's fish under the surface: its own colours sunk into the water, with a tail that beats as hard as it swims.
function swimmer(root,geo,own,length){
  const u={uPhase:{value:0},uAmp:{value:.5},uBend:{value:0}},parts=[]
  for(const [dark,opacity] of [[1,.34],[0,.94]]){
    const mat=own(new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity,depthWrite:false,
      polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-300})) // stays visible where a river slopes
    // Same painted pattern as the fish in her hands, with this one's own tail beat in place of the idle wiggle.
    mat.onBeforeCompile=sh=>{
      fishMaterial().onBeforeCompile(sh)
      Object.assign(sh.uniforms,u)
      sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nuniform float uPhase,uAmp,uBend;')
        .replace('transformed.z += sw * 0.085; transformed.x += abs(sw) * 0.01;','transformed.z+=(sin(uPhase-fu*3.4)*uAmp*.17+uBend*.6)*bendW;')
      sh.fragmentShader=sh.fragmentShader.replace('#include <opaque_fragment>',(dark?'outgoingLight=vec3(.02,.1,.12);':'outgoingLight=mix(outgoingLight,vec3(.03,.2,.24),.3);')+'\n#include <opaque_fragment>')
    }
    mat.customProgramCacheKey=()=>'tp-fish-swim'+dark
    const mesh=new T.Mesh(geo,mat);mesh.raycast=()=>{};mesh.renderOrder=dark?1:2;mesh.frustumCulled=false
    root.add(mesh);parts.push([mesh,opacity])
  }
  const v=newSwim()
  return (s,dt,dip,visible,scale)=>{
    const on=visible&&s.state!=='caught'
    if(on)fishSwim(v,s,dt,length*scale)
    u.uPhase.value=v.phase;u.uAmp.value=v.amp;u.uBend.value=v.bend
    parts.forEach(([mesh,opacity],i)=>{
      mesh.visible=on&&v.show>.02
      mesh.material.opacity=opacity*v.show
      const up=s.state==='lift'?.012:0
      mesh.position.set(v.x/scale-(i?0:.012),.005+dip/scale+i*.004+up,v.z/scale+(i?0:.014))
      mesh.rotation.y=Math.PI/2-v.a
      mesh.scale.set(length,length*.16,length*1.55)
    })
    return v
  }
}

export function makeWaterView(id,size,hands=false){
  const root=new T.Group(),owned=[]
  const own=x=>{owned.push(x);return x}
  function effect(geo,color,opacity=1){
    const mesh=new T.Mesh(own(geo),own(new T.MeshBasicMaterial({
      color,transparent:true,opacity,depthWrite:false,side:T.DoubleSide
    })))
    mesh.raycast=()=>{}
    root.add(mesh)
    return mesh
  }
  const length=T.MathUtils.clamp(.065+size*.0014,.075,.218)
  const geo=buildFishGeometry(id),body=new T.Mesh(geo,fishMaterial())
  body.add(new T.Mesh(fishHullGeometry(geo),fishInkMaterial(.002)))
  body.scale.setScalar(length)
  root.add(body)
  const shadow=new T.Mesh(geo,own(new T.MeshBasicMaterial({
    color:'#143d43',transparent:true,opacity:.52,depthWrite:false
  })))
  root.add(shadow)
  shadow.scale.set(length,.001,length*1.24)
  const ring=effect(new T.RingGeometry(.939,1,40),'#ecfff8')
  const tension=effect(new T.RingGeometry(.059,.066,40),'#ff9774')
  ring.rotation.x=tension.rotation.x=-Math.PI/2
  const drops=effect(new T.IcosahedronGeometry(.006,0),'#ddfff6')
  root.remove(drops)
  const spray=new T.InstancedMesh(drops.geometry,drops.material,7)
  spray.frustumCulled=false
  root.add(spray)
  const temp=new T.Object3D()
  const net=new T.Group()
  const hand=new T.Vector3(),axis=new T.Vector3(0,1,0),direction=new T.Vector3()
  let handle
  if(size>=55){
    handle=effect(new T.CylinderGeometry(.004,.005,1,8),'#a97043')
    handle.visible=false
    const rim=effect(new T.TorusGeometry(length*.65,.004,6,32),'#c09257')
    const bowl=effect(new T.SphereGeometry(length*.64,14,6,0,Math.PI*2,Math.PI/2,Math.PI/2),'#e6f3ce',.72)
    bowl.material.wireframe=true
    rim.rotation.x=Math.PI/2
    bowl.scale.y=.58
    net.add(rim,bowl)
    root.add(net)
  }
  const swim=hands&&swimmer(root,geo,own,length)
  function draw(bob,s,dip,leftForearm,grip,dt=.016){
    if(root.parent!==bob)bob.add(root)
    const phase=s.state,t=s.t
    const wait=phase==='wait',bite=phase==='bite',reel=phase==='reel'||phase==='lift',land=phase==='caught',miss=phase==='slipped'
    root.visible=phase!=='cast'&&phase!=='ready'
    if(!root.visible)return
    const fish=swim&&swim(s,dt,dip,true,bob.scale.x)
    const near=wait?Math.max(0,1-t/(s.wait*.84)):0
    const thrash=reel?Math.sin(9*t):0
    const away=miss?Math.min(1,t*1.6):0
    shadow.visible=!hands&&!land&&away<1
    shadow.material.opacity=(1-near)*(1-away)*.56
    shadow.position.set(s.side*(.46*length+near*.25+away*.29),.005+dip,near*.08+thrash*.018)
    shadow.rotation.y=(s.side>0?Math.PI:0)+Math.sin(t*6)*.24+away*Math.PI
    body.visible=land
    net.visible=land
    if(land){
      const swing=Math.sin(t*8)*Math.exp(-2*t)
      body.position.set(-length*.36,.004,-.003)
      body.rotation.set(.22*Math.sin(t*14),.24+swing*.3,size>=55?.12:.82+.25*swing)
      net.position.copy(body.position)
      net.position.y-=.008
      if(handle&&leftForearm&&grip){
        // Mirror the rig's right-hand socket in left forearm space, then
        // measure from that grip to the near edge of the net in float space.
        hand.copy(grip)
        hand.x*=-1
        leftForearm.localToWorld(hand)
        bob.worldToLocal(hand)
        direction.subVectors(net.position,hand)
        const span=Math.max(.001,direction.length()-length*.65)
        direction.normalize()
        handle.position.copy(hand).addScaledVector(direction,span*.5)
        handle.quaternion.setFromUnitVectors(axis,direction)
        handle.scale.y=span
        handle.visible=true
      }
    }
    const age=wait?(s.wait-t>.75?t-s.wait+1.21:t-s.wait+.63):reel?t%.58:t
    const running=hands&&reel&&(s.run||phase==='lift'),u=running?t%.34/.34:age/(wait?.38:.56)
    ring.visible=!land&&u>=0&&u<1
    // Its wake follows it, quick and small on a run.
    ring.position.set(running?fish.x/bob.scale.x:0,.004+dip,running?fish.z/bob.scale.x:0)
    ring.scale.setScalar(.016+Math.max(0,u)*(wait?.066:.128))
    ring.material.opacity=(1-u)*(wait?.6:.85)
    tension.visible=reel&&!s.hands
    tension.position.y=.006+dip
    tension.geometry.setDrawRange(0,6*Math.ceil(s.tension*40))
    tension.material.opacity=s.tension>.72?.96:.38
    tension.material.color.set(s.tension>.72?'#ff8568':'#fff5bd')
    const k=(running?t%.52:t)/.39,startled=wait&&s.spook>.5
    spray.visible=startled||(bite||land||miss||running)&&k<1
    if(spray.visible){
      for(let i=0;i<7;i++){
        const a=i*2.4+(running?Math.floor(t/.52):0),r=.023+(startled?1-s.spook:k)*(.07+.012*(i%3))
        temp.position.set(r*Math.cos(a),dip+(.21+.05*(i%3))*k*(1-k),r*Math.sin(a))
        temp.scale.setScalar(1-k)
        temp.updateMatrix()
        spray.setMatrixAt(i,temp.matrix)
      }
      spray.instanceMatrix.needsUpdate=true
    }
  }
  return {draw,dispose(){
    root.removeFromParent()
    spray.dispose()
    for(const x of owned)x.dispose()
  }}
}
