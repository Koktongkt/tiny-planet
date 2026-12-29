// The hooked fish and its water: seen under the surface while it swims, then hanging
// from the line, kicking. No net. Everything here belongs to one cast and is released with it.
import * as T from 'three'
import {buildFishGeometry} from './geometry.js'
import {fishMaterial,fishInkMaterial,fishHullGeometry} from './material.js'
import {fishSwim,newSwim,struggle,LEAP} from '../../systems/handline.js'
import {makeSplash} from './splash.js'

const WIGGLE='transformed.z += sw * 0.085; transformed.x += abs(sw) * 0.01;'
// Swings the body sideways and draws the tail in by the same turn, so a hard bend never stretches the fish.
const FLEX=`float reach=max(fu,.01),off=clamp((sin(uPhase-fu*3.4)*uAmp*.17+uBend*.6)*bendW,-.72*reach,.72*reach);
  transformed.z+=off/uWide;transformed.x+=reach-sqrt(reach*reach-off*off);`
const FLEX_HEAD='uniform float uPhase,uAmp,uBend,uWide;'

const WIDE=1.55 // the painted flank, laid flat, reads as a back from above

// `hear(sound, size 0..1, side -1..1)` is told of each splash in the frame it is drawn, so the sound can never drift from it.
export function makeWaterView(id,size,hear=()=>{}){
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

  const splash=makeSplash(()=>{if(clock-tick>.09){tick=clock;loud('drip')}}),v=newSwim(),at=new T.Vector3(),inverse=new T.Quaternion(),tail=new T.Vector3()
  let beat=0,was='',mark='',last=-9,trail=0,drip=0,clock=0,thrash=.3,way=0,lineDrop=0,flew=false,tick=0,side=0
  // How much water: the fish's own size, times how hard this one hits.
  const heavy=T.MathUtils.clamp(.2+size/110,.2,1),loud=(name,k=1)=>hear(name,Math.min(1,heavy*k),side)
  function water(bob,s,dt,L){
    clock+=dt;side=T.MathUtils.clamp(((s.fx??.5)-.5)*1.3,-.7,.7)
    at.copy(bob.position).sub(splash.root.position).applyQuaternion(inverse)
    const x=at.x+v.x,z=at.z+v.z,nx=Math.sin(v.a),nz=-Math.cos(v.a),tx=x-nx*L*.5,tz=z-nz*L*.5,big=.6+Math.min(1,L/.24)*.6
    const now=s.state+(s.run?s.run.way+s.run.n:'')
    if(s.state!=='caught')splash.level=at.y+(s.dip||0)
    if(now!==mark){
      if(s.state==='bite'){splash.burst(at.x,at.z,(s.chase?.14:.05)*big);loud(s.chase?'breach':'slap',s.chase?1.2:.6);if(s.chase)splash.swirl(at.x,at.z,.18*big)}
      if(s.state==='reel'&&was==='bite'){splash.burst(x,z,.085*big);loud('slap',1.2)}
      if(s.run){splash.burst(x,z,(s.run.way==='dive'?.075:.09)*big,nx,nz,s.run.way==='dive'?0:.6);loud(s.run.way==='dive'||s.run.way==='bolt'?'plunge':'slap',s.run.way==='bolt'?.95:.8)}
      if(s.state==='slipped'){splash.burst(tx,tz,.08*big,-nx,-nz,.7);loud('plunge',.7)}
      if(s.state==='caught'){splash.burst(at.x,at.z,.11*big);loud('breach',1.1)}
      mark=now;was=s.state
    }
    if(s.state==='wait'&&s.spook>.95&&clock-last>.5){splash.burst(tx,tz,.06*big,-nx,-nz,.7);loud('slap',.7);last=clock}
    if(s.state==='wait'&&s.nibble>.85&&clock-last>.4){splash.swirl(at.x,at.z,.05);loud('drip');last=clock}
    const up=s.air>.04
    if(up!==flew){
      // Out in a tall crown of water, and back in with a bigger one.
      flew=up;const toward=s.way==='left'?-1:1
      splash.burst(at.x,at.z,(up?.1:.15)*big,0,0,0);splash.spray(at.x,at.z,(up?.12:.16)*big,up?14:24,toward,0,.35);splash.swirl(at.x,at.z,.16*big);loud(up?'breach':'plunge',up?1:1.25);last=clock
    }
    if(up)return
    const step=Math.floor(v.phase/Math.PI),slap=step!==beat;beat=step
    const left=s.run?.stamina??0,load=Math.max(0,s.flex?.x||0),g=s.run?.free?.4:s.run?.against||0,big2=big*(.85+.15*Math.min(2.5,s.heft||1))
    const hard=s.run&&s.run.way!=='dive'?.6+.4*left:s.state==='lift'?1:s.state==='reel'&&!s.sham?.3+.35*load:0
    if(slap&&hard&&clock-last>(s.run||s.state==='lift'?.13:.34)){
      // Each beat of the tail throws water back and to that side, higher the harder she holds it.
      const flick=step%2?1:-1
      splash.burst(tx,tz,(.04+.042*g)*hard*big2,-nx*.6+nz*flick*.8,-nz*.6-nx*flick*.8,.8);loud('slap',(.45+.55*g)*hard);last=clock
    }
    // Held hard, it breaks the surface and thrashes: the head comes up, then the whole body slaps down.
    thrash-=dt
    if(s.state==='reel'&&s.run&&s.run.way!=='dive'&&g>.35||s.state==='lift'){
      if(thrash<=0){
        const flop=Math.random()<.5?1:-1
        splash.burst(x+nx*L*.3,z+nz*L*.3,(.07+.04*left)*big2,nz*flop,-nx*flop,.45);loud('slap',1.1+.3*left)
        thrash=s.state==='lift'?.42:.5+.45*Math.random()
      }
    }else thrash=Math.max(thrash,.18)
    // A turn throws a fan of drops off the outside of the bend.
    const turn=Math.sign(s.vx||0)
    if(s.state==='reel'&&turn&&way&&turn!==way&&Math.abs(s.vx)>.12){splash.spray(x,z,.06*big2,9,nz*turn,-nx*turn,.7);splash.trail(x,z,.05*big);loud('drops');way=turn}
    else if(turn&&Math.abs(s.vx||0)>.12)way=turn
    // The tight line cuts the water and throws a little spray where it goes in.
    lineDrop-=dt
    if(lineDrop<=0&&s.state==='reel'&&load>.35){splash.drip(at.x,splash.level+.01,at.z,.05+.09*load);lineDrop=.11-.06*Math.min(1,load)}
    trail-=dt
    if(trail<=0){
      if(s.run?.way==='dive'){const early=s.run.t-(s.run.at||0)<.8;splash.swirl(at.x,at.z,(early?.075:.055)*big2);if(early)splash.spray(at.x,at.z,.02,2);trail=early?.17:.55} // then it sulks on the bottom
      else if(s.run||s.state==='slipped'&&s.t<.8){splash.trail(tx,tz,(.028+.024*Math.random())*big2);trail=.045}
      else if(s.state==='lift'){splash.trail(x,z,.05*big2);trail=.1}
      else if(s.state==='reel'&&s.rate>.2){splash.trail(x,z,.03*big);trail=.13}
    }
  }
  function draw(bob,s,dip,dt,yaw=-.9){
    const scale=bob.scale.x,L=length*scale,land=s.state==='caught',up=s.air>.04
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
    u.uWide.value=land||up?1:WIDE;u.uPhase.value=land||up?t*24:v.phase;u.uAmp.value=land?.5*kick:up?.45:v.amp;u.uBend.value=land?.62*kick*Math.sin(t*21):up?.6*Math.sin(t*17):v.bend
    under.forEach(({mesh,opacity},i)=>{
      const top=i===1,deep=s.deep||0
      mesh.visible=!land&&!up&&v.show>.02
      mesh.material.opacity=opacity*v.show
      mesh.position.set(v.x/scale-(top?0:.012),.005+dip/scale+(top?.004:0)+(s.state==='lift'?.012:0),v.z/scale+(top?0:.014))
      mesh.rotation.y=Math.PI/2-v.a
      mesh.scale.set(length,length*.16,length*WIDE).multiplyScalar(1-.22*deep)
    })
    hang.visible=land||up
    if(up){
      // Nose up as it leaves the water, over the top, and down head first.
      const k=(s.run.t-s.run.at-LEAP.rush)/LEAP.air,side=s.way==='left'?-1:1
      hang.rotation.set(0,Math.atan2(-Math.sin(yaw),-Math.cos(yaw))+.18*Math.sin(t*17),-side*(.35+2.1*k))
    }
    if(land)hang.rotation.set(.13*kick*Math.sin(t*10.5+1),Math.atan2(-Math.sin(yaw),-Math.cos(yaw))+.65+.45*Math.sin(t*2.6)+.25*kick*Math.sin(t*15),.2*kick*Math.sin(t*10.5)+.2*Math.exp(-t*1.4)*Math.sin(t*6))
    if(land||up){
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
