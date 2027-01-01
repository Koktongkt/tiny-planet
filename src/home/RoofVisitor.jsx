import { roofDaylight } from '../animals/encounters.js'
import {shelter} from '../world/wildlifeWeather.js'
// Independent little visitor: the nest remains baked into the yard, while the bird
// uses a folded-wing mesh when perched and a separately articulated pair in flight.
import * as THREE from 'three'
import React, { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { HOME } from './state.js'
import { T } from '../common.jsx'
import { R } from '../world.js'
import { HOME_S } from './yard.js'
import { makeProp } from '../props/index.js'
import '../props/items/exterior.js'
import { newRoofVisit, stepRoofVisit, roofPose } from './roofVisit.js'

import { animalOutline } from '../animals/ink.js'
import { mkOutline } from '../props/kit.js'

const visitorInk = animalOutline('songbird', mkOutline)
export function makeBirdRig(){
    const root=new THREE.Group(), perch=makeProp('roofBird'), flight=makeProp('roofBird',{flight:true})
    root.scale.setScalar(HOME_S); root.add(perch,flight)
    const wings=[-1,1].map(side=>{
      const pivot=new THREE.Group()
      pivot.position.set(side*0.034,0.071,-0.012)
      pivot.add(makeProp('roofBirdWing',{side}))
      flight.add(pivot)
      return pivot
    })
    root.traverse(mesh=>{ if(mesh.userData.outline) mesh.material=visitorInk })
    root.visible=false
    return {root,perch,flight,wings,visit:newRoofVisit()}
  }

export function RoofVisitor({ homeN }) {
  const rig=useMemo(makeBirdRig,[])
  useFrame((_,dt)=>{
    const daylight=roofDaylight(T)
    const chirp=stepRoofVisit(rig.visit,dt,daylight)
    const p=roofPose(rig.visit)
    rig.root.visible=p.visible&&!shelter(T)
    if(!rig.root.visible)return
    rig.root.position.set(p.x*HOME_S,p.y*HOME_S,p.z*HOME_S)
    rig.root.rotation.set(p.pitch,p.yaw,p.roll,'YXZ')
    rig.perch.visible=!p.flying;rig.flight.visible=p.flying
    if(p.flying)rig.wings.forEach((w,i)=>{w.rotation.z=(i===0?-1:1)*p.flap})
    if(chirp && !HOME.inside && !HOME.alt && HOME.P?.n) {
      const d=HOME.P.n.angleTo(homeN)*R
      if(d<3.5)window.__tpAudio?.foley?.('song',homeN,rig,()=>rig.root.visible)
    }
  })
  return <primitive object={rig.root} />
}
