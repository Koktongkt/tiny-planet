import React, { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { toon } from './common.jsx'
import { mkOutline, PAL, HALO_TEX } from './props/kit.js'
import { courtShelf,SHRINE_AT,GATE_AT,RUINS_AT,LANTERNS_AT,GUARDIANS_AT,OFFERING_AT,PATH_STONES } from './world/keeperShelf.js'
import { rockWaterline } from './world/keeperWaterline.js'
import { stoneGeometry } from './world/keeperStone.js'
import { KeeperShrine,KeeperGate,KeeperRuin,KeeperLantern,KeeperGuardian,KeeperOffering,setLanternGlow } from './KeeperAssets.jsx'
import { useFrame } from '@react-three/fiber'
import { T, PU } from './common.jsx'
import { mulberry32 } from './world/scatter.js'
import { Instanced } from './common.jsx'
import { R } from './world.js'
import { approachVerge } from './world/keeperFlora.js'
import { trailNormal } from './world/keeperTrail.js'
import { pinSunlight } from './world/outdoorLight.js'
import { plantGeo, worldPlantMaterials, PLANT_KIND, PLANT_PALETTE } from './art/vegetation/kit.js'
import { VARIANTS, SWAY } from './world/vegLayer.js'
import { keeperParticles } from './world/keeperParticles.js'

const CAST_ONLY={castOnly:true}
const inkLines=new THREE.MeshBasicMaterial({color:PAL.ink,side:THREE.DoubleSide})
const stone=pinSunlight(toon('#ffffff',{vertexColors:true,side:THREE.DoubleSide})),ink=mkOutline()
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
function KeeperVerge(){
  const sets=useMemo(()=>vergeSets(approachVerge()),[])
  return <>{sets.map(s=>{
    const g=t=>plantGeo(s.id,t,s.opts)
    const {body:m,outline}=worldPlantMaterials(s.sway,s.petals,s.kind)
    const hull={geo:g(0).outline,mat:outline}
    return <Instanced key={s.id+s.variant} items={s.items} geo={g(0).body} lo={g(1).body} lo2={g(2).body} mat={m} hull={hull} minCluster={1}/>
  })}</>
}
// Flat stepping stones from the top of the stairs through the gate toward the shrine, set into the court floor.
function pathStones(floorY){
  return stoneGeometry(tri=>{
    PATH_STONES.forEach(([cx,cz],i)=>{
      const rng=mulberry32(5150+i*17),n=9,top=[],foot=[],turn=rng()*Math.PI
      for(let k=0;k<n;k++){
        const a=turn+2*Math.PI*k/n,r=1+.14*(rng()-.5),x=cx+Math.cos(a)*.105*r,z=cz+Math.sin(a)*.078*r
        top.push([x,floorY(x,z)+.014,z]);foot.push([cx+Math.cos(a)*.112*r,floorY(x,z)-.01,cz+Math.sin(a)*.085*r])
      }
      const centre=[cx,floorY(cx,cz)+.017,cz],col=['#b2ad9e','#aaa597','#b6b0a0'][i%3]
      for(let k=0;k<n;k++){const l=(k+1)%n;tri(centre,top[l],top[k],col);tri(top[k],top[l],foot[l],'#8f8b7d');tri(top[k],foot[l],foot[k],'#8f8b7d')}
    })
  })
}
function KeeperParticles({kind,floorY,overWater=false}){
  const points=useMemo(()=>keeperParticles(kind,floorY,overWater),[kind,floorY,overWater])
  React.useLayoutEffect(()=>points.dispose,[points])
  useFrame((state,dt)=>points.step(dt,state,T,PU.uDay.value))
  return <primitive object={points.object}/>
}
export function KeeperMotes(props){return <KeeperParticles {...props} kind="motes"/>}
export function KeeperMist(props){return <KeeperParticles {...props} kind="mist"/>}
// The lanterns light from dusk to morning, lit as the market's paper lanterns are: the glowing windows, a soft warm
// halo round the firebox (the kit's additive halo), a warm spill on the ground round the lantern's foot (as the
// square's baked lamp spill on its sand), and a softer warm point light just in front that catches the props nearby.
// The point light keeps its distance: right against the stone it overexposes, and the grade turns that cyan.
const lanternStrength=()=>THREE.MathUtils.smoothstep(T.night+.8*T.dusk,.35,.93)
const lanternHalo=new THREE.SpriteMaterial({map:HALO_TEX,color:'#ffbd79',transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false,opacity:0})
const SPILL_TINT=new THREE.Color(.39,.17,.052).multiplyScalar(1.7)
const lanternSpill=new THREE.MeshBasicMaterial({vertexColors:true,color:0x000000,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2})
const FIREBOX_Y=.264, SPILL_R=.42
function useLanternGlow(){useFrame(()=>{const a=lanternStrength();setLanternGlow(a);lanternHalo.opacity=.55*a;lanternSpill.color.copy(SPILL_TINT).multiplyScalar(a)})}
// a disc draped over the court floor, centred a touch in front of the lantern, its warmth falling off as the square's
function spillGeometry(floorY,x,z,yaw){
  const cx=x+Math.sin(yaw)*.05, cz=z+Math.cos(yaw)*.05, RINGS=9, SEGS=28, pos=[], col=[], idx=[]
  for(let r=0;r<=RINGS;r++)for(let k=0;k<SEGS;k++){
    const d=SPILL_R*r/RINGS, a=k/SEGS*Math.PI*2, px=cx+Math.cos(a)*d, pz=cz+Math.sin(a)*d, w=Math.exp(-3.4*(d/SPILL_R*1.47)**2)*(1-r/RINGS)
    pos.push(px,floorY(px,pz)+.008,pz); col.push(w,w,w)
    if(r<RINGS){const i=r*SEGS+k,j=r*SEGS+(k+1)%SEGS; idx.push(i,i+SEGS,j, j,i+SEGS,j+SEGS)}
  }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); g.setIndex(idx)
  return g
}
function LanternSpill({floorY}){
  const geo=useMemo(()=>mergeGeometries(LANTERNS_AT.map(([x,z,a])=>spillGeometry(floorY,x,z,a))),[floorY])
  return <mesh geometry={geo} material={lanternSpill} renderOrder={2} raycast={()=>null}/>
}
function LanternLight(){
  const light=useRef()
  useFrame(()=>{light.current.intensity=.3*lanternStrength()})
  return <><sprite material={lanternHalo} position={[0,FIREBOX_Y,0]} scale={.3} renderOrder={5}/>
    <pointLight ref={light} color="#ffbd83" intensity={0} distance={1.47} decay={2} position={[0,FIREBOX_Y,.17]}/></>
}
export function KeeperCourt(){
  const {bed,steps,ink:stepInk,origin,q,floorY}=courtShelf()
  const floor=useMemo(()=>carvedFloor(floorY),[floorY]),stones=useMemo(()=>pathStones(floorY),[floorY])
  useLanternGlow()
  const on=(x,z)=>[x,floorY(x,z)-.006,z]
  return <><KeeperVerge/><group position={origin} quaternion={q}>
    {/* castOnly, as the waterfall rocks: sampling their own sun shadow left blocky patches that crawled across the facets */}
    <mesh geometry={bed} material={stone} userData={CAST_ONLY}/><mesh geometry={bed} material={ink}/>
    <mesh geometry={steps} material={stone} userData={CAST_ONLY}/><mesh geometry={steps} material={ink}/><mesh geometry={stepInk} material={inkLines}/><mesh geometry={floor} material={stone} userData={CAST_ONLY}/>
    <group position={[SHRINE_AT[0],floorY(SHRINE_AT[0],SHRINE_AT[1])-.009,SHRINE_AT[1]]} rotation={[0,SHRINE_AT[2],0]} scale={SHRINE_AT[3]}><KeeperShrine/></group>
    <group position={[GATE_AT[0],floorY(GATE_AT[0],GATE_AT[1])-.01,GATE_AT[1]]} rotation={[0,GATE_AT[2],0]} scale={GATE_AT[3]}><KeeperGate/></group>
    <mesh geometry={stones} material={stone} userData={CAST_ONLY}/><mesh geometry={stones} material={ink}/>
    {LANTERNS_AT.map(([x,z,a])=><group key={'l'+x} position={on(x,z)} rotation={[0,a,0]} scale={1.3}><KeeperLantern/><LanternLight/></group>)}
    {GUARDIANS_AT.map(([x,z,a],i)=><group key={'g'+x} position={on(x,z)} rotation={[0,a,0]} scale={1.3}><KeeperGuardian worn={i}/></group>)}
    <group position={on(...OFFERING_AT)} scale={1.3}><KeeperOffering/></group>
    <KeeperMotes floorY={floorY}/><KeeperMist floorY={floorY}/><LanternSpill floorY={floorY}/>
    {RUINS_AT.map(([x,z,a])=>
      <group key={x} position={[x,floorY(x,z)-.015,z]} rotation={[.03,a,.06]}><KeeperRuin/></group>)}
  </group></>
}
export function KeeperWaterline({water}){
  const g=useMemo(()=>rockWaterline(courtShelf().world,water),[water])
  return <mesh geometry={g} renderOrder={2}><meshBasicMaterial color="#584637" side={THREE.DoubleSide} /></mesh>
}
