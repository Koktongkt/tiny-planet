import {ownHarbourModels} from './harbourResources.js'
import {harbourCloth} from './harbourCloth.js'
import '../art/vegetation/recipes.js'
import {verge,marketBank} from './coastWalk.js'
import React,{useRef,useMemo} from 'react'
import * as THREE from 'three'
import {useFrame} from '@react-three/fiber'
import {T} from '../common.jsx'
import {R,height,wind} from '../world.js'
import {compose} from '../props/kit.js'
import {composeShadowRanges} from './shadowRanges.js'
import '../props/items/market.js'
import '../props/items/marketBench.js'
import {Frame} from '../zones.jsx'
import {beacon,east,coastGarden} from './harbourPlan.js'
import {sweepRate,beaconLevel,beaconPower} from './harbourWater.js'

function grounds(){
 const racks=[]
 const model=composeShadowRanges(compose,k=>{
  function put({n,fwd,s,id},h,opts={}){
   const side=n.clone().cross(fwd).normalize()
   const m=new THREE.Matrix4().makeBasis(side,n,fwd).scale(new THREE.Vector3(s,s,s)).setPosition(n.clone().multiplyScalar(R+h))
   if(id==='harbour-drying-rack')racks.push({inverse:m.clone().invert(),fwd})
   const first=k.parts.length
   k.use(id,m,{shadow:false,lo:true,...opts})
   // Keep the whole rack, including its wind-driven net, in the shadow draw.
   if(id==='harbour-drying-rack')for(let j=first;j<k.parts.length;j++)k.parts[j].keepShadow=true
  }
  for(const item of verge){
   put(item,height(item.n)-.009,{flowers:item.flowers,pal:{f1:'#e9d795',f2:'#fff4de',f3:'#d8d9ab'}})
  }
  for(const item of marketBank){
   put(item,height(item.n)-.004,{tier:1,pal:item.petal?{petal:item.petal}:{a:'#84ae55',b:'#a1bf60',c:'#6f9e51'}})
  }
  for(const item of coastGarden){
   const pal=item.id==='flowerBush'?{f1:'#9ebcff',f2:'#ccaee1',f3:'#fff4de'}:{}
   put(item,item.deck?east.level:height(item.n)-.007,{pal,lit:true,flowers:6})
  }

 })
 const privateMaterials=[]
 harbourCloth(model,'net',racks,privateMaterials)
 return {garden:model,privateMaterials}
}

function Light(){
 const pivot=useRef(),spill=useRef()
 useFrame(()=>{
  const strength=beaconLevel.value=beaconPower(T.night,T.dusk)
  const group=pivot.current
  group.visible=strength>.02
  group.rotation.y=wind.time.value*sweepRate
  const u=group.children[0].material.uniforms
  u.power.value=strength
  u.mist.value=.12+.4*(T.rain||0)+.13*T.dusk
  u.clock.value=wind.time.value
  spill.current.intensity=strength*.43
 })
 return <Frame {...beacon}>
  <pointLight ref={spill} color="#ffd485" position={[0,.42,.45]} distance={1.25} decay={1.5}/>
  <group position={[0,1.525,0]} ref={pivot}>
   <mesh rotation={[-Math.PI/2+.54,0,0]} position={[0,-1.54,2.57]}>
    <cylinderGeometry args={[.065,.61,6,24,1,true]}/>
    <shaderMaterial transparent depthWrite={false} blending={THREE.AdditiveBlending}
      uniforms={{power:{value:0},mist:{value:0},clock:{value:0}}}
      vertexShader={`varying float t,edge;
       void main(){
         vec4 view=modelViewMatrix*vec4(position,1.);
         edge=abs(dot(normalize(normalMatrix*normal),normalize(-view.xyz)));
         t=uv.y;
         gl_Position=projectionMatrix*view;
       }`}
      fragmentShader={`uniform float power,mist,clock;varying float t,edge;
       void main(){
         float veil=.5+.28*sin(29.*t-clock*.63)+.22*sin(16.*t+clock*.46);
         float haze=mist*veil*4.*t*(1.-t);
         gl_FragColor=vec4(1.,.69+.12*power,.32+.12*power,(.22*t*t+.32*haze)*power*smoothstep(.0,.8,edge));
       }`}/>
   </mesh>
  </group>
 </Frame>
}
export default function Headland(){
 const {garden,privateMaterials}=useMemo(grounds,[])
 React.useLayoutEffect(()=>ownHarbourModels([garden],privateMaterials),[garden,privateMaterials])
 return <><primitive object={garden}/><Light/></>
}
