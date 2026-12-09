import React,{useMemo} from 'react'
import {useFrame} from '@react-three/fiber'
import * as THREE from 'three'
import {cel} from '../../GhibliPerson.jsx'

const cup = new THREE.LatheGeometry([[.009,0],[.014,.004],[.017,.019],[.015,.019],[.013,.014]]
  .map(([x,y])=>new THREE.Vector2(x,y)),18)
const tea = new THREE.CircleGeometry(.014,18)
export function makeGuestCup() {
  const group = new THREE.Group()
  const liquid = new THREE.Mesh(tea,cel('#9c6436'))
  liquid.rotation.x = -Math.PI/2
  liquid.position.y = .016
  group.add(new THREE.Mesh(cup,cel('#f2dfbc')),liquid)
  group.visible = false
  return group
}
export function GuestCup({st}) {
  const model = useMemo(makeGuestCup,[])
  useFrame(()=>{
    model.visible=!!(st.teaGuest && st.teaServed)
    model.rotation.x=1.2+teaSip(st.t||0)*.55
  })
  return <primitive object={model} position={[0,0,.008]}/>
}
export function teaSip(t){
  const phase=t%6.4
  return THREE.MathUtils.smoothstep(phase,1,2.2)*(1-THREE.MathUtils.smoothstep(phase,3.5,4.8))
}
export function drinkTea(B,st){
  if(!st.teaServed)return
  const sip=teaSip(st.t||0)
  B.upR.rotation.x=-.64-.64*sip
  B.upR.rotation.z=-.25
  B.foR.rotation.x=-.94-.74*sip
  B.foR.rotation.z=-.28
  B.head.rotation.x+=.12*sip
}
