// What finished stories leave about the village (lazy, in World.jsx): the stone bread on Kiko's counter, a loaf on her own step
// some mornings, and the candle in Masaru's shop from evening until morning. Each is made only while she is near.
import * as THREE from 'three'
import React, { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { G, subscribe } from '../game/store.js'
import { T } from '../common.jsx'
import { height, R } from '../world.js'
import { HOME } from '../home/state.js'
import { HOME_S } from '../beefarm/layout.js'
import { BAKERY_TABLES } from '../npc/spots.js'
import { TABLE_TOP } from '../world/bakeryTables.js'
import { SLOTS } from '../world/square.js'
import { storeTop } from '../world/storeFit.js'
import { enableOutdoorShadows } from '../world/outdoorLight.js'
import { isRainDay } from '../systems/weather.js'
import { told } from './live.js'
import { loafToday } from './things/after.js'
import { SITES, frameAt } from './things/sites.js'
import { breadOnCounter, breadOnStep, candle } from './things/remains.js'

const over = id => told(id).done != null
const frame = (n, fwd, lift) => new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(n, fwd).normalize(), n, fwd).setPosition(n.clone().multiplyScalar(R + height(n) + lift))
const { n, fwd, scale } = SLOTS.store, u = HOME_S * scale, bread = BAKERY_TABLES[1]
const KEPT = [
  { id: 'counter', n: bread.n, on: () => over('stone-bread') && 'counter', make: () => breadOnCounter(told('stone-bread').set), matrix: frame(bread.n, bread.fwd, 0).multiply(new THREE.Matrix4().makeTranslation(.117, TABLE_TOP, 0)) },
  { id: 'step', n: SITES.step.n, on: () => loafToday(G.s, isRainDay) && 'step', make: () => breadOnStep(told('stone-bread').set), matrix: frameAt(SITES.step, SITES.step.along).multiply(new THREE.Matrix4().makeTranslation(0, .008, 0)) },
  { id: 'candle', n, on: () => over('gloves') && 'candle', make: candle, when: () => T.night + T.dusk * .8 > .35, matrix: frame(n, fwd, .012).multiply(new THREE.Matrix4().makeTranslation(.066 * u, storeTop(HOME_S) * u + .003, .44 * u)) },
]
function Kept({ id, make, matrix, when }) {
  const o = useMemo(make, [make]), root = useRef()
  useEffect(() => { enableOutdoorShadows(o); return () => o.traverse(x => x.geometry?.dispose()) }, [o])
  useFrame(() => { root.current.visible = !when || when() })
  return <group ref={root} name={`story-${id}`} matrixAutoUpdate={false} matrix={matrix}><primitive object={o} /></group>
}
export default function Remains() {
  const [list, set] = useState(''), clock = useRef(0)
  const look = () => { const her = window.__player?.n; set(old => KEPT.filter(k => k.on() && her && her.distanceTo(k.n) * R < (old.includes(k.id) ? 12 : 10)).map(k => k.id).join()) }
  useEffect(() => subscribe(look), [])
  useFrame((_, dt) => {
    if ((clock.current += dt) < .5) return
    clock.current = 0
    if (!HOME.inside) look()
    if (over('stone-bread') && G.s.energy < 25) G.s.taken.tired = G.s.day // Kiko's bread knows a day that wore her out
  })
  return KEPT.filter(k => list.split(',').includes(k.id)).map(k => <Kept key={k.id} {...k} />)
}
