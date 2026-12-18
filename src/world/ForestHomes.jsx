import { useMemo } from "react"
import { LOD } from "three"
import { makeProp } from "../props/kit.js"
import './apothecary.js'
import { Prop } from '../props/Prop.jsx'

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
  return <><Prop id="woodlandApothecary" /><HerbGarden /></>
}
