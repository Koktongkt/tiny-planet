import WaterInteractions,{useTrail,useWater} from './WaterInteractions.jsx'
import SkippingStone from './SkippingStone.jsx'
import {rushes} from './lakeGarden.js'
import {bankSeat,dipPhase} from './lakeBank.js'
import {rot} from '../time/clock.js'
import {goldenHour} from './lookoutEvents.js'
import {answerDay,sealPulse} from './lakeEvents.js'
import {shoreFragments} from './lakeField.js'
import {lookoutRuins} from './lookoutRuins.js'
import {OUTLINE} from '../props/kit.js'
import LakeLife from './LakeLife.jsx'
import React,{useMemo,useRef,useEffect} from 'react'
import * as THREE from 'three'
import {useFrame} from '@react-three/fiber'
import {R,LAKE_W,wind} from '../world.js'
import {T,toon} from '../common.jsx'
import {G} from '../game/store.js'
import {Frame} from '../zones.jsx'
import {KeeperMist,KeeperMotes} from '../KeeperCourt.jsx'
import {engravedDisc} from '../KeeperAssets.jsx'
import {SHORE_RUNS} from './shore.js'
import {bank,pier,skiff,paddle,keeperRing} from './lakeProps.js'
import {rowboatScale,atSeal,echo,oarPose,landing,forward,waterRadius,berth,ruins,lake} from './lakeRide.js'

const floor=(x,z)=>.042-(x*x+z*z)/(2*waterRadius)
const axis=new THREE.Vector3(),direction=new THREE.Vector3(),basis=new THREE.Matrix4()
function Relics(){
  const carved=useMemo(keeperRing,[])
  const fragments=useMemo(()=>lookoutRuins(null,engravedDisc(),shoreFragments),[])
  const limestone=useMemo(()=>toon('#ffffff',{vertexColors:true,side:THREE.DoubleSide}),[])
  const reply=useRef()
  const last=useRef(-100),inside=useRef(false)
  const seal=useMemo(engravedDisc,[]), glow=useRef(), ripple=useRef()
  useFrame(()=>{
    const p=window.__player, near=p&&atSeal(p)
    if(near && sealPulse(wind.time.value,last.current,!inside.current,p.rowing.inspected)){
      last.current=wind.time.value
      window.__tpAudio?.fx?.('wave_seal',{source:ruins,range:6})
    }
    inside.current=near
    const phase=wind.time.value-last.current
    const warmth=goldenHour(rot.a,T.rain||0)
    limestone.emissive.setRGB(.055*warmth,.018*warmth,.003*warmth)
    echo.value=phase
    // Only the low west-bank column answers. Its light follows the last paving pulse.
    const strength=answerDay(G.s.day) && phase>4 && phase<7 ? Math.sin((phase-4)*Math.PI/3) : 0
    if(near&&strength>.01&&!reply.current.visible)window.__tpAudio?.fx?.('pillar_reply',{source:shoreFragments[1].n,range:7.5,vol:.68})
    reply.current.visible=strength>.01
    reply.current.material.opacity=strength*.46
    const pulse=near&&phase<7?Math.sin(Math.PI*phase/7):0
    glow.current.emissiveIntensity=T.dusk*.65+T.night*.43+(near ? .45 : 0)+pulse
    ripple.current.visible=!!near
    if(near){
      const t=(phase*.32)%1
      ripple.current.scale.setScalar(.35+t*.86)
      ripple.current.material.opacity=.36*(1-t)
    }
  })
  return <>
    <Frame n={shoreFragments[1].n} fwd={lake}>
      <mesh ref={reply} position={[0,.046,0]} rotation-x={-Math.PI/2}>
        <ringGeometry args={[.24,.256,32]}/><meshBasicMaterial transparent depthWrite={false} color="#ffdc89" toneMapped={false}/>
      </mesh>
    </Frame>
    <mesh geometry={fragments.body} material={limestone}/>
    {fragments.ink.map(({geometry,position},i)=><mesh key={i} geometry={geometry} position={position} material={OUTLINE}/>)}
    <Frame n={ruins} fwd={lake} rad={waterRadius}>
      <primitive object={carved}/>
      <mesh geometry={seal} position={[-.505,.192,.207]} scale={1.52}>
        <meshStandardMaterial ref={glow} vertexColors emissive="#ffbd57" side={THREE.DoubleSide}/>
      </mesh>
      <KeeperMist overWater floorY={floor}/><KeeperMotes overWater floorY={floor}/>
      <mesh ref={ripple} rotation={[-Math.PI/2,0,0]} position={[0,.009,0]}>
        <ringGeometry args={[.99,1,64]}/><meshBasicMaterial transparent depthWrite={false} color="#ffe6a9"/>
      </mesh>
    </Frame>
  </>
}

// Shore details
// The roots stay fixed. Both the painted reeds and their ink move with the
// shared wind clock, without individual stalk updates.
function BankLife(){
  const plants=useMemo(()=>{
    const root=rushes()
    for(const m of root.children){
      const mat=m.material=m.material.clone()
      mat.onBeforeCompile=shader=>{
        shader.uniforms.lakeTime=wind.time
        const marker=m.userData.outline?'vec3 transformed = position;':'#include <begin_vertex>'
        shader.vertexShader='uniform float lakeTime;\n'+shader.vertexShader.replace(marker,marker+`
          float stem=max(0.,length(position)-${waterRadius.toFixed(4)});
          float bend=sin(lakeTime*1.74+position.x*3.+position.z*2.)+.36*sin(lakeTime*3.1+position.z);
          transformed+=cross(normalize(position),vec3(.3,1.,.25))*stem*stem*.59*bend;
        `)
      }
      mat.customProgramCacheKey=()=>m.userData.outline?'reedInk':'reedBody'
      if(m.userData.outline)mat.uniforms.uT.value=.003
    }
    return root
  },[])
  useEffect(()=>{
    const owned=plants.children.map(m=>[m.geometry,m.material]).flat()
    return ()=>owned.forEach(resource=>resource.dispose())
  },[plants])
  const rings=useRef()
  useFrame(()=>{
    const group=rings.current
    group.visible=window.__player?.marketSeat?.n===bankSeat.n
    if(!group.visible)return
    for(let i=0;i<2;i++){
      const ring=group.children[i],p=dipPhase(i,wind.time.value)
      ring.visible=p<.46
      ring.scale.setScalar(.024+.28*p)
      ring.material.opacity=.78*Math.max(0,1-p/.46)
    }
  })
  return <>
    <primitive object={plants}/>
    <Frame n={bankSeat.n} fwd={bankSeat.fwd} rad={waterRadius}>
      <group ref={rings} visible={false}>
        {[-1,1].map(s=><mesh key={s} rotation-x={-Math.PI/2} position={[s*.049,.006,.158]}>
          <ringGeometry args={[.94,1,32]}/><meshBasicMaterial color="#fffbe3" transparent depthWrite={false}/>
        </mesh>)}
      </group>
    </Frame>
  </>
}
function Rowboat(){
  const water=useWater(),trail=useTrail(.17*rowboatScale,.39*rowboatScale,2.35,.45*rowboatScale)
  const blades=useMemo(()=>[0,1].map(()=>({point:new THREE.Vector3(),wet:false,entry:0})),[])
  const boat=useRef(),left=useRef(),right=useRef(),pose=useMemo(()=>({}),[])
  const grips=useMemo(()=>({L:new THREE.Object3D(),R:new THREE.Object3D()}),[])
  const hull=useMemo(skiff,[]),oars=useMemo(()=>[paddle(),paddle()],[])
  useEffect(()=>()=>window.__player?.rowing?.leave(true),[])
  useFrame((_,dt)=>{
    const p=window.__player
    if(!p)return
    if(p.rowing&&p.n.dot(lake)<Math.cos(.32)){
      // A fast travel already moved her. Do not send her back to the landing.
      p.rowing=null;p.h=0
    }
    const rowing=p.rowing
    const n=rowing?p.n:berth,t=wind.time.value
    if(rowing?.aside)rowing.fold+=(1-rowing.fold)*(1-Math.exp(-dt*5)) // the oars lie along the hull while she fishes
    direction.copy(rowing?rowing.bow||p.fwd:forward).projectOnPlane(n).normalize()
    boat.current.position.copy(n).multiplyScalar(waterRadius+(rowing?0:.007*Math.sin(t*2)))
    boat.current.quaternion.setFromRotationMatrix(basis.makeBasis(axis.crossVectors(n,direction),n,direction))
    // Local X is mirrored on the port oar. Use the live handle transforms for both arms.
    if(rowing)rowing.grips=grips
    const {swing,dip}=oarPose(pose,rowing)
    left.current.rotation.set(0,swing,-dip)
    right.current.rotation.set(0,-swing,dip)
    if(!!rowing!==trail.wet){
      trail.wet=!!rowing
      trail.boarded=t
      water.impact(n,t,.62*rowboatScale,.62,1.5)
    }
    const age=t-(trail.boarded??-10)
    const pulse=rowing?rowing.power*Math.cos(rowing.phase):0
    const turn=trail.forward.dot(axis)
    trail.bank=THREE.MathUtils.damp(trail.bank||0,THREE.MathUtils.clamp(turn/Math.max(.001,t-trail.last)*.022,-.038,.038),6,Math.min(.1,Math.max(0,t-trail.last)))
    trail.forward.copy(direction)
    boat.current.position.addScaledVector(n,.003*Math.sin(t*2.2)-.004*pulse+
      (rowing?-1:1)*.019*Math.sin(age*9)*Math.exp(-age*2.8))
    boat.current.rotateX(.012*pulse)
    boat.current.rotateZ(trail.bank)
    water.move(trail,n,direction,t,rowing?1:0)
    boat.current.updateMatrix()
    for(let i=0;i<2;i++){
      const oar=i?right.current:left.current,blade=blades[i],v=blade.point
      oar.updateMatrix()
      v.set(.386,0,0).applyMatrix4(oar.matrix).applyMatrix4(boat.current.matrix)
      const wet=!!rowing&&v.lengthSq()<waterRadius**2
      if(wet!==blade.wet&&rowing){
        const side=i?-1:1
        v.normalize()
        if(wet){
          blade.entry=t
          water.sweep(v,direction,side,t,.14*rowboatScale,.82,.72,.058,.044*rowing.power,4)
        }else{
          const effort=Math.min(1,(t-blade.entry)*3)
          water.sweep(v,direction,side,t,.215*rowboatScale,.84*effort,1.27,.098,.029*effort,2)
        }
      }
      blade.wet=wet
    }
  })
  return <group ref={boat} scale={[rowboatScale,1,rowboatScale]}>
    <primitive object={hull}/>
    <group ref={left} position={[.163,.182,.063]}><primitive object={grips.R} position={[-.102,0,0]}/><primitive object={oars[0]}/></group>
    <group ref={right} position={[-.163,.182,.063]} scale={[-1,1,1]}><primitive object={grips.L} position={[-.102,0,0]}/><primitive object={oars[1]}/></group>
  </group>
}

export default function Lakeside(){
  const shore=useMemo(()=>bank(SHORE_RUNS),[]),dock=useMemo(pier,[])
  return <>
    <primitive object={shore}/>
    <Frame n={landing} fwd={forward} rad={R+LAKE_W+.12}><primitive object={dock}/></Frame>
    <WaterInteractions radius={waterRadius}>
      <BankLife/><Rowboat/><Relics/><LakeLife/><SkippingStone/>
    </WaterInteractions>
  </>
}
