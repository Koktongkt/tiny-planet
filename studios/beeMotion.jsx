import React,{useLayoutEffect,useMemo,useRef} from 'react'
import {createRoot} from 'react-dom/client'
import {Canvas,useFrame,useThree} from '@react-three/fiber'
import {Vector3,Group} from 'three'
import {Mitsuki,Koharu} from '../src/characters/villagers/BeeFamily.jsx'
import {routeSpeed} from '../src/animation/controller.js'
import {labelPair,ease,stepBee} from '../src/animation/beeMotion.js'
import {terrainSupport} from '../src/physics/support.js'
import {MARKET_SEAT_TOP} from '../src/world/marketSeat.js'
import MarketBench from '../src/world/MarketBench.jsx'
import {cast} from '../src/characters/villagers/cast.js'

const $=id=>document.getElementById(id)
const clips={
  walk:['Walk',8,'Compare Mitsuki’s measured stride with Koharu’s quicker steps. The ground markers travel at each walker’s fitted speed.'],
  fast:['Brisk walk & run',6,'Mitsuki picks up her pace. Koharu breaks into a run, bending her elbows and leaning into the stride.'],
  turn:['Turn',7,'Follow the shoulders, gaze and hair through a curved path.'],
  stop:['Brake & restart',7,'Watch the last short steps, weight shift and accessory settling before they set off again.'],
  grade:['Uphill steps',7,'Use the side view to check the planted boot and ankle pitch on a gentle incline.'],
  look:['Personal idles',6,'Mitsuki glances down at hive height. Koharu looks up as if tracking a bee. These glances are cued for review.'],
  wave:['Greeting',4,'A restrained greeting from Mitsuki and a higher, quicker wave from Koharu.'],
  talk:['Conversation',7,'One speaks while the other listens, then they trade roles.'],
  sit:['Bench seating',6,'Inspect the seat contact, folded legs, apron and bag on the farm’s bench.'],
  labelCheck:['Work grip',4,'Each lifts a honey label, checks it and lowers it. The label stays in the moving palm.'],
  passLabel:['Label handoff',4,'Mitsuki passes one honey label to Koharu. Slow down to check both hands at the transfer.'],
  breeze:['Breeze',8,'Watch the brim, braid, apron, pigtails and bee bag respond to a gust and settle.'],
  hop:['Landing',3,'Koharu bends, springs up and absorbs the landing. Mitsuki watches her.']
}
const keys=Object.keys(clips)
keys.forEach((key,i)=>$('clip').add(new Option(String(i+1).padStart(2,'0')+'   '+clips[key][0],key)))
let mode='walk',age=0,angle=0,playing=true,zoom=false,revision=0
function choose(key){
  mode=key;age=0;revision++;playing=true
  $('clip').value=key;$('play').textContent='Pause';$('note').textContent=clips[key][2]
  const pair=['talk','passLabel'].includes(key)
  if(pair)$('who').value='Both'
  if(key==='hop'&&$('who').value==='Mitsuki')$('who').value='Koharu'
  $('who').disabled=pair
  $('badge').textContent=$('who').value==='Both'?(pair?'Koharu  ·  Mitsuki':'Mitsuki  ·  Koharu'):$('who').value
}
$('clip').onchange=()=>choose($('clip').value)
$('who').onchange=()=>choose(mode)
$('prev').onclick=()=>choose(keys[(keys.indexOf(mode)+keys.length-1)%keys.length])
$('next').onclick=()=>choose(keys[(keys.indexOf(mode)+1)%keys.length])
$('reset').onclick=()=>choose(mode)
$('play').onclick=()=>{playing=!playing;$('play').textContent=playing?'Pause':'Play'}
$('view').onchange=()=>{angle=+$('view').value}
$('zoom').onclick=()=>{zoom=!zoom;$('zoom').setAttribute('aria-pressed',String(zoom))}
let drag=null
$('stage').onpointerdown=e=>{drag=e.clientX;$('stage').setPointerCapture(e.pointerId)}
$('stage').onpointermove=e=>{if(drag!==null){angle+=(e.clientX-drag)*.012;drag=e.clientX;$('view').value=''}}
$('stage').onlostpointercapture=()=>{drag=null}
window.addEventListener('keydown',e=>{if(e.code==='Space'&&e.target===document.body){e.preventDefault();$('play').click()}})
choose(mode)
const actor=(name,seed)=>({name,seed,contextual:true,force:true,phase:0,travel:0,move:0,t:0,actW:0,
  obj:new Group(),forward:new Vector3(),lane:new Group(),markers:new Group(),tag:new Group(),seat:new Group()})
const up=new Vector3(0,1,0)
function Label(){
  return <group position-y={.018}>
    <mesh><boxGeometry args={[.048,.039,.006]}/><meshToonMaterial color="#fff1b9"/></mesh>
    <mesh rotation-x={Math.PI/2}><cylinderGeometry args={[.012,.012,.009,6]}/><meshToonMaterial color="#d48a22"/></mesh>
  </group>
}
function Lane({s}){
  return <>
    <primitive object={s.lane}>
      <mesh position-y={-.01}><boxGeometry args={[.28,.018,.31]}/><meshToonMaterial color="#cfda9b"/></mesh>
      <primitive object={s.markers}>{Array.from({length:5},(_,i)=><group key={i}>
        {[-1,1].map(d=><mesh key={d} position-x={d*.12}><boxGeometry args={[.019,.002,.009]}/><meshBasicMaterial color="#fff2ca"/></mesh>)}
      </group>)}</primitive>
    </primitive>
    <primitive object={s.seat}><MarketBench/></primitive>
    <primitive object={s.tag}><Label/></primitive>
  </>
}
function Review(){
  const {advance,camera,size,scene,gl}=useThree()
  const actors=useMemo(()=>[actor('Mitsuki',1),actor('Koharu',3)],[])
  const meet=useMemo(()=>new Group(),[]),tag=useRef()
  const floor=useRef()
  const pair=useMemo(()=>labelPair(meet,...actors),[meet,actors])
  const timer=useRef({elapsed:0,revision:-1})
  useFrame((_,dt)=>{
    const reset=timer.current.revision!==revision
    timer.current.revision=revision
    const t=age,passing=mode==='passLabel',social=mode==='talk',paired=passing||social
    const solo=$('who').value!=='Both',side=Math.sin(angle)
    const grade=mode==='grade'?.14:0
    floor.current.visible=!grade
    const focus=solo&&$('who').value==='Koharu'?.19:.29
    const tall=focus*2
    const span=(zoom?.75:1)*Math.max(tall*1.37,(solo?tall*.93:paired?.78:.98)*size.height/size.width)
    camera.zoom=size.height/span
    camera.position.set(side*3,focus+.49,Math.cos(angle)*3)
    camera.lookAt(0,focus,0);camera.updateProjectionMatrix()
    meet.position.set(-.012,.202,.004)
    for(const [i,s] of actors.entries()){
      if(!s.pilot)continue
      const kid=!!i,d=kid?1:-1,show=!solo||$('who').value===s.name
      const sit=mode==='sit'
      const separate=sit&&Math.abs(side)>.7
      const x=solo?0:paired?-d*(passing?.132:.18):sit&&!separate?d*.143:d*.212*Math.cos(angle)
      const z=solo||paired||(sit&&!separate)?0:-d*.212*side
      if(reset){
        s.travel=s.move=s.phase=s.t=s.fast=0
        s.motionDriver.travel.ground=terrainSupport(z=>grade*z,s.motionDriver.travel.ground.scale,Math.abs(s.motionDriver.travel.ground.stance))
      }
      s.obj.visible=show
      s.t+=dt
      const turn=mode==='turn'?.93*Math.sin(2*Math.PI*t/7):0
      const yaw=paired?d*(passing?.3:.94):mode==='hop'&&!kid?.55:turn
      s.obj.position.set(x,0,z);s.obj.rotation.y=yaw
      s.forward.set(Math.sin(yaw),0,Math.cos(yaw))
      const travel=['walk','fast','turn','stop','grade'].includes(mode)
      const fast=mode==='fast'||(mode==='stop'&&kid)
      const pace=routeSpeed(s,0,fast?kid?'run':'brisk':'walk')
      const speed=travel?pace*(mode==='stop'?1-ease((t-1.6)/.68)+ease((t-4.4)/.78):1):0

      s.lane.visible=show&&travel

      s.seat.visible=show&&sit&&(solo||!kid||separate)
      s.seat.position.set(separate?x:0,0,z-.035)
      s.seat.scale.x=separate?.58:1
      s.seatSurface=mode==='sit'?MARKET_SEAT_TOP:null
      s.act=social?((t<3.5)===kid?'chat':'look'):mode==='hop'&&!kid?'look':travel||mode==='breeze'?null:mode
      s.actT=mode==='hop'?t-.65:t
      s.actW=s.act?mode==='wave'?ease(t/.5)*ease((4-t)/.6):1:0
      s.labelPair=passing?pair:null
      s.familyLink=s.labelPair
      stepBee(s,dt,speed*dt,up,s.forward,{flat:true,social,weather:mode==='breeze'?'breezy':'clear'})
      s.lane.position.set(x,0,z)
      s.markers.children.forEach((mark,j)=>{mark.position.z=.15-(s.travel+j*.06)%.3})
      s.lane.rotation.set(-Math.atan(grade),yaw,0,'YXZ')
      const idle=cast[s.name].idle
      if(mode==='look')s.idleTime=t>.7&&t<.7+idle.span?idle.start+t-.7:0

    }
  },-2)
  useFrame(()=>{
    for(const s of actors){
      s.tag.visible=!!(mode==='labelCheck'&&s.obj.visible&&s.palm)
      if(s.tag.visible){s.tag.position.copy(s.palm);s.tag.rotation.z=.17*Math.sin(s.workTime*2)}
    }
    if(mode==='passLabel')pair.update(tag.current,age)
    else tag.current.visible=false
    gl.render(scene,camera)
    $('loading').hidden=true
  },1)
  useLayoutEffect(()=>{
    let last=performance.now(),frame,previousAngle,previousZoom
    const tick=now=>{
      const clock=timer.current
      const dt=playing?Math.min(.05,Math.max(0,(now-last)/1000))*Number($('speed').value):0
      last=now
      if(playing||previousAngle!==angle||previousZoom!==zoom){
        previousAngle=angle
        previousZoom=zoom
        clock.elapsed+=dt
        age=(age+dt)%clips[mode][1]
        $('bar').style.width=100*age/clips[mode][1]+'%'
        advance(clock.elapsed,true)
      }
      frame=requestAnimationFrame(tick)
    }
    frame=requestAnimationFrame(tick)
    return ()=>cancelAnimationFrame(frame)
  },[advance,size.width,size.height])
  return <>
    <hemisphereLight args={['#fffbeb','#dccdb3',1.05]}/>
    <directionalLight position={[3,4,3]} intensity={2.42} color="#fff2d4"/>
    <mesh position-y={-.016} ref={floor} rotation-x={-Math.PI/2}><planeGeometry args={[12,12]}/><meshBasicMaterial color="#e9e6c6"/></mesh>
    {actors.map((s,i)=><React.Fragment key={s.name}>
      <Lane s={s}/><primitive object={s.obj}>{i?<Koharu st={s} touch/>:<Mitsuki st={s} touch/>}</primitive>
    </React.Fragment>)}
    <primitive object={meet}/><group ref={tag}><Label/></group>
  </>
}
createRoot($('root')).render(<Canvas flat frameloop="never" orthographic camera={{near:.01,far:20}} dpr={[1,2]}><Review/></Canvas>)
