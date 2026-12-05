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
  const bird = useMemo(()=>makeProp('roofBird',{lo:true}),[])
  const perch = useMemo(()=>makeProp('market-feeder',{shadow:false}),[])
  const visitor=useRef()
  useFrame(({clock})=>{
    const t=(clock.elapsedTime+5)%49, g=visitor.current
    g.visible=t<17
    if(!g.visible)return
    const flight=t<2 ? (2-t)/2 : Math.max(0,(t-15)/2)
    g.position.set(.08+flight*.68,.34+flight*.66,.27+flight*.22)
    g.rotation.y=t<15?-1.6:1.54
    g.rotation.x=flight>0?-.18:.3*Math.pow(Math.max(0,Math.sin(t*3.7)),6)
  })
  return <Anchor slot={feederSlot}><primitive object={perch}/><group ref={visitor} scale={.78}><primitive object={bird}/></group></Anchor>
}

export function MarketDetails() {return <><WellRig/><TeaChime/><Feeder/></>}
