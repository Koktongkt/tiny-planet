import {useWater} from './WaterInteractions.jsx'
import { fishJumpWeather } from '../animals/encounters.js'
import {fishWatch} from './lakeBank.js'
import {shelter} from '../world/wildlifeWeather.js'
import {useGroundBody} from './useGroundBody.js'
import {bodyRadius} from './blockers.js'
import BankLife from './BankLife.jsx'
import {newBrood} from './duckRoutine.js'
import LakeDucks from './LakeDucks.jsx'
import React,{useMemo,useRef} from 'react'
import * as THREE from 'three'
import {useFrame} from '@react-three/fiber'
import {around,R,wind} from '../world.js'
import {T} from '../common.jsx'
import {Frame} from '../zones.jsx'
import {G} from '../game/store.js'
import {rot} from '../time/clock.js'
import {periodAt} from '../talk/state.js'
import {makeBirdRig} from '../home/RoofVisitor.jsx'
import {birdMorning} from './lookoutEvents.js'
import {birdTime,fishTime,jumpHeight} from './lakeEvents.js'
import {lake,waterRadius} from './lakeRide.js'
import {compose} from '../props/kit.js'

const perch=around(lake,.315,4.43)
const shoal=fishWatch.at


function BankBird(){
  const ground=useGroundBody(bodyRadius.bird)
  const bird=useMemo(makeBirdRig,[])
  useFrame(()=>{
    const t=wind.time.value,k=birdTime(t,G.s.day)
    const air=Math.max(0,(2-k)/2,(k-17)/2)
    bird.root.visible=k<19 && !shelter(T) && birdMorning(G.s.day,periodAt(rot.a),T.rain||0)
    if(!bird.root.visible){ground(bird.root,false);return}
    const drink=k>2 && k<17 ? Math.max(0,Math.sin((k-2)*Math.PI*.4))**4 : 0
    bird.root.position.set((k<2?-.5:.5)*air,.007+air*air*.97-.015*drink,air*.9)
    ground(bird.root,bird.root.position.y<.16)
    bird.root.rotation.set(drink*.71,k<2?Math.PI*(1-air):Math.sin(t)*.12,0)
    bird.perch.visible=air===0
    bird.flight.visible=air>0
    bird.wings.forEach((wing,i)=>{wing.rotation.z=(i?1:-1)*Math.sin(t*25)*.85})
  })
  return <Frame n={perch} fwd={lake}><primitive object={bird.root}/></Frame>
}

function Skip(){
  const fish=useMemo(()=>compose(k=>{
    k.add(new THREE.IcosahedronGeometry(1,1),[0,0,0],'#538892',{scale:[.076,.031,.021]})
    k.add(new THREE.IcosahedronGeometry(1,0),[.01,-.012,0],'#c9dac2',{scale:[.053,.025,.02]})
    for(const s of [-1,1]){
      k.add(new THREE.OctahedronGeometry(1),[-.079,s*.014,0],'#437681',{scale:[.034,.017,.007],rot:[0,0,-s*.58]})
      k.add(new THREE.OctahedronGeometry(.005),[.045,.008,.017*s],'#322f37')
    }
  }),[])
  const water=useWater(),impact=useMemo(()=>new THREE.Vector3(),[]),active=useRef(false),prev=useRef(-1)
  useFrame(()=>{
    const t=fishTime(wind.time.value,G.s.day)
    if(t<prev.current || prev.current<0)active.current=fishJumpWeather(T)
    const last=prev.current
    prev.current=t
    const boat=window.__player
    if(boat?.rowing && boat.n.dot(shoal)>Math.cos(.86/R))active.current=false
    fish.visible=active.current && t<.7
    if(fish.visible)fishWatch.lastJump=wind.time.value
    if(fish.visible){
      const u=t/.7
      fish.position.set(.52*(u-.5),jumpHeight(u)-.014,0)
      fish.rotation.z=Math.atan2(.84*(1-2*u),.52)
    }
    if(active.current&&last>=0&&(t<last||last<.68&&t>=.68)){
      const exit=t<last
      impact.crossVectors(shoal,lake).normalize().multiplyScalar(exit?-.25:.25).addScaledVector(shoal,waterRadius).normalize()
      water.impact(impact,wind.time.value,exit?.2:.4,.74,exit?.9:1.42,exit?.04:.095)
    }
  })
  return <Frame n={shoal} fwd={lake} rad={waterRadius}>
    <primitive object={fish}/>
  </Frame>
}

export default function LakeLife(){
  const brood=useMemo(newBrood,[])
  return <><BankBird/><Skip/><LakeDucks brood={brood}/><BankLife brood={brood}/></>
}
