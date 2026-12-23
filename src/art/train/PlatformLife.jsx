import React,{useEffect,useMemo,useRef} from 'react'
import {useFrame} from '@react-three/fiber'
import {Matrix4,Quaternion,Vector3} from 'three'
import Oharu from '../../characters/villagers/ChibiOharu.jsx'
import Hoshino from '../../characters/villagers/ChibiHoshino.jsx'
import {makeGull} from '../../world/gull.js'
import {actors,bodyRadius} from '../../world/blockers.js'
import {T} from '../../common.jsx'
import {R} from '../../world.js'
import {stationLevel} from '../../world/stationFloor.js'
import {halts} from '../../world/railReview.js'
import {travelActive,railPoint,railBehind,railTangent,railHeight,railTour,passenger} from '../../world/railway.js'
import {platformLife} from '../../world/railLife.js'

function frame(lon,offset,along,top){
  const a=railBehind(lon,-along),n=railPoint(a,offset)
  const x=new Vector3().copy(railTangent(a)).projectOnPlane(n).normalize()
  const quaternion=new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x,n,x.clone().cross(n)))
  return {quaternion,position:n.multiplyScalar(R+(top??stationLevel(n))+.003)}
}

// Local cast for the two waterfront stops in the no-save review.
function Watcher({index}){
  const pivot=useRef()
  const scene=useMemo(()=>{
    const {lon}=halts[index],sign=index===2?1:-1
    return {sign,actor:frame(lon,.322,sign*.51),roof:frame(lon,.477,index===2?.162:-.31,railHeight(lon)+.062+.862),
      bird:makeGull(),state:{phase:0,move:0,t:0,act:'wave',actW:0},reaction:{}}
  },[index])
  const {sign,actor,roof,bird,state}=scene
  useEffect(()=>{
    if(!travelActive)return
    actors.place(scene,actor.position.clone().normalize(),bodyRadius.villager)
    return ()=>actors.remove(scene)
  },[scene,actor])
  useFrame(()=>{
    const j=passenger.current
    if(!j)return
    const t=j.time, a=platformLife(railTour,t,index,T.night,scene.reaction)
    state.t=t
    state.actW=a.wave
    if(pivot.current)pivot.current.rotation.y=sign*(1.6-.78*a.turn)
    state.look=-sign*(a.turn*.39+a.nod*.21)
    state.railNod=a.nod
    bird.pose(t,a.spread,a.flap,a.sleep,0,a.duck)
    bird.root.rotation.y=sign*1.9+(a.returning?Math.PI*a.spread:0)+a.wake*.77
    bird.root.position.set(sign*2.7*a.flight,1.64*a.flight+.26*Math.sin(Math.PI*a.flight),-1.75*a.flight)
    bird.root.visible=a.flight<1
  },-1)
  return <group>
    {travelActive && <group {...actor}><group ref={pivot}>
      {index===2?<Oharu basket={false} st={state} scale={.82}/>:<Hoshino st={state} scale={.8}/>}
    </group></group>}
    <group {...roof}><primitive object={bird.root}/></group>
  </group>
}
export default function PlatformLife(){
  return <><Watcher index={1}/><Watcher index={2}/></>
}
