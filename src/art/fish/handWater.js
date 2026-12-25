// The hooked fish and its water in the try-out (?fishing=hands): seen under the surface while it swims, then hanging
// from the line, kicking. No net. Everything here belongs to one cast and is released with it.
import * as T from 'three'
import {buildFishGeometry} from './geometry.js'
import {fishMaterial,fishInkMaterial,fishHullGeometry} from './material.js'
import {fishSwim,newSwim,struggle} from '../../systems/handline.js'
import {makeSplash} from './splash.js'

const WIGGLE='transformed.z += sw * 0.085; transformed.x += abs(sw) * 0.01;'
// Swings the body sideways and draws the tail in by the same turn, so a hard bend never stretches the fish.
const FLEX=`float reach=max(fu,.01),off=clamp((sin(uPhase-fu*3.4)*uAmp*.17+uBend*.6)*bendW,-.72*reach,.72*reach);
  transformed.z+=off/uWide;transformed.x+=reach-sqrt(reach*reach-off*off);`
const FLEX_HEAD='uniform float uPhase,uAmp,uBend,uWide;'

const WIDE=1.55 // the painted flank, laid flat, reads as a back from above

export function makeHandWater(id,size){
  const root=new T.Group(),owned=[],own=x=>{owned.push(x);return x},geo=buildFishGeometry(id,'fine')
  const length=T.MathUtils.clamp(.065+size*.0014,.075,.218),u={uPhase:{value:0},uAmp:{value:.5},uBend:{value:0},uWide:{value:1}}
  // The same painted fish as everywhere else, with its own tail beat in place of the shared idle wiggle.
  function painted(mat,key,after){
    own(mat).onBeforeCompile=sh=>{
      fishMaterial().onBeforeCompile(sh)
      Object.assign(sh.uniforms,u)
      sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\n'+FLEX_HEAD).replace(WIGGLE,FLEX)
      if(after)sh.fragmentShader=sh.fragmentShader.replace('#include <opaque_fragment>',after+'\n#include <opaque_fragment>')
    }
    mat.customProgramCacheKey=()=>'tp-fish-'+key
    return mat
  }
  const under=[['shade',.34,'outgoingLight=vec3(.02,.1,.12);'],['sunk',.94,'outgoingLight=mix(outgoingLight,vec3(.03,.2,.24),.3);']].map(([key,opacity,after],i)=>{
    const mesh=new T.Mesh(geo,painted(new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity,depthWrite:false,
      polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-300}),key,after)) // stays visible where a river slopes
    mesh.raycast=()=>{};mesh.renderOrder=i+1;mesh.frustumCulled=false
    root.add(mesh)
    return {mesh,opacity}
  })
  const hang=new T.Group(),body=new T.Mesh(geo,painted(fishMaterial().clone(),'hung'))
  const ink=own(fishInkMaterial(.002).clone());Object.assign(ink.uniforms,u);ink.vertexShader=FLEX_HEAD+ink.vertexShader.replace(WIGGLE,FLEX)
  body.add(new T.Mesh(fishHullGeometry(geo),ink));body.scale.setScalar(length)
  body.rotation.z=Math.PI/2;body.position.y=-.026-length*.5 // nose up on the hook
  const trace=new T.Mesh(own(new T.CylinderGeometry(.0011,.0011,.03,5)),own(new T.MeshBasicMaterial({color:'#fbf8f0'})))
  trace.position.y=-.014
  hang.add(body,trace);root.add(hang)
  hang.traverse(o=>{o.raycast=()=>{};o.frustumCulled=false})

  const splash=makeSplash(),v=newSwim(),at=new T.Vector3(),inverse=new T.Quaternion(),tail=new T.Vector3()
  let beat=0,was='',mark='',last=-9,trail=0,drip=0,clock=0
  function water(bob,s,dt,L){
    clock+=dt
    at.copy(bob.position).sub(splash.root.position).applyQuaternion(inverse)
    const x=at.x+v.x,z=at.z+v.z,nx=Math.sin(v.a),nz=-Math.cos(v.a),tx=x-nx*L*.5,tz=z-nz*L*.5,big=.6+Math.min(1,L/.24)*.6
    const now=s.state+(s.run?s.run.way+s.run.n:'')
    if(s.state!=='caught')splash.level=at.y+(s.dip||0)
    if(now!==mark){
      if(s.state==='bite')splash.burst(at.x,at.z,.05*big)
      if(s.state==='reel'&&was==='bite')splash.burst(x,z,.085*big)
      if(s.run)splash.burst(x,z,(s.run.way==='dive'?.075:.09)*big,nx,nz,s.run.way==='dive'?0:.6)
      if(s.state==='slipped')splash.burst(tx,tz,.08*big,-nx,-nz,.7)
      if(s.state==='caught')splash.burst(at.x,at.z,.11*big)
      mark=now;was=s.state
    }
    if(s.state==='wait'&&s.spook>.95&&clock-last>.5){splash.burst(tx,tz,.06*big,-nx,-nz,.7);last=clock}
    if(s.state==='wait'&&s.nibble>.85&&clock-last>.4){splash.swirl(at.x,at.z,.05);last=clock}
    const step=Math.floor(v.phase/Math.PI),slap=step!==beat;beat=step
    const hard=s.run&&s.run.way!=='dive'?.55+.45*s.run.stamina:s.state==='lift'?.9:0
    if(slap&&hard&&clock-last>.17){
      // Each beat of the tail throws water back and to that side.
      const side=step%2?1:-1,g=s.run?.against||0
      splash.burst(tx,tz,(.036+.03*g)*hard*big,-nx*.6+nz*side*.8,-nz*.6-nx*side*.8,.8);last=clock
    }
    trail-=dt
    if(trail<=0){
      if(s.run?.way==='dive'){splash.swirl(at.x,at.z,.06*big);trail=.24}
      else if(s.run||s.state==='slipped'&&s.t<.8){splash.trail(tx,tz,(.022+.02*Math.random())*big);trail=.055}
      else if(s.state==='reel'&&s.rate>.2){splash.trail(x,z,.026*big);trail=.17}
    }
  }
  function draw(bob,s,dip,dt,yaw=-.9){
    const scale=bob.scale.x,L=length*scale,land=s.state==='caught'
    if(root.parent!==bob){
      bob.add(root);bob.parent.add(splash.root)
      splash.root.position.copy(bob.position);splash.root.quaternion.copy(bob.quaternion);inverse.copy(bob.quaternion).invert()
    }
    const live=s.state!=='cast'&&s.state!=='ready'
    root.visible=splash.root.visible=live
    if(!live){splash.root.position.copy(bob.position);return}
    if(s.state==='wait'&&s.t<.1)splash.root.position.copy(bob.position)
    if(!land)fishSwim(v,s,dt,L)
    s.dip=dip
    water(bob,s,dt,L)
    const t=s.t,kick=struggle(t)
    // In the air it whips from one side to the other rather than swimming.
    u.uWide.value=land?1:WIDE;u.uPhase.value=land?t*24:v.phase;u.uAmp.value=land?.5*kick:v.amp;u.uBend.value=land?.62*kick*Math.sin(t*21):v.bend
    under.forEach(({mesh,opacity},i)=>{
      const top=i===1,deep=s.deep||0
      mesh.visible=!land&&v.show>.02
      mesh.material.opacity=opacity*v.show
      mesh.position.set(v.x/scale-(top?0:.012),.005+dip/scale+(top?.004:0)+(s.state==='lift'?.012:0),v.z/scale+(top?0:.014))
      mesh.rotation.y=Math.PI/2-v.a
      mesh.scale.set(length,length*.16,length*WIDE).multiplyScalar(1-.22*deep)
    })
    hang.visible=land
    if(land){
      hang.rotation.set(.13*kick*Math.sin(t*10.5+1),Math.atan2(-Math.sin(yaw),-Math.cos(yaw))+.65+.45*Math.sin(t*2.6)+.25*kick*Math.sin(t*15),.2*kick*Math.sin(t*10.5)+.2*Math.exp(-t*1.4)*Math.sin(t*6))
      drip-=dt
      if(drip<=0){
        // Water runs off it, more at first and with every kick.
        hang.updateWorldMatrix(true,false)
        tail.set((Math.random()-.5)*.02,-.03-length*(.4+.75*Math.random()),0).applyMatrix4(hang.matrixWorld)
        splash.root.worldToLocal(tail)
        splash.drip(tail.x,tail.y,tail.z,.05+.07*kick);drip=(.018+.05*Math.min(1,t/1.6))/(.5+kick)
      }
    }
    splash.step(dt)
  }
  return {draw,dispose(){root.removeFromParent();splash.dispose();for(const x of owned)x.dispose()}}
}
