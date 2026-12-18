import {coastalTint} from './coastLight.js'
import React,{useMemo,useRef} from 'react'
import * as T from 'three'
import {useFrame} from '@react-three/fiber'
import {compose} from '../props/kit.js'
import {R,SEA_W} from '../world.js'
import {rot} from '../time/clock.js'
import {T as light} from '../common.jsx'
import {dailySkyKind} from '../talk/state.js'
import {advanceSea,swell,crestSlot,washAge,waveHeight} from './harbourSwell.js'
import {shoreBreaks,lanes,duration} from './harbourTide.js'
import {skerries} from './harbourPlan.js'
import {WATER_DROP} from './shoreSetting.js'

const water=R+SEA_W-WATER_DROP

// Tilted top, split shoulder and darker waterline. Keep all pieces in the one
// harbour batch, with a shared tide height independent of the sea floor.
function ledge(k,seed,x,z,w,h,d,colour){
 const points=[],idx=[],size=9
 for(const [y,scale] of [[-.47,.86],[.065,1],[.19,.98],[.72,.86],[1,.56]]){
  for(let i=0;i<size;i++){
   const a=i*2*Math.PI/size+.08*Math.sin(i*3+seed)
   const s=scale*(.96+.12*Math.cos(i*7.3+seed))
   const ax=Math.cos(a)*s,az=Math.sin(a)*s
   points.push(x+w*(ax-.15*y),h*(y+Math.max(0,y-.2)*(.35*ax+.18*az+.13*Math.sin(i*3+seed))),z+d*az)
  }
 }
 for(let j=0;j<4;j++)for(let i=0;i<size;i++){
   const a=j*size+i,b=j*size+(i+1)%size
   idx.push(a,a+size,b,b,a+size,b+size)
 }
 for(let i=1;i<size-1;i++)idx.push(4*size,4*size+1+i,4*size+i)
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(points,3))
 g.setIndex(idx)
 g.computeVertexNormals()
 const flat=g.toNonIndexed(),normal=flat.attributes.normal.clone()
 flat.computeVertexNormals()
 for(let i=0;i<normal.array.length;i++)flat.attributes.normal.array[i]=.72*flat.attributes.normal.array[i]+.28*normal.array[i]
 flat.normalizeNormals()
 k.add(flat,[0,0,0],colour,{shade:.5,hi:.105,out:true})
}
function granite(){
 return compose(k=>skerries.forEach(({n,fwd,s},i)=>{
  const m=new T.Matrix4().makeBasis(n.clone().cross(fwd),n,fwd)
  m.scale(new T.Vector3(s,s,s)).setPosition(n.clone().multiplyScalar(water))
  k.within(m,()=>{
   ledge(k,i,0,0,.94,.56+.23*Math.sin(i*2+.7),.68,['#bfc7ce','#d0d1cc','#bbc2c8'][i%3])
   if(s>.16){
    ledge(k,i+3,.63,.49,.45,.34,.38,'#d0d2d1')
    ledge(k,i+7,-.57,.55,.32,.23,.24,'#a6b2bc')
   }
  })
 }))
}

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
export function GraniteCoast(){
 // Tick before both water caps, hulls and spray. React mounts this layer once.
 useFrame((_,dt)=>{
   const day=Math.max(0,Math.floor((rot.a+Math.PI/2)/(2*Math.PI)))
   const kind=light.kind==='storm'?'storm':dailySkyKind(day)
   advanceSea(swell,Math.min(dt,.05),rot.a,kind,light.rain)
 },-1)
 const outcrops=useMemo(granite,[])
 const tint=useMemo(()=>coastalTint(outcrops),[outcrops])
 useFrame(()=>tint(light))
 return <><primitive object={outcrops}/><Spray/></>
}
