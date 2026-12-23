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

T.sun.set(.52,.76,.68).normalize()
const $ = selector => document.querySelector(selector)
const select = $('select'), slider = $('input'), play = $('#play'), status = $('output')
for (const id of references) select.add(new Option(catalogue[id].name,id))
let playing = true, elapsed = 0, angle = -.95
function pause() { playing=false; play.textContent='Play' }
play.onclick = () => { if (playing) pause(); else { playing=true; play.textContent='Pause' } }
$('#turn').onclick = () => { angle+=Math.PI/4 }
slider.oninput = pause
// Local grip heights for existing props. These are fixtures, not world placement data.
const heights = {mushroom:.055,flower:.05,wood:.03,berries:.088,shell:.016,rice:.075,honey:.035,crystal:.055}
const stands = {mushroom:.058,flower:.087,wood:.088,berries:.157,shell:.16,rice:.17,honey:.215,crystal:.115}
function actor(plan, modern) {
  const solve=makeGrip(), source=new Vector3(), bag=new Vector3(), carry=new Vector3(), held=new Vector3()
  const height=heights[plan.item], both=plan.hand==='both'
  const st={seed:0,phase:0,t:0,move:0,wave:0,look:0,force:true,act:'pick',ownAct:true,actItem:plan.item,actDur:plan.duration}
  const state={st,source,bag,carry,held,height,frame:{},gap:0}
  st.quayPose=(B,_,S)=>{
    if(!modern || !st.life?.R?.bag)return
    st.life.R.bag.localToWorld(bag.set(plan.hand==='L'?-.047:.003,.038,.008))
    state.gap=solve(B,S,plan,state.frame,source,bag,(plan.item==='shell'?.022:.044)*(1-.65*state.frame.store),held,carry)
  }
  state.origin=new Vector3(both?0:plan.hand==='L'?-.068:.068,height+stands[plan.item],plan.gesture==='bush'?.089:['wood','mushroom','flower'].includes(plan.item)?.148:.116)
  return state
}
function Sample({modern,plan}) {
  const root=useRef(), prop=useRef()
  const data=useMemo(()=>actor(plan,modern),[plan,modern])
  const jar=useMemo(()=>makeProp('honey-jar'),[])
  const {st,frame,origin,held,height,source}=data
  useFrame(()=>{
    root.current.rotation.y=angle
    root.current.localToWorld(source.copy(origin))
    root.current.localToWorld(data.carry.set(origin.x*1.3,origin.y+.04,Math.max(.144,origin.z+.043)))
    samplePickup(plan,elapsed,frame)
    st.actT=frame.t*plan.duration
    st.t=st.actT
    st.actW=Math.min(1,frame.t/.16,(1-frame.t)/.22)
  },-2)
  useFrame(({gl,scene,camera})=>{
    const p=prop.current
    p.position.copy(origin)
    p.position.y-=height
    if(modern){
      const carried=frame.t+1e-8>=plan.contact && frame.t<plan.deposit
      p.visible=frame.t<plan.deposit
      if(carried && st.life?.R?.bag){
        root.current.worldToLocal(p.position.copy(held))
        p.position.y-=height
      }
      status.textContent=frame.phase+' · '+st.actT.toFixed(2)+' s'
      status.dataset.palm=String(held.distanceTo(source))
      status.dataset.bag=String(held.distanceTo(data.bag))
      status.dataset.item=plan.item
      status.dataset.t=String(frame.t)
      status.dataset.error=String(data.gap)
      status.dataset.anchor=String(!!st.life?.R?.bag)
      gl.render(scene,camera)
    }else{
      const k=Math.max(0,Math.min(1,(elapsed-.28)/.7))
      p.visible=elapsed<(plan.item==='honey'?.9:.98)
      if(plan.item==='honey'){ p.rotation.y=0; p.scale.setScalar(1); return }
      p.position.y+=Math.sin(Math.min(1,k/.4)*Math.PI/2)*.16
      p.position.lerp(data.bag.set(0,.22,0),Math.max(0,(k-.35)/.65)**2)
      p.scale.setScalar((1+.35*Math.sin(Math.min(1,k/.35)*Math.PI))*Math.max(.05,1-Math.max(0,(k-.5)/.5)))
      p.rotation.y=k*8
    }
  },modern?2:1)
  return <group ref={root} position-x={modern?.28:-.28}>
    <ChibiHer st={st}/>
    <mesh position={[origin.x,stands[plan.item]/2,origin.z]}>
      <cylinderGeometry args={[.074,.084,stands[plan.item],24]}/>
      <meshStandardMaterial color="#c6ad81"/>
    </mesh>
    <mesh rotation-x={-Math.PI/2} position-y={-.001} renderOrder={-2}>
      <circleGeometry args={[.26,48]}/><meshBasicMaterial color="#b1c88a" depthWrite={false}/>
    </mesh>
    <group ref={prop} dispose={null}>{plan.item==='honey'?<primitive object={jar}/>:<Prop item={plan.item}/>}</group>
  </group>
}
function Studio(){
  const [id,setId]=useState(references[0])
  const plan=useMemo(()=>planPickup(id),[id])
  React.useLayoutEffect(()=>{
    select.onchange=()=>{elapsed=0;slider.value=0;setId(select.value)}
    $('#grip').onclick=()=>{pause();slider.value=Math.ceil(plan.contact*1000)}
    const item=catalogue[id]
    $('#details').textContent=item.name+'  ·  '+[...new Set(item.from.map(s=>s.location))].join(', ')+'  ·  '+plan.gesture+'  ·  '+plan.duration+' s  ·  '+(item.uses.map(id=>id.replaceAll('_',' ')).join(', ')||'No bench recipe')
    return ()=>{ select.onchange=null; $('#grip').onclick=null }
  },[id,plan])
  useFrame(({camera,size},dt)=>{
    camera.lookAt(0,.206,0)
    camera.zoom=Math.min(size.width/1.12,size.height/.68)
    camera.updateProjectionMatrix()
    if(playing){
      elapsed=(elapsed+Math.min(.06,dt))%(plan.duration+.48)
      slider.value=Math.round(1000*Math.min(1,elapsed/plan.duration))
    }else elapsed=plan.duration*Number(slider.value)/1000
  },-3)
  return <><Sample plan={plan} modern={false}/><Sample plan={plan} modern/></>
}
createRoot($('#scene')).render(<Canvas orthographic dpr={[1,2]} gl={{antialias:true,toneMapping:0}} camera={{position:[0,.92,3],near:.01,far:10}}>
  <ambientLight intensity={1.6}/><directionalLight position={[2,4,5]} intensity={2}/><Studio/>
</Canvas>)
