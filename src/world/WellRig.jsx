import React, { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { makeProp } from '../props/kit.js'
export function WellRig({ state }) {
  const bucket = useMemo(() => makeProp('well-bucket', { shadow: false }), [])
  const load = useRef(),
    rope = useRef(),
    water = useRef()
  useFrame(() => {
    const drop = 0.256 * state.depth
    load.current.position.y = -drop
    const length = 0.171 + drop
    rope.current.scale.y = length
    rope.current.position.y = 0.594 - length / 2
    water.current.visible = state.phase === 'raising' || state.phase === 'full'
  })
  return (
    <>
      <mesh ref={rope} position={[0, 0.51, 0.037]}>
        <cylinderGeometry args={[0.0055, 0.0055, 1, 6]} />
        <meshStandardMaterial color="#ae8b5f" />
      </mesh>
      <group ref={load}>
        <primitive object={bucket} />
        <mesh ref={water} position={[0, 0.36, 0.037]}>
          <cylinderGeometry args={[0.082, 0.082, 0.004, 14]} />
          <meshStandardMaterial color="#89c9cb" />
        </mesh>
      </group>
    </>
  )
}
