import {coastalTint} from './coastLight.js'
import {coastalWind} from './wind.js'
import {harbourCloth} from './harbourCloth.js'
import {sanctuary,tideSanctuary} from './tideSanctuary.js'
import {harbourFlock} from './harbourGulls.js'
import Headland from './Headland.jsx'
import React,{useMemo,useRef} from 'react'
import {useFrame} from '@react-three/fiber'
import {R,wind,SEA_W} from '../world.js'
import {Frame} from '../zones.jsx'
import {coastalWood} from './coastalWood.js'
import {followWave} from './harbourSwell.js'
import {fishingBoat,ties,channelMarker,cabinPanes} from './fishingFleet.js'
import {hangingSign,pennants} from './wharfGoods.js'
import {WATER_DROP} from './shoreSetting.js'
import {beaconPower} from './harbourWater.js'
import {lighthouse} from './lighthouse.js'
import {cottages,stalls,beacon,east,boats,markers,coastPosts} from './harbourPlan.js'
import {buildHouse} from '../props/houses/buildHouse.js'
import {harbourStyles} from '../props/houses/harbour.js'
import {T} from '../common.jsx'
import {MathUtils} from 'three'
import {makeProp,MAT,compose,GLOW} from '../props/kit.js'
import '../props/items/market.js'
// A single dusk uniform controls local pools on the two counters. No scene lights.
const underAwning={value:0}
function marketAsset(id,scale){
 const shade=MAT.clone()
 shade.onBeforeCompile=shader=>{
  shader.uniforms.uAwning=underAwning
  shader.vertexShader='varying vec3 vStall;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvStall=position;')
  shader.fragmentShader='varying vec3 vStall; uniform float uAwning;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
    vec3 toLamp=(vStall-vec3(0.,.52,.19))*vec3(1.54,2.3,1.6);
    float pool=(1.-smoothstep(.21,1.10,length(toLamp)))*(1.-smoothstep(.64,.76,vStall.y));
    totalEmissiveRadiance+=uAwning*pool*vec3(.66,.38,.14)*(vColor.rgb+.07);
  `)
 }
 const g=makeProp(id,{lit:true,quayside:true})
 g.children.find(c=>c.material===MAT).material=shade
 g.scale.setScalar(scale)
 return harbourCloth(g,id==='market-day-catch'?'fish':'gear')
}
const water=R+SEA_W-WATER_DROP
function Marker({at,index}){
 const model=useMemo(()=>channelMarker(index?'#288682':'#d6533f'),[index])
 useFrame(()=>followWave(model,at.n,at.fwd,at.side,1.85))
 return <Frame {...at} rad={water}><primitive object={model}/></Frame>
}
function Bunting(){
 const cloth=useMemo(()=>{
   const group=compose(pennants)
   const material=MAT.clone()
   material.onBeforeCompile=shader=>{
     shader.uniforms.uBreeze=wind.time
     shader.uniforms.uForce=coastalWind
     shader.vertexShader='uniform float uBreeze,uForce;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
       float hem=clamp((.67+.31*position.x*position.x-position.y)*12.,0.,1.);
       hem*=.47+1.25*uForce;
       float wave=uBreeze*2.1-5.*position.x;
       transformed.z+=hem*(.018*sin(wave)+.011*sin(wave*1.9));
       transformed.y+=hem*.004*cos(wave*2.);
     `)
   }
   group.children[0].material=material
   return group
 },[])
 return <primitive object={cloth} position-y={.134} scale={.72}/>
}
function CabinLight(){
 const panes=useMemo(()=>{
   const group=cabinPanes()
   const m=MAT.clone()
   m.emissive.set('#ffb852')
   group.children[0].material=m
   return group
 },[])
 useFrame(()=>{panes.children[0].material.emissiveIntensity=.87*underAwning.value})
 return <primitive object={panes}/>
}
function Moored({at,i}){
 const lines=useRef()
 const update=useMemo(()=>ties(at,(i?[3,1]:[0,1]).map(j=>coastPosts[j].n),water,R+east.level+.09,i===1),[at,i])
 const hull=useMemo(()=>fishingBoat(i===1),[i]),g=useRef()
 const tint=useMemo(()=>coastalTint(hull),[hull])
 useFrame(()=>{
     tint(T)
     followWave(g.current,at.n,at.fwd,at.side,i?.61:.83)
     update(lines.current,g.current)
 })
 return <Frame {...at} rad={water}>
   <instancedMesh ref={lines} args={[null,null,12]} frustumCulled={false}>
     <cylinderGeometry args={[.007,.007,1,6]}/><meshToonMaterial color="#e7bf80"/>
   </instancedMesh>
   <group ref={g}><primitive object={hull}/>{i===1&&<CabinLight/>}</group></Frame>
}
export default function HarbourScene(){
 const flock=useMemo(harbourFlock,[])
 const ruin=useMemo(tideSanctuary,[])
 useFrame(({camera},dt)=>flock.step(dt,window.__player?.n,T.night+.55*T.dusk,T.rain||0,camera.position))
 const assets=useMemo(()=>[
   ...harbourStyles.map((style,i)=>buildHouse(i===2?{...style,id:'harbour-store-marine',extras:style.extras.filter(o=>o.part!=='sign')}:style,{scale:i===2?1.01:1.04})),
   marketAsset('market-harbour-supplies',.72),marketAsset('market-day-catch',.83),lighthouse()
 ],[])
 // Never tint the shared material used by other props.
 const lantern=useMemo(()=>{
   const glass=assets[5].children.find(mesh=>mesh.material===GLOW||mesh.material?.userData.beaconGlass)
   if(glass.material===GLOW)glass.material=GLOW.clone()
   glass.material.userData.beaconGlass=true
   return glass.material
 },[assets])
 useFrame(()=>{
   const light=beaconPower(T.night,T.dusk)
   lantern.color.setRGB(1+.57*light,1+.23*light,1-.16*light)
   underAwning.value=MathUtils.smoothstep(T.night+.8*T.dusk,.2,.93)
 })
 const sign=useMemo(()=>compose(hangingSign),[])
 const decks=useMemo(()=>coastalWood(underAwning),[])
 return <>
 {[...cottages,...stalls,beacon].map((p,i)=><Frame key={i} {...p} rad={i===3||i===4?R+east.level:undefined}><primitive object={assets[i]} scale={i===5?.91:assets[i].scale}/></Frame>)}
 <primitive object={decks}/>
 <primitive object={flock.root}/>
 <Frame {...sanctuary} rad={water}><primitive object={ruin}/></Frame>
 <Headland/>
   {markers.map((at,i)=><Marker key={i} at={at} index={i}/>)}
   <Frame {...cottages[2]}><primitive object={sign} position={[.348,.35,.449]} scale={.79}/></Frame>
   <Frame {...stalls[0]} rad={R+east.level}><Bunting/></Frame>
 {boats.map((at,i)=><Moored key={i} at={at} i={i}/>)}
 </>
}
