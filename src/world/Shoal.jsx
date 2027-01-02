// Fish shadows in the water near her (docs/fishing.md). The rules are in systems/shoal.js; this places the shoal on
// the real water, draws it in two instanced calls, and passes a cast's float to it. Lazy, and only with a rod.
import React,{useEffect,useMemo,useRef} from 'react'
import * as THREE from 'three'
import {useFrame} from '@react-three/fiber'
import {G} from '../game/store.js'
import {T,VIEW} from '../common.jsx'
import {HOME} from '../home/state.js'
import {R} from '../world.js'
import {riverNear} from './river.js'
import {planetRef} from '../common.jsx'
import {waterHere,surfaceOf,NEAR,FAR,swingOf} from '../game/castSites.js'
import {makeShoal,newStalker,stalk,MOST,gap} from '../systems/shoal.js'
import {rollFor} from '../systems/liveC.js'
import {makeSplash} from '../art/fish/splash.js'
import {activity} from '../collections/activity.js'
import {fishingCue} from '../ui/fish/fishingCue.js'
import {swell,waveHeight} from './harbourSwell.js'

const RINGS=14,DRIFT=3 // the last few mark where the river will carry the float
const CURRENT=.075 // units a second
function shadowMaterial(){
  return new THREE.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-300,uniforms:{night:{value:0}},
    // aFish: swim phase, how clearly it shows, how wide its mouth is, how hard it bends.
    vertexShader:`attribute vec4 aFish;varying vec2 vP;varying vec4 vF;
      void main(){vP=vec2(uv.x,uv.y*2.-1.);vF=aFish;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform float night;varying vec2 vP;varying vec4 vF;
      void main(){
        float u=vP.x,v=vP.y; // u: nose 0 to tail 1
        v-=(.05+.34*u*u)*sin(vF.x-u*3.6)*(.55+.45*u)+vF.w*u*u*.5;
        float body=.43*pow(max(0.,sin(3.1416*pow(clamp(u/.86,0.,1.),.62))),.8);
        float tail=smoothstep(.74,1.,u)*.62*step(u,.985-.13*(1.-abs(v)/.6));
        float fin=.3*exp(-pow((u-.36)/.07,2.))+.13*exp(-pow((u-.6)/.05,2.));
        float half_=max(body+fin*.8,max(tail,.055*step(.7,u)));
        float a=1.-smoothstep(half_-.1,half_+.05,abs(v));
        a*=1.-step(u,.17)*step(abs(v),vF.z*.3*(1.-u/.17)); // an open mouth
        a*=smoothstep(0.,.02,u)*vF.y;
        if(a<.02)discard;
        gl_FragColor=vec4(mix(vec3(.03,.2,.27),vec3(.012,.055,.11),night),a*.74);
        #include <colorspace_fragment>
      }`})
}
function ringMaterial(){
  return new THREE.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-320,uniforms:{night:{value:0}},
    // aRing: age 0..1, strength, and 1 for the mark where the float will land, 2 for the dots downstream of it.
    vertexShader:`attribute vec3 aRing;varying vec2 vP;varying vec3 vR;void main(){vP=uv*2.-1.;vR=aRing;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform float night;varying vec2 vP;varying vec3 vR;
      void main(){
        float d=length(vP),a;vec3 c=vec3(.95,1.,.98);
        if(vR.z>1.5){a=1.-smoothstep(.55,.85,d);c=vec3(1.,.98,.92);
        }else if(vR.z>.5){
          float dash=smoothstep(-.25,.05,cos(atan(vP.y,vP.x)*8.+vR.x*6.2832));
          a=dash*(1.-smoothstep(.07,.11,abs(d-.82)))+(1.-smoothstep(.13,.18,d));c=vec3(1.,.98,.92);
        }else{
          float r=.25+.7*sqrt(vR.x);
          a=(1.-smoothstep(.03,.075,abs(d-r)))*(1.-vR.x)+.55*(1.-smoothstep(.02,.06,abs(d-r*.55)))*(1.-vR.x)*(1.-vR.x);
        }
        a*=vR.y;if(a<.02)discard;
        gl_FragColor=vec4(c*(1.-.3*night),a);
        #include <colorspace_fragment>
      }`})
}
const m4=new THREE.Matrix4(),q=new THREE.Quaternion(),x=new THREE.Vector3(),pos=new THREE.Vector3(),scale=new THREE.Vector3(),none=new THREE.Matrix4().makeScale(0,0,0)
function surfaceAt(n,sea){
  const w=sea?{level:-.2}:waterHere(n);if(!w)return null
  return surfaceOf(w)+(sea||w.zone==='coast'||w.zone==='rocks'?waveHeight(n,swell):0)
}
// Lie flat on the water at n with local x along `dir` reversed (the nose is at uv 0).
function lay(mesh,i,n,dir,level,long,wide){
  x.copy(dir).negate();const z=pos.crossVectors(x,n).normalize();m4.makeBasis(x,n,z);q.setFromRotationMatrix(m4)
  mesh.setMatrixAt(i,m4.compose(pos.copy(n).multiplyScalar(level),q,scale.set(long,1,wide)))
}
export default function Shoal(){
  const own=useMemo(()=>{
    const plane=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),flat=plane.clone()
    const mesh=(geo,mat,count,name,size)=>{
      const o=new THREE.InstancedMesh(geo,mat,count),a=new THREE.InstancedBufferAttribute(new Float32Array(count*size),size)
      a.setUsage(THREE.DynamicDrawUsage);geo.setAttribute(name,a);o.frustumCulled=false;o.raycast=()=>{};return o
    }
    const fish=mesh(plane,shadowMaterial(),MOST+1,'aFish',4),rings=mesh(flat,ringMaterial(),RINGS+1+DRIFT,'aRing',3),splash=makeSplash()
    fish.renderOrder=1;rings.renderOrder=2;rings.count=RINGS+1+DRIFT
    for(let i=0;i<=RINGS+DRIFT;i++)rings.setMatrixAt(i,none)
    const root=new THREE.Group();root.add(fish,rings,splash.root)
    return {root,fish,rings,splash,pool:Array.from({length:RINGS},()=>({t:9,span:1})),next:0}
  },[])
  const big=useRef(newStalker())
  const state=useRef({drift:{flow:new THREE.Vector3()},dot:new THREE.Vector3(),float:new THREE.Vector3(),was:null,her:null,sailing:false,mark:0,spin:0,at:new THREE.Vector3()})
  const shoal=useMemo(()=>makeShoal({
    water:n=>{const w=waterHere(n);return !!w&&(!state.current.sailing||w.zone==='coast'||w.zone==='rocks')},
    roll:n=>{const zone=state.current.sailing?'sea':waterHere(n)?.zone,r=rollFor('fish-'+zone+'-shadow');return r&&G.fishHeard?.(zone)?{...r,eager:.5}:r}, // Margaret told them (stories/things/coastwork.js)
  }),[])
  useEffect(()=>{
    G.shoal=shoal;window.__shoal=shoal
    return ()=>{if(G.shoal===shoal)G.shoal=null;delete window.__shoal;own.splash.dispose();for(const o of [own.fish,own.rings]){o.geometry.dispose();o.material.dispose();o.dispose()}}
  },[shoal,own])
  useFrame((_,delta)=>{
    const P=window.__player,s=state.current,dt=Math.min(.05,delta),cast=G.ui.fish,reel=cast?.reel
    const on=!!P&&!HOME.inside&&!HOME.alt&&VIEW.mode==='follow'&&!!G.s.tools.rod
    own.root.visible=on
    if(!on||window.__fishPause)return
    s.sailing=!!P.sailing
    if(s.her&&gap(s.her,P.n)>1.5)shoal.clear() // she travelled
    const pace=s.her?gap(s.her,P.n)/Math.max(dt,.001):0;(s.her??=P.n.clone()).copy(P.n)
    const rush=P.rowing||P.sailing?0:Math.min(1,Math.max(0,(pace-.98)/.22))
    const lure=shoal.lure,sea=s.sailing
    function ring(n,size,span,strength=.8){const i=own.next;own.next=(i+1)%RINGS;Object.assign(own.pool[i],{t:0,span,strength,size,n:n.clone()})}
    // The cast. It owns the rules of her hands; this only tells the fish what the float does.
    if(reel?.lure===lure){
      if(reel.state!==s.was){
        if(reel.state==='wait'&&s.was!=='wait')shoal.land(cast.target.n),ring(cast.target.n,.34,1.1)
        if(reel.state==='ready'&&s.was)shoal.lift()
        if(reel.state==='bite'&&lure.bite){const f=lure.bite;shoal.take(f)}
        if(reel.state==='ready')reel.goal=null
        if(reel.state==='wait')cast.target={...cast.target,n:cast.target.n.clone()} // its own copy: the river moves it
        s.was=reel.state
      }
      if(reel.state==='ready'&&reel.auto&&!reel.goal){
        const f=shoal.target(cast.target.stand??P.n)
        if(f){ // Auto-fish throws a little to one side of the nearest shadow
          const ahead=pos.copy(cast.target.n).sub(P.n).addScaledVector(P.n,-pos.dot(P.n)).normalize().clone(),to=f.n.clone().sub(P.n);to.addScaledVector(P.n,-to.dot(P.n)).normalize()
          const turn=Math.atan2(x.crossVectors(ahead,to).dot(P.n),ahead.dot(to))
          reel.goal={side:THREE.MathUtils.clamp(-turn/swingOf(cast.target)+.25,-1,1),power:THREE.MathUtils.clamp((gap(f.n,P.n)-NEAR)/(FAR-NEAR),.15,1)}
        }
      }
      // The river carries the float along, so throw upstream of the fish. At the end of the line it holds.
      reel.current=0
      if(cast.target.zone==='river'&&riverNear(cast.target.n,s.drift).d<s.drift.half){
        const flow=s.drift.flow
        if(reel.state==='wait'&&reel.t>.4){
          s.dot.copy(cast.target.n).addScaledVector(flow,CURRENT*dt/R).normalize()
          if(gap(s.dot,P.n)<FAR+.1&&waterHere(pos.copy(s.dot).addScaledVector(flow,.12/R).normalize())){cast.target.n.copy(s.dot);lure.n.copy(s.dot)}
        }
        x.copy(P.n).sub(cast.target.n).cross(cast.target.n).normalize();reel.current=x.dot(flow)
      }
      if(lure.twitch){shoal.twitch();lure.twitch=false;ring(lure.n,.24,.8)}
      if(lure.strike){shoal.strike();lure.strike=false}
    }else if(s.was){shoal.lift();s.was=null;lure.twitch=lure.strike=false}
    for(const e of shoal.update(dt,P.n,rush)){
      const level=e.f&&surfaceAt(e.f.n,sea)
      if(e.type==='flee'&&level){
        own.splash.root.position.copy(e.f.n).multiplyScalar(level);own.splash.root.quaternion.setFromUnitVectors(x.set(0,1,0),e.f.n)
        own.splash.burst(0,0,.05+.09*e.f.L);ring(e.f.n,.3,1)
        if(cast||gap(e.f.n,P.n)<1.6){const c=fishingCue('startle',{size:e.f.size,quiet:reel?.quiet});activity(c.sound,c.level*(cast?1:.6),cast?c.caption:null,'fishing')}
      }
      if(e.type==='bluff')ring(lure.n,.13,.7,.6)
      if(e.type==='bite'){cast?.prepare?.(e.f);cast?.hook?.(e.f)}
    }
    if(lure.near&&['look','nose'].includes(lure.near.state))cast?.prepare?.(lure.near)
    lure.wants=['none','look'].includes(lure.mood)&&lure.twitched>1.25&&lure.landed>1.2
    own.splash.step(dt)

    const night=T.night||0;own.fish.material.uniforms.night.value=own.rings.material.uniforms.night.value=night
    const a=own.fish.geometry.attributes.aFish;let k=0
    for(const f of shoal.fish){
      const level=surfaceAt(f.n,sea);if(level==null)continue
      lay(own.fish,k,f.n,f.dir,level+.003+k*.0004,f.L,f.L*.68)
      a.setXYZW(k,f.phase,f.show*(f.state==='flee'?1:.86),f.mouth,THREE.MathUtils.clamp(-f.turned*.12,-.35,.35));k++
    }
    // A bigger fish after the one on the line.
    const b2=big.current,hunt=reel?.state==='reel'&&reel.chase
    if((hunt||b2.show>.02)&&cast?.floatAt&&planetRef.current){
      if(hunt)b2.L=Math.min(.78,.2+hunt.size*.0052)
      planetRef.current.worldToLocal(s.float.copy(cast.floatAt)).normalize()
      stalk(b2,s.float,hunt?Math.min(1,hunt.dare/1.9):0,!!hunt,dt,n=>sea||!!waterHere(n))
      const level=surfaceAt(b2.n,sea)
      if(level!=null&&b2.show>.02){lay(own.fish,k,b2.n,b2.dir,level+.002,b2.L,b2.L*.62);a.setXYZW(k,b2.phase,b2.show*1.32,0,-.18);k++}
    }else if(!hunt){b2.show=0;b2.reach=1.5}
    own.fish.count=k;own.fish.visible=k>0;own.fish.instanceMatrix.needsUpdate=a.needsUpdate=true
    const b=own.rings.geometry.attributes.aRing;let any=false
    own.pool.forEach((r,i)=>{
      r.t+=dt;if(r.t>=r.span||!r.n){own.rings.setMatrixAt(i,none);return}
      any=true;lay(own.rings,i,r.n,x.set(r.n.y,-r.n.x,0).normalize().clone(),surfaceAt(r.n,sea)??R,r.size,r.size);b.setXYZ(i,r.t/r.span,r.strength,0)
    })
    // Where the float will land while she aims.
    const aiming=reel?.state==='ready'&&cast.target?.surface&&reel.pull>.03||reel?.state==='cast'
    s.mark+=((aiming?1:0)-s.mark)*Math.min(1,dt*9);s.spin+=dt*.12
    if(s.mark>.02&&cast?.target?.n){any=true;const n=s.mark<.12&&aiming?s.at.copy(cast.target.n):s.at.lerp(cast.target.n,Math.min(1,dt*14)).normalize();lay(own.rings,RINGS,n,x.set(n.y,-n.x,0).normalize().clone(),(surfaceAt(n,sea)??cast.target.surface)+.004,.2,.2);b.setXYZ(RINGS,s.spin%1,s.mark*.95,1)}
    else own.rings.setMatrixAt(RINGS,none)
    // In the river, dots run on from the mark the way the water will take the float.
    const run=s.mark>.12&&cast?.target?.zone==='river'
    if(run)s.dot.copy(s.at)
    for(let i=1;i<=DRIFT;i++){
      let show=run
      if(show){riverNear(s.dot,s.drift);s.dot.addScaledVector(s.drift.flow,(i>1?.12:.17)/R).normalize();show=!!waterHere(s.dot)}
      if(!show){own.rings.setMatrixAt(RINGS+i,none);continue}
      const size=.05-.008*i;lay(own.rings,RINGS+i,s.dot,x.set(s.dot.y,-s.dot.x,0).normalize().clone(),(surfaceAt(s.dot,sea)??cast.target.surface)+.004,size,size)
      b.setXYZ(RINGS+i,0,s.mark*(.45+.5*Math.max(0,Math.sin(s.spin*52-i*1.3))),2)
    }
    own.rings.visible=any;own.rings.instanceMatrix.needsUpdate=b.needsUpdate=true
  })
  return <primitive object={own.root}/>
}
