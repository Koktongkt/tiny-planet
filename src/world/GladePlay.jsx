// What she does in the toadstool glade: sit on a mossy log, bounce on a big toadstool, pick lilac bonnets and shelf mushrooms, and at
// night gather the ring's dust. The rules are in ./gladeWork.js; this file shows them and offers the prompts. Guide: docs/toadstool-glade.md.
import * as THREE from 'three'
import React, { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { R, height, place } from '../world.js'
import { T } from '../common.jsx'
import { composeStatic } from '../props/kit.js'
import { propInstances } from '../props/instances.js'
import '../props/items/glade.js'
import { Cull } from '../zones.jsx'
import { ACT, startAct } from '../act.js'
import { GESTURE_DUR, gestureOf } from '../game/actItems.js'
import { NEAR } from '../game/near.js'
import { atPlanet } from '../game/prompt/anchors.js'
import { G, emit } from '../game/store.js'
import { giftPile } from './gifts.jsx'
import { BOUNCE } from './hop.js'
import { hopper, rustle } from './hopSeat.js'
import { depth } from './blockers.js'
import { handsFree } from './shakeTrees.jsx'
import { BIG_TOADS, BONNETS, GLADE, GLADE_BLOCKERS, HOME_S, LOGS, RING_R, SHELVES } from './gladeLayout.js'
import { dustReady, pick as takeOne, ready } from './gladeWork.js'

const REACH = .27, BOUNCES = 3 // world units from a piece's side; bounces before she settles
const ground = (n) => n.clone().multiplyScalar(R + height(n))
const { gifts, send, Gifts } = giftPile({ size: { bonnet: 1.1, shelf_mushroom: 1.1, ring_dust: 1 }, spark: { ring_dust: '#a9f0da' } })

// ---------- sitting and bouncing ----------
const boxes = GLADE_BLOCKERS.filter(b => b.what === 'gladeLog')
const logs = LOGS.map((l, i) => ({ ...l, pos: ground(l.n), box: boxes[i], fwd: boxes[i].fwd }))
const bigs = BIG_TOADS.map(t => ({ ...t, big: true, pos: ground(t.n) }))
const spores = (b) => { ACT.spark = { t0: performance.now(), pos: b.pos.clone().addScaledVector(b.n, b.top * .8), n: 12, col: '#fff0cf' } }
const seat = hopper({ landed(spot, bounce) { rustle(spot.big ? .55 : .7); if (spot.big && bounce >= 0) spores(spot) } })
export const sit = (P, i) => seat.climb(P, logs[i]), bounce = (P, i) => seat.climb(P, bigs[i], BOUNCES)

// ---------- picking ----------
const matrix = (n, spin, s) => { const at = place(n, -.006, spin); return new THREE.Matrix4().compose(at.pos, at.q, new THREE.Vector3().setScalar(HOME_S * s)) }
const inWood = (s) => matrix(s.wood.n, s.wood.spin, s.wood.s).multiply(new THREE.Matrix4().makeRotationY(s.a).setPosition(s.x, s.y, s.z))
const growing = {
  bonnet: { list: BONNETS, prop: 'gladeBonnet', name: 'the lilac bonnets', at: BONNETS.map(b => matrix(b.n, b.spin, b.s)), high: .1 },
  shelf_mushroom: { list: SHELVES, prop: 'gladeShelf', name: 'the shelf mushrooms', at: SHELVES.map(inWood), high: .02 },
}
for (const g of Object.values(growing)) g.pos = g.at.map((m, i) => new THREE.Vector3().setFromMatrixPosition(m).addScaledVector(g.list[i].n, g.high))
const dust = ground(GLADE)
export function pick(P, item, i = 0) {
  if (!handsFree(P) || !(item === 'ring_dust' ? dustReady(G.s.taken, G.s.day, T.night) : ready(G.s.taken, item, i, G.s.day))) return
  const g = growing[item], n = g ? g.list[i].n : null
  const f = n ? n.clone().sub(P.n).projectOnPlane(P.n).normalize() : P.fwd.clone(), from = g ? g.pos[i].clone() : ground(P.n).addScaledVector(f, .16).addScaledVector(P.n, .05)
  if (!takeOne(G.s.taken, item, i, G.s.day)) return
  P.target = null; P.fwd.copy(f); P.face?.copy(f); P.move = 0
  const dur = GESTURE_DUR[gestureOf(item)]; startAct('pick', { item, dur }); picked.at = performance.now() + 420
  send(item, from, from, P.n.clone(), .45, dur - .1); emit()
}
const picked = { at: 0 } // the clump leaves the ground as her hand closes on it

function offer({ P, consider }) {
  if (seat.sitting(P)) {
    const s = seat.hop.spot, at = atPlanet(s.pos, s.top + .42)
    consider(s.big ? { kind: 'ext', id: 'glade-again', icon: 'boots', verb: 'Bounce again', name: '', at, act: () => seat.again(BOUNCES), alt: { verb: 'Hop down', icon: 'boots', act: seat.down } }
      : { kind: 'ext', id: 'glade-down', icon: 'boots', verb: 'Hop down', name: '', at, act: seat.down }, 0, 1)
    return
  }
  if (!handsFree(P) || P.n.distanceToSquared(GLADE) > .1) return
  const taken = G.s.taken, day = G.s.day
  for (const [item, g] of Object.entries(growing)) g.list.forEach((s, i) => {
    const d = P.n.distanceTo(s.n) * R
    if (d < .36 && ready(taken, item, i, day)) consider({ kind: 'ext', id: `glade-${item}-${i}`, icon: item, verb: 'Pick', name: g.name, at: atPlanet(g.pos[i], .06), act: () => pick(P, item, i), alt: item === 'shelf_mushroom' && s.wood.hw ? { verb: 'Sit on the log', icon: 'boots', act: () => sit(P, s.wood.i) } : null }, d * .6, .36)
  })
  for (const l of logs) { const d = -depth(l.box, P.n); if (d < REACH) consider({ kind: 'ext', id: `glade-log-${l.i}`, icon: 'boots', verb: 'Sit', name: 'on the mossy log', at: atPlanet(l.pos, l.top + .06), act: () => sit(P, l.i) }, Math.max(0, d), REACH) }
  for (const b of bigs) { const d = P.n.distanceTo(b.n) * R - b.r; if (d < REACH) consider({ kind: 'ext', id: `glade-bounce-${b.i}`, icon: 'boots', verb: 'Bounce', name: 'on the big toadstool', at: atPlanet(b.pos, b.top + .06), act: () => bounce(P, b.i) }, Math.max(0, d), REACH) }
  const d = P.n.distanceTo(GLADE) * R
  if (d < RING_R * .72 && dustReady(taken, day, T.night)) consider({ kind: 'ext', id: 'glade-dust', icon: 'ring_dust', verb: 'Gather', name: 'the ring dust', at: atPlanet(dust, .12), act: () => pick(P, 'ring_dust') }, d * .5, RING_R)
}

/** a big toadstool's cap sinks under her and springs back */
function BigToads() {
  const refs = useRef([]), soft = useRef(bigs.map(() => ({ x: 0, v: 0 })))
  const models = useMemo(() => bigs.map(b => { const m = composeStatic(k => k.use('toadBig', new THREE.Matrix4(), { c: b.c })), at = place(b.n, -.008, b.spin); return { m, at } }), [])
  useEffect(() => () => models.forEach(({ m }) => m.traverse(o => o.isMesh && o.geometry.dispose())), [models])
  useFrame((_, dt) => bigs.forEach((b, i) => {
    const s = soft.current[i], on = seat.hop.spot === b, h = Math.min(dt, .033), goal = on ? Math.max(seat.hop.press, seat.hop.phase === 'sit' ? .12 : 0) : 0
    if (!goal && Math.abs(s.x) + Math.abs(s.v) < .002) { if (s.x) { s.x = s.v = 0; refs.current[i].scale.setScalar(HOME_S * b.s) } return }
    if (goal) { s.x += (goal - s.x) * Math.min(1, h * 30); s.v = -4 } else { s.v += (-190 * s.x - 9 * s.v) * h; s.x += s.v * h } // a wobble once she is off it
    refs.current[i].scale.set(1 + .12 * s.x, 1 - BOUNCE.squash * s.x, 1 + .12 * s.x).multiplyScalar(HOME_S * b.s)
  }))
  return models.map(({ m, at }, i) => <group key={i} ref={el => { refs.current[i] = el }} position={at.pos} quaternion={at.q} scale={HOME_S * bigs[i].s}><primitive object={m} /></group>)
}
const NONE = new THREE.Matrix4().makeScale(0, 0, 0)
/** the clumps still to pick, as one set of instances each */
function Growing({ item }) {
  const g = growing[item], shown = useRef('')
  const set = useMemo(() => propInstances(g.prop, {}, g.at, { cull: true }), [g])
  useEffect(() => () => set.children.forEach(m => m.isInstancedMesh && m.dispose()), [set])
  useFrame(() => {
    if (performance.now() < picked.at) return
    let now = ''; for (let i = 0; i < g.list.length; i++) now += ready(G.s.taken, item, i, G.s.day) ? 1 : 0
    if (now === shown.current) return
    shown.current = now
    for (const m of set.children) if (m.isInstancedMesh) { g.at.forEach((at, i) => m.setMatrixAt(i, now[i] === '1' ? at : NONE)); m.instanceMatrix.needsUpdate = true }
  })
  return <primitive object={set} />
}
export function GladePlay() {
  useEffect(() => { NEAR.add(offer); return () => { NEAR.delete(offer); seat.release() } }, [])
  useFrame((_, dt) => seat.step(dt))
  return <><Cull n={GLADE} d={13}><BigToads /><Growing item="bonnet" /><Growing item="shelf_mushroom" /></Cull><Gifts /></>
}
if (typeof window !== 'undefined') window.__glade = { sit, bounce, pick, hop: seat.hop, down: seat.down, again: seat.again, logs, bigs, growing, gifts, at: GLADE }
