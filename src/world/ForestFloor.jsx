import { floorPockets } from './forestPockets.js'
import React,{useMemo,useRef} from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { Surface, T, toon } from '../common.jsx'
import { zv, ZONES } from '../world.js'
import { OUTLINE } from '../props/kit.js'
import { KeeperMist, KeeperMotes } from '../KeeperCourt.jsx'
import { forestWood, forestLitter, groundPaint } from './forestFloor.js'

const groveCentre=zv(ZONES.giant)
const shelf=()=>.008
const painted=toon('#ffffff',{vertexColors:true,side:THREE.DoubleSide})
const decal={transparent:true,depthWrite:false,vertexColors:true,side:THREE.DoubleSide}

export default function ForestFloor({grove,spots}){
  const pockets=floorPockets(grove,spots)
  const sun=useRef(),soil=useRef()
  const wood=useMemo(()=>forestWood(grove,pockets),[grove,pockets])
  const leaves=useMemo(()=>forestLitter(grove),[grove])
  const earth=useMemo(()=>groundPaint(grove,false,pockets),[grove,pockets])
  const light=useMemo(()=>groundPaint(grove,true),[grove])
  useFrame(()=>{
    const strength=T.day*(T.sunShadowScale??1)
    sun.current.opacity=.27*strength
    sun.current.visible=strength>.02
    soil.current.opacity=.46+.14*(T.wet||0)
    soil.current.color.set('#735535').multiplyScalar(.3+.7*T.day)
  })
  return <>
    <mesh geometry={earth} renderOrder={1}><meshBasicMaterial ref={soil} {...decal}/></mesh>
    <mesh geometry={light} renderOrder={2}>
      <meshBasicMaterial ref={sun} {...decal} color="#fff1a8" blending={THREE.AdditiveBlending}/>
    </mesh>
    <mesh geometry={wood} material={painted}/>
    <mesh geometry={wood} material={OUTLINE}/>
    <mesh geometry={leaves} material={painted}/>
    <Surface n={groveCentre}>
      <group scale={1.24}>
        <KeeperMist floorY={shelf}/>
        <KeeperMotes floorY={shelf}/>
      </group>
    </Surface>
  </>
}
