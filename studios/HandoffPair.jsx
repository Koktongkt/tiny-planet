import React,{useMemo,useRef} from 'react'
import {useFrame} from '@react-three/fiber'
import {Vector3} from 'three'
import {FamilyProps} from '../src/art/chibi/YuiActions.jsx'
import {createHandoff,handoffPoint,handoffOwner} from '../src/animation/handoff.js'
import BatchMember from '../src/art/chibi/BatchMember.jsx'
import {batches} from '../src/art/chibi/batches.js'
import Yui from '../src/art/chibi/ChibiYui.jsx'
import {Sachi,Tetsuo} from '../src/art/chibi/ChibiFarmers.jsx'

function Actor({name,st,Model,x,yaw,scale}){
  const member=batches.flat().find(row=>row[1]===name)
  return <group name={name} position={[x,0,0]} rotation-y={yaw}>
    <BatchMember member={member} st={st}><Model st={st} scale={scale} res={52}/></BatchMember>
  </group>
}
export default function HandoffPair({seed,refined,side,clock}){
  const anchor=useRef(),bed=useRef(),prop=useRef()
  const kind=seed?'seed':'straw'
  const soil=useMemo(()=>new Vector3(-.086,.077,.088),[])
  const [parent,child]=useMemo(()=>{
    const pose=createHandoff(kind)
    return [false,true].map(kid=>{
      const st={force:true,t:0,move:0,phase:0,actW:0,wave:0,look:0,seed:0,
        lessMotion:matchMedia('(prefers-reduced-motion: reduce)').matches}
      if(refined){
        st.palm=new Vector3()
        st.actionPose=(B,S)=>{
          pose(B,S,st,kid,anchor.current,bed.current)
          const arm=B[kid?'foR':'foL']
          const grip=st.grip??=arm.getObjectByName('lesson-seedling')
          const tie=st.tie??=arm.getObjectByName('scarecrow-tie')
          grip.visible=tie.visible=false
          grip.getWorldPosition(st.palm)
          anchor.current.parent.worldToLocal(st.palm)
          if(kid){
            const item=st.item??=prop.current.getObjectByName(seed?'lesson-seedling':'scarecrow-tie')
            item.visible=true
            prop.current.userData.owner=handoffOwner(kind,st.familyTime)
            handoffPoint(prop.current.position,kind,st.familyTime,parent.palm,st.palm,soil)
            prop.current.position.z+=.025
            prop.current.scale.setScalar((seed?1.56:1.34)*st.actW)
          }
        }
      }
      return st
    })
  },[seed,refined,kind,soil])
  useFrame(()=>{
    const t=clock.time
    for(const state of [parent,child]){
      state.t=t
      state.familyTime=Math.max(0,Math.min(5.2,t-.4))
      state.actW=Math.max(0,Math.min(1,t/.4,(6-t)/.4))
      state.accent=clock.strength
      state.pilot?.sample(state,0,0)
    }
    parent.act=seed?'offerSeedling':'takeStraw'
    child.act=seed?'yuiSeed':'yuiStraw'
    child.familyPalm=refined?null:parent.familyPalm
  },-2)
  return <group name={(seed?'seed':'straw')+(refined?'New':'Old')} position={[seed?-.6:.6,refined?-.78:.10,0]} rotation-y={side?-.57:0}>
    <mesh position={[0,-.014,0]}><boxGeometry args={[.84,.025,.48]}/><meshBasicMaterial color={refined?'#98bcab':'#dbc9ad'}/></mesh>
    <group ref={anchor} position={[-.005,.235,.024]}/>
    <group ref={bed} position={[-.086,.091,.088]}/>
    {seed&&refined&&<group position={[-.086,0,.088]}>
      <mesh position={[0,.034,0]}><boxGeometry args={[.125,.068,.09]}/><meshBasicMaterial color="#b9804f"/></mesh>
      <mesh position={[0,.072,0]}><boxGeometry args={[.129,.009,.094]}/><meshBasicMaterial color="#765036"/></mesh>
    </group>}
    {refined&&<group ref={prop}><FamilyProps/></group>}
    <Actor name={seed?'Sachi':'Tetsuo'} st={parent} Model={seed?Sachi:Tetsuo} x={.149} yaw={-.48} scale={seed?1.1:1.05}/>
    <Actor name="Yui" st={child} Model={Yui} x={-.149} yaw={.48}/>
  </group>
}
