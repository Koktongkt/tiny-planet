// Draws the apple orchard (orchardLayout.js holds its layout; App.jsx registers its blockers): the apple trees as swaying, seasonal
// tree instances, the hay, fence, baskets and crates as one body and one outline, and the flower drifts under the meadow's own rule.
import React, { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { R, place } from '../world.js'
import { composeStatic } from '../props/kit.js'
import '../art/trees/apple.js'
import '../props/items/hay.js'
import '../props/items/orchard.js'
import { Cull } from '../zones.jsx'
import { TreeSet } from './TreeSet.jsx'
import { wildflowers, flowerDetail } from './MeadowField.jsx'
import { OrchardPlay } from './OrchardPlay.jsx'
import { APPLE_TREES, BALES, ORCHARD, PIECES, RAILS } from './orchardLayout.js'
import { orchardFlowers } from './orchardFlora.js'

const HOME_S = 1.25
const SETS = Object.entries(APPLE_TREES.reduce((o, t) => { (o[t.id] ||= []).push({ ...place(t.n, -.02, t.spin), s: t.s }); return o }, {}))

/** everything that stands still, around the orchard's middle (ink fades by the distance to a mesh's origin: hull.js) */
export function orchardPieces() {
  const middle = ORCHARD.clone().multiplyScalar(R), scale = new THREE.Vector3()
  const model = composeStatic(k => {
    const put = (id, { n, spin, s = 1 }, o) => { const at = place(n, -.008, spin); k.use(id, new THREE.Matrix4().compose(at.pos.sub(middle), at.q, scale.setScalar(HOME_S * s)), { lo: [12, 8], ...o }) }
    for (const b of BALES) put('hayBale', { ...b, s: 1 / HOME_S }, { seed: b.i }) // its size is in world units already
    for (const p of PIECES) put(p.id, p)
    for (const r of RAILS) put('railBay', r, { end: r.end })
  })
  model.position.copy(middle)
  return model
}
const release = (o) => o.traverse(m => m.isMesh && m.geometry.dispose())

function Flowers() {
  const blooms = useMemo(() => { const items = orchardFlowers(); return wildflowers(items, items) }, [])
  useEffect(() => () => blooms.traverse(m => { if (m.isInstancedMesh) { m.userData.close.dispose(); m.userData.far?.dispose(); m.material.dispose(); m.dispose() } }), [blooms])
  useFrame(() => flowerDetail(blooms))
  return <primitive object={blooms} />
}
export default function AppleOrchard() {
  const trees = useRef(), pieces = useMemo(orchardPieces, [])
  useEffect(() => () => release(pieces), [pieces])
  return <>
    <group ref={trees}>{SETS.map(([id, items]) => <TreeSet key={id} id={id} items={items} />)}</group>
    <OrchardPlay trees={trees} />
    <Cull n={ORCHARD} d={13}><primitive object={pieces} /><Flowers /></Cull>
  </>
}
