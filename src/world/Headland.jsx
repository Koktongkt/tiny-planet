import React,{useRef,useMemo} from 'react'
import * as THREE from 'three'
import {useFrame} from '@react-three/fiber'
import {T} from '../common.jsx'
import {R,height,wind,SEA_W} from '../world.js'
import {compose} from '../props/kit.js'
import '../props/items/market.js'
import '../props/items/marketBench.js'
import {Frame} from '../zones.jsx'
import {beacon,east,keeperPath,coastGarden,skerries} from './harbourPlan.js'
import {sweepRate} from './harbourWater.js'
import {WATER_DROP} from './shoreSetting.js'

function grounds(){
 return compose(k=>{
  function put({n,fwd,s,id},h,opts={}){
   const side=n.clone().cross(fwd).normalize()
   const m=new THREE.Matrix4().makeBasis(side,n,fwd).scale(new THREE.Vector3(s,s,s)).setPosition(n.clone().multiplyScalar(R+h))
   k.use(id,m,{shadow:false,lo:true,...opts})
  }
  for(const item of coastGarden){
   const pal=item.id==='flowerBush'?{f1:'#9ebcff',f2:'#ccaee1',f3:'#fff4de'}:{}
   put(item,item.deck?east.level:height(item.n)-.007,{pal,lit:true,flowers:6})
  }
  skerries.forEach((rock,i)=>put(rock,SEA_W-WATER_DROP-.048,{pal:{a:i%2?'#a99e88':'#999b92',b:'#c0b7a4'}}))
  keeperPath.forEach((path,j)=>path.forEach((n,i)=>{
   if(j&&i===0)return
   const fwd=path[Math.min(i+1,path.length-1)].clone().sub(path[Math.max(i-1,0)]).projectOnPlane(n).normalize()
   put({n,fwd,s:1+.13*Math.sin(i*4),id:'stepStone'},height(n)-.003,{pal:{stone:i%3?'#dbc9a4':'#c8b791'}})
  }))
 })
}

function Light(){
 const pivot=useRef(),spill=useRef()
 useFrame(()=>{
  const strength=Math.min(1,T.night+T.dusk*.67)
  const group=pivot.current
  group.visible=strength>.02
  group.rotation.y=wind.time.value*sweepRate
  group.children[0].material.uniforms.power.value=strength
  spill.current.intensity=strength*.43
 })
 return <Frame {...beacon}>
  <pointLight ref={spill} color="#ffd485" position={[0,.42,.45]} distance={1.25} decay={1.5}/>
  <group position={[0,1.525,0]} ref={pivot}>
   <mesh rotation={[-Math.PI/2+.54,0,0]} position={[0,-1.54,2.57]}>
    <cylinderGeometry args={[.065,.61,6,24,1,true]}/>
    <shaderMaterial transparent depthWrite={false} blending={THREE.AdditiveBlending}
      uniforms={{power:{value:0}}}
      vertexShader={`varying float t;void main(){ t=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`}
      fragmentShader={`uniform float power;varying float t;void main(){gl_FragColor=vec4(1.,.81,.44,.25*t*t*power);}`}/>
   </mesh>
  </group>
 </Frame>
}
export default function Headland(){
 const garden=useMemo(grounds,[])
 return <><primitive object={garden}/><Light/></>
}
