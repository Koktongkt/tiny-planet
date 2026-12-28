import React, { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { PAL, PATTERNS } from '../props/kit.js'
import { HOME } from './state.js'
import { G } from '../game/store.js'
import { columns, rows, drape, quiltState } from '../props/items/quilt.js'

function cloth() {
  const g = new THREE.PlaneGeometry(.48, .48, columns, rows)
  const color = new THREE.Color(PAL.quilt), cream = new THREE.Color(PAL.cream)
  const tint = new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3)
  const uv = g.attributes.uv
  for (let i = 0; i < tint.count; i++) {
    const hem = i < 5 * (columns + 1)
    const c = hem ? cream : color
    tint.setXYZ(i, c.r, c.g, c.b)
    uv.setXY(i, hem ? .75 : 5 * uv.getX(i), hem ? .75 : 5 * uv.getY(i))
  }
  g.setAttribute('color', tint)
  drape(g.attributes.position, 0, 0, 0, 0)
  g.computeVertexNormals()
  return g
}

// The frame stays in the static room batch. This child follows the exact
// same transform and only updates its mesh when the fabric changes.
export function Bedding({ placement }) {
  const quilt = useMemo(cloth, [])
  const last = useRef({ breath: 0, tuck: 0, fold: 0, rumple: 0, shake: 0 })
  useFrame(() => {
    if (!HOME.inside) return
    const p = HOME.pose
    const tuck = p?.tuck ?? 0, fold = p?.fold ?? 0
    const rumple = p?.rumple ?? quiltState(G.s.home), shake = p?.shake ?? 0
    const breath = p?.closed && tuck ? p.closed * Math.sin(p.time * 1.6) : 0
    const prev = last.current
    if (prev.tuck === tuck && prev.fold === fold && prev.rumple === rumple && prev.shake === shake && prev.breath === breath) return
    Object.assign(prev, { tuck, fold, rumple, shake, breath })
    drape(quilt.attributes.position, tuck, fold, rumple, shake, breath)
    quilt.attributes.position.needsUpdate = true
    quilt.computeVertexNormals()
  })
  return <group position={[placement.x, 0, placement.z]} rotation-y={placement.yaw}>
    <mesh name="bed.quilt" geometry={quilt} material={PATTERNS.gingham} />
  </group>
}
