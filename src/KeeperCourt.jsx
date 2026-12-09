import React, { useMemo } from 'react'
import * as THREE from 'three'
import { toon } from './common.jsx'
import { mkOutline, PAL } from './props/kit.js'
import { courtShelf,SHRINE_AT,GATE_AT,RUINS_AT } from './world/keeperShelf.js'
import { rockWaterline } from './world/keeperWaterline.js'
import { stoneGeometry } from './world/keeperStone.js'
import { KeeperShrine,KeeperGate,KeeperRuin } from './KeeperAssets.jsx'
import { Instanced } from './common.jsx'
import { R } from './world.js'
import { trailNormal } from './world/keeperTrail.js'
import { plantGeo, plantMaterial, plantOutline, PLANT_KIND, PLANT_PALETTE } from './art/vegetation/kit.js'
import { VARIANTS, SWAY } from './world/vegLayer.js'

const CAST_ONLY={castOnly:true}
const inkLines=new THREE.MeshBasicMaterial({color:PAL.ink,side:THREE.DoubleSide})
const stone=toon('#ffffff',{vertexColors:true,side:THREE.DoubleSide}),ink=mkOutline()
// Each row follows the two wave crests. The dark bevel is below the floor.
function carvedFloor(floorY){
  return stoneGeometry(tri=>{
    const rows=[]
    for(let i=0;i<=36;i++){
      const x=(i/36-.5)*.86,w=.041*Math.sin(6*x), taper=Math.sin(Math.PI*i/36)
      const profile=[[-.20,0],[-.065+w,0],[-.052+w,-.016],[-.039+w,0],[.015+w,0],[.028+w,-.016],[.041+w,0],[.18,0]]
      rows.push(profile.map(([offset,cut])=>{
        const z=.54+offset*(.42+.58*taper)
        const edge=Math.min(taper,Math.min(offset+.20,.18-offset)*20)
        return [x,floorY(x,z)-.002+.026*edge+cut*taper,z]
      }))
    }
    for(let i=1;i<rows.length;i++)for(let j=1;j<rows[i].length;j++){
      const a=rows[i-1],b=rows[i],col=[2,5].includes(j)?'#776f5f':'#a7a394'
      tri(a[j-1],a[j],b[j],col);tri(a[j-1],b[j],b[j-1],col)
    }
  })
}
// The stair verge in the world's own plants (the vegetation kit, as VegLayer draws the lawn): grouped per plant and variant.
const UP=new THREE.Vector3(0,1,0),SPIN=new THREE.Quaternion()
function vergeSets(plants){
  const sets=new Map()
  plants.forEach(({x,z,h,id,s,yaw,b},k)=>{
    const vs=VARIANTS[id]||VARIANTS.others,variant=k%vs.length,key=id+'|'+variant
    if(!sets.has(key))sets.set(key,{id,variant,opts:vs[variant],kind:PLANT_KIND[id],petals:id==='vegFlower',sway:SWAY[id],items:[]})
    const n=trailNormal(x,z),pos=n.clone().multiplyScalar(R+h-.008)
    const q=new THREE.Quaternion().setFromUnitVectors(UP,n).multiply(SPIN.setFromAxisAngle(UP,yaw))
    const c=id==='vegFlower'?new THREE.Color(PLANT_PALETTE.flower[Math.floor(b*PLANT_PALETTE.flower.length)]):new THREE.Color().setScalar(.92+.16*b)
    sets.get(key).items.push({pos,q,n,s,c})
  })
  return [...sets.values()]
}
const MATS=new Map(),mat=(key,f)=>{if(!MATS.has(key))MATS.set(key,f());return MATS.get(key)}
function KeeperVerge({plants}){
  const sets=useMemo(()=>vergeSets(plants),[plants])
  return <>{sets.map(s=>{
    const g=t=>plantGeo(s.id,t,s.opts)
    const m=mat(`b${s.sway}|${s.petals}|${s.kind}`,()=>plantMaterial(s.sway,s.petals,s.kind))
    const hull={geo:g(0).outline,mat:mat(`o${s.sway}|${s.kind}`,()=>plantOutline(s.sway,s.kind))}
    return <Instanced key={s.id+s.variant} items={s.items} geo={g(0).body} lo={g(1).body} lo2={g(2).body} mat={m} hull={hull} minCluster={1}/>
  })}</>
}
export function KeeperCourt(){
  const {bed,steps,plants,ink:stepInk,origin,q,floorY}=courtShelf()
  const floor=useMemo(()=>carvedFloor(floorY),[floorY])
  return <><KeeperVerge plants={plants}/><group position={origin} quaternion={q}>
    {/* castOnly, as the waterfall rocks: sampling their own sun shadow left blocky patches that crawled across the facets */}
    <mesh geometry={bed} material={stone} userData={CAST_ONLY}/><mesh geometry={bed} material={ink}/>
    <mesh geometry={steps} material={stone} userData={CAST_ONLY}/><mesh geometry={steps} material={ink}/><mesh geometry={stepInk} material={inkLines}/><mesh geometry={floor} material={stone} userData={CAST_ONLY}/>
    <group position={[SHRINE_AT[0],floorY(SHRINE_AT[0],SHRINE_AT[1])-.009,SHRINE_AT[1]]} rotation={[0,SHRINE_AT[2],0]} scale={SHRINE_AT[3]}><KeeperShrine/></group>
    <group position={[GATE_AT[0],floorY(GATE_AT[0],GATE_AT[1])-.01,GATE_AT[1]]} rotation={[0,GATE_AT[2],0]} scale={GATE_AT[3]}><KeeperGate/></group>
    {RUINS_AT.map(([x,z,a])=>
      <group key={x} position={[x,floorY(x,z)-.015,z]} rotation={[.03,a,.06]}><KeeperRuin/></group>)}
  </group></>
}
export function KeeperWaterline({water}){
  const g=useMemo(()=>rockWaterline(courtShelf().world,water),[water])
  return <mesh geometry={g} renderOrder={2}><meshBasicMaterial color="#584637" side={THREE.DoubleSide} /></mesh>
}
