import React, { useMemo } from 'react'
import * as THREE from 'three'
import { toon } from './common.jsx'
import { mkOutline, PAL } from './props/kit.js'
import { courtShelf,SHRINE_AT,GATE_AT,RUINS_AT,LANTERNS_AT,GUARDIANS_AT,OFFERING_AT,PATH_STONES } from './world/keeperShelf.js'
import { rockWaterline } from './world/keeperWaterline.js'
import { stoneGeometry } from './world/keeperStone.js'
import { KeeperShrine,KeeperGate,KeeperRuin,KeeperLantern,KeeperGuardian,KeeperOffering,setLanternGlow } from './KeeperAssets.jsx'
import { useFrame } from '@react-three/fiber'
import { T, PU } from './common.jsx'
import { mulberry32 } from './world/scatter.js'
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
// Motes of light drifting up round the shrine: faint by day, brighter from dusk.
const MOTES=36
function KeeperMotes({floorY}){
  const {geo,mat}=useMemo(()=>{
    const rng=mulberry32(9001),pos=[],seed=[]
    for(let i=0;i<MOTES;i++){
      const a=rng()*Math.PI*2,r=.15+.65*Math.sqrt(rng()),x=Math.cos(a)*r,z=-.1+Math.sin(a)*r*.9
      pos.push(x,floorY(x,z)+.02,z);seed.push(rng())
    }
    const geo=new THREE.BufferGeometry()
    geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setAttribute('seed',new THREE.Float32BufferAttribute(seed,1))
    const mat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
      uniforms:{uTime:{value:0},uGlow:{value:.4}},
      vertexShader:`attribute float seed; uniform float uTime; varying float vA;
        void main(){ float t=fract(uTime*(.05+.04*seed)+seed); vec3 p=position;
          p.y+=t*.75; p.x+=.05*sin(uTime*.7+seed*40.); p.z+=.05*cos(uTime*.6+seed*23.);
          vA=smoothstep(0.,.2,t)*(1.-smoothstep(.65,1.,t))*(.6+.4*sin(uTime*2.+seed*60.));
          vec4 mv=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv; gl_PointSize=(7.+5.*seed)*(4./-mv.z); }`,
      fragmentShader:`uniform float uGlow; varying float vA;
        void main(){ float d=length(gl_PointCoord-.5); float a=smoothstep(.5,.0,d); gl_FragColor=vec4(vec3(1.,.93,.72)*a*vA*uGlow,1.); }`})
    return {geo,mat}
  },[floorY])
  useFrame((_,dt)=>{mat.uniforms.uTime.value+=dt;mat.uniforms.uGlow.value=.35+.65*(1-PU.uDay.value)})
  return <points geometry={geo} material={mat} frustumCulled={false}/>
}
// The lanterns light from dusk to morning (as the market's).
function useLanternGlow(){useFrame(()=>setLanternGlow(THREE.MathUtils.smoothstep(T.night+.8*T.dusk,.35,.93)))}
export function KeeperCourt(){
  const {bed,steps,plants,ink:stepInk,origin,q,floorY}=courtShelf()
  const floor=useMemo(()=>carvedFloor(floorY),[floorY]),stones=useMemo(()=>pathStones(floorY),[floorY])
  useLanternGlow()
  const on=(x,z)=>[x,floorY(x,z)-.006,z]
  return <><KeeperVerge plants={plants}/><group position={origin} quaternion={q}>
    {/* castOnly, as the waterfall rocks: sampling their own sun shadow left blocky patches that crawled across the facets */}
    <mesh geometry={bed} material={stone} userData={CAST_ONLY}/><mesh geometry={bed} material={ink}/>
    <mesh geometry={steps} material={stone} userData={CAST_ONLY}/><mesh geometry={steps} material={ink}/><mesh geometry={stepInk} material={inkLines}/><mesh geometry={floor} material={stone} userData={CAST_ONLY}/>
    <group position={[SHRINE_AT[0],floorY(SHRINE_AT[0],SHRINE_AT[1])-.009,SHRINE_AT[1]]} rotation={[0,SHRINE_AT[2],0]} scale={SHRINE_AT[3]}><KeeperShrine/></group>
    <group position={[GATE_AT[0],floorY(GATE_AT[0],GATE_AT[1])-.01,GATE_AT[1]]} rotation={[0,GATE_AT[2],0]} scale={GATE_AT[3]}><KeeperGate/></group>
    <mesh geometry={stones} material={stone} userData={CAST_ONLY}/><mesh geometry={stones} material={ink}/>
    {LANTERNS_AT.map(([x,z,a])=><group key={'l'+x} position={on(x,z)} rotation={[0,a,0]} scale={1.3}><KeeperLantern/></group>)}
    {GUARDIANS_AT.map(([x,z,a],i)=><group key={'g'+x} position={on(x,z)} rotation={[0,a,0]} scale={1.3}><KeeperGuardian chipped={i===1}/></group>)}
    <group position={on(...OFFERING_AT)} scale={1.3}><KeeperOffering/></group>
    <KeeperMotes floorY={floorY}/>
    {RUINS_AT.map(([x,z,a])=>
      <group key={x} position={[x,floorY(x,z)-.015,z]} rotation={[.03,a,.06]}><KeeperRuin/></group>)}
  </group></>
}
export function KeeperWaterline({water}){
  const g=useMemo(()=>rockWaterline(courtShelf().world,water),[water])
  return <mesh geometry={g} renderOrder={2}><meshBasicMaterial color="#584637" side={THREE.DoubleSide} /></mesh>
}
