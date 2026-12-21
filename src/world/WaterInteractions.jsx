import React,{createContext,useContext,useLayoutEffect,useMemo} from 'react'
import {DoubleSide} from 'three'
import {useFrame} from '@react-three/fiber'
import {wind} from './wind.js'
import {field,surface,track} from './waterTrail.js'
import {T} from '../common.jsx'

const Water=createContext(null)
export const useWater=()=>useContext(Water)
export function useTrail(width,length,life,spread){
  const water=useWater()
  const trail=useMemo(()=>track(width,length,life,spread),[width,length,life,spread])
  useLayoutEffect(()=>{
    water.trails.add(trail)
    return ()=>{water.trails.delete(trail)}
  },[water,trail])
  return trail
}
function Crests({water}){
  const batch=useMemo(()=>surface(water,water.level?3800:4600),[water])
  const ref=React.useRef()
  useFrame(()=>{
    // A hidden region still records events, but needs no geometry upload.
    for(let group=ref.current.parent;group;group=group.parent)if(!group.visible)return
    ref.current.visible=batch.draw(wind.time.value)>0
    ref.current.material.opacity=.96-.39*T.night
  })
  useLayoutEffect(()=>()=>batch.geo.dispose(),[batch])
  return <mesh ref={ref} geometry={batch.geo} frustumCulled={false} renderOrder={2}>
    <meshBasicMaterial vertexColors transparent depthWrite={false} side={DoubleSide} forceSinglePass/>
  </mesh>
}
export default function WaterInteractions({radius,level,children}){
  const water=useMemo(()=>field(radius,level),[radius,level])
  return <Water.Provider value={water}>{children}<Crests water={water}/></Water.Provider>
}
