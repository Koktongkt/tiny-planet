// Clumps she can pick, still growing: one set of instances per kind, and a picked one is gone until it grows back. The place keeps the
// rules (gladeWork.js, heatherWork.js) and offers the prompts; this draws what is still there, and `gather` is how she picks one.
import * as THREE from 'three'
import React, { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { propInstances } from '../props/instances.js'
import { ACT } from '../act.js'
import { G, add } from '../game/store.js'

const NONE = new THREE.Matrix4().makeScale(0, 0, 0)
/** her usual pick-up (collections/satchel.js): she lifts it in her hand and tucks it into her satchel, and it is hers as it goes in.
 *  take: marks it as picked; false if somebody beat her to it */
export function gather(item, n, take, i = 0) {
  G.gatherAt?.(item, n, () => { if (!take()) return; add(item); G.onGather?.(item); G.onActivity?.('gather') })
  hand.item = item; hand.i = i
}
const hand = { item: '', i: 0 }
/** has her hand just closed on this one? */
export const inHand = (item, i = 0) => hand.item === item && hand.i === i && ACT.stow?.sp.item === item && !!ACT.stow.gripped
/** at: where each one stands (matrices). there(i): is it still growing? It leaves the ground as her hand closes on it */
export function Growing({ item, prop, at, there }) {
  const shown = useRef('')
  const set = useMemo(() => propInstances(prop, {}, at, { cull: true }), [prop, at])
  useEffect(() => () => set.children.forEach(m => m.isInstancedMesh && m.dispose()), [set])
  useFrame(() => {
    let now = ''; for (let i = 0; i < at.length; i++) now += there(i) && !inHand(item, i) ? 1 : 0
    if (now === shown.current) return
    shown.current = now
    for (const m of set.children) if (m.isInstancedMesh) { at.forEach((a, i) => m.setMatrixAt(i, now[i] === '1' ? a : NONE)); m.instanceMatrix.needsUpdate = true }
  })
  return <primitive object={set} />
}
