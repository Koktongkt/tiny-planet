import React,{useMemo,useRef} from 'react'
import * as THREE from 'three'
import {useFrame} from '@react-three/fiber'
import {around,R,wind} from '../world.js'
import {T} from '../common.jsx'
import {Frame} from '../zones.jsx'
import {NPCS} from '../talk/state.js'
import {G} from '../game/store.js'
import {lake,waterRadius} from './lakeRide.js'
import {cycle,envelope,lakeGust,swarm} from './lakeEvents.js'
import {compose} from '../props/kit.js'
import {LILY_PADS} from './waterLook.js'

const glade=around(lake,.327,3.72)
const water=around(lake,.256,4.63)
const canopy=around(lake,.295,1.43)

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
  useFrame(()=>{
    const t=wind.time.value,group=ref.current
    const strength=swarm(t,G.s.day,T.dusk,T.night,T.rain||0)
    group.visible=strength>.015
    if(!group.visible)return
    group.children.forEach((dot,i)=>{
      const a=i*2.4+t*(.25+i*.009),pulse=.5+.5*Math.cos(t*2.1+i*7)
      dot.position.set(.65*Math.cos(a),.25+.16*Math.sin(a*1.7+i),.22*Math.cos(a*1.25))
      dot.scale.setScalar(.07+.105*pulse)
      dot.material.opacity=Math.min(1,strength*1.3)*(.42+.58*pulse)
    })
  })
  return <Frame n={glade} fwd={lake}><group ref={ref}>
    {Array.from({length:11},(_,i)=><sprite key={i}><spriteMaterial map={halo} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false}/></sprite>)}
  </group></Frame>
}

function Dragonfly({pad,index}){
 const ref=useRef(),wings=useRef()
 const bug=useMemo(()=>compose(k=>{
   k.add(new THREE.CylinderGeometry(.006,.003,.085,6),[0,0,-.018],index?'#3466aa':'#248078',{rot:[Math.PI/2,0,0],out:false})
   k.add(new THREE.IcosahedronGeometry(.012,1),[0,0,.024],'#345b56',{out:false})
 }),[index])
 const wing=useMemo(()=>compose(k=>{
   for(const s of [-1,1])for(const f of [-1,1])k.add(new THREE.IcosahedronGeometry(1,1),[s*.034,.004,.009+f*.013],'#cde9dd',
     {scale:[.038,.002,.009],rot:[0,-f*s*.21,0],out:false})
 }),[])
 useFrame(()=>{
   const t=wind.time.value
   const watching=NPCS.some(n=>n.st.lakeActivity==='watchInsects')
   const p=watching ? .5+.31*Math.sin(t*.4+index) : cycle(t,G.s.day,92,23,index*3+7)
   const nearBoat=window.__player?.rowing && window.__player.n.dot(pad.n)>Math.cos(.76/R)
   const g=ref.current
   g.visible=p<1 && T.day>.46 && (T.rain||0)<.1 && (T.wet||0)<.82 && !nearBoat
   if(!g.visible)return
   const flight=THREE.MathUtils.smoothstep(Math.abs(p-.55),.07,.18)
   const a=t*1.45+index*3
   g.position.set(.042+.19*flight*Math.sin(a),.029+flight*(.154+.031*Math.sin(t*4)),.13*flight*Math.sin(a*1.75))
   g.rotation.y=.5+flight*Math.sin(a*1.63)
   g.scale.setScalar(envelope(p))
   wings.current.rotation.z=flight*.39*Math.sin(t*42)
 })
 return <Frame n={pad.n} fwd={lake} rad={waterRadius}><group ref={ref}>
   <primitive object={bug}/><primitive ref={wings} object={wing}/>
 </group></Frame>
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

export default function BankLife(){
 return <><Fireflies/><BankWeather/>{[5,2].map((i,index)=>LILY_PADS[i] && <Dragonfly key={i} pad={LILY_PADS[i]} index={index}/>)}</>
}
