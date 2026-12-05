import React, { useRef } from 'react'
import { useFrame } from '@react-three/fiber'

export function WarmSteam({ active, size=1 }) {
  const group=useRef(), age=useRef(0)
  useFrame((_,dt)=>{
    const g=group.current
    g.visible=active()
    if(!g.visible){age.current=0;return}
    age.current+=dt
    g.children.forEach((p,i)=>{
      const k=(age.current*.9+i/3)%1
      p.position.set(Math.sin(k*5+i)*.014,.11*k,Math.cos(k*4+i)*.008)
      p.scale.setScalar(.008+.013*k)
      p.material.opacity=.32*Math.sin(Math.PI*k)
    })
  })
  return <group ref={group} scale={size} visible={false}>
    {[0,1,2].map(i=><mesh key={i}><icosahedronGeometry args={[1,0]}/><meshBasicMaterial color="#fff3df" transparent depthWrite={false}/></mesh>)}
  </group>
}
