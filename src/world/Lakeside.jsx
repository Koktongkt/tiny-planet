import React,{useMemo,useRef,useEffect} from 'react'
import * as THREE from 'three'
import {useFrame} from '@react-three/fiber'
import {R,LAKE_W,wind} from '../world.js'
import {T,VIEW} from '../common.jsx'
import {G} from '../game/store.js'
import {Frame} from '../zones.jsx'
import {KeeperMist,KeeperMotes} from '../KeeperCourt.jsx'
import {engravedDisc} from '../KeeperAssets.jsx'
import {MAT,OUTLINE} from '../props/kit.js'
import {lookoutRuins} from './lookoutRuins.js'
import {RUIN_ARCH,RUIN_COLS} from './zoneLayout.js'
import {SHORE_RUNS} from './shore.js'
import {bank,pier,skiff,paddle} from './lakeProps.js'
import {board,landing,forward,waterRadius,berth,ruins,lake} from './lakeRide.js'

const floor=(x,z)=>.042-(x*x+z*z)/(2*waterRadius)
const axis=new THREE.Vector3(),direction=new THREE.Vector3(),basis=new THREE.Matrix4()
function Relics(){
  const carved=useMemo(()=>lookoutRuins(()=>waterRadius,engravedDisc(),
    ['court','spire','fallen','court'].map((kind,i)=>({
      kind,n:RUIN_COLS[[0,2,4,6][i]].n,scale:[1.25,1.64,1.36,1][i],angle:i*.9,
      axis:lake,level:waterRadius,s:i%2
    }))),[])
  const last=useRef(-100),inside=useRef(false)
  const seal=useMemo(engravedDisc,[]), glow=useRef(), ripple=useRef()
  useFrame(()=>{
    const p=window.__player, near=p?.rowing&&p.n.dot(ruins)>Math.cos(1.9/R)
    if(near && !inside.current && wind.time.value-last.current>9){
      last.current=wind.time.value
      window.__tpAudio?.fx?.('keeper_resonance')
    }
    inside.current=near
    const phase=wind.time.value%82
    const pulse=near&&phase<7?Math.sin(Math.PI*phase/7):0
    glow.current.emissiveIntensity=T.dusk*.65+T.night*.43+(near ? .45 : 0)+pulse
    ripple.current.visible=!!near
    if(near){
      const t=(wind.time.value*.32)%1
      ripple.current.scale.setScalar(.35+t*.86)
      ripple.current.material.opacity=.36*(1-t)
    }
  })
  const a=RUIN_ARCH
  return <>
    <mesh geometry={carved.body} material={MAT}/>
    {carved.ink.map(({geometry,position},i)=><mesh key={i} geometry={geometry} position={position} material={OUTLINE}/>)}
    <Frame n={a.n} fwd={a.fwd} rad={waterRadius}>
      <mesh geometry={seal} position={[-.32,.54,.089]} scale={1.35}>
        <meshStandardMaterial ref={glow} vertexColors emissive="#ffbd57" side={THREE.DoubleSide}/>
      </mesh>
    </Frame>
    <Frame n={ruins} fwd={lake} rad={waterRadius}>
      <KeeperMist floorY={floor}/><KeeperMotes floorY={floor}/>
      <mesh ref={ripple} rotation={[-Math.PI/2,0,0]} position={[0,.009,0]}>
        <ringGeometry args={[.99,1,64]}/><meshBasicMaterial transparent depthWrite={false} color="#ffe6a9"/>
      </mesh>
    </Frame>
  </>
}

function Rowboat(){
  const boat=useRef(),left=useRef(),right=useRef(),action=useRef()
  const grips=useMemo(()=>({L:new THREE.Object3D(),R:new THREE.Object3D()}),[])
  const hull=useMemo(skiff,[]),oars=useMemo(()=>[paddle(),paddle()],[])
  useEffect(()=>{
    const button=document.createElement('button')
    action.current=button
    button.style.cssText='position:fixed;bottom:calc(105px + env(safe-area-inset-bottom));left:50%;transform:translateX(-50%);background:#fff4d7;color:#573d27;border:2px solid #805d39;border-radius:24px;padding:11px 20px;font:bold 16px system-ui;z-index:45;touch-action:manipulation'
    button.hidden=true
    button.onpointerdown=e=>e.stopPropagation()
    button.onclick=()=>{
      const p=window.__player
      if(button.hidden||!p)return
      if(p.rowing)p.rowing.leave()
      else if(p.n.angleTo(landing)*R<.68)board(p)
    }
    document.body.appendChild(button)
    return ()=>{button.remove();window.__player?.rowing?.leave()}
  },[])
  useFrame(()=>{
    const p=window.__player,button=action.current
    if(!p||!button)return
    if(p.rowing&&p.n.dot(lake)<Math.cos(.32)){
      // A fast travel already moved her. Do not send her back to the landing.
      p.rowing=null;p.h=0
    }
    const rowing=p.rowing
    button.hidden=VIEW.mode!=='follow'||!!G.ui?.panel||!!G.ui?.lock||!!G.ui?.cook||!!G.ui?.fish||(!rowing&&(
      p.n.dot(landing)<Math.cos(.68/R)||p.marketSeat||p.moveTrolley||window.__bike?.RIDE?.mounted||window.__kiteMove||window.__act?.kind))
    const label=rowing?'Return to dock':'Row boat'
    if(button.textContent!==label)button.textContent=label
    const n=rowing?p.n:berth,t=wind.time.value
    direction.copy(rowing?p.fwd:forward).projectOnPlane(n).normalize()
    boat.current.position.copy(n).multiplyScalar(waterRadius+(rowing?0:.007*Math.sin(t*2)))
    boat.current.quaternion.setFromRotationMatrix(basis.makeBasis(axis.crossVectors(n,direction),n,direction))
    // Local X is mirrored on the port oar. Use the live handle transforms for both arms.
    if(rowing)rowing.grips=grips
    const stroke=rowing?.moving ? .51*Math.sin(t*3.85) : 0
    const swing=rowing ? stroke : 1.62
    left.current.rotation.y=swing;right.current.rotation.y=-swing
    const dip=rowing ? (rowing.moving ? .155*Math.cos(t*3.85) : .16) : .32
    left.current.rotation.z=-.34+dip;right.current.rotation.z=.34-dip
  })
  return <group ref={boat}>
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
    <Rowboat/><Relics/>
  </>
}
