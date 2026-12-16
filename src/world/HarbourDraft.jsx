import Headland from './Headland.jsx'
import React,{useMemo,useRef} from 'react'
import {useFrame} from '@react-three/fiber'
import {R,wind,SEA_W,height} from '../world.js'
import {Frame} from '../zones.jsx'
import {coastalWood} from './coastalWood.js'
import {skiff} from './lakeProps.js'
import {WATER_DROP} from './shoreSetting.js'
import {beaconDraft} from './beaconDraft.js'
import {cottages,stalls,beacon,east,west,boats} from './harbourPlan.js'
import {buildHouse} from '../props/houses/buildHouse.js'
import {HOUSE_STYLES} from '../props/houses/styles.js'
import {makeProp} from '../props/kit.js'
import '../props/items/market.js'
const variants=[
 ['teal-flowerbox','#48799b','#638fb1','#3b7087','#a74936','#fff1d2',1.04],
 ['terracotta-lantern','#be5745','#d77257','#aa4b3b','#366b68','#ffe6b3',1.04],
 ['mill-cottage','#478781','#609991','#36706f','#a34034','#fff2cd',1.01]]
function home(i){
 const [id,roof,roof2,roof3,door,wall,scale]=variants[i],s=HOUSE_STYLES[id]
 return buildHouse({...s,id:'harbour-review-'+i,body:{...s.body,rise:s.body.rise*[1.09,.9,1.12][i]},colors:{...s.colors,pane:"#ffcf83",roof,roof2,roof3,roofEdge:roof3,door,wall,shutter:door},roof:{...s.roof,rows:[6,4,6][i]},windows:s.windows.map(w=>({...w,warm:true,...(w.shape==='square'?{box:true,shutters:i!==1}:{})})),extras:[...s.extras.filter(o=>!['urn','bushes','chest','woodpile','weathervane'].includes(o.type)),...(i===1?[]:[{type:'lantern',face:'front',u:-.305,y:.31}])]}, {scale})
}
function Moored({at,i}){
 const hull=useMemo(skiff,[]),g=useRef()
 useFrame(()=>{g.current.position.y=.009*Math.sin(wind.time.value*1.6+i);g.current.rotation.z=.024*Math.cos(wind.time.value+i)})
 return <Frame {...at} rad={R+SEA_W-WATER_DROP}><group ref={g}><primitive object={hull}/></group></Frame>
}
export default function HarbourDraft(){
 const assets=useMemo(()=>[...cottages.map((_,i)=>home(i)),...['market-oharu-fish-stall','market-indigo-kiosk'].map((id,i)=>{const g=makeProp(id,{breadBaskets:i===1,lit:true});g.scale.setScalar(i?.83:.72);return g}),beaconDraft()],[])
 const decks=useMemo(coastalWood,[])
 return <>
 {[...cottages,...stalls,beacon].map((p,i)=><Frame key={i} {...p} rad={i===3||i===4?R+east.level:undefined}><primitive object={assets[i]} scale={i===5?.91:assets[i].scale}/></Frame>)}
 <primitive object={decks}/>
 <Headland/>
 {boats.map((at,i)=><Moored key={i} at={at} i={i}/>)}
 </>
}
