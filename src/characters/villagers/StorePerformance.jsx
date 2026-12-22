import {HOME_S} from '../../home/yard.js'
import React,{useMemo,useRef,useLayoutEffect} from 'react'
import {useFrame} from '@react-three/fiber'
import {Vector3} from 'three'
import {makeStation} from '../../props/items/masaru.js'
import {jobs,beginWork} from '../../animation/storeWork.js'
import {stepKeeper,customerPose} from '../../animation/storeActor.js'
import {STORE_STAFF_Z,STORE_SCALE,storeFloor} from '../../world/storeFit.js'
import {TOUCH} from '../../touch.jsx'
import Masaru from './Masaru.jsx'
import Seller from './HarbourSellers.jsx'
import BatchMember from '../rig/BatchMember.jsx'

const actor=()=>({contextual:true,manualClips:true,phase:0,t:0,move:0,seed:0,actW:0,accent:1})
const member=['nagi','Nagi',.58,'']
const up=new Vector3(0,1,0),forward=new Vector3(0,0,1)

// Opt-in in-world review only. The square owns the stall and the lighting.
export default function StorePerformance({name,scale}){
  const keeper=useRef(),clock=useRef(0)
  const [st,guest,shop]=useMemo(()=>{
    const st=actor(),guest=actor(),shop=makeStation()
    beginWork(st,shop,name)
    guest.actionPose=customerPose(shop)
    return [st,guest,shop]
  },[name])
  useLayoutEffect(()=>()=>shop.dispose(),[shop])
  useFrame((_,dt)=>{
    const t=clock.current
    stepKeeper(st,keeper.current,shop,t,dt)
    if(name==='serve'){
      guest.t=t;guest.act='note';guest.actW=st.actW
      guest.motionDriver.step(guest,dt,up,forward,true,true,false,true,'clear')
    }
    clock.current=t+dt>=jobs[name]?0:t+dt
  },-2)
  const fit=HOME_S*STORE_SCALE, floor=storeFloor(fit)*fit
  return <group position={[0,storeFloor(fit)*scale,STORE_STAFF_Z*scale]} scale={scale/fit}>
    <primitive object={shop.station}/>
    <group ref={keeper}><Masaru st={st} touch={TOUCH}/></group>
    {name==='serve'&&<group position={[-.18,.047*fit-floor,.294]} rotation-y={2.83}>
      <BatchMember member={member} st={guest} touch={TOUCH}><Seller st={guest} touch={TOUCH}/></BatchMember>
    </group>}
  </group>
}
