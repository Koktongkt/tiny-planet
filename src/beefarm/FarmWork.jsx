// What she does at the bee farm each day: pick up shaken persimmons, collect honey from the hive that is ready, and leave a jar on the
// table for tomorrow's coins. The rules are in ./work.js; this file shows them and offers the prompts.
import * as THREE from 'three'
import React, { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { R, height } from '../world.js'
import { T } from '../common.jsx'
import { makeProp } from '../props/kit.js'
import { ACT, startAct } from '../act.js'
import { GESTURE_DUR, gestureOf } from '../game/actItems.js'
import { NEAR } from '../game/near.js'
import { G, add, count, emit, subscribe, take, toast } from '../game/store.js'
import '../game/itemsC.js' // the persimmon's name
import '../game/itemsHoney.js'
import { registerForageIcons } from '../art/forage/icons.jsx'
import { TALK } from '../talk/state.js'
import { atPlanet } from '../game/prompt/anchors.js'
import { HIVES, LANDINGS, TABLE, TREES, frame, pt } from './layout.js'
import { SHAKE } from './rhythm.js'
import { JAR_COINS, TREE_COUNT, TRIES, fallen, hiveReady, leaveJar, pickFruit, tableState, takeCoins, takeHoney } from './work.js'

registerForageIcons() // the persimmon's icon, which otherwise waits for a later chunk
const ground = (x, y) => { const n = pt(x, y); return n.clone().multiplyScalar(R + height(n)) }
const MAX = TREE_COUNT * TRIES, SIZE = 1.25 * 1.3 // a little larger than on the tree, so it reads in the grass
const spots = LANDINGS.map((l, i) => l.map(([x, y]) => { const pos = ground(x, y), from = pt(TREES[i].x + (x - TREES[i].x) * .8, TREES[i].y + (y - TREES[i].y) * .8); return { pos, n: pos.clone().normalize(), top: from.multiplyScalar(R + height(from) + .72 * TREES[i].s) } }))
const hives = HIVES.map(h => ({ n: pt(h.x + .1, h.y), pos: ground(h.x, h.y) })), table = { n: pt(TABLE.x, TABLE.y), pos: ground(TABLE.x, TABLE.y) }

// ---------- falling: 'i-k' -> when it lets go of the branch ----------
const FALL = .42, SETTLE = .75, falling = new Map()
export const dropFruit = (i, k) => falling.set(`${i}-${k}`, performance.now() + (SHAKE.grip + .5) * 1000)
const age = (f) => { const t = falling.get(`${f.i}-${f.k}`); return t === undefined ? Infinity : (performance.now() - t) / 1000 }

let busy = false // one pickup at a time
function pick(item, pos, done) { // her gesture for the item; it lands in the bag as she straightens up
  if (busy) return; busy = true
  startAct('pick', { item, dur: GESTURE_DUR[gestureOf(item)], spark: pos, sparkDelay: 280, sparkN: 12, sparkCol: 'gold', sound: 'pick' })
  setTimeout(() => { busy = false; if (!done()) return; add(item); if(item==='honey')G.fieldHarvest?.('apiary'); G.onGather?.(item); G.onActivity?.('gather') }, 900)
}
function offer({ P, consider }) {
  if (busy || ACT.kind || P.marketSeat || P.h > .04 || P.rowing || P.sailing || P.moveTrolley || TALK.open || G.ui.lock || window.__bike?.shown?.() || window.__scRide?.riding) return
  if (P.n.distanceToSquared(table.n) > .36) return
  const s = G.s, far = (n) => P.n.distanceTo(n) * R
  for (const f of now.fruit) { const at = spots[f.i][f.k], d = far(at.n); if (d < .4 && age(f) > SETTLE) consider({ kind: 'ext', id: `farm-fruit-${f.i}-${f.k}`, icon: 'persimmon', verb: 'Pick up', name: 'a persimmon', at: atPlanet(at.pos, .13), act: () => pick('persimmon', at.pos, () => pickFruit(G.s.taken, f.i, f.k, G.s.day)) }, d * .6, .4) }
  hives.forEach((h, i) => { const d = far(h.n); if (d > .46 || !now.honey[i]) return
    const wet = (T.rain || 0) > .35
    consider({ kind: 'ext', id: 'farm-hive-' + i, icon: 'honey', verb: wet ? 'Look in on' : 'Collect', name: wet ? 'the bees' : 'a jar of honey', at: atPlanet(h.pos, .56),
      act: () => wet ? toast('The bees are home from the rain. The honey will keep.', 'honey', 3000) : pick('honey', h.pos, () => takeHoney(G.s.taken, i, G.s.day)) }, d, .46) })
  const d = far(table.n); if (d > .52) return
  if (now.table === 'coins') consider({ kind: 'ext', id: 'farm-table-coins', icon: 'coin', verb: 'Collect', name: `${JAR_COINS} coins for the honey`, at: atPlanet(table.pos, .42), act: () => { const n = takeCoins(G.s.taken, G.s.day); if (n) { startAct('pick', { item: 'coin', dur: .7, sound: 'pick' }); add('coin', n) } } }, d, .52)
  else if (now.table === 'empty' && s.inv.honey > 0) consider({ kind: 'ext', id: 'farm-table-leave', icon: 'honey', verb: 'Leave', name: 'a jar of honey', at: atPlanet(table.pos, .42),
    act: () => { if (count('honey') < 1 || !leaveJar(G.s.taken, G.s.day)) return; take('honey'); startAct('place'); toast('Left on the table. A neighbour will buy it by morning.', 'honey', 3200); emit() } }, d, .52)
}

// today's state, refreshed when the save changes (never per frame)
const now = { fruit: [], honey: [false, false, false], table: 'empty', stale: true }
function refresh() { const { taken, day } = G.s; now.stale = false; now.fruit = fallen(taken, day); now.honey = HIVES.map((_, h) => hiveReady(taken, h, day)); now.table = tableState(taken, day) }

const put = (id, m, x, y, z) => { const g = makeProp(id); g.matrixAutoUpdate = false; g.matrix.copy(m).multiply(new THREE.Matrix4().makeTranslation(x, y, z)); return g }
const _o = new THREE.Object3D(), UP = new THREE.Vector3(0, 1, 0)
export function FarmWork() {
  const body = useRef(), ink = useRef()
  const art = useMemo(() => { const parts = makeProp('fallen-persimmon').children.filter(m => m.isMesh && m.material.type !== 'MeshBasicMaterial'), at = frame(TABLE.x, TABLE.y, TABLE.fx, TABLE.fy)
    return { fruit: parts.find(m => !m.userData.outline), line: parts.find(m => m.userData.outline), jars: HIVES.map(h => put('honey-jar', frame(h.x, h.y, h.x + 1, h.y + h.turn), .108, .11, .098)), sold: put('honey-coins', at, .015, .16, .072), left: put('honey-jar', at, .03, .16, .07) } }, [])
  useEffect(() => { now.stale = true; NEAR.add(offer); const off = subscribe(() => { now.stale = true }); return () => { NEAR.delete(offer); off() } }, [])
  useEffect(() => { for (const m of [body.current, ink.current]) m.boundingSphere = new THREE.Sphere(pt(.9, -1.1).multiplyScalar(R + .5), 2.9) }, [])
  useFrame(() => {
    if (now.stale) refresh()
    art.jars.forEach((j, h) => { j.visible = now.honey[h] }); art.sold.visible = now.table === 'coins'; art.left.visible = now.table === 'jar'
    const b = body.current, l = ink.current; b.visible = l.visible = now.fruit.length > 0; if (!b.visible) return
    let n = 0
    for (const f of now.fruit) { const s = spots[f.i][f.k], t = age(f); if (t < 0) continue
      const k = Math.min(1, t / FALL), hop = t > FALL && t < SETTLE ? .045 * Math.sin((t - FALL) / (SETTLE - FALL) * Math.PI) : 0 // down, one small hop, and a roll to a stop
      _o.position.copy(s.top).lerp(s.pos, k * k); if (k === 1) _o.position.copy(s.pos).addScaledVector(s.n, hop)
      _o.quaternion.setFromUnitVectors(UP, s.n); _o.rotateY(f.i * 1.9 + f.k * 2.3); _o.rotateZ(t < SETTLE ? (t - SETTLE) * 3.2 : 0); _o.scale.setScalar(SIZE); _o.updateMatrix(); b.setMatrixAt(n, _o.matrix); l.setMatrixAt(n++, _o.matrix)
      if (t > SETTLE && t < Infinity) falling.delete(`${f.i}-${f.k}`) }
    b.count = l.count = n; b.instanceMatrix.needsUpdate = l.instanceMatrix.needsUpdate = true
  })
  return <><instancedMesh ref={body} args={[art.fruit.geometry, art.fruit.material, MAX]} visible={false} /><instancedMesh ref={ink} args={[art.line.geometry, art.line.material, MAX]} visible={false} />
    {art.jars.map((j, i) => <primitive key={i} object={j} />)}<primitive object={art.sold} /><primitive object={art.left} /></>
}
