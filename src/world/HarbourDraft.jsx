import Headland from './Headland.jsx'
import React,{useMemo,useRef} from 'react'
import {useFrame} from '@react-three/fiber'
import {R,wind,SEA_W} from '../world.js'
import {Frame} from '../zones.jsx'
import {coastalWood} from './coastalWood.js'
import {skiff} from './lakeProps.js'
import {WATER_DROP} from './shoreSetting.js'
import {beaconDraft} from './beaconDraft.js'
import {cottages,stalls,beacon,east,boats} from './harbourPlan.js'
import {buildHouse} from '../props/houses/buildHouse.js'
import {harbourStyles} from '../props/houses/harbour.js'
import {makeProp} from '../props/kit.js'
import '../props/items/market.js'
function marketAsset(id,scale){
 const g=makeProp(id,{lit:true})
 g.scale.setScalar(scale)
 return g
}
function Moored({at,i}){
 const hull=useMemo(skiff,[]),g=useRef()
 useFrame(()=>{g.current.position.y=.009*Math.sin(wind.time.value*1.6+i);g.current.rotation.z=.024*Math.cos(wind.time.value+i)})
 return <Frame {...at} rad={R+SEA_W-WATER_DROP}><group ref={g}><primitive object={hull}/></group></Frame>
}
export default function HarbourDraft(){
 const assets=useMemo(()=>[
   ...harbourStyles.map((style,i)=>buildHouse(style,{scale:i===2?1.01:1.04})),
   marketAsset('market-harbour-supplies',.72),marketAsset('market-day-catch',.83),beaconDraft()
 ],[])
 const decks=useMemo(coastalWood,[])
 return <>
 {[...cottages,...stalls,beacon].map((p,i)=><Frame key={i} {...p} rad={i===3||i===4?R+east.level:undefined}><primitive object={assets[i]} scale={i===5?.91:assets[i].scale}/></Frame>)}
 <primitive object={decks}/>
 <Headland/>
 {boats.map((at,i)=><Moored key={i} at={at} i={i}/>)}
 </>
}
