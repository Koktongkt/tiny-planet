import React, { useMemo } from 'react'
import * as THREE from 'three'
import { toon } from './common.jsx'
import { mkOutline } from './props/kit.js'
import { courtShelf,SHRINE_AT,GATE_AT,RUINS_AT } from './world/keeperShelf.js'
import { rockWaterline } from './world/keeperWaterline.js'
import { stoneGeometry } from './world/keeperStone.js'
import { KeeperShrine,KeeperGate,KeeperRuin } from './KeeperAssets.jsx'

const CAST_ONLY={castOnly:true}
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
export function KeeperCourt(){
  const {bed,steps,tufts,origin,q,floorY}=courtShelf()
  const floor=useMemo(()=>carvedFloor(floorY),[floorY])
  return <group position={origin} quaternion={q}>
    {/* castOnly, as the waterfall rocks: sampling their own sun shadow left blocky patches that crawled across the facets */}
    <mesh geometry={bed} material={stone} userData={CAST_ONLY}/><mesh geometry={bed} material={ink}/>
    <mesh geometry={steps} material={stone} userData={CAST_ONLY}/><mesh geometry={floor} material={stone} userData={CAST_ONLY}/><mesh geometry={tufts} material={stone} userData={CAST_ONLY}/>
    <group position={[SHRINE_AT[0],floorY(SHRINE_AT[0],SHRINE_AT[1])-.009,SHRINE_AT[1]]} scale={SHRINE_AT[3]}><KeeperShrine/></group>
    <group position={[GATE_AT[0],floorY(GATE_AT[0],GATE_AT[1])-.01,GATE_AT[1]]} rotation={[0,GATE_AT[2],0]} scale={GATE_AT[3]}><KeeperGate/></group>
    {RUINS_AT.map(([x,z,a])=>
      <group key={x} position={[x,floorY(x,z)-.015,z]} rotation={[.03,a,.06]}><KeeperRuin/></group>)}
  </group>
}
export function KeeperWaterline({water}){
  const g=useMemo(()=>rockWaterline(courtShelf().world,water),[water])
  return <mesh geometry={g} renderOrder={2}><meshBasicMaterial color="#584637" side={THREE.DoubleSide} /></mesh>
}
