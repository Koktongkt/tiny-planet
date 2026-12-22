// Opt-in portrait staging. No gameplay NPCs, schedules or save data.
import React, {useMemo} from 'react'
import {useFrame} from '@react-three/fiber'
import {frame} from '../beefarm/layout.js'
import {TOUCH} from '../touch.jsx'
import {Mitsuki, Koharu} from '../characters/villagers/BeeFamily.jsx'

const actor=seed=>({seed,phase:0,t:0,dist:0,move:0,contextual:true,actW:0})
export default function BeeFamilyReview(){
  const [mother,girl,left,right]=useMemo(()=>[
    actor(1),actor(3),frame(.52,-.59,1.01,-1.59,1,0),frame(.84,-.66,.87,-1.66,1,0)
  ],[])
  useFrame((_,dt)=>{mother.t+=dt;girl.t+=dt})
  return <>
    <group matrix={left} matrixAutoUpdate={false}><Mitsuki st={mother} touch={TOUCH}/></group>
    <group matrix={right} matrixAutoUpdate={false}><Koharu st={girl} touch={TOUCH}/></group>
  </>
}
