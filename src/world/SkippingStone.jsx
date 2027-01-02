import React,{useEffect,useRef,useMemo} from 'react'
import {useFrame} from '@react-three/fiber'
import {wind} from '../world.js'
import {T,VIEW} from '../common.jsx'
import {G} from '../game/store.js'
import {NPCS,TALK} from '../talk/state.js'
import {Frame} from '../zones.jsx'
import {lake,waterRadius} from './lakeRide.js'
import {bankSeat,guestBank,pebble,skipPoint,impacts,skipStone,skipContacts} from './lakeBank.js'
import {shelter} from './wildlifeWeather.js'

function Throw({guest}){
  const group=useRef()
  const seat=guest?guestBank:bankSeat
  const contacts=useMemo(()=>skipContacts(seat),[seat])
  useFrame(()=>{
    const g=group.current,a=wind.time.value-pebble.start
    g.visible=guest===pebble.guest&&a>=.31&&a<2.32
    if(!g.visible)return
    contacts(a,VIEW.mode==='follow'&&!G.ui.fish?window.__tpAudio?.fx:null)
    const stone=g.children[0]
    stone.visible=a<impacts[2]
    skipPoint(stone.position,a)
    stone.position.y+=.012-(stone.position.x**2+stone.position.z**2)/(2*waterRadius)
    stone.rotation.y=a*24
    for(let i=0;i<3;i++){
      const ring=g.children[i+1],u=a-impacts[i]
      ring.visible=u>=0&&u<1
      if(!ring.visible)continue
      skipPoint(ring.position,impacts[i])
      ring.position.y=.012-(ring.position.x**2+ring.position.z**2)/(2*waterRadius)
      ring.scale.setScalar(.022+u*(.235-.025*i))
      ring.material.opacity=.88*(1-u)
    }
  })
  return <Frame n={seat.n} fwd={lake} rad={waterRadius}>
    <group ref={group} visible={false}>
      <mesh scale={[.023,.011,.017]}><icosahedronGeometry args={[1,0]}/><meshStandardMaterial color="#837769"/></mesh>
      {impacts.map(t=><mesh key={t} rotation-x={-Math.PI/2}>
        <ringGeometry args={[.91,1,24]}/><meshBasicMaterial transparent depthWrite={false} color="#fffbe6"/>
      </mesh>)}
    </group>
  </Frame>
}

export default function SkippingStone(){
  const action=useRef(),visit=useRef(null)
  useEffect(()=>{
    const button=action.current=document.createElement('button')
    button.hidden=true
    button.textContent='Skip a stone'
    button.style.cssText='position:fixed;bottom:calc(155px + env(safe-area-inset-bottom));left:50%;transform:translateX(-50%);min-height:48px;background:#fffaf0;color:#4a3a35;border:0;border-radius:26px;box-shadow:0 4px 10px #4a3a3533;padding:0 22px;font:600 16px Fredoka,system-ui,sans-serif;z-index:45;touch-action:manipulation'
    button.onpointerdown=e=>e.stopPropagation()
    button.onclick=()=>{if(!button.hidden&&window.__player?.marketSeat?.n===bankSeat.n)skipStone(wind.time.value)}
    document.body.appendChild(button)
    return ()=>{button.remove();pebble.start=-Infinity}
  },[])
  useFrame(()=>{
    if(!action.current)return
    if(!window.__player?.marketSeat&&!window.__player?.lakeLawn&&!visit.current){action.current.hidden=true;return}
    const time=wind.time.value,seated=window.__player?.marketSeat?.n===bankSeat.n
    const guest=NPCS.find(n=>n.st.lakeActivity==='bankRest')
    if(!guest)visit.current=null
    else if(!visit.current)visit.current={start:time,done:false}
    const dry=!shelter(T)
    const v=visit.current
    // Sota tries one of his own. Ren stays to watch. Never cut off a player throw.
    if(v&&!v.done&&guest.key==='cap boy'&&dry&&time-v.start>4&&time-v.start<18){
      v.done=skipStone(time,true)
    }
    const button=action.current
    if(button.disabled!==pebble.busy){
      button.disabled=pebble.busy
      button.textContent=pebble.busy?"Ducks crossing…":"Skip a stone"
    }
    button.hidden=!seated||!dry||!!G.ui.hush||!!TALK.open||time-pebble.start<2.5||VIEW.mode!=='follow'||!!G.ui.panel||!!G.ui.lock||!!G.ui.fish||!!G.ui.cook
  })
  return <><Throw guest={false}/><Throw guest/></>
}
