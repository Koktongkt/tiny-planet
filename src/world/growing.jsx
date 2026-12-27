// Clumps she can pick, still growing: one set of instances per kind, and a picked one is gone until it grows back. The place keeps the
// rules (gladeWork.js, heatherWork.js) and offers the prompts; this only draws what is still there.
import * as THREE from 'three'
import React, { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { propInstances } from '../props/instances.js'

const NONE = new THREE.Matrix4().makeScale(0, 0, 0)
/** at: where each one stands (matrices). there(i): is it still growing? hold.at: leave the picture alone until then (performance.now()) */
export function Growing({ prop, at, there, hold }) {
  const shown = useRef('')
  const set = useMemo(() => propInstances(prop, {}, at, { cull: true }), [prop, at])
  useEffect(() => () => set.children.forEach(m => m.isInstancedMesh && m.dispose()), [set])
  useFrame(() => {
    if (performance.now() < hold.at) return
    let now = ''; for (let i = 0; i < at.length; i++) now += there(i) ? 1 : 0
    if (now === shown.current) return
    shown.current = now
    for (const m of set.children) if (m.isInstancedMesh) { at.forEach((a, i) => m.setMatrixAt(i, now[i] === '1' ? a : NONE)); m.instanceMatrix.needsUpdate = true }
  })
  return <primitive object={set} />
}
