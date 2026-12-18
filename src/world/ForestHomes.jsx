import {useFrame} from '@react-three/fiber'
import {T} from '../common.jsx'
import {GLOW,makeProp} from '../props/kit.js'
import {useMemo,useEffect} from 'react'
import {LOD} from 'three'
import './apothecary.js'

function HerbGarden(){
  const garden=useMemo(()=>{
    const levels=new LOD()
    const close=makeProp('medicinalGarden')
    const middle=makeProp('medicinalGarden',{middle:true})
    levels.addLevel(close,0)
    levels.addLevel(middle,4.2,.1)
    levels.addLevel(makeProp('medicinalGarden',{far:true}),6.5,.1)
    return levels
  },[])
  return <primitive object={garden} />
}

export default function ForestHomes() {
  const house=useMemo(()=>{
    const obj=makeProp('woodlandApothecary'),warm=GLOW.clone()
    obj.traverse(m=>{if(m.material===GLOW)m.material=warm})
    return {obj,warm}
  },[])
  useEffect(()=>()=>house.warm.dispose(),[house])
  useFrame(()=>house.warm.color.setRGB(1,1-.29*T.night,1-.62*T.night))
  return <><primitive object={house.obj} /><HerbGarden /></>
}
