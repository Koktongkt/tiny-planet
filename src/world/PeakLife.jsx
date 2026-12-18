import {shelter} from '../world/wildlifeWeather.js'
import {useGroundBody} from './useGroundBody.js'
import {bodyRadius} from './blockers.js'
import React,{useRef,useMemo} from 'react'
import * as THREE from 'three'
import {useFrame} from '@react-three/fiber'
import {Basis,T} from '../common.jsx'
import {wind} from '../world.js'
import {G} from '../game/store.js'
import {periodAt} from '../talk/state.js'
import {KeeperMist,KeeperMotes} from '../KeeperCourt.jsx'
import {birdMorning,breezePhase,goldenHour,moonSpring,springFlow} from './lookoutEvents.js'
import {rot} from '../time/clock.js'
import {makeBirdRig} from '../home/RoofVisitor.jsx'
import {PondFish,fishProfile} from './BakeryPond.jsx'

const routes=[
 {cx:.08,cz:-.11,rx:.42,rz:.25,speed:.31,phase:.3},
 {cx:-.09,cz:.04,rx:.32,rz:.38,speed:-.38,phase:2.1},
 {cx:.04,cz:.04,rx:.55,rz:.28,speed:.24,phase:4.3}
]
function Drift({count,pulse}){
 const ref=useRef(),dummy=useMemo(()=>new THREE.Object3D(),[])
 useFrame(()=>{
   const t=wind.time.value,m=ref.current,age=t-pulse.at
   const night=T.night>.5 && G.s.day%3===1
   const strength=Math.max(night ? .48:0,Math.max(0,1-age/3))
   m.visible=strength>.01
   if(!m.visible)return
   m.material.opacity=strength
   for(let i=0;i<count;i++){
     const p=(t*.13+i*.618)%1,a=i*2.4+t*.43

       const r=.31+(age<3?age*.25:.78*(1-p))
       dummy.position.set(r*Math.cos(a),.10+p*.83,r*Math.sin(a))

     dummy.scale.setScalar( .012*Math.sin(p*Math.PI))
     dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix)
   }
   m.instanceMatrix.needsUpdate=true
 })
 return <instancedMesh ref={ref} frustumCulled={false} args={[null,null,count]}>
   <icosahedronGeometry args={[1,0]}/><meshBasicMaterial color="#ffe697" transparent depthWrite={false} toneMapped={false}/>
 </instancedMesh>
}
const pavingY=(x,z)=>.056-(x*x+z*z)*.048
export function CourtLife({center,forward,pulse}){
 const wave=useRef()
 useFrame(()=>{
   const t=wind.time.value-pulse.at
   wave.current.visible=t<3
   if(t>=3)return
   let amount=0
   for(const note of [.08,.40,.73,1.18])if(t>=note)amount=Math.max(amount,Math.exp(-2.3*(t-note)))
   wave.current.scale.setScalar(.32+.28*t)
   wave.current.material.opacity=.79*amount
 })
 return <Basis n={center} fwd={forward}>
  <KeeperMist floorY={pavingY}/><KeeperMotes floorY={pavingY}/>
  <Drift count={18} pulse={pulse}/>
  <mesh ref={wave} position={[0,.063,0]} rotation-x={-Math.PI/2}>
    <ringGeometry args={[.968,1,64]}/><meshBasicMaterial color="#ffe8a2" toneMapped={false} transparent depthWrite={false}/>
  </mesh>
 </Basis>
}
// Spring coordinates: negative X points down the trail toward the mill.
function Flecks({kind,count,color}){
 const ref=useRef(),obj=useMemo(()=>new THREE.Object3D(),[])
 useFrame(()=>{
   const m=ref.current,t=wind.time.value,day=G.s.day,rain=T.rain||0
   const gust=breezePhase(day,t)
   const strength=kind==='moon'?moonSpring(day,T.night,rain):
     kind==='spray'?springFlow(T.wet||0,rain):kind==='glint'?goldenHour(rot.a,rain):
     gust<1?Math.sin(Math.PI*gust)*T.day*(1-rain):0
   m.visible=strength>.01
   if(!m.visible)return
   m.material.opacity=strength
   for(let i=0;i<count;i++){
     const k=i*.618034,a=i*2.4
     let p,size
     obj.rotation.set(0,0,0)
     if(kind==='moon'){
       p=(k+t*.135)%1
       obj.position.set(.68*Math.cos(a)*(.5+.4*Math.sin(k))+.068*Math.sin(t+a),-.034+p*.65,.49*Math.sin(a)+.03*Math.cos(t*.8+i))
       obj.scale.setScalar(.016*Math.sin(p*Math.PI))
     }else if(kind==='spray'){
       p=(k+t*2.1)%1
       obj.position.set(.14*p*Math.cos(a),.012+(.38+.28*Math.sin(i))*p*(1-p),.11*p*Math.sin(a))
       obj.scale.setScalar(.014*(1-p*.6))
     }else if(kind==='glint'){
       p=(t*.31+k)%1
       obj.position.set(.36*Math.cos(a)+.035*Math.sin(t+a),.007,.56*Math.sin(a))
       obj.scale.set((.03+.06*Math.sin(p*Math.PI))*(.7+.3*Math.sin(a)),.002,.008*Math.sin(p*Math.PI))
     }else{
       p=gust*1.4-(k%1)*.4
       obj.position.set(1.72-4.8*p,.25+.37*(k%1)+.12*Math.sin(9*p+a),-.25+.75*Math.cos(a)+.21*Math.sin(8*p+i))
       size=kind==='petal'?.017:.009
       obj.scale.set(1.6*size,.46*size,size)
       obj.rotation.set(a+t*2,t+i,t*2.4+i)
     }
     obj.updateMatrix();m.setMatrixAt(i,obj.matrix)
   }
   m.instanceMatrix.needsUpdate=true
 })
 return <instancedMesh ref={ref} frustumCulled={false} args={[null,null,count]}>
  <icosahedronGeometry args={[1,0]}/><meshBasicMaterial color={color} transparent depthWrite={false} toneMapped={false}
   blending={kind==='moon'?THREE.AdditiveBlending:THREE.NormalBlending}/>
 </instancedMesh>
}
function Ripple({wet=false,delay=0}){
 const ripple=useRef()
 useFrame(()=>{
   const strength=wet?springFlow(T.wet||0,T.rain||0):1
   const u=((wind.time.value+delay)%(wet?1.6:7))/(wet?1.6:2.2)
   ripple.current.visible=u<1&&strength>.01
   if(ripple.current.visible){
     ripple.current.scale.setScalar(.27+u*(wet?1.28:1))
     ripple.current.material.opacity=strength*.55*Math.sin(Math.PI*u)
   }
 })
 return <mesh ref={ripple} rotation-x={-Math.PI/2} position={[0,.006,0]}>
  <ringGeometry args={[.12,.127,36]}/><meshBasicMaterial color="#deffed" transparent depthWrite={false}/>
 </mesh>
}
function DrinkingBird({bank,pond,offset}){
 const ground=useGroundBody(bodyRadius.bird)
 const bird=useMemo(makeBirdRig,[])
 useFrame(()=>{
   const t=wind.time.value,k=(t+99-offset*4)%99
   const visit=!shelter(T) && birdMorning(G.s.day,periodAt(rot.a),T.rain||0)
   bird.root.visible=visit&&k<27
   if(!bird.root.visible){ground(bird.root,false);return}
   const air=Math.max(0,1-k/2,(k-25)/2)
   const drink=air?0:Math.max(0,Math.cos(k*1.85+offset))
   bird.root.position.set(offset*.19+.34*air,.012+air*1.18-.025*drink,-air*.95+.024*drink)
   ground(bird.root,bird.root.position.y<.16)
   bird.root.rotation.set(.82*drink,k>25?Math.PI:0,0)
   bird.root.scale.setScalar(.86-offset*.08)
   bird.perch.visible=!air;bird.flight.visible=!!air
   if(air)bird.wings.forEach((w,i)=>{w.rotation.z=(i?1:-1)*Math.sin(t*21)*.85})
 })
 return <Basis n={bank} fwd={pond}><primitive object={bird.root}/></Basis>
}
export function SpringLife({pond,forward,lift,bank,impact}){
 const profile=useMemo(()=>fishProfile().scale(1.9,1,1.9),[])
 const splash=useMemo(()=>impact.clone().normalize(),[impact])
 return <>
  <Basis n={pond} fwd={forward} lift={lift}>
   {routes.map(r=><PondFish key={r.phase} route={r} geometry={profile} surface/>)}
   <group position={[.14,0,-.15]}><Ripple/></group>
   <Flecks kind="moon" count={29} color="#9eefff"/>
   <Flecks kind="glint" count={19} color="#ffdbad"/>
   <Flecks kind="seed" count={29} color="#fffbed"/>
   <Flecks kind="petal" count={21} color="#ffbcb7"/>
  </Basis>
  <group position={impact} quaternion={new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),splash)}>
   <Flecks kind="spray" count={13} color="#ddfff9"/>
   <Ripple wet/><Ripple wet delay={.8}/>
  </group>
  <DrinkingBird pond={pond} bank={bank} offset={0}/>
  <DrinkingBird pond={pond} bank={bank} offset={1}/>
 </>
}
