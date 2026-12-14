import React,{useMemo} from 'react'
import {useFrame} from '@react-three/fiber'
import {PlaneGeometry,DoubleSide} from 'three'

// Rolling path with a bank that changes sign from one bend to the next.
export function pathHeight(d,x){
  return .032*Math.sin(d*11)+.009*Math.sin(21*d)+.135*x*Math.cos(9*d)
}
export default function TravelTerrain({ground,refined}){
  const mesh=useMemo(()=>{
    const g=new PlaneGeometry(.26,.66,6,54).rotateX(-Math.PI/2)
    const p=g.attributes.position
    // Fold both edges down for a solid section of trail in profile.
    for(let i=0;i<p.count;i++)p.setX(i,Math.max(-.13,Math.min(.13,(i%7-3)*.065)))
    return g
  },[])
  useFrame(()=>{
    const pos=mesh.attributes.position
    const origin=pathHeight(ground.distance,0)
    for(let i=0;i<pos.count;i++){
      const edge=i%7===0||i%7===6
      pos.setY(i,pathHeight(ground.distance+pos.getZ(i),pos.getX(i))-origin-(edge?.027:.001))
    }
    pos.needsUpdate=true
  },-1)
  return <mesh geometry={mesh} frustumCulled={false}>
    <meshBasicMaterial color={refined?'#8bbfa2':'#dbc29c'} side={DoubleSide}/>
  </mesh>
}
