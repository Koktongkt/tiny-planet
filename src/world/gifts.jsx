import {activity} from '../collections/activity.js'
// Things that drop by themselves, like apples from a shaken tree: they fall, rest, then hop into her satchel. What she picks by hand uses
// gather (growing.jsx) instead. One pile per place; its scene
// draws <Gifts />. The models are the field finds' own, built when needed and freed when they are put away.
import * as THREE from 'three'
import React, { useEffect, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { fieldAsset } from '../collections/fieldSet.js'
import { ACT } from '../act.js'
import { HOME } from '../home/state.js'
import { ITEMS } from '../game/items.js'
import { G, add, toast } from '../game/store.js'

const UP = new THREE.Vector3(0, 1, 0), HIP = new THREE.Vector3(.07, .17, .02) // her satchel, in her own frame
const FALL = .42, SETTLE = .33, FLY = .42, _p = new THREE.Vector3()

/** size: item -> how much larger than its picture it is drawn; spark: item -> the colour of the sparkle as it lands */
export function giftPile({ size = {}, spark = {} } = {}) {
  const gifts = [] // { item, from, rest, n, fall, hop }: seconds after t0 when it appears and when it hops to her
  const send = (item, from, rest, n, fall, hop) => gifts.push({ item, from, rest, n, fall, hop, t0: performance.now(), text: G.s.seen[item] ? `+1 ${ITEMS[item].name}` : `New: ${ITEMS[item].name}!`, model: null, given: false })
  const give = (g) => { if (g.given) return; g.given = true; add(g.item, 1, true); G.onGather?.(g.item); G.onActivity?.('gather') }
  const drop = (g) => { if (g.model) { g.model.removeFromParent(); g.model.traverse(o => o.isMesh && o.geometry.dispose()); g.model = null } }
  function Gifts() {
    const pile = useRef()
    useEffect(() => () => { gifts.forEach(g => { give(g); drop(g) }); gifts.length = 0 }, [])
    useFrame(() => {
      for (const g of [...gifts]) {
        const e = (performance.now() - g.t0) / 1000 - g.fall; if (e < 0) continue
        if (!g.model) { g.model = fieldAsset(g.item); g.size = g.model.scale.x * (size[g.item] ?? 1.25); pile.current.add(g.model) }
        const m = g.model, k = Math.min(1, e / FALL), rest = Math.min(1, Math.max(0, (e - FALL) / SETTLE)), up = Math.min(1, Math.max(0, (e + g.fall - g.hop) / FLY)), u = up * up * (3 - 2 * up)
        m.position.copy(g.from).lerp(g.rest, k * k).addScaledVector(g.n, .05 * Math.sin(Math.PI * rest))
        m.quaternion.setFromUnitVectors(UP, g.n); m.rotateY(g.t0 % 6); if (g.from !== g.rest) m.rotateZ((1 - Math.min(1, (k + rest) / 2)) * 2.6)
        if (e >= FALL && !g.given && spark[g.item]) ACT.spark = { t0: performance.now(), pos: g.rest.clone(), n: 12, col: spark[g.item] }
        if (e >= FALL && !g.given && e < FALL+.2 && (g.item==='apple'||g.item==='gold_apple'))
          activity('fruit',.76,'Apple lands')
        if (e >= FALL) give(g)
        if (up > 0) { HOME.playerObj?.localToWorld(_p.copy(HIP)); pile.current.worldToLocal(_p); m.position.lerp(_p, u).addScaledVector(g.n, .14 * Math.sin(Math.PI * up)) }
        m.scale.setScalar(g.size * Math.min(1, k * 3 + .3) * (1 - .7 * up * up))
        if (up >= 1) { if(e + g.fall < g.hop + FLY + .2) window.__tpAudio?.play?.('bag'); toast(g.text, g.item); drop(g); gifts.splice(gifts.indexOf(g), 1) }
      }
    })
    return <group ref={pile} />
  }
  return { gifts, send, Gifts }
}
