import React,{useRef,useLayoutEffect} from 'react'
import * as THREE from 'three'
import {useFrame} from '@react-three/fiber'
import {Merge} from '../../GhibliPerson.jsx'
import {Piece,wickerBowl,lathe,waist} from './ChibiFarmers.jsx'
import {reachHand} from './cartGrip.js'
const hoop=new THREE.TorusGeometry(.038,.0032,8,36,Math.PI)
const rows=[-.015,-.009,-.003,.004,.010].map((y,i)=>lathe([[.033+i*.0016,y],[.034+i*.0016,y+.0015]]))
const stakes=Array.from({length:20},(_,i)=>{
  const a=i*Math.PI/10
  const pts=[[-.021,.028],[-.013,.034],[-.001,.037],[.011,.04]].map(([y,r])=>
    new THREE.Vector3(r*Math.sin(a),y,r*Math.cos(a)))
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),5,.0008,5,false)
})
function CatchBasket({fishRef}){
  return <group scale={[1.15,1,.80]}><Merge>
    <Piece geo={wickerBowl} color="#ab733e" outline={false}/>
    {stakes.map((geo,i)=><Piece key={i} geo={geo} color="#916438" outline={false}/>)}
    {rows.map((geo,i)=><Piece key={i} geo={geo} color="#ce995b" outline={false}/>)}
    <Piece geo={hoop} outline={false} color="#996639" position={[0,.01,0]}/>
    </Merge>{[-1,1].map((side,i)=><group ref={i===0?fishRef:undefined} key={side} position={[side*.012,.012,side*.009]} rotation={[.06,i*.22,-.68]}><Merge>
      <Piece color="#9dabae" scale={[.012,.027,.009]}/>
      <Piece color="#647789" position={[-.006,.002,0]} scale={[.007,.022,.008]} outline={false}/>
      <Piece color="#ece3c8" position={[.003,.015,.007]} scale={[.0038,.0038,.0018]} outline={false}/>
      <Piece color="#393637" position={[.003,.015,.0086]} scale={[.0022,.0022,.001]} outline={false}/>
    </Merge></group>)}
  </group>
}

const point=new THREE.Vector3(), giverPoint=new THREE.Vector3()
const startRotation=new THREE.Quaternion(), endRotation=new THREE.Quaternion(), parentRotation=new THREE.Quaternion()
const startScale=new THREE.Vector3(), endScale=new THREE.Vector3()
const smooth=THREE.MathUtils.smoothstep
export function FishProp({st,giver=false}){
  const basket=useRef(),fish=useRef()
  useLayoutEffect(()=>{
    st.catchProp=basket.current
    return ()=>{st.catchProp=null}
  },[st])
  useFrame(()=>{
    const b=basket.current, act=st.fishAction,t=st.fishTime||0
    const exchange=act==='fishGive'||act==='fishReceive'
    b.visible=giver ? !!st.fetching && (!exchange || t<2) :
      (!st.quayHands && (!st.fetching || (exchange && t>=2)))
    if(!b.visible)return
    b.quaternion.identity()
    b.scale.setScalar(1)
    b.position.set(0,waist-.046,.091)
    if(exchange && st.fishPartner?.st.catchProp){
      const other=st.fishPartner.st.catchProp.parent
      const source=giver?b.parent:other, dest=giver?other:b.parent
      source.localToWorld(giverPoint.set(0,waist-.044,.09))
      dest.localToWorld(point.set(0,waist-.046,.091))
      const progress=smooth(t,.55,2.85)
      source.getWorldQuaternion(startRotation)
      dest.getWorldQuaternion(endRotation)
      b.parent.getWorldQuaternion(parentRotation)
      b.quaternion.copy(parentRotation.invert()).multiply(startRotation.slerp(endRotation,progress))
      source.getWorldScale(startScale)
      dest.getWorldScale(endScale)
      b.scale.copy(startScale.lerp(endScale,progress)).divide(b.parent.getWorldScale(endScale))
      giverPoint.lerp(point,progress)
      point.set(0,-.014*Math.sin(Math.PI*progress),0).multiply(startScale).applyQuaternion(startRotation)
      b.parent.worldToLocal(giverPoint.add(point))
      b.position.copy(giverPoint)

    }else if(st.atCounter && st.counterPoint && st.actor){
      point.copy(st.counterPoint)
      st.actor.parent.getWorldQuaternion(startRotation)
      b.parent.getWorldQuaternion(parentRotation)
      b.quaternion.copy(parentRotation.invert()).multiply(startRotation).multiply(st.counterRotation)
      st.actor.parent.localToWorld(point)
      b.position.copy(b.parent.worldToLocal(point))
    }
    const adjust=act==='fishStraighten'?smooth(t,.9,2.2):0
    const alignment=st.atCounter?(st.fishProgress??adjust):0
    fish.current.rotation.z=-.68+.40*alignment
  },-0.1)
  return <group ref={basket}><CatchBasket fishRef={fish}/></group>
}

export function catchHands(B,S,st,giver=false){
  const t=st.fishTime||0, exchange=st.fishAction==='fishGive'||st.fishAction==='fishReceive'
  const b=exchange && (giver?t>=2:t<2)?st.fishPartner?.st.catchProp:st.catchProp
  if((!giver && st.quayHands) || !b || (giver && !st.fetching) || (!giver && st.fetching && !exchange) || st.atCounter)return
  const weight=exchange?(giver?1-smooth(t,2.35,3.3):smooth(t,.55,1.55)):1
  for(const side of ['L','R']){
    // Keep each grip on the character's side as the handle turns between them.
    const x=side==='L'?-.030:.030
    st.catchProp.parent.getWorldQuaternion(startRotation)
    b.getWorldQuaternion(endRotation)
    point.set(x,0,0).applyQuaternion(startRotation).applyQuaternion(endRotation.invert())
    point.y=.036
    b.localToWorld(point)
    B['fo'+side].localToWorld(giverPoint.copy(S['hd'+side]).sub(S['el'+side]))
    reachHand(B,S,side,giverPoint.lerp(point,weight))
  }
}
