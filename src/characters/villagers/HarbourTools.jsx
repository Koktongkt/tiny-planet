import React,{useMemo,useRef} from 'react'
import {useFrame} from '@react-three/fiber'
import {Vector3,MathUtils} from 'three'
import {R,SEA_W} from '../../world.js'
import {WATER_DROP} from '../../world/shoreSetting.js'
import {swell,waveHeight} from '../../world/harbourSwell.js'

// Attached to the walker, so the stone, rope and cargo follow planet curvature
// and the same hand transforms as the shared animation controller.
export default function HarbourTools({st,kid}){
 const root=useRef(),crate=useRef(),stone=useRef(),shell=useRef(),line=useRef()
 const [a,b,v,axis]=useMemo(()=>[new Vector3(),new Vector3(),new Vector3(),new Vector3(0,1,0)],[])
 useFrame(()=>{
   if(kid && st.coilHidden!==!!st.quayCrate){
     const coil=root.current.parent.getObjectByName('dockCoil')
     if(coil){st.coilHidden=!!st.quayCrate;coil.visible=!st.coilHidden}
   }
   const group=root.current,job=st.quayJob,t=st.quayTime%8
   const rig=st.quayRig
   const rope=['moor','mendNet','holdNet','teach','knot','knotLesson','tryKnot'].includes(job)
   const cast=job==='skip'&&!st.lessMotion
   const find=job==='shell'||job==='showShell'
   group.visible=!!rig && (rope||cast||find||!!st.quayCrate) && !(st.hobby?.t>.3)
   if(!group.visible)return
   const {B,S}=rig
   const palm=(side,p)=>group.worldToLocal(B['fo'+side].localToWorld(p.copy(S['hd'+side]).sub(S['el'+side])))
   palm('R',a)
   line.current.visible=rope
   if(rope){
     palm('L',b)
     const weight=MathUtils.smoothstep(t,.28,1)*(1-MathUtils.smoothstep(t,4.95,5.8))*(st.hobby?st.actW:1)
     const end=v.set(.045,.035,.208)
     for(const [i,obj] of line.current.children.entries()){
       const x=i?a:b,y=i?end:a
       obj.position.lerpVectors(x,y,.5)
       obj.scale.set(weight,x.distanceTo(y),weight)
       obj.quaternion.setFromUnitVectors(axis,y.clone().sub(x).normalize())
     }
   }
   if(!kid)return
   crate.current.visible=!!st.quayCrate
   shell.current.visible=find
   shell.current.position.copy(a).y+=.014
   stone.current.visible=cast && t>.55 && t<3.31
   if(cast){
     const water=z=>{
       const p=v.set(0,0,z).applyQuaternion(group.parent.quaternion).add(group.parent.position)
       return Math.sqrt((R+SEA_W-WATER_DROP+waveHeight(p.normalize(),swell))**2-z*z)-group.parent.position.length()+.009
     }
     const hit=[1.92,2.55,2.98,3.31],z=[.13,.61,.98,1.26]
     if(t<1.92){stone.current.position.copy(a);st.release??=new Vector3();st.release.copy(a)}
     else if(t<3.31){
       const i=t<hit[1]?0:t<hit[2]?1:2,u=(t-hit[i])/(hit[i+1]-hit[i])
       if(!i&&st.release)a.copy(st.release)
       else a.set(0,i?water(z[i]):.19,z[i])
       stone.current.position.lerpVectors(a,b.set(0,water(z[i+1]),z[i+1]),u).y+=[.12,.095,.056][i]*4*u*(1-u)
     }
     stone.current.parent.children.slice(1).forEach((ring,j)=>{
       const u=(t-hit[j+1])/.89
       ring.visible=u>=0&&u<1
       if(!ring.visible)return
       ring.position.set(0,water(z[j+1]),z[j+1])
       ring.scale.setScalar(.019+u*(.16-.023*j))
       ring.material.opacity=.92*(1-u)
     })
   }else for(const r of stone.current.parent.children)r.visible=false
 })
 return <group ref={root} visible={false}>
   <group ref={line}>{[0,1].map(i=><mesh key={i}><cylinderGeometry args={[.006,.006,1,8]}/><meshStandardMaterial color="#af6b2b"/></mesh>)}</group>
   {kid&&<>
     <group ref={crate} position={[0,.158,.128]}>
      {[-1,0,1].map(i=><mesh key={i} position-y={i*.033}><boxGeometry args={[.178,.03,.125]}/><meshStandardMaterial color={i?'#bf8141':'#d99f58'}/></mesh>)}
      {[-1,1].map(i=><mesh key={i} position={[i*.072,0,.064]}><boxGeometry args={[.017,.11,.009]}/><meshStandardMaterial color="#8a532b"/></mesh>)}
     </group>
     <mesh ref={shell} scale={[1,.58,.82]}><sphereGeometry args={[.022,8,6]}/><meshStandardMaterial color="#ffcf96"/></mesh>
     <group>
       <mesh ref={stone} scale={[1,.63,.89]}><icosahedronGeometry args={[.016,1]}/><meshStandardMaterial color="#536272"/></mesh>
       {[0,1,2].map(i=><mesh key={i} rotation-x={-Math.PI/2}><ringGeometry args={[.91,1,40]}/><meshBasicMaterial color="#edffff" transparent depthWrite={false}/></mesh>)}
     </group>
   </>}
 </group>
}
