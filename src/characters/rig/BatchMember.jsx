import {liveMotion} from '../../animation/live.js'
import {installFamily} from '../../animation/familyContact.js'
import { installIdle } from '../../animation/idle.js'
import { installWork } from '../../animation/work.js'
import { installMoments } from './moment.js'
import { portraitScale, portraitFits, thirdCuts, thirdBody, thirdHands } from '../../art/chibi/third.js'
import { batchFittings } from '../../art/chibi/firstFittings.js'
import React, { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Vector3 } from 'three'
import { approvedInk, lineSteps } from '../../art/chibi/outlineStudy.js'
import { applySurface, finishEyes } from '../../art/chibi/surface.js'
import { fitArms, firstBody, secondBody, secondCuts, handMask } from '../../art/chibi/batches.js'
import { makeWalk, walkProfile } from '../../animation/villagerWalk.js'
import { Harbour } from '../villagers/ChibiHarbour.jsx'
import Lakeside from '../villagers/ChibiLakeside.jsx'

// Adjust the head around the neck independently of standing height.
const fit = {
  Aiko: [1.23,.96,1.10], Kenta: [1.12,.91,1.12],
  Yui: [1,.96,1.08], Suzu: [1,.96,1.12],
}
const firstFit = { Momo:[1,.925,1.095], Natsu:[1,1.025,.97], Hana:[1,1.01,.985] }
const eyes = off => finishEyes(off,1)
export default function BatchMember({ member, st, touch, children, bare=false, previous=false, portrait=1, cap=1, fitA=false, motion=1 }) {
  const [,name,,occupied] = member
  const refine = !previous && ['Aiko','Kenta','Yui','Natsu','Momo','Hana'].includes(name)
  const second = !previous && !!secondCuts[name]
  const third = !previous && thirdCuts[name]
  const study=third && portraitFits[name] ? portrait : 0
  const [width,rise,depth,hx,hy,hz]=portraitScale(name,study)
  const [scale,baseY,baseHead] = (refine && firstFit[name]) || fit[name] || [1,1,1]
  const [targetY,targetHead] = second ? secondCuts[name] : third ? [third.y,third.head] : [baseY,baseHead]
  const y = rise*(fitA ? (baseY+targetY)/2 : targetY)
  const head = fitA ? (baseHead+targetHead)/2 : targetHead
  const root = useRef()
  const ink = useMemo(() => ({value:new Vector3(lineSteps[approvedInk.strength], Number(approvedInk.adaptive),640)}),[])
  st.finishEyes = eyes
  st.batch = useMemo(() => {
    const fitBody = third ? thirdBody : second ? secondBody : refine ? firstBody : fitArms
    return {occupied,refine,second,third,study,cap,fit:body=>fitBody(name,body)}
  },[name,occupied,refine,second,third,study,cap])
  const motionDriver=useMemo(()=>st.contextual?liveMotion(name,window.matchMedia('(prefers-reduced-motion: reduce)').matches):null,[st,name])
  if(motionDriver){
    st.motionDriver=motionDriver
    st.secondary=motionDriver.secondary
    st.travelLayer=motionDriver.travel
  }
  useLayoutEffect(()=>installIdle(st,name,window.matchMedia('(prefers-reduced-motion: reduce)').matches),[st,name])
  useLayoutEffect(()=>installWork(st,name,window.matchMedia('(prefers-reduced-motion: reduce)').matches),[st,name])
  useLayoutEffect(()=>installFamily(st,name,window.matchMedia("(prefers-reduced-motion: reduce)").matches),[st,name])
  useLayoutEffect(()=>installMoments(st,name,window.matchMedia('(prefers-reduced-motion: reduce)').matches),[st,name])
  useLayoutEffect(() => {
    const group = root.current
    let model
    group.traverse(o => { if (o.userData.gaitSpec) model = o })
    const {gaitSpec:S,rigScale} = model.userData
    const bone = group.getObjectByName('head')
    const original = bone.scale.clone()
    bone.scale.set(head*hx,head*hy/y,head*hz)
    st.pilot = makeWalk(S,walkProfile(name,motion), S.H * rigScale * scale * depth)
    if(refine || second) st.batch.hands=handMask(name,occupied,bare,group,st)
    if(third) st.batch.hands=thirdHands(name,st)
    const remove = (refine || second || third) && batchFittings(group,S,name)
    const restore = applySurface(group,1,scale*rigScale,ink)
    return () => {
      restore()
      if (remove) remove()
      bone.scale.copy(original)
      delete st.pilot
    }
  },[name,st,scale,depth,y,head,hx,hy,hz,ink,refine,second,third,motion,cap,bare,occupied])
  useFrame(state => { ink.value.z = state.size.height }, -1)
  return <group ref={root} scale={[scale*width,scale*y,scale*depth]}>
    {name==='Kenta' ? <Harbour st={st} kid equipped={!bare} res={touch?40:60}/> :
     name==='Aiko' ? <Lakeside st={st} equipped={!bare} res={touch?40:56} scale={.96}/> : children}
  </group>
}
