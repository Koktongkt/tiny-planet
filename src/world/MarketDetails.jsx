import {BakeryPond} from './BakeryPond.jsx'
import {MarketGarden} from './MarketGarden.jsx'
import {makeBirdRig} from '../home/RoofVisitor.jsx'
import {roofPose,stepRoofVisit,ROOF_PERCH} from '../home/roofVisit.js'
import {T} from '../common.jsx'
import React, { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { place, R } from '../world.js'
import { HOME_S } from '../home/yard.js'
import { makeProp } from '../props/kit.js'
import { SLOTS, studioSpot, studioFacing } from './square.js'
import { wellBucket } from './wellBucket.js'

function Anchor({ slot, children }) {
  const pose = useMemo(() => {
    const {pos,q} = place(slot.n,.012)
    const forward = slot.fwd.clone().applyQuaternion(q.clone().invert())
    q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0), Math.atan2(forward.x,forward.z)))
    return {pos,q}
  }, [slot])
  return <group position={pose.pos} quaternion={pose.q} scale={HOME_S*(slot.scale ?? 1)}>{children}</group>
}

function WellRig() {
  const bucket = useMemo(() => makeProp('well-bucket',{shadow:false}), [])
  const load = useRef(), rope = useRef(), water = useRef()
  useFrame(() => {
    const drop = .256 * wellBucket.depth
    load.current.position.y = -drop
    const length = .171 + drop
    rope.current.scale.y = length
    rope.current.position.y = .594 - length/2
    water.current.visible = wellBucket.phase === 'raising' || wellBucket.phase === 'full'
  })
  return <Anchor slot={SLOTS.well}>
    <mesh ref={rope} position={[0,.51,.037]}><cylinderGeometry args={[.0055,.0055,1,6]}/><meshStandardMaterial color="#ae8b5f"/></mesh>
    <group ref={load}><primitive object={bucket}/>
      <mesh ref={water} position={[0,.36,.037]}><cylinderGeometry args={[.082,.082,.004,14]}/><meshStandardMaterial color="#89c9cb"/></mesh>
    </group>
  </Anchor>
}

function TeaChime() {
  const bell = useRef(), next = useRef(12)
  useFrame(({clock}) => {
    const t=clock.elapsedTime
    bell.current.rotation.z = .10*Math.sin(1.8*t)+.06*Math.sin(2.7*t)
    if(t<next.current) return
    next.current=t+14+Math.random()*14
    const p=window.__player
    if (p && !window.__home?.inside && !window.__museum?.inside && p.n.angleTo(SLOTS.tea.n)*R<2)
      window.__tpAudio?.fx?.('tea_chime')
  })
  return <Anchor slot={SLOTS.tea}><group ref={bell} position={[.39,.72,.31]}>
    <mesh position={[0,-.038,0]}><cylinderGeometry args={[.003,.003,.076,6]}/><meshStandardMaterial color="#876346"/></mesh>
    <mesh position={[0,-.123,0]}><sphereGeometry args={[.05,12,8,0,Math.PI*2,0,Math.PI*.56]}/><meshStandardMaterial color="#8fc9bd" roughness={.28} side={THREE.DoubleSide}/></mesh>
    <mesh position={[0,-.152,0]}><cylinderGeometry args={[.003,.003,.084,6]}/><meshStandardMaterial color="#ad8154"/></mesh>
    <mesh position={[0,-.214,0]}><boxGeometry args={[.035,.072,.003]}/><meshStandardMaterial color="#e3a691"/></mesh>
  </group></Anchor>
}

const feederSlot={n:studioSpot(-3.6708,1.3552), fwd:studioFacing(-3.6708,1.3552,1.85)}
function Feeder() {
  const rig=useMemo(makeBirdRig,[])
  const perch=useMemo(()=>makeProp('market-feeder',{shadow:false}),[])
  useFrame((_,dt)=>{
    const visit=rig.visit, before=visit.phase
    stepRoofVisit(visit,dt,T.night<.45 && (T.rain||0)<.55)
    if(before!==visit.phase){
      if(visit.phase==='perched') visit.duration=45+Math.random()*25
      if(visit.phase==='away') visit.duration=95+Math.random()*65
    }
    const p=roofPose(visit)
    rig.root.visible=p.visible
    if(!p.visible)return
    rig.root.position.set(.08+(p.x-ROOF_PERCH[0])*.48,.34+(p.y-ROOF_PERCH[1])*.65,.27+(p.z-ROOF_PERCH[2])*.48)
    rig.root.scale.setScalar(.78)
    rig.root.rotation.set(p.pitch,p.yaw,p.roll,'YXZ')
    rig.perch.visible=!p.flying;rig.flight.visible=p.flying
    if(p.flying)rig.wings.forEach((wing,i)=>{wing.rotation.z=(i?1:-1)*p.flap})
  })
  return <Anchor slot={feederSlot}><primitive object={perch}/><primitive object={rig.root}/></Anchor>
}

function Blossoms(){
  const mesh=useRef(), part=useMemo(()=>new THREE.Object3D(),[])
  const last=useRef(-1)
  useFrame(({clock})=>{
    const elapsed=Math.min(240,Math.floor((window.__game?.G?.s.day||0)*90+clock.elapsedTime))
    if(last.current===elapsed)return
    last.current=elapsed
    for(let i=0;i<8;i++){
      const t=Math.min(1,Math.max(0,(elapsed-18-i*15)/110))
      const growth=.04+.96*t*t*(3-2*t)
      for(let j=0;j<5;j++){
        const offset=j===4?0:.014*growth
        part.position.set(-.72+Math.floor(i/4)*.14+offset*Math.cos(j*Math.PI/2),
          .075+Math.floor(i/4)*.016+(j===4?.005*growth:0),-.21+i%4*.115+offset*Math.sin(j*Math.PI/2))
        part.scale.set(growth,.55*growth,growth)
        part.updateMatrix()
        mesh.current.setMatrixAt(i*5+j,part.matrix)
        mesh.current.setColorAt(i*5+j,new THREE.Color(j===4?'#e7b45b':i%2?'#fff1c5':'#ffcad0'))
      }
    }
    mesh.current.instanceMatrix.needsUpdate=true
    mesh.current.instanceColor.needsUpdate=true
    mesh.current.computeBoundingSphere()
  })
  return <Anchor slot={SLOTS.fuku}><instancedMesh ref={mesh} args={[null,null,40]}>
    <icosahedronGeometry args={[.015,0]}/><meshStandardMaterial/>
  </instancedMesh></Anchor>
}

export function MarketDetails() {return <><MarketGarden/><BakeryPond/><Blossoms/><WellRig/><TeaChime/><Feeder/></>}
