// The keepsake shelf, wide, on the bath's side wall (lazy; it lives in the cottage's own group). Each finished story leaves its thing here.
// Walking up to it moves the view close, and each thing can be touched: ShelfCard.jsx. Shapes: things/keepsakes.js
import React, { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { MAT, compose } from '../props/kit.js'
import { G, emit, subscribe } from '../game/store.js'
import { HOME } from '../home/state.js'
import { inBath, useSeeThrough } from '../home/interior.jsx'
import { atRoom } from '../game/prompt/anchors.js'
import { actLocked, blip } from '../act.js'
import { cards } from './index.js'
import { shelf } from './live.js'
import { kept } from './rules.js'
import { AT, STAND, TURN, buildShelf } from './things/keepsakes.js'

const PAL = { back: '#e6b888', board: '#c98a55', side: '#b9763f', jar: '#cfe3dc' }, INDOORS = 5 // the layer the room's camera sees
const things = () => kept(G.s, cards).map(c => [c.thing, G.s.stories[c.id].set])

function Model({ list }) {
  const o = useMemo(() => compose(k => buildShelf(k, JSON.parse(list)), PAL), [list]), group = useRef()
  useEffect(() => { o.traverse(x => x.layers.enable(INDOORS)); return () => o.traverse(x => { x.geometry?.dispose(); if (x.isMesh && x.material.isMeshToonMaterial && x.material !== MAT) x.material.dispose() }) }, [o])
  useSeeThrough(group, inBath) // it hangs on the bath's wall, so it fades with it
  return <group ref={group} position={AT} rotation-y={TURN} name="keepsake-shelf"><primitive object={o} /></group>
}

let walk = null
/** she walks up to it, turns, and looks */
function look() {
  if (HOME.busy || G.ui.panel || walk) return
  HOME.cancelIdle?.()
  const w = {}; if (HOME.walkTo(...STAND, w)) walk = w; else arrive()
}
function arrive() { if (HOME.inside && !HOME.busy && !G.ui.panel) { blip('pick'); G.ui.panel = 'keepsakes'; emit() } }

HOME.near.push(consider => {
  if (!HOME.inside || HOME.busy || HOME.pose || walk || G.ui.lock || actLocked()) return
  const d = Math.hypot(HOME.hp.x - STAND[0], Math.max(0, Math.abs(HOME.hp.z - STAND[1]) - .18)) // anywhere along it
  if (d < .3) consider({ kind: 'ext', inside: true, id: 'keepsakes', at: atRoom(AT[0], AT[2], .7), icon: 'shelf', verb: 'Look at', name: 'the shelf', act: look }, d, .3)
})

export default function Shelf() {
  const [list, set] = useState(() => JSON.stringify(things()))
  useEffect(() => subscribe(() => set(JSON.stringify(things()))), [])
  useFrame(() => { if (walk?.status) { const { status } = walk; walk = null; if (status === 'arrived') arrive() } })
  return <Model key={list} list={list} />
}
if (typeof window !== 'undefined') window.__shelf = { look, shelf }
