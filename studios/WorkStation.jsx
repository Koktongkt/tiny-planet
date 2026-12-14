import React,{useRef} from 'react'
import {useFrame} from '@react-three/fiber'

function Block({at,size,color}){
  return <mesh position={at}><boxGeometry args={size}/><meshBasicMaterial color={color}/></mesh>
}

function Sprout({x,at,st}){
  const group=useRef()
  useFrame(()=>{
    const u=Math.max(0,Math.min(1,(st.farmTime-at)/.25))
    group.current.scale.setScalar(u*u*(3-2*u))
  })
  return <group ref={group} position={[x,.119,.16]}>
    {[-1,0,1].map(i=><group key={i} rotation={[0,0,.38*i]}>
      <mesh position={[0,.017,0]}><cylinderGeometry args={[.0006,.003,.036,6]}/><meshBasicMaterial color={i===0?'#4c823d':'#88af4d'}/></mesh>
    </group>)}
  </group>
}
export function WorkStation({name,st}){
  if(name==='Tetsuo')return <group position={[.08,0,.235]}>
    <mesh scale={[.118,.046,.098]}><sphereGeometry args={[1,24,12,0,Math.PI*2,0,Math.PI/2]}/><meshBasicMaterial color="#98653f"/></mesh>
    <mesh position={[-.066,0,-.036]} scale={[.064,.023,.058]}><sphereGeometry args={[1,16,8,0,Math.PI*2,0,Math.PI/2]}/><meshBasicMaterial color="#ae7b50"/></mesh>
  </group>
  if(name==='Sachi')return <>
    <Block at={[.03,.056,.18]} size={[.24,.112,.112]} color="#a47344"/>
    <Block at={[.03,.097,.18]} size={[.25,.025,.12]} color="#d79c60"/>
    <Block at={[.03,.113,.18]} size={[.22,.012,.1]} color="#664028"/>
    <Sprout x={.064} at={1.82} st={st}/><Sprout x={-.004} at={3.62} st={st}/>
  </>
  return <group position={[.059,0,.16]}>
    <Block at={[0,.134,0]} size={[.206,.021,.106]} color="#a96639"/>
    {[-1,1].map(i=><Block key={i} at={[i*.076,.064,0]} size={[.026,.128,.075]} color="#815035"/>)}
    <mesh position={[0,.147,0]}><cylinderGeometry args={[.042,.036,.006,24]}/><meshBasicMaterial color="#5e4131"/></mesh>
    <mesh position={[0,.165,0]}><cylinderGeometry args={[.026,.018,.031,24]}/><meshBasicMaterial color="#86b2a2"/></mesh>
    <mesh position={[0,.181,0]}><cylinderGeometry args={[.027,.027,.004,24]}/><meshBasicMaterial color="#46766f"/></mesh>
  </group>
}
