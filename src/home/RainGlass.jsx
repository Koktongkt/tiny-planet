import React, { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { T } from '../common.jsx'
import { HOME } from './state.js'

// The drops sit just behind the frame and mullions. Each bead holds briefly,
// stretches into a runnel, then shrinks at the sill.
const count = 46
const frac = n => n - Math.floor(n)
const drops = Array.from({length: count}, (_, i) => ({
  x: frac(i * .618034 + .33) - .5,
  speed: .09 + .28 * frac(i * .417),
  offset: frac(Math.sin(24 * i) * 4317),
  size: .0014 + .0025 * frac(i * .713),
}))
export function RainGlass({pl, w}) {
  const ref = useRef()
  const matrix = useMemo(() => new THREE.Matrix4(), [])
  useFrame(() => {
    if (!HOME.inside) return
    const mesh = ref.current
    const rain = T.season === 'winter' ? 0 : T.rain || 0
    mesh.visible = rain > .025
    if (!mesh.visible) return
    mesh.count = Math.ceil(count * Math.sqrt(rain))
    mesh.material.opacity = .28 + .45 * rain
    const t = performance.now() * .001 + pl.yaw
    for (let i = 0; i < mesh.count; i++) {
      const d = drops[i]
      const u = frac(t * d.speed + d.offset)
      const x = d.x * (w - .019) + .002 * Math.sin(9 * u + i)
      const top = .21 + Math.sqrt(.25 * w * w - x * x)
      const k = d.size * Math.min(1, u * 12, (1 - u) * 14)
      const height = k * (1.2 + 6 * u * u * d.speed / .37)
      matrix.makeScale(k, height, 1).setPosition(x, .016 + (top - .025) * (1 - u * u), 0)
      mesh.setMatrixAt(i, matrix)
    }
    mesh.instanceMatrix.needsUpdate = true
  })
  return <instancedMesh ref={ref} args={[null,null,count]} frustumCulled={false} visible={false}
    position={[pl.x,pl.y,pl.z]} rotation-y={pl.yaw}>
    <circleGeometry args={[1,8]} />
    <meshBasicMaterial color="#deeffc" transparent depthWrite={false} />
  </instancedMesh>
}
