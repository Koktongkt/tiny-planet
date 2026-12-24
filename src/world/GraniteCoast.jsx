import {ownHarbourModels} from './harbourResources.js'
import {rockCrabs} from './tideCrabs.js'
import {coastalTint} from './coastLight.js'
import React,{useMemo,useRef} from 'react'
import * as T from 'three'
import {useFrame} from '@react-three/fiber'
import {granite} from './harbourGranite.js'
import {R,SEA_W} from '../world.js'
import {rot} from '../time/clock.js'
import {T as light} from '../common.jsx'
import {dailySkyKind} from '../talk/state.js'
import {advanceSea,swell,crestSlot,washAge,waveHeight} from './harbourSwell.js'
import {shoreBreaks,lanes,duration} from './harbourTide.js'
import {skerries} from './harbourPlan.js'
import {coastReaches} from './coastRocks.js'
import {Cull} from '../zones.jsx'
import {WATER_DROP} from './shoreSetting.js'

const water=R+SEA_W-WATER_DROP

function breaker(tmp,mesh,count,{n,side,south,origin,s},phase,strength){
 // A shallow ribbon contracts against the rock, then splits into foam and drains.

 const surface=waveHeight(n,swell)
 const place=(x,y,z,w,h,d,tilt=0)=>{
   tmp.position.copy(origin).addScaledVector(side,x).addScaledVector(n,y+surface).addScaledVector(south,z)
   tmp.scale.set(w,h,d)
   tmp.rotateZ(tilt)
   tmp.updateMatrix()
   mesh.setMatrixAt(count++,tmp.matrix)
   tmp.rotateZ(-tilt)
 }
 for(let j=0;j<55;j++){
   const a=j/27-1,t=(phase-.09*Math.abs(a)-.056*Math.sin(3.7*j)-.06*a)/1.38
   if(t<=0||t>=1)continue
   const q=Math.sin(Math.PI*t)**.7
   const crest=Math.exp(-((t-.36)**2)/.015)
   const z=.19*(1-Math.min(1,t/.34))**2+.19*Math.max(0,t-.39)+.031*Math.sin(j*7.19)+.019*Math.cos(j*2.74)-s*.34
   const h=crest*(.016+.013*strength)*(1-a*a)*(.76+.25*Math.cos(j*1.45))
   const w=q*(.021+.012*Math.sin(1.65*j)+.003*strength)
   place(a*(.15+strength*.03+.12*t)+.019*Math.sin(j*2.9),.007+h*.46,z-(s ? .088 : .012)*a*a,w*1.31,.005*q+h,w*.91)
 }
 // A fanned sheet at impact with separate airborne tips and a short backwash.
 for(let j=0;j<36;j++){
   const a=Math.sin(2.4*j),life=(.34+.105*strength)*(.86+.21*Math.cos(j*2.34))
   const t=phase-.31-.14*Math.abs(a)-.046*Math.sin(j*3.1)
   if(t<=0||t>=life)continue
   const u=t/life,sz=Math.min(1,Math.max(0,6+10*strength-j))*(.007+.0035*Math.sin(4.23*j))*Math.sin(Math.PI*u)**.55
   const y=1.94*t*(life-t)
   place(a*(.086+.073*strength*u),y,.105*u*Math.cos(j*1.15)-s*.255+.025*u,sz,sz*(1+1.62*Math.abs(1-2*u)),sz,-a*.56)
 }
 return count
}

const ledges=[0,2,4,5,7,9,11]
const capacity=(ledges.length+lanes)*(55+36)
function buildBursts(){
 const rocks=ledges.map((index,i)=>{
   const {n,s}=skerries[index]
   const south=new T.Vector3(0,-1,0).projectOnPlane(n).normalize()
   return {n,s,south,...crestSlot(n,i%2,2),shelter:index>=7?.66:1}
 })
 return [...rocks,...shoreBreaks()].map(site=>{
   const {n,s,south}=site,side=n.clone().cross(south)
   const origin=n.clone().multiplyScalar(water-.007).addScaledVector(south,s?s*.92:.034)
   const orientation=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(side,n,south))
   return {...site,side,origin,orientation}
 })
}
function Spray(){
 const ref=useRef()
 const bursts=useMemo(buildBursts,[])
 const tmp=useMemo(()=>new T.Object3D(),[])
 useFrame(()=>{
  let count=0
  const strength=swell.w
  for(const burst of bursts){
   const phase=washAge(swell.x,burst)
   if(phase>=duration)continue
   tmp.quaternion.copy(burst.orientation)
   count=breaker(tmp,ref.current,count,burst,phase,strength*(burst.shelter??1))
  }
  ref.current.count=count
  ref.current.instanceMatrix.needsUpdate=count>0
 })
 return <instancedMesh ref={ref} args={[null,null,capacity]} frustumCulled={false}>
  <sphereGeometry args={[1,6,4]}/><meshBasicMaterial color="#ddf6f5" transparent opacity={.48} depthWrite={false}/>
 </instancedMesh>
}
// The same rocks along the rest of the coast. They share one tinted material, and only the near stretches draw.
function OuterRocks(){
 const reaches=useMemo(()=>coastReaches().map(({rocks,n})=>({n,model:granite(rocks)})),[])
 const tint=useMemo(()=>{
   const step=coastalTint(reaches[0].model),{material}=reaches[0].model.children[0]
   for(const {model} of reaches)model.children[0].material=material
   return step
 },[reaches])
 React.useLayoutEffect(()=>ownHarbourModels(reaches.map(r=>r.model),[reaches[0].model.children[0].material]),[reaches])
 useFrame(()=>tint(light))
 return reaches.map(({n,model},i)=><Cull key={i} n={n} d={14}><primitive object={model}/></Cull>)
}
export function GraniteCoast(){
 // Tick before both water caps, hulls and spray. React mounts this layer once.
 useFrame((_,dt)=>{
   const day=Math.max(0,Math.floor((rot.a+Math.PI/2)/(2*Math.PI)))
   const kind=light.kind==='storm'?'storm':dailySkyKind(day)
   advanceSea(swell,Math.min(dt,.05),rot.a,kind,light.rain)
 },-1)
 const outcrops=useMemo(granite,[])
 const tint=useMemo(()=>coastalTint(outcrops),[outcrops])
 const crabs=useMemo(()=>rockCrabs(outcrops),[outcrops])
 React.useLayoutEffect(()=>ownHarbourModels([outcrops,crabs.root],[outcrops.children[0].material]),[outcrops,crabs])
 useFrame(()=>{tint(light);crabs.step(swell.x,rot.a,light.rain||0,light.night)})
 return <><primitive object={outcrops}/><primitive object={crabs.root}/><Spray/><OuterRocks/></>
}
