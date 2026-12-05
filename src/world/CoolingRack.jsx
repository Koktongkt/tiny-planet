import React,{useMemo,useRef} from 'react'
import {useFrame} from '@react-three/fiber'
import {coolingRackGeo, TABLE_TOP} from './bakeryTables.js'
import {STALL} from '../npc/routines.js'
import {WarmSteam} from './WarmSteam.jsx'
import {NPCS} from '../talk/state.js'

export default function CoolingRack({material}){
  const geometry=useMemo(coolingRackGeo,[]), tray=useRef(), warm=useRef(0), serving=useRef(false)
  useFrame((_,dt)=>{
    const baker=NPCS.find(c=>c.w.cfg.name==='baker')
    const atCounter=baker?.st.act==='sell' && baker.n?.angleTo(STALL)<.017
    if(atCounter && !serving.current) warm.current=4
    serving.current=atCounter
    warm.current=Math.max(0,warm.current-dt)
    const approach=Math.max(0,(warm.current-3.3)/.7)
    tray.current.position.set(0,TABLE_TOP+.034*approach,.052*approach)
  })
  return <group ref={tray} position={[0,TABLE_TOP,0]}><mesh geometry={geometry} material={material}/>
    <group position={[0,.045,0]}><WarmSteam active={()=>warm.current>0}/></group></group>
}
