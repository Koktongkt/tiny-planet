import { dragonflyWeather } from '../animals/encounters.js'
import React,{useMemo,useRef,useEffect} from 'react'
import * as THREE from 'three'
import {useFrame} from '@react-three/fiber'
import {around,R,wind,height} from '../world.js'
import {T,planetRef} from '../common.jsx'
import {addSwarm} from './liveFlies.js'
import {Frame} from '../zones.jsx'
import {NPCS} from '../talk/state.js'
import {G} from '../game/store.js'
import {bankSeat,restingAtLake} from './lakeBank.js'
import {lake,waterRadius} from './lakeRide.js'
import {cycle,envelope,lakeGust,swarm} from './lakeEvents.js'
import {SHADOW} from '../props/kit.js'
import {dragonflyModel} from './dragonflyModel.js'
import {flightPose} from './dragonflyFlight.js'
import {bankPads} from './lakeMargin.js'
import {LILY_PADS} from './waterLook.js'

const glade=around(lake,.327,3.72)
const water=around(lake,.256,4.63)
const canopy=around(lake,.295,1.43)

// Reuse the glade lights during quiet evening visits, with the same rain gate.
const front=lake.clone().projectOnPlane(glade).normalize()
const lightsAt=bankSeat.n.clone().multiplyScalar(waterRadius).addScaledVector(bankSeat.fwd,.52)
const bankOffset=new THREE.Vector3(lightsAt.dot(glade.clone().cross(front)),lightsAt.dot(glade)-R-height(glade),lightsAt.dot(front))
function Fireflies(){
  const ref=useRef()
  const halo=useMemo(()=>{
    const c=document.createElement('canvas')
    c.width=c.height=96
    const ctx=c.getContext('2d'),g=ctx.createRadialGradient(48,48,0,48,48,48)
    for(const [k,v] of [[0,1],[.12,.93],[.23,.38],[.53,.11],[1,0]])g.addColorStop(k,'rgba(255,228,92,'+v+')')
    ctx.fillStyle=g;ctx.fillRect(0,0,96,96)
    return new THREE.CanvasTexture(c)
  },[])
  useEffect(()=>()=>halo.dispose(),[halo])
  const close=useRef(0)
  useEffect(()=>{
    const group=ref.current
    return addSwarm({size:group.children.length,
      at(i,out){const dot=group.children[i];if(!group.visible||!dot.visible||!planetRef.current)return -1;planetRef.current.worldToLocal(dot.getWorldPosition(out));return dot.material.opacity},
      hide(i,hidden){group.children[i].visible=!hidden}})
  },[])
  useFrame((_,dt)=>{
    const t=wind.time.value,group=ref.current
    const guest=NPCS.some(n=>n.key==='tall teen'&&n.st.lakeActivity==='bankRest')
    const watching=guest||(window.__player&&restingAtLake(window.__player)&&G.s.day%4===0)
    close.current=THREE.MathUtils.damp(close.current,watching?1:0,1.4,dt)
    const rain=T.rain||0
    const strength=Math.max(swarm(t,G.s.day,T.dusk,T.night,rain),
      close.current*Math.max(T.dusk,T.night*.52)*Math.max(0,1-10*rain))
    group.visible=strength>.015
    if(!group.visible)return
    group.children.forEach((dot,i)=>{
      const a=i*2.4+t*(.25+i*.009),pulse=.5+.5*Math.cos(t*2.1+i*7)
      dot.position.set(.65*Math.cos(a),.25+.16*Math.sin(a*1.7+i),.22*Math.cos(a*1.25))
      dot.position.addScaledVector(bankOffset,close.current)
      dot.position.y+=1.6*close.current*(1-close.current)
      dot.scale.setScalar(.07+.105*pulse)
      dot.material.opacity=Math.min(1,strength*1.3)*(.42+.58*pulse)
    })
  })
  return <Frame n={glade} fwd={lake}><group ref={ref}>
    {Array.from({length:11},(_,i)=><sprite key={i}><spriteMaterial map={halo} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false}/></sprite>)}
  </group></Frame>
}

function Dragonfly({pad,index,brood}){
 const site=useRef()
 const guestPad=bankPads[index?35:31]
 const offset=useMemo(()=>{
   const f=lake.clone().projectOnPlane(pad.n).normalize()
   const v=guestPad.n.clone().multiplyScalar(waterRadius)
   const local=new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(pad.n.clone().cross(f),pad.n,f)).invert()
   const forward=lake.clone().projectOnPlane(guestPad.n).normalize()
   return {position:v.addScaledVector(pad.n,-waterRadius).applyQuaternion(local),
     rotation:local.multiply(new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(guestPad.n.clone().cross(forward),guestPad.n,forward)))}
 },[pad,guestPad])
 const shadow=useRef()
 const shade=useMemo(()=>SHADOW.clone(),[])
 const insect=useMemo(()=>dragonflyModel(index),[index])
 const {root,head,tail,wings,outline,pose}=insect
 React.useLayoutEffect(()=>()=>{
   const owned=new Set([outline,shade])
   root.traverse(m=>{
     if(!m.isMesh)return
     owned.add(m.geometry)
     if(m.material.transparent)owned.add(m.material)
   })
   for(const resource of owned)resource.dispose()
 },[root,outline,shade])
 useFrame(()=>{
   const t=wind.time.value
   const age=brood.gather-1-index*2
   const visiting=age>=0&&age<21
   if(visiting){
     site.current.position.copy(offset.position)
     site.current.quaternion.copy(offset.rotation)
   }else{
     site.current.position.set(0,0,0)
     site.current.quaternion.identity()
   }
   const watching=!index&&NPCS.some(n=>n.st.lakeActivity==='watchInsects')
   const nearBoat=window.__player?.rowing && window.__player.n.dot(visiting?guestPad.n:pad.n)>Math.cos(.76/R)
   const o=flightPose(pose,t,G.s.day,index,watching,visiting?age/21:null)
   root.visible=o.scale>0 && dragonflyWeather(T) && !nearBoat
   shadow.current.visible=root.visible&&o.contact>.01
   if(shadow.current.visible){
     shadow.current.position.set(o.x,.02145,o.z)
     shade.opacity=o.contact*.68
   }
   if(!root.visible)return
   root.position.set(o.x,o.y,o.z)
   root.rotation.set(o.pitch,o.yaw,o.roll,'YXZ')
   root.scale.setScalar(o.scale)
   head.rotation.set(.05*Math.sin(t*4),o.head,o.tilt,'YXZ')
   tail.rotation.x=o.tail
   for(let i=0;i<4;i++){
     const sign=i%2?1:-1,rear=i>=2
     wings[i].rotation.set(0,sign*(rear?.34+o.sweep:-.27+o.sweep),sign*(rear?o.rear:o.front),'YXZ')
   }
 })
 return <Frame n={pad.n} fwd={lake} rad={waterRadius}>
    <group ref={site}>
   <mesh ref={shadow} visible={false} rotation-x={-Math.PI/2} material={shade}>
     <planeGeometry args={[.068,.064]}/>
   </mesh>
   <primitive object={root} dispose={null}/>
    </group>
 </Frame>
}

function BankWeather(){
 const leaves=useRef(),drops=useRef(),rings=useRef()
 const o=useMemo(()=>new THREE.Object3D(),[])
 useFrame(()=>{
   const t=wind.time.value,rain=T.rain||0,day=G.s.day
   const p=lakeGust(t,day),gust=envelope(p)*(1-rain)
   const bank=wind.bank.value
   bank[0]=lake.x*R;bank[1]=lake.y*R;bank[2]=lake.z*R;bank[3]=gust
   leaves.current.visible=gust>.01
   if(leaves.current.visible){
     for(let i=0;i<7;i++){
       const a=Math.max(0,Math.min(1,p*1.32-i*.05))
       o.position.set(-1.36+a*2.72,.009+.74*(1-a)**3-.094*(2*a-1)**2,.07+.17*Math.sin(i*4+a*6))
       o.rotation.set(.25*Math.sin(i+a*12),a*8+i,.04)
       o.scale.set(.046,.006,.019).multiplyScalar(envelope(a))
       o.updateMatrix();leaves.current.setMatrixAt(i,o.matrix)
     }
     leaves.current.instanceMatrix.needsUpdate=true
   }
   const wet=(T.wet||0)*envelope(cycle(t,day,43,15,19))
   drops.current.visible=rings.current.visible=rain<.08 && wet>.04
   if(!drops.current.visible)return
   for(let i=0;i<5;i++){
     const a=(t*.37+i*.618)%1,x=.38*Math.sin(i*4),z=.116+.075*Math.cos(i)
     o.position.set(x,.012+Math.max(0,1-(a/.29)**2)*1.03,z)
     o.rotation.set(0,0,0);o.scale.set(.009,.024,.009).multiplyScalar(a<.29?wet:0)
     o.updateMatrix();drops.current.setMatrixAt(i,o.matrix)
     const b=Math.max(0,(a-.29)/.71)
     o.position.y=.006-(x*x+z*z)/(2*waterRadius)
     o.rotation.x=-Math.PI/2;o.scale.setScalar(.21*b)
     o.updateMatrix();rings.current.setMatrixAt(i,o.matrix)
   }
   drops.current.instanceMatrix.needsUpdate=rings.current.instanceMatrix.needsUpdate=true
   rings.current.material.opacity=wet*.52
 })
 return <>
   <Frame n={water} fwd={lake} rad={waterRadius}>
     <instancedMesh ref={leaves} args={[null,null,7]} frustumCulled={false}><icosahedronGeometry args={[1,0]}/><meshBasicMaterial color="#c7ce62"/></instancedMesh>
   </Frame>
   <Frame n={canopy} fwd={lake} rad={waterRadius}>
     <instancedMesh ref={drops} args={[null,null,5]} frustumCulled={false}><icosahedronGeometry args={[1,0]}/><meshBasicMaterial color="#b9edff"/></instancedMesh>
     <instancedMesh ref={rings} args={[null,null,5]} frustumCulled={false}><ringGeometry args={[.961,1,26]}/><meshBasicMaterial color="#d0fcff" transparent depthWrite={false}/></instancedMesh>
   </Frame>
 </>
}

export default function BankLife({brood}){
 return <><Fireflies/><BankWeather/>{[LILY_PADS[5],bankPads[15]].map((pad,index)=>pad && <Dragonfly key={index} pad={pad} index={index} brood={brood}/>)}</>
}
