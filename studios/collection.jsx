import React, {useMemo,useRef,useState} from 'react'
import {createRoot} from 'react-dom/client'
import {Canvas,useFrame} from '@react-three/fiber'
import {Vector3} from 'three'
import {ChibiHer} from '../src/characters/player/ChibiHer.jsx'
import {Prop} from '../src/game/World.jsx'
import {T} from '../src/common.jsx'
import {makeProp} from '../src/props/kit.js'
import '../src/props/items/beefarm.js'
import {references,catalogue} from '../src/collections/catalogue.js'
import {planPickup,samplePickup} from '../src/collections/contact.js'
import {makeGrip} from '../src/collections/grip.js'

import {pickupFocus,lead,recovery} from '../src/collections/gaze.js'
import {stance,fits,smooth} from '../src/collections/stance.js'
import {makeFind,studies} from '../src/collections/finds.js'
import {fields,fieldAsset} from '../src/collections/fieldSet.js'
const oldIds=new Set('acorn pinecone herbs moss glowmoss fluff reed clay driftwood bamboo tea stone water coin shard firefly sakura bamboo_shoot cicada_shell sunflower maple_leaf chestnut persimmon yuzu snowdrop'.split(' '))
for(const [id,e] of Object.entries(fields))studies[id]=[e.phase,e.zone,e.name,e.note]
const alternate=id=>!!fields[id]&&!oldIds.has(id)
const stretch=1.42
T.sun.set(.52,.76,.68).normalize()
const $ = selector => document.querySelector(selector)
const select = $('select'), slider = $('input'), play = $('#play'), status = $('output')
const ids=[...Object.keys(fields),...references]
const filter=$('#phase')
function populate(){
 select.replaceChildren()
 for(const id of ids)if(!filter.value||filter.value==='approved'&&references.includes(id)||filter.value==='new'&&!!fields[id]||studies[id][0]===filter.value){
  select.add(new Option(studies[id][2]+(references.includes(id)?'  ✓':''),id))
 }
}
populate()
filter.onchange=()=>{populate();$('#count').textContent='1 / '+select.length;select.onchange()}
function step(d){select.selectedIndex=(select.selectedIndex+d+select.length)%select.length;select.onchange()}
$('#back').onclick=()=>step(-1)
$('#next').onclick=()=>step(1)
window.addEventListener('keydown',e=>{
 if(e.target.matches('select,input'))return
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();step(e.key==='ArrowRight'?1:-1)}
})
let playing = true, elapsed = -lead, angle = -.69, speed = 1
let mode='detail',spin=-.42
function view(next){
  mode=next
  for(const el of document.querySelectorAll('[data-view]'))el.setAttribute('aria-pressed',String(el.dataset.view===next))
  $('#play').textContent=playing?'Pause':'Play'
  if(next==='pickup'&&playing)elapsed=-lead
}
for(const el of document.querySelectorAll('[data-view]'))el.onclick=()=>view(el.dataset.view)
function pause() { playing=false; play.textContent='Play' }
play.onclick = () => { if (playing) pause(); else { playing=true; play.textContent='Pause' } }
$('#turn').onclick = () => { angle+=Math.PI/4;spin+=Math.PI/4 }
slider.oninput = ()=>{if(mode!=='pickup')view('pickup');pause()}
$('#speed').onchange=e=>{speed=Number(e.target.value)}
// Local grip heights for existing props. These are fixtures, not world placement data.
const heights = {mushroom:.055,flower:.05,wood:.03,berries:.088,shell:.016,rice:.075,honey:.035,crystal:.055}
function actor(plan) {
  const plant=stance(), focus=pickupFocus(), solve=makeGrip(), source=new Vector3(), bag=new Vector3(), carry=new Vector3(), held=new Vector3()
  const height=({wood:.055,rice:.103}[plan.item]??heights[plan.item]), both=plan.hand==='both'
  const st={seed:0,phase:0,t:0,move:0,wave:0,look:0,force:true,act:'pick',ownAct:true,actItem:plan.item,actDur:plan.duration}
  const [, ,y,z,offset,lift]=fits[plan.item]
  const sight=new Vector3(),lookSource=new Vector3(),lookHeld=new Vector3()
  const state={offset,lift,st,source,bag,carry,held,height,frame:{},gap:0}
  st.quayPose=(B,_,S)=>{
    if(!st.life?.R?.bag)return
    plant(B,S,plan,state.frame.t)
    st.life.R.bag.localToWorld(bag.set(plan.hand==='L'?-.047:.003,.038,.008))
    const lifting=state.frame.t>=plan.contact
    if(lifting){carry.lerp(source,state.frame.reach);state.frame.reach=1}
    state.gap=solve(B,S,plan,state.frame,lifting?carry:source,bag,(plan.item==='shell'?.022:.044)*(1-.65*state.frame.store),held,lifting?null:carry)
    // Look at the centre of the find, ahead of the fingers on the near edge.
    sight.set(Math.sin(state.angle),0,Math.cos(state.angle)).multiplyScalar(state.offset)
    lookSource.copy(source).add(sight)
    lookHeld.copy(held).addScaledVector(sight,1-state.frame.store)
    focus(B.head,st.life,plan,state.frame,state.seconds,lookSource,lookHeld,bag)
  }
  state.origin=new Vector3(both?0:plan.hand==='L'?-.068:.068,y,z)
  return state
}
function Sample({updated,plan,id,assets}) {
  const display=useRef(),plinth=useRef()
  const extra=fields[id], alt=alternate(id), useFind=updated||alt
  const [find,site,show,patch]=useMemo(()=>useFind?[assets[0].clone(),assets[1].clone(),assets[0].clone(),assets[1].clone()]:[],[assets,useFind])
  const oldJar=useMemo(()=>makeProp('honey-jar'),[])
  const root=useRef(), prop=useRef()

  const berries=id==='berries'
  const data=useMemo(()=>actor(plan),[plan])
  const jar=useMemo(()=>makeProp('honey-jar'),[])
  const {st,frame,origin,held,source}=data
  const height=extra?assets[0].userData.h*.49:data.height
  const offset=extra?Math.max(.012,Math.min(.042,assets[0].userData.w*.33)):data.offset
  data.offset=offset
  const stand=origin.y-height
  useFrame(()=>{
    const close=mode!=='pickup', habitat=mode==='site', icon=mode==='icon'
    root.current.visible=!close
    display.current.visible=close
    display.current.rotation.y=spin+(alt&&!updated?1.65:0)
    const width=habitat?.21:extra?(updated||alt?assets[0].userData.w:.15):(berries&&!updated)?.18:studies[id][4]
    display.current.scale.setScalar((icon?.15:.335)/width)
    display.current.position.y=.21-(habitat?.016:extra?(updated||alt?height:.054):({berries:updated?.086:.053,shell:.014,wood:.043,rice:.067,honey:.041}[id]??.05))*display.current.scale.x
    if(useFind){
      patch.visible=habitat
      show.position.z=habitat&&berries?-.058:0
    }else plinth.current.visible=habitat
    root.current.rotation.y=angle+(alt&&!updated?1.65:0)
    data.angle=root.current.rotation.y
    root.current.localToWorld(source.copy(origin))
    data.seconds=elapsed
    root.current.localToWorld(data.carry.set(origin.x*1.14,data.lift,.084))
    samplePickup(plan,data.seconds,frame)
    frame.reach=smooth(frame.t/plan.contact)*(1-smooth((frame.t-plan.contact)/(plan.carry-plan.contact)))
    frame.release=smooth((data.seconds-plan.deposit*plan.duration)/(.06*plan.duration+recovery))
    st.actT=frame.t*plan.duration
    st.t=st.actT
    st.actW=smooth(frame.t/plan.contact)*(1-smooth((frame.t-.57)/.43))
  },-2)
  useFrame(({gl,scene,camera})=>{
    const p=prop.current
    p.position.copy(origin)
    p.position.y-=height
    p.visible=frame.t<plan.deposit
    const scale=1-smooth((frame.store-.17)/.83)
    p.scale.setScalar(scale)
    if(frame.t+1e-8>=plan.contact && p.visible && st.life?.R?.bag){
      root.current.worldToLocal(p.position.copy(held))
      p.position.y-=height
    }
    const free=updated&&id==='honey'?smooth((frame.t-plan.contact)/.15)*(1-frame.store):0
    p.rotation.y=.45*free
    p.position.z-=.019*free
    p.position.z+=data.offset*scale
    p.position.y+=height*(1-scale)
    if(updated){
      const phase=elapsed<0?'notice':frame.phase
      status.textContent=mode==='pickup'?phase+' · '+st.actT.toFixed(2)+' s':studies[id][1]
      status.dataset.gaze=String(st.life?.gy)
      status.dataset.palm=String(held.distanceTo(source))
      status.dataset.bag=String(held.distanceTo(data.bag))
      status.dataset.item=id
      status.dataset.t=String(frame.t)
      status.dataset.error=String(data.gap)
      status.dataset.anchor=String(!!st.life?.R?.bag)
      gl.render(scene,camera)
      status.dataset.draws=gl.info.render.calls
      status.dataset.triangles=gl.info.render.triangles
      status.dataset.geometries=gl.info.memory.geometries
    }
  },updated?2:1)
  return <group position-x={updated?.28:-.28}>
    <group ref={display} dispose={null}>
      {useFind?<primitive object={show}/>:id==='honey'?<primitive object={oldJar}/>:<Prop item={id}/>}
      {useFind?<primitive object={patch}/>:<mesh ref={plinth} position-y={-.045}><cylinderGeometry args={[.073,.083,.09,28]}/><meshStandardMaterial color="#c6ad81"/></mesh>}

    </group>
    <group ref={root}>
    <ChibiHer st={st}/>
    {useFind?<group position={[origin.x,stand,origin.z+data.offset+(berries?.056:id==='honey'?.012:0)]} scale-y={Math.min(1,stand/.092)}><primitive object={site}/>
      {stand>.092&&<mesh position-y={-(stand+.09)/2}><cylinderGeometry args={[.081,.085,stand-.09,20]}/><meshStandardMaterial color={id==='shell'?'#dfb47e':id==='crystal'?'#777e94':id==='honey'?'#b97342':'#839e54'}/></mesh>}
    </group>:<mesh position={[origin.x,stand/2,origin.z+data.offset+(berries?.065:0)]}>
      <cylinderGeometry args={[.056,.061,stand,24]}/>
      <meshStandardMaterial color="#c6ad81"/>
    </mesh>}
    <mesh rotation-x={-Math.PI/2} position-y={-.001} renderOrder={-2}>
      <circleGeometry args={[.26,48]}/><meshBasicMaterial color="#b1c88a" depthWrite={false}/>
    </mesh>
    {!updated&&berries&&<group position={[origin.x,stand,origin.z+.079]}><Prop item="berries"/></group>}
    <group ref={prop} dispose={null}>{useFind?<primitive object={find}/>:berries?<group position-y={height}>{[[-.011,0,0],[.01,.003,0],[0,.016,.009]].map((pos,i)=><mesh key={i} position={pos}><sphereGeometry args={[.013,12,8]}/><meshStandardMaterial color="#c94a6a"/></mesh>)}</group>:plan.item==='honey'?<primitive object={jar}/>:<Prop item={plan.item}/>}</group>
  </group></group>
}
function Studio(){
  const [id,setId]=useState(ids[0])
  const assets=useMemo(()=>fields[id]?[fieldAsset(id),fieldAsset(id,true)]:[makeFind(id),makeFind(id,true)],[id])
  React.useEffect(()=>()=>{if(fields[id])for(const g of assets)for(const m of g.children)m.geometry.dispose()},[assets,id])
  const previous=useMemo(()=>planPickup(fields[id]?.pose||id),[id])
  const plan=useMemo(()=>({...previous,duration:previous.duration*stretch,carry:Math.min(previous.contact+.23,.755),stow:Math.max(.645,previous.contact+.125),deposit:.94}),[previous])
  React.useLayoutEffect(()=>{
    select.onchange=()=>{elapsed=-lead;slider.value=0;setId(select.value)}
    $('#grip').onclick=()=>{view('pickup');pause();slider.value=Math.ceil(plan.contact*1000)}
    $('#lift').onclick=()=>{view('pickup');pause();slider.value=Math.round((plan.carry+plan.stow)*500)}
    const fish=fields[id]?.note==='Catch model only'
    const item=catalogue[id]||(fish?catalogue.fish:null)
    const labels=document.querySelectorAll('section label')
    labels[0].textContent=alternate(id)?'Side view':'Previous model'
    labels[1].textContent=references.includes(id)?'Approved model':'New model'
    $('#count').textContent=(select.selectedIndex+1)+' / '+select.length
    $('#kind').textContent=references.includes(id)?'Approved':fish?'Fish study':item?'Existing item':'Concept'
    document.body.dataset.terrain=fields[id]?.ground||''
    $('#note').hidden=!studies[id][3]
    $('#place').textContent='PHASE '+studies[id][0]+'   /   '+studies[id][1].toUpperCase()
    $('#name').textContent=studies[id][2]
    $('#note').textContent=studies[id][3]
    spin=-.42
    document.body.dataset.find=id
    $('#details').textContent=(fish?'Carrying pose only':('Pickup study · '+plan.duration.toFixed(2)+' s'))+(item?.uses.length?' · Used in '+item.uses.map(x=>x.replaceAll('_',' ')).join(', '):'')
    return ()=>{ select.onchange=null; $('#grip').onclick=null; $('#lift').onclick=null }
  },[id,plan])
  useFrame(({camera,size},dt)=>{
    camera.position.y=mode==='pickup'?.92:mode==='site'?1.66:id==='shell'?4.8:['lotus','blue_lotus','clam','relic_bowl'].includes(id)?2.65:1.26
    camera.lookAt(0,.206,0)
    camera.zoom=Math.min(size.width/1.12,size.height/.68)
    camera.updateProjectionMatrix()
    if(playing){
      if(mode!=='pickup'){spin+=speed*Math.min(.06,dt)*.47;return}
      elapsed+=speed*Math.min(.06,dt)
      if(elapsed>plan.duration+recovery+.14) elapsed=-lead
      slider.value=Math.round(1000*Math.min(1,Math.max(0,elapsed/plan.duration)))
    }else elapsed=plan.duration*Number(slider.value)/1000
  },-3)
  return <><Sample assets={assets} id={id} plan={plan} updated={false}/><Sample assets={assets} id={id} plan={plan} updated/></>
}
createRoot($('#scene')).render(<Canvas orthographic dpr={[1,2]} gl={{antialias:true,toneMapping:0}} camera={{position:[0,.92,3],near:.01,far:10}}>
  <ambientLight intensity={1.6}/><directionalLight position={[2,4,5]} intensity={2}/><Studio/>
</Canvas>)
