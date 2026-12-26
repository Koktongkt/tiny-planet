// Draws the birch grove (birchGrove.js holds its layout; App.jsx registers its blockers): the birches as swaying, seasonal tree
// instances, the mossy boulders as one body and one outline, and the flower drifts under the meadow's own rule.
import React, { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { R, place } from '../world.js'
import { composeStatic } from '../props/kit.js'
import '../art/trees/birch.js'
import { Cull } from '../zones.jsx'
import { TreeSet } from './TreeSet.jsx'
import { wildflowers, flowerDetail } from './MeadowField.jsx'
import { BirchChop } from './BirchChop.jsx'
import { BIRCHES, BOULDERS, GROVE } from './birchGrove.js'
import { groveFlowers } from './groveFlora.js'

const SETS = Object.entries(BIRCHES.reduce((o, t) => { (o[t.id] ||= []).push({ ...place(t.n, -.02, t.spin), s: t.s }); return o }, {}))

// each stone: x, z, half width, turn, mossy
const STONES = [[[0, 0, .2, 0, 1], [.23, .1, .105, 1.3, 1], [-.2, .15, .065, 2, 0]], [[0, 0, .14, 0, 1], [-.16, .09, .075, 2, 1]], [[0, 0, .085, 0, 1], [.1, .06, .045, 0, 0]]]
/** the boulders round the grove's middle (ink fades by the distance to a mesh's origin: hull.js) */
export function groveBoulders() {
  const stone = new THREE.DodecahedronGeometry(1, 1), cap = new THREE.SphereGeometry(1, 14, 8), tuft = new THREE.SphereGeometry(1, 9, 6)
  const middle = GROVE.clone().multiplyScalar(R), scale = new THREE.Vector3()
  const model = composeStatic(k => { for (const b of BOULDERS) {
    const at = place(b.n, -.02, b.spin)
    for (const [x, z, s, turn, moss] of STONES[b.look]) {
      const a = b.seed + turn, frame = new THREE.Matrix4().compose(at.pos.clone().sub(middle), at.q, scale.setScalar(b.s)).multiply(new THREE.Matrix4().makeRotationY(a).setPosition(x, 0, z))
      k.within(frame, () => {
        k.add(stone, [0, .24 * s, 0], '#a19b89', { scale: [s, .68 * s, .9 * s], shade: .2 })
        if (!moss) return
        k.add(cap, [.02 * s, .69 * s, 0], '#8fa84e', { scale: [.8 * s, .28 * s, .72 * s], hi: .2 })
        for (let j = 0; j < 6; j++) { const t = j * 1.05 + a, q = .66 + .1 * Math.sin(j * 7) // the moss runs down the sides
          k.add(tuft, [q * s * Math.sin(t), (.6 - .08 * (j % 3)) * s, q * .9 * s * Math.cos(t)], j % 3 ? '#8fa84e' : '#aabf62', { scale: [.24 * s, .17 * s, .21 * s], rot: [0, t, 0], out: false }) }
      })
    }
  } })
  model.position.copy(middle); stone.dispose(); cap.dispose(); tuft.dispose()
  return model
}
const release = (o) => o.traverse(m => m.isMesh && m.geometry.dispose())

function Flowers() {
  const blooms = useMemo(() => wildflowers(groveFlowers(), groveFlowers()), [])
  useEffect(() => () => blooms.traverse(m => { if (m.isInstancedMesh) { m.userData.close.dispose(); m.userData.far?.dispose(); m.material.dispose(); m.dispose() } }), [blooms])
  useFrame(() => flowerDetail(blooms))
  return <primitive object={blooms} />
}
export default function BirchGrove() {
  const trees = useRef(), boulders = useMemo(groveBoulders, [])
  useEffect(() => () => release(boulders), [boulders])
  return <>
    <group ref={trees}>{SETS.map(([id, items]) => <TreeSet key={id} id={id} items={items} />)}</group>
    <BirchChop trees={trees} />
    <Cull n={GROVE} d={13}><primitive object={boulders} /><Flowers /></Cull>
  </>
}
