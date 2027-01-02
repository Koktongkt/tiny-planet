import WaterInteractions,{useTrail,useWater} from './WaterInteractions.jsx'
import {ownHarbourModels} from './harbourResources.js'
import {harbourMoments} from './harbourMoments.js'
import {NPCS} from '../talk/state.js'
import {harbourEvents} from '../npc/harbourEvents.js'
import CounterStock from '../characters/villagers/CounterStock.jsx'
import {shelter} from '../world/wildlifeWeather.js'
import {coastalTint} from './coastLight.js'
import {coastalWind} from './wind.js'
import {harbourCloth} from './harbourCloth.js'
import {sanctuary,tideSanctuary} from './tideSanctuary.js'
import {harbourFlock} from './harbourGulls.js'
import Headland from './Headland.jsx'
import React,{useMemo,useRef} from 'react'
import {useFrame} from '@react-three/fiber'
import {R,wind,SEA_W} from '../world.js'
import {Frame,Cull} from '../zones.jsx'
import {coastalWood} from './coastalWood.js'
import {swell,waveHeight,followWave,vesselHeave,hullSpray,mooringContacts} from './harbourSwell.js'
import {fishingBoat,ties,channelMarker,cabinPanes} from './fishingFleet.js'
import {hangingSign,pennants} from './wharfGoods.js'
import {at,weatherDuck} from '../stories/things/models.js'
import {WATER_DROP} from './shoreSetting.js'
import {seaRide,heading} from './seaRide.js'
import {normal} from './seaHelm.js'
import {G,emit} from '../game/store.js'
import {beaconPower,liveHull,liveBow} from './harbourWater.js'
import {lighthouse} from './lighthouse.js'
import {cottages,stalls,beacon,east,boats,markers,coastPosts} from './harbourPlan.js'
import {buildHouse} from '../props/houses/buildHouse.js'
import {harbourStyles} from '../props/houses/harbour.js'
import {T} from '../common.jsx'
import {MathUtils,Matrix4,Vector3} from 'three'
import {makeProp,MAT,compose,GLOW} from '../props/kit.js'
import '../props/items/market.js'
// A single dusk uniform controls local pools on the two counters. No scene lights.
const underAwning={value:0}
function marketAsset(id,scale,owned){
 const shade=MAT.clone()
 owned.push(shade)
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
 return harbourCloth(g,id==='market-day-catch'?'fish':'gear',[],owned)
}
const water=R+SEA_W-WATER_DROP
const seaLevel=n=>waveHeight(n,swell)
function GullContacts({flock}){
 const wash=useWater()
 const contact=useMemo(()=>flock.birds.map(()=>({wet:null,n:new Vector3()})),[flock])
 useFrame(()=>{
   for(let i=0;i<contact.length;i++){
     const bird=flock.birds[i],a=contact[i]
     if(!flock.root.visible){a.wet=null;continue}
     const wet=bird.state==='water'
     if(a.wet!==null&&a.wet!==wet){
       a.n.copy(bird.root.position).normalize()
       wash.impact(a.n,wind.time.value,wet?.29:.21,.68,1.16,wet?.059:.046)
     }
     a.wet=wet
   }
 })
 return null
}
function Marker({at,index}){
 const wash=useWater()
 const model=useMemo(()=>channelMarker(index?'#288682':'#d6533f'),[index])
 React.useLayoutEffect(()=>ownHarbourModels([model]),[model])
 useFrame(()=>{
   followWave(model,at.n,at.fwd,at.side,1.85)
   model.position.y+=wash.lift(at.n,wind.time.value)
 })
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
 React.useLayoutEffect(()=>ownHarbourModels([cloth],[cloth.children[0].material]),[cloth])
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
 React.useLayoutEffect(()=>ownHarbourModels([panes],[panes.children[0].material]),[panes])
 useFrame(()=>{panes.children[0].material.emissiveIntensity=.87*underAwning.value})
 return <primitive object={panes}/>
}
function Vessel({at,i,ride}){
 const lines=useRef(),base=useRef(),floats=useRef()
 const spray=useMemo(()=>hullSpray(i===1),[i])
 const mooring=useMemo(()=>mooringContacts(i===1),[i])
 const wash=useWater(),trail=useTrail(i?.202:.179,.408,3.1,.72)
 const state=useMemo(()=>({basis:new Matrix4(),side:new Vector3(),amount:0}),[])
 const update=useMemo(()=>ties(at,(i?[3,1]:[0,1]).map(j=>coastPosts[j].n),water,R+east.level+.09,i===1),[at,i])
 const hull=useMemo(()=>fishingBoat(i===1),[i]),g=useRef()
 const tint=useMemo(()=>coastalTint(hull),[hull])
 React.useLayoutEffect(()=>ownHarbourModels([hull],[hull.children[0].material]),[hull])
 // Gonta's boat, for what is painted on her bow (stories/Coast.jsx)
 React.useEffect(()=>{if(i!==1)return;const boat=G.boat=g.current;return ()=>{if(G.boat===boat)G.boat=null}},[i])
 useFrame((_,dt)=>{
   const boat=i?ride.g:ride.p
   const n=normal(boat.x,boat.z,liveHull[i]),f=heading(boat,n,liveBow[i]),x=state.side.crossVectors(n,f)
   base.current.position.copy(n).multiplyScalar(water)
   base.current.quaternion.setFromRotationMatrix(state.basis.makeBasis(x,n,f))
   tint(T)
   followWave(g.current,n,f,x,i?.61:.83)
   g.current.position.y+=vesselHeave(n,swell,i===1)
   g.current.rotation.x-=.055*boat.v
   g.current.rotation.z+=(boat.yaw||0)*boat.v*.135
   lines.current.visible=i?!ride.fishing:boat.dock.id==='market'&&!boat.stern&&['ashore','boarded'].includes(boat.mode)
   if(lines.current.visible)update(lines.current,g.current)
   mooring(n,swell,lines.current.visible,G.ui.fish?null:window.__tpAudio?.fx)
   const t=wind.time.value
   if(Math.abs(boat.v)>.01)trail.reverse=boat.v<0
   trail.forward.copy(f).multiplyScalar(trail.reverse?-1:1)
   wash.move(trail,n,trail.forward,t)
   spray(wash,n,f,x,swell,t)
   if(trail.tip.power>.16&&t>trail.beat){
     trail.beat=t+.19+.035*Math.sin(t*8)
     const stern=trail.temp.copy(n).addScaledVector(trail.forward,-.38/water)
     stern.addScaledVector(x,.069*Math.sin(t*18)/water).normalize()
     const side=trail.foamSide=-(trail.foamSide||1)
     wash.sweep(stern,trail.forward,side,t,.154+.026*Math.sin(t*7),.69*trail.tip.power,1.33,.255)
   }
   if(Math.abs(boat.v)<.02)g.current.position.y+=wash.lift(n,t,trail)
   if(i){
     state.amount=MathUtils.clamp(state.amount+(boat.label==='Fishing'?1:-1)*dt*.55,0,1)
     floats.current.visible=state.amount>.01
     floats.current.scale.setScalar(Math.max(.001,state.amount))
   }
 })
 return <>
  <group ref={base}>
   {i===1&&<group ref={floats}>{Array.from({length:7},(_,j)=><mesh key={j} position={[.12+.14*j,.014,-.41-.077*j]}>
     <sphereGeometry args={[.034,8,6]}/><meshToonMaterial color={j%2?'#fff1c9':'#f18239'}/>
   </mesh>)}</group>}
   <instancedMesh ref={lines} args={[null,null,12]} frustumCulled={false}>
     <cylinderGeometry args={[.007,.007,1,6]}/><meshToonMaterial color="#e7bf80"/>
   </instancedMesh>
   <group ref={g}><primitive object={hull}/>{i===1&&<CabinLight/>}</group></group></>
}
export default function HarbourScene(){
 const ride=useMemo(()=>seaRide(G.s,emit),[])
 React.useEffect(()=>{
   const player=window.__player
   player.harbour=ride
   return ()=>{if(player.harbour===ride){player.harbour=null;player.sailing=false}}
 },[ride])
 useFrame((_,dt)=>{
   const player=window.__player
   if(!player.sailing&&ride.fishing)ride.step(player,Math.min(dt,.1),0,0)
 })
 const moments=useMemo(harbourMoments,[])
 const quiet=useMemo(()=>window.matchMedia("(prefers-reduced-motion: reduce)").matches,[])
 useFrame(({camera})=>moments.step(harbourEvents.event,harbourEvents.age,window.__player?.n,NPCS,quiet,camera.position))
 const flock=useMemo(()=>harbourFlock(harbourEvents),[])
 const ruin=useMemo(tideSanctuary,[])
 useFrame(({camera},dt)=>flock.step(dt,window.__player?.n,T.night+.55*T.dusk,shelter(T)?1:0,camera.position,liveHull))
 const {assets,clothResources}=useMemo(()=>{
   const clothResources=[]
   const assets=[
     ...harbourStyles.map((style,i)=>buildHouse(i===2?{...style,id:'harbour-store-marine',extras:style.extras.filter(o=>o.part!=='sign')}:style,{scale:i===2?1.01:1.04})),
     marketAsset('market-harbour-supplies',.72,clothResources),marketAsset('market-day-catch',.83,clothResources),lighthouse()
   ]
   return {assets,clothResources}
 },[])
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
 // The sign beside the net shed's doors, and Ishi's grandfather's duck on its ridge. The duck is nailed on: it points at the
 // ruins, whatever the wind does (src/stories/hoshino.js). One piece, so it costs nothing extra to draw.
 const sign=useMemo(()=>compose(k=>{
  hangingSign(k)
  k.within(at(-.44,.915,-.02,1.35,-.152),()=>weatherDuck(k))
 }),[])
 const decks=useMemo(()=>coastalWood(underAwning),[])
 // Houses and stalls use cached props. Only the lighthouse (last asset),
 // deck, sign, sanctuary and event meshes are fresh batches.
 React.useLayoutEffect(()=>ownHarbourModels(
   [assets[5],decks,sign,ruin,moments.root],
   [lantern,decks.children[0].material,...clothResources,...moments.particles,...flock.rippleMaterials]
 ),[assets,decks,sign,ruin,moments,lantern,flock,clothResources])
 return <>
 <Cull n={east.n} d={16}>
 {[...cottages,...stalls,beacon].map((p,i)=><Frame key={i} {...p} rad={i===3||i===4?R+east.level:undefined}><primitive object={assets[i]} scale={i===5?.91:assets[i].scale}/>{(i===3||i===4)&&<CounterStock sea={i===4}/>}</Frame>)}
 <primitive object={decks}/>
 <primitive object={flock.root}/>
 <primitive object={moments.root}/>
 <Frame {...sanctuary} rad={water}><primitive object={ruin}/></Frame>
 <Headland/>
 </Cull>
 <WaterInteractions radius={water} level={seaLevel}>
   <GullContacts flock={flock}/>
   {markers.map((at,i)=><Marker key={i} at={at} index={i}/>)}
   <Frame {...cottages[2]}><primitive object={sign} position={[.348,.35,.449]} scale={.79}/></Frame>
   <Frame {...stalls[0]} rad={R+east.level}><Bunting/></Frame>
 {boats.map((at,i)=><Vessel ride={ride} key={i} at={at} i={i}/>)}
 </WaterInteractions>
 </>
}
