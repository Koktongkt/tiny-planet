import React,{useRef} from 'react'
import {useFrame} from '@react-three/fiber'
import {reachHand} from '../../art/chibi/cartGrip.js'
import * as THREE from 'three'

// One seedling and a short doubled length of straw, both sized for a child's palm.
// Keep the grip origin at the palm for the handoff solver. Yui holds the
// blades upright along the thumb and the straw loop over her curled hand.
export function FamilyProps({childGrip=false}){
  return <>
    <group name="lesson-seedling" visible={false} rotation-x={childGrip?1.46:0} scale={childGrip?1.35:1}>
      {[-.38,.10,.48].map(a=><mesh key={a} scale={[.002,.018,.0016]} position={[.013*Math.sin(a),.013,-.002]} rotation={[.12,0,-a]}>
        <sphereGeometry args={[1,8,6]}/><meshBasicMaterial color="#71a045"/>
      </mesh>)}
    </group>
    <mesh name="scarecrow-tie" visible={false} position={childGrip?[0,-.006,.022]:[0,0,0]}
      rotation-x={childGrip?1.42:0} scale={[.013,.018,.010]}>
      <torusGeometry args={[1,.14,5,14]}/><meshBasicMaterial color="#c18b44"/>
    </mesh>
  </>
}
// These ground props are siblings of the rig so a ripple or planted blade stays
// on the ground while the hands and torso settle back from the gesture.
export function YuiGround({st}){
  const ring=useRef(),sprout=useRef()
  useFrame(()=>{
    const time=(st.rippleTime||0)%7, phase=(time-1.65)/2.7
    ring.current.visible=st.act==='yuiRipple' && !st.hobby && phase>=0 && phase<1
    if(ring.current.visible){
      if(st.ripplePoint)ring.current.position.copy(st.ripplePoint)
      ring.current.scale.setScalar(.010+.055*phase)
      ring.current.material.opacity=.52*Math.sin(Math.PI*phase)
    }
    if(st.familyProp&&!st.familyLink)st.familyProp.visible=false
    sprout.current.visible=!st.familyLink&&st.act==='yuiSeed' && st.familyTime>=3.9
  })
  return <>
    {st.contextual&&<group ref={g=>{st.familyProp=g}} visible={false}><FamilyProps/></group>}
    <mesh ref={ring} visible={false} position={[.018,-.006,.16]} rotation={[-Math.PI/2,0,0]}>
      <ringGeometry args={[.91,1,36]}/><meshBasicMaterial color="#d9efdc" transparent depthWrite={false} side={THREE.DoubleSide}/>
    </mesh>
    <group ref={sprout} visible={false} position={[.018,0,.10]}>
      {[-.22,.3].map(angle=><mesh key={angle} rotation={[0,0,angle]} position={[0,.008,0]} scale={[.002,.013,.002]}>
        <sphereGeometry args={[1,8,6]}/><meshBasicMaterial color="#71a045"/>
      </mesh>)}
    </group>
  </>
}
export function yuiPose(act,B,mix,st,t,w){
  if(act==='yuiTwirl'){
    const phase=(st.t-st.playStart)/2.5
    B.root.rotation.y=2*Math.PI*THREE.MathUtils.smoothstep(phase,.08,.88)*w
    mix(B.upL,'z',-.82);mix(B.upR,'z',.82);mix(B.head,'z',.12)
    return true
  }
  if(!['yuiSeed','yuiStraw','yuiRipple'].includes(act))return false
  const ripple=act==='yuiRipple',seed=act==='yuiSeed'
  const time=ripple?(st.rippleTime||0)%7:st.familyTime||0
  const bend=ripple?THREE.MathUtils.smoothstep(time,.4,1.7)*(1-THREE.MathUtils.smoothstep(time,4.8,6.2)):
    seed?THREE.MathUtils.smoothstep(time,2.1,3.5)*(1-THREE.MathUtils.smoothstep(time,4.2,5.2)):0
  for(const k of ['L','R']){
    mix(B['th'+k],'x',-1.12*bend);mix(B['sh'+k+'n'],'x',1.78*bend);mix(B['ft'+k],'x',-.66*bend)
  }
  B.root.position.y-=w*.068*bend
  mix(B.chest,'x',.10+.38*bend);mix(B.head,'x',-.14+.54*bend)
  mix(B.upR,'x',-.96+.27*bend);mix(B.foR,'x',-.50+.39*bend)
  mix(B.upL,'x',ripple?-.18:-.77);mix(B.foL,'x',ripple?-.24:-.72)
  mix(B.upR,'z',ripple?.15*Math.sin(time*2):.16)
  if(act==='yuiStraw')mix(B.head,'z',.20*THREE.MathUtils.smoothstep(time,3.2,4.3))
  return true
}
export function yuiLife(B,st,dt,t,refs,mem,S){
  const hand=mem.familyHand??=B.foR.getObjectByName('lesson-seedling')
  const tie=mem.tie??=B.foR.getObjectByName('scarecrow-tie')
  if(hand)hand.visible=st.act==='yuiSeed' && st.familyTime>=1.8 && st.familyTime<3.9
  if(tie)tie.visible=st.act==='yuiStraw' && st.familyTime<2.3
  if(['yuiSeed','yuiStraw'].includes(st.act) && st.familyPalm && hand){
    const clock=st.familyTime
    const pass=THREE.MathUtils.smoothstep(clock,.2,1.3)*(1-THREE.MathUtils.smoothstep(clock,2.3,3))
    const target=mem.target??=new THREE.Vector3(), start=mem.start??=new THREE.Vector3()
    st.familyPalm.getWorldPosition(target);hand.getWorldPosition(start)
    reachHand(B,S,'R',start.lerp(target,pass*st.actW))
  }
  st.rippleTime=st.act==='yuiRipple'?(st.rippleTime||0)+dt:0
  if(st.act!=='yuiTwirl')B.root.rotation.y=0
  if(st.act==='sit'){
    const swing=Math.sin(t*3.4)*.22*st.actW
    B.shLn.rotation.x+=swing;B.shRn.rotation.x-=swing
    const since=st.t-(st.scootAt??-10)
    if(since>=0 && since<1.4)B.hips.position.x+=.017*Math.sin(since*Math.PI/1.4)
  }
}
