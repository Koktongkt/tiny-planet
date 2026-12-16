import Headland from './Headland.jsx'
import React,{useMemo,useRef} from 'react'
import {useFrame} from '@react-three/fiber'
import {R,wind,SEA_W} from '../world.js'
import {Frame} from '../zones.jsx'
import {coastalWood} from './coastalWood.js'
import {rot} from '../time/clock.js'
import {fishingBoat,ties,channelMarker} from './fishingFleet.js'
import {hangingSign,pennants} from './wharfGoods.js'
import {compose} from '../props/kit.js'
import {skiff} from './lakeProps.js'
import {WATER_DROP} from './shoreSetting.js'
import {beaconDraft} from './beaconDraft.js'
import {cottages,stalls,beacon,east,boats,marineReview,coastPosts} from './harbourPlan.js'
import {buildHouse} from '../props/houses/buildHouse.js'
import {harbourStyles} from '../props/houses/harbour.js'
import {T} from '../common.jsx'
import {MathUtils} from 'three'
import {makeProp,MAT} from '../props/kit.js'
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
 const g=makeProp(id,{lit:true})
 g.children.find(c=>c.material===MAT).material=shade
 g.scale.setScalar(scale)
 return g
}
const water=R+SEA_W-WATER_DROP
function Marker({at,index}){
 const model=useMemo(()=>channelMarker(index?'#288682':'#d6533f'),[index])
 useFrame(()=>{
   const t=wind.time.value*1.72+index*2.4
   model.position.y=.017*Math.sin(t)
   model.rotation.z=.12*Math.cos(t*.83)
 })
 return <Frame {...at} rad={water}><primitive object={model}/></Frame>
}
const markers=[[2.62,-3.53],[2.31,-1.34]].map(([z,x])=>({n:east.at(z,x),fwd:east.fwd}))
function Moored({at,i}){
 const lines=useRef()
 const update=useMemo(()=>marineReview?ties(at,(i?[3,1]:[0,1]).map(j=>coastPosts[j].n),water,R+east.level+.09,i===1):null,[at,i])
 const hull=useMemo(()=>marineReview?fishingBoat(i===1):skiff(),[i]),g=useRef()
 useFrame(()=>{
   if(marineReview){
     const t=wind.time.value*(i?1.28:1.59)+i*2.3
     g.current.position.y=.007*Math.sin(t)+.005*Math.cos(2*rot.a)
     g.current.rotation.z=.029*Math.cos(.83*t)
     g.current.rotation.x=.019*Math.sin(.74*t+.8)
     update(lines.current,g.current)
     return
   }
   g.current.position.y=.009*Math.sin(wind.time.value*1.6+i);g.current.rotation.z=.024*Math.cos(wind.time.value+i)})
 return <Frame {...at} rad={water}>
   {marineReview&&<instancedMesh ref={lines} args={[null,null,12]} frustumCulled={false}>
     <cylinderGeometry args={[.007,.007,1,6]}/><meshToonMaterial color="#e7bf80"/>
   </instancedMesh>}
   <group ref={g}><primitive object={hull}/></group></Frame>
}
export default function HarbourDraft(){
 const assets=useMemo(()=>[
   ...harbourStyles.map((style,i)=>buildHouse(marineReview&&i===2?{...style,id:'harbour-store-marine',extras:style.extras.filter(o=>o.part!=='sign')}:style,{scale:i===2?1.01:1.04})),
   marketAsset('market-harbour-supplies',.72),marketAsset('market-day-catch',.83),beaconDraft()
 ],[])
 useFrame(()=>{underAwning.value=MathUtils.smoothstep(T.night+.8*T.dusk,.2,.93)})
 const fittings=useMemo(()=>marineReview?[compose(hangingSign),compose(pennants)]:null,[])
 const decks=useMemo(coastalWood,[])
 return <>
 {[...cottages,...stalls,beacon].map((p,i)=><Frame key={i} {...p} rad={i===3||i===4?R+east.level:undefined}><primitive object={assets[i]} scale={i===5?.91:assets[i].scale}/></Frame>)}
 <primitive object={decks}/>
 <Headland/>
 {fittings&&<>
   {markers.map((at,i)=><Marker key={i} at={at} index={i}/>)}
   <Frame {...cottages[2]}><primitive object={fittings[0]} position={[.348,.35,.449]} scale={.79}/></Frame>
   <Frame {...stalls[0]} rad={R+east.level}><primitive object={fittings[1]} scale={.72}/></Frame>
 </>}
 {boats.map((at,i)=><Moored key={i} at={at} i={i}/>)}
 </>
}
