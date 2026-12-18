import React, {useMemo,useRef} from 'react'
import {LatheGeometry,Vector2} from 'three'
import {useFrame} from '@react-three/fiber'
import {HOME} from './state.js'
import {fireHeat} from './household.js'

// Solid tapered tongues fit the arched recess. The hot cores sit just
// forward of the amber shells, so the silhouettes separate on a side view.
const flames = [
  [-.031,.119,.019,.049,'#ed5928'], [.029,.118,.018,.055,'#ff7128'],
  [0,.119,.023,.078,'#ff8b2d'], [-.018,.126,.014,.034,'#ffbc39'],
  [.009,.128,.015,.047,'#ffdb5b'], [.002,.132,.009,.027,'#fff1a1']
]
export function Hearth({stove}){
  const group=useRef()
  const flame=useMemo(()=>{
    const shape=new LatheGeometry([[0,0],[.76,.04],[1,.26],[.8,.53],[.37,.78],[0,1]]
      .map(([r,y])=>new Vector2(r,y)),10)
    const pos=shape.attributes.position
    for(let i=0;i<pos.count;i++) pos.setX(i,pos.getX(i)+.42*pos.getY(i)**3)
    shape.computeVertexNormals()
    return shape
  },[])
  useFrame((_,dt)=>{
    if(!HOME.inside)return
    HOME.heat=fireHeat(HOME.fire,HOME.heat,Math.min(.08,dt))
    group.current.visible=HOME.heat>.001
    if(!group.current.visible)return
    const t=performance.now()*.001
    group.current.children.forEach((tongue,i)=>{
      const [, ,r,h]=flames[i]
      const pulse=.9+.08*Math.sin(t*7+i*4)+.05*Math.sin(t*13+i)
      tongue.scale.set(r*pulse,h*pulse*HOME.heat,.009*pulse)
      tongue.rotation.z=.12*Math.sin(t*5+i)+.05*Math.cos(t*11-i)
    })
  })
  return <group position={[stove.x,0,stove.z]} rotation-y={stove.yaw}>
    <group ref={group} visible={false}>
      {flames.map(([x,z,,,color],i)=><group key={i} position={[x,.11,z]}>
        <mesh geometry={flame} rotation-y={i*2.4}>
          <meshBasicMaterial color={color} toneMapped={false}/>
        </mesh>
      </group>)}
    </group>
  </group>
}
