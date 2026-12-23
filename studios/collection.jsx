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
const stretch=1.42
T.sun.set(.52,.76,.68).normalize()
const $ = selector => document.querySelector(selector)
const select = $('select'), slider = $('input'), play = $('#play'), status = $('output')
for (const id of references) select.add(new Option(catalogue[id].name,id))
let playing = true, elapsed = -lead, angle = -1.18, speed = 1
function pause() { playing=false; play.textContent='Play' }
play.onclick = () => { if (playing) pause(); else { playing=true; play.textContent='Pause' } }
$('#turn').onclick = () => { angle+=Math.PI/4 }
slider.oninput = pause
$('#speed').onchange=e=>{speed=Number(e.target.value)}
// Local grip heights for existing props. These are fixtures, not world placement data.
const heights = {mushroom:.055,flower:.05,wood:.03,berries:.088,shell:.016,rice:.075,honey:.035,crystal:.055}
const stands = {mushroom:.058,flower:.087,wood:.088,berries:.157,shell:.16,rice:.17,honey:.215,crystal:.115}
function actor(plan, modern) {
  const plant=stance(), focus=pickupFocus(), solve=makeGrip(), source=new Vector3(), bag=new Vector3(), carry=new Vector3(), held=new Vector3()
  const height=modern?({wood:.055,rice:.103}[plan.item]??heights[plan.item]):heights[plan.item], both=plan.hand==='both'
  const st={seed:0,phase:0,t:0,move:0,wave:0,look:0,force:true,act:'pick',ownAct:true,actItem:plan.item,actDur:plan.duration}
  const [, ,y,z,offset,lift]=fits[plan.item]
  const sight=new Vector3(),lookSource=new Vector3(),lookHeld=new Vector3()
  const state={offset:modern?offset:0,lift,st,source,bag,carry,held,height,frame:{},gap:0}
  st.quayPose=(B,_,S)=>{
    if(!st.life?.R?.bag)return
    if(modern)plant(B,S,plan,state.frame.t)
    st.life.R.bag.localToWorld(bag.set(plan.hand==='L'?-.047:.003,.038,.008))
    const lifting=modern&&state.frame.t>=plan.contact
    if(lifting){carry.lerp(source,state.frame.reach);state.frame.reach=1}
    state.gap=solve(B,S,plan,state.frame,lifting?carry:source,bag,(plan.item==='shell'?.022:.044)*(1-.65*state.frame.store),held,lifting?null:carry)
    // Look at the centre of the find, ahead of the fingers on the near edge.
    sight.set(Math.sin(angle),0,Math.cos(angle)).multiplyScalar(state.offset)
    lookSource.copy(source).add(sight)
    lookHeld.copy(held).addScaledVector(sight,1-state.frame.store)
    focus(B.head,st.life,plan,state.frame,state.seconds,lookSource,lookHeld,bag)
  }
  state.origin=new Vector3(both?0:plan.hand==='L'?-.068:.068,height+stands[plan.item],plan.gesture==='bush'?.089:['wood','mushroom','flower'].includes(plan.item)?.148:.116)
  if(modern)state.origin.set(both?0:plan.hand==='L'?-.068:.068,y,z)
  return state
}
function Sample({modern,plan}) {
  const root=useRef(), prop=useRef()

  const berries=modern&&plan.item==='berries'
  const data=useMemo(()=>actor(plan,modern),[plan,modern])
  const jar=useMemo(()=>makeProp('honey-jar'),[])
  const {st,frame,origin,held,height,source}=data
  const stand=modern?origin.y-height:stands[plan.item]
  useFrame(()=>{
    root.current.rotation.y=angle
    root.current.localToWorld(source.copy(origin))
    root.current.localToWorld(data.carry.set(origin.x*1.3,origin.y+.04,Math.max(.144,origin.z+.043)))
    data.seconds=modern||!playing?elapsed:elapsed*stretch
    if(modern)root.current.localToWorld(data.carry.set(origin.x*1.14,data.lift,.084))
    samplePickup(plan,data.seconds,frame)
    if(modern){
      frame.reach=smooth(frame.t/plan.contact)*(1-smooth((frame.t-plan.contact)/(plan.carry-plan.contact)))
      frame.release=smooth((data.seconds-plan.deposit*plan.duration)/(.06*plan.duration+recovery))
    }
    st.actT=frame.t*plan.duration
    st.t=st.actT
    st.actW=modern?smooth(frame.t/plan.contact)*(1-smooth((frame.t-.57)/.43)):Math.min(1,frame.t/.16,(1-frame.t)/.22)
  },-2)
  useFrame(({gl,scene,camera})=>{
    const p=prop.current
    p.position.copy(origin)
    p.position.y-=height
    p.visible=frame.t<plan.deposit
    const scale=modern?1-smooth((frame.store-.17)/.83):1
    p.scale.setScalar(scale)
    if(frame.t+1e-8>=plan.contact && p.visible && st.life?.R?.bag){
      root.current.worldToLocal(p.position.copy(held))
      p.position.y-=height
    }
    p.position.z+=data.offset*scale
    p.position.y+=height*(1-scale)
    if(modern){
      const phase=elapsed<0?'notice':frame.phase
      status.textContent=phase+' · '+st.actT.toFixed(2)+' s'
      status.dataset.gaze=String(st.life?.gy)
      status.dataset.palm=String(held.distanceTo(source))
      status.dataset.bag=String(held.distanceTo(data.bag))
      status.dataset.item=plan.item
      status.dataset.t=String(frame.t)
      status.dataset.error=String(data.gap)
      status.dataset.anchor=String(!!st.life?.R?.bag)
      gl.render(scene,camera)
    }
  },modern?2:1)
  return <group ref={root} position-x={modern?.28:-.28}>
    <ChibiHer st={st}/>
    <mesh position={[origin.x,stand/2,origin.z+data.offset+(berries?.065:0)]}>
      <cylinderGeometry args={[modern?.056:.074,modern?.061:.084,stand,24]}/>
      <meshStandardMaterial color="#c6ad81"/>
    </mesh>
    <mesh rotation-x={-Math.PI/2} position-y={-.001} renderOrder={-2}>
      <circleGeometry args={[.26,48]}/><meshBasicMaterial color="#b1c88a" depthWrite={false}/>
    </mesh>
    {berries&&<group position={[origin.x,stand,origin.z+.079]}><Prop item="berries"/></group>}
    <group ref={prop} dispose={null}>{berries?<group position-y={height}>{[[-.011,0,0],[.01,.003,0],[0,.016,.009]].map((pos,i)=><mesh key={i} position={pos}><sphereGeometry args={[.013,12,8]}/><meshStandardMaterial color="#c94a6a"/></mesh>)}</group>:plan.item==='honey'?<primitive object={jar}/>:<Prop item={plan.item}/>}</group>
  </group>
}
function Studio(){
  const [id,setId]=useState(references[0])
  const previous=useMemo(()=>planPickup(id),[id])
  const plan=useMemo(()=>({...previous,duration:previous.duration*stretch,carry:Math.min(previous.contact+.23,.755),stow:Math.max(.645,previous.contact+.125),deposit:.94}),[previous])
  React.useLayoutEffect(()=>{
    select.onchange=()=>{elapsed=-lead;slider.value=0;setId(select.value)}
    $('#grip').onclick=()=>{pause();slider.value=Math.ceil(plan.contact*1000)}
    $('#lift').onclick=()=>{pause();slider.value=Math.round((plan.carry+plan.stow)*500)}
    const item=catalogue[id]
    $('#details').textContent=item.name+'  ·  '+[...new Set(item.from.map(s=>s.location))].join(', ')+'  ·  '+plan.gesture+'  ·  '+plan.duration.toFixed(2)+' s  ·  '+(item.uses.map(id=>id.replaceAll('_',' ')).join(', ')||'No bench recipe')
    return ()=>{ select.onchange=null; $('#grip').onclick=null; $('#lift').onclick=null }
  },[id,plan])
  useFrame(({camera,size},dt)=>{
    camera.lookAt(0,.206,0)
    camera.zoom=Math.min(size.width/1.12,size.height/.68)
    camera.updateProjectionMatrix()
    if(playing){
      elapsed+=speed*Math.min(.06,dt)
      if(elapsed>plan.duration+recovery+.14) elapsed=-lead
      slider.value=Math.round(1000*Math.min(1,Math.max(0,elapsed/plan.duration)))
    }else elapsed=plan.duration*Number(slider.value)/1000
  },-3)
  return <><Sample plan={previous} modern={false}/><Sample plan={plan} modern/></>
}
createRoot($('#scene')).render(<Canvas orthographic dpr={[1,2]} gl={{antialias:true,toneMapping:0}} camera={{position:[0,.92,3],near:.01,far:10}}>
  <ambientLight intensity={1.6}/><directionalLight position={[2,4,5]} intensity={2}/><Studio/>
</Canvas>)
