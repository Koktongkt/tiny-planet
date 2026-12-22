import {extend} from '@react-three/fiber'
import {CircleGeometry} from 'three'
import React from 'react'
import {DoubleSide} from 'three'
import {toon} from './common.jsx'
// Register the JSX constructors in the game as well as the standalone studio.
extend({CircleGeometry})

export const wings=['#ffd36e','#ffffff','#f59ab0','#a8d8ff'].map(color=>toon(color,{side:DoubleSide}))
export function flap(g,t,phase=0){
  const angle=.2+.9*Math.sin(t*16+phase)
  g.children[0].rotation.z=angle
  g.children[1].rotation.z=-angle
}
export function ButterflyWings({material=wings[0]}){
  return <>{[1,-1].map(s=><group key={s}><mesh position={[s*.022,0,0]} rotation={[-Math.PI/2,0,0]} material={material}><circleGeometry args={[.024,8]}/></mesh></group>)}</>
}
