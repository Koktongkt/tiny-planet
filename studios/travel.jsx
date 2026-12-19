import {merchants} from '../src/npc/harbourLife.js'
import {previewMotion} from './secondary.js'
import TravelTerrain,{pathHeight} from './TravelTerrain.jsx'
import {Vector3} from 'three'
import {terrainSupport} from '../src/physics/support.js'
import HandoffPair from './HandoffPair.jsx'
import { WorkStation } from './WorkStation.jsx'
import React, { useMemo, useRef, useLayoutEffect } from 'react'
import { Canvas,useFrame,useThree } from '@react-three/fiber'
import { createRoot } from 'react-dom/client'
import { T } from '../src/common.jsx'
import { batches } from '../src/art/chibi/batches.js'
import { CAST_SCALE } from '../src/art/chibi/castScale.js'
import Pilot from '../src/characters/rig/Pilot.jsx'
import BatchMember from '../src/characters/rig/BatchMember.jsx'
import {models,scales} from './castModels.js'
import {cast as profiles} from '../src/characters/villagers/cast.js'
import { travelController } from '../src/animation/travel.js'
import { greetingPose, seatPose, sitWeight } from '../src/animation/actions.js'
import { idleLayer } from '../src/animation/idle.js'
import { workPose, workTime } from '../src/animation/work.js'
import { planeSupport } from '../src/physics/support.js'

T.sun.set(.52,.76,.68).normalize()
const params=new URLSearchParams(location.search)
const secondary=params.has('secondary')
const terrain=params.has('terrain')
const paired=params.has('handoff')
const clock={get time(){return time},get strength(){return strength}}
const work=!paired && params.has('work')
const actions=!work && params.has('actions')
const idle=!work && !actions && params.has('idle')
const manual=params.has('manual')
const ui=id=>document.getElementById(id)
const farm=params.has('farm')
const groups=[
  ['Ren','Momo','Shizuka'],['Tetsuo','Sachi','Ume'],['Mina','Sota','Jiro'],
  ['Aiko','Kenta','Natsu'],['Yui','Hana','Oharu'],['Gonta','Genji','Suzu'],
  ['Kiko','Daikichi','Tanabe'],['Hoshino','Fuku','Ishi'],['Mio','Nagi','Oharu'],
]
const groupIndex=Number(params.get('group')??(farm?1:0))
const cast=secondary?(groups[groupIndex]||groups[0]):terrain?(farm?['Tetsuo','Sachi','Shizuka']:['Ren','Momo','Ume']):paired?['Sachi & Yui','Tetsuo & Yui']:work?['Tetsuo','Sachi','Shizuka']:actions?(farm?['Ren','Momo','Tetsuo']:['Shizuka','Sachi','Ume']):farm?['Tetsuo','Sachi','Ume']:['Ren','Momo','Shizuka']
const flat=planeSupport(), hill=planeSupport(.15)
let time=0
let playing=!matchMedia('(prefers-reduced-motion: reduce)').matches
let strength=1
if(manual){
  document.body.innerHTML='<main style="height:100vh"></main>'
}else{
  ui('secondary').textContent=secondary?'Show walks':'Phase 8'
  ui('secondary').onclick=()=>{location.search=secondary?'?cast':'?secondary'}
  ui('terrain').textContent=terrain?'Show walks':'Phase 7B'
  ui('terrain').onclick=()=>{location.search=terrain?'?cast':'?terrain'}
  if(terrain){
    ui('first').textContent='Ren, Momo & Ume'
    ui('second').textContent='Tetsuo, Sachi & Shizuka'
  }
  ui('handoff').textContent=paired?'Show walks':'Phase 7'
  ui('handoff').onclick=()=>{location.search=paired?'?cast':'?handoff'}
  ui('work').textContent=work?'Show walks':'Phase 6'
  ui('work').onclick=()=>{location.search=work?'?cast':'?work'}
  if(work||paired||secondary){
    const accent=ui('accent')
    accent.hidden=false
    if(secondary)accent.textContent='Profile 100%'
    accent.onclick=()=>{
      strength=strength===.5?1:strength-.25
      accent.textContent=(secondary?'Profile ':'Accent ')+strength*100+'%'
    }
    if(!secondary)ui('first').textContent=paired?'Front':'Three-quarter'
    if(!secondary)ui('second').textContent=paired?'Angle':'Side'
  }
  ui('actions').textContent=actions?'Show walks':'Phase 5'
  ui('actions').onclick=()=>{location.search=actions?'?cast':'?actions'}
  if(actions){
    if(farm){
      document.querySelector('section b').textContent='Front'
      document.querySelector('section b:last-child').textContent='Side'
    }
    ui('first').textContent='Greetings'
    ui('second').textContent='Seating'
  }
  for(const name of cast)ui('names').appendChild(document.createElement('span')).textContent=name
  for(const [id,value] of [['first',false],['second',true]]){
    ui(id).setAttribute('aria-pressed',String(value===farm))
    ui(id).onclick=()=>{location.search=(value?'?farm':'?cast')+(secondary?'&secondary':terrain?'&terrain':paired?'&handoff':work?'&work':actions?'&actions':idle?'&idle':'')}
  }
  if(secondary){
    const picker=ui('roster')
    picker.hidden=false
    groups.forEach((names,i)=>picker.add(new Option(names.join(' · '),String(i))))
    picker.value=String(groupIndex)
    picker.onchange=()=>{location.search='?secondary&group='+picker.value}
    ui('first').hidden=ui('second').hidden=true
  }
  ui('mode').textContent=idle?'Show walks':'Show idles'
  ui('mode').onclick=()=>{location.search=(farm?'?farm':'?cast')+(idle?'':'&idle')}
  ui('level').hidden=ui('hill').hidden=idle||actions||work||paired||terrain||secondary
  const speed=ui('speed')
  speed.onclick=()=>{
    speed.value=String(Number(speed.value)===.25?1:Number(speed.value)/2)
    speed.textContent=speed.value+'x speed'
  }
  const play=ui('play')
  function toggle(on){playing=on;play.textContent=on?'Pause':'Play'}
  toggle(playing)
  play.onclick=()=>toggle(!playing)
  ui('seek').oninput=e=>{toggle(false);time=Number(e.target.value)}
  ui('level').onclick=()=>{time=0;toggle(true)}
  ui('hill').onclick=()=>{time=3;toggle(true)}
}
function Walker({name,x,refined}){
  const group=useRef(), floor=useRef(), bench=useRef()
  const ground=useMemo(()=>terrainSupport(pathHeight,new Vector3(1,1,1),.04),[])
  useLayoutEffect(()=>{
    if(!terrain)return
    const root=group.current.getObjectByName('root')
    root.parent.getWorldScale(ground.scale)
    ground.stance=Math.abs(group.current.getObjectByName('thL').userData.rest.x)
  },[ground])
  const preview=useMemo(()=>secondary?previewMotion(name,refined):null,[name,refined])
  const Model=models[name]
  const merchant=merchants.find(m=>m.rig===name)
  const member=merchant?[merchant.key,name,merchant.height,'']:batches.flat().find(row=>row[1]===name)
  const st=useMemo(()=>({force:true,seed:0,t:0,move:0,phase:0,actW:0,wave:0,look:0,
    workPose:work&&refined?workPose:null,lessMotion:matchMedia('(prefers-reduced-motion: reduce)').matches,
    idleLayer:idle&&refined?idleLayer(name,matchMedia('(prefers-reduced-motion: reduce)').matches):null,
    secondary:refined?preview:null,actionPose:refined?preview?.body:null,
    travelLayer:refined&&!secondary?travelController(name,flat,matchMedia('(prefers-reduced-motion: reduce)').matches):null}),[name,refined,preview])
  useLayoutEffect(()=>{
    if(!actions)return
    const root=group.current.getObjectByName('root')
    const knee=group.current.getObjectByName('shLn')
    const hip=group.current.getObjectByName('thL')
    const scale=root.getWorldScale(root.scale.clone())
    if(farm){
      const height=(knee.userData.rest.y-.003-(name==='Momo'?.031:.026))*scale.y
      bench.current.scale.y=height
      const reach=(hip.userData.rest.y-knee.userData.rest.y-.003)*scale.z
      bench.current.scale.z=Math.min(1,reach/.12)
      bench.current.position.z=-reach-.024
    }
    if(refined||farm)st.actionPose=(B,S)=>farm?seatPose(B,S,sitWeight(name,st.t),st.t,name):greetingPose(B,name,st.t)
  },[name,refined,st])
  useFrame(()=>{
    const t=time
    if(secondary)return preview.sample(st,group.current,t,strength*profiles[name].strength)
    if(terrain){
      st.t=t
      group.current.rotation.y=1.29
      group.current.position.y=(refined?-.78:.10)+pathHeight(t*(st.pilot?.speed||0),0)
      const d=t*(st.pilot?.speed||0)
      ground.distance=d
      if(st.travelLayer)st.travelLayer.ground=ground
      st.pilot?.sample(st,d,1)
      return
    }
    if(work){
      st.t=t
      st.basket=false
      group.current.rotation.y=farm?1.45:(name==='Tetsuo'?-.86:.86)
      st.pilot?.sample(st,0,0)
      st.act=name==='Tetsuo'?'hoe':name==='Sachi'?'plant':'teaPour'
      const end=name==='Tetsuo'?5.2:name==='Sachi'?5.6:4.4
      st.workTime=Math.min(t,end)
      st.workStrength=refined?strength:0
      st.farmTime=st.teaTime=workTime(st.act,st.workTime,st.workStrength)
      st.actW=Math.max(0,Math.min(1,t/.36,(end-t)/.42))
      return
    }
    if(actions){
      st.t=t
      st.basket=false
      group.current.rotation.y=farm?(refined?1.3:.16):.16
      st.pilot?.sample(st,0,0)
      if(farm){
        st.act='sit'
        st.actW=sitWeight(name,t)
      }else if(!refined){
        st.act=name==='Shizuka'?'teaWelcome':name==='Sachi'?'farmWave':'wave'
        st.teaTime=st.farmTime=Math.max(0,t-.4)
        st.actW=Math.max(0,Math.min(1,(t-.4)/.35,(3.2-t)/.35))
      }
      return
    }
    if(idle){
      group.current.rotation.y=.16
      st.t=st.idleTime=t
      if(st.pilot)st.pilot.sample(st,0,0)
      return
    }
    const u=t%3, slope=t>=3
    const yaw=slope?Math.PI/2:.35+1.05*(.5-.5*Math.cos(Math.PI*u/2))
    group.current.rotation.y=yaw
    floor.current.rotation.x=slope?-Math.atan(.15):0
    st.t=t
    if(st.travelLayer) st.travelLayer.ground=slope?hill:flat
    st.turn=slope?0:Math.sin(Math.PI*u/2)
    const m=Math.max(0,Math.min(1,u/.35,(2.6-u)/.4))
    st.brake=u>2.2&&u<2.6?Math.sin(Math.PI*(u-2.2)/.4):0
    const d=u<.35?u*u/.7:u<2.2?u-.175:2.225-Math.max(0,2.6-u)**2/.8
    if(st.pilot)st.pilot.sample(st,d*st.pilot.speed,m)
  },-2)
  return <group name={`review-${name}`} position={[x,refined?-.78:.10,0]} ref={group}>
    {terrain?<TravelTerrain ground={ground} refined={refined}/>:<group ref={floor}><mesh position={[0,-.014,0]}><boxGeometry args={[.43,.025,.56]}/><meshBasicMaterial color={refined?'#98bcab':'#dbc9ad'}/></mesh></group>}
    {work&&<WorkStation name={name} st={st}/>}
    {actions&&farm&&<group ref={bench}>
      <mesh position={[0,.9,0]}><boxGeometry args={[.31,.2,.135]}/><meshBasicMaterial color="#b98255"/></mesh>
      {[-.117,.117].map(x=><mesh key={x} position={[x,.4,0]}><boxGeometry args={[.034,.8,.06]}/><meshBasicMaterial color="#865937"/></mesh>)}
    </group>}
    {Model?<BatchMember member={member} st={st}><Model st={st} scale={scales[name]??CAST_SCALE[name.toLowerCase()]} res={name==='Momo'?44:52}/></BatchMember>:<Pilot name={name} st={st}/>}
  </group>
}
function Scene(){
  useFrame((_,dt)=>{
    if(manual)return
    if(playing)time=(time+Math.min(.1,dt)*Number(ui('speed').value))%6
    ui('seek').value=time
    const label=secondary?(time<2.1?'Walk and turn':time<3.8?'Stop and settle':'Passing breeze'):terrain?'Uneven ground':paired?'Family handoffs':work?'Work and tools':actions?(farm?'Sit and rise':'Greeting and nod'):idle?'Idle gestures':time<3?'Turn and settle':'15% incline'
    if(ui('stage').textContent!==label)ui('stage').textContent=label
  },-3)
  const {camera,advance,gl,scene,size}=useThree()
  useLayoutEffect(()=>{
    camera.zoom=Math.min(size.width/2.4,size.height/1.82)
    camera.updateProjectionMatrix()
    let tick=0
    if(manual)window.umeEyes=()=>{
      const eyes=[]
      scene.traverse(actor=>{
        if(actor.name!=='review-Ume')return
        actor.traverse(o=>{
          const u=o.material?.uniforms
          if(u?.uOpen)eyes.push([u.uOpen.value,u.uArc.value])
        })
      })
      return eyes
    }
    window.travelShot=t=>{
      time=t
      advance(tick+=1/20)
      gl.render(scene,camera)
      return gl.domElement.toDataURL()
    }
  },[camera,advance,gl,scene,size])
  if(paired)return [true,false].map(seed=><React.Fragment key={String(seed)}>
    <HandoffPair seed={seed} side={farm} clock={clock}/>
    <HandoffPair seed={seed} side={farm} clock={clock} refined/>
  </React.Fragment>)
  return cast.map((name,i)=><React.Fragment key={name}><Walker name={name} x={(i-1)*.8}/><Walker name={name} x={(i-1)*.8} refined/></React.Fragment>)
}
createRoot(document.querySelector('main')).render(<Canvas orthographic dpr={1} frameloop={manual?'never':'always'} gl={{antialias:true,alpha:true,toneMapping:0}} camera={{position:[0,0,3],near:.01,far:10}}><Scene/></Canvas>)
