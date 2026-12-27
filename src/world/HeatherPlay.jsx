// What she does at the heather rocks: hop up a tall stone stack, sit on top and look out; pick heather, cloudberries, and the one white
// heather that flowers somewhere new each morning. The rules are in ./heatherWork.js. Guide: docs/heather-rocks.md.
import * as THREE from 'three'
import React, { useEffect } from 'react'
import { useFrame } from '@react-three/fiber'
import { R, height, place } from '../world.js'
import '../props/items/heather.js'
import { Cull } from '../zones.jsx'
import { startAct } from '../act.js'
import { GESTURE_DUR, gestureOf } from '../game/actItems.js'
import { NEAR } from '../game/near.js'
import { atPlanet } from '../game/prompt/anchors.js'
import { G, emit } from '../game/store.js'
import { giftPile } from './gifts.jsx'
import { Growing } from './growing.jsx'
import { hopper, rustle } from './hopSeat.js'
import { handsFree } from './shakeTrees.jsx'
import { CLIMB, HEATH, HOME_S, TORS, WAYS, heathPoint } from './heatherLayout.js'
import { CLOUDBERRIES, SPRIGS, WHITES } from './heatherFlora.js'
import { pick as takeOne, ready } from './heatherWork.js'

const REACH = .3 // world units from the first stone's side
const { gifts, send, Gifts } = giftPile({ size: { heather: 1.1, white_heather: 1.1, cloudberry: 1.1 } })

// ---------- climbing ----------
// where the top of each stone really is: the stacks stand upright on a slope, so the ground falls away under some stones
const LOOK = heathPoint(-.4, -3) // she sits facing down the hillside
const onTop = (t, x, z, top) => { const { pos, q } = place(t.n, -.03, t.spin), p = new THREE.Vector3(x, top, z).multiplyScalar(t.s).applyQuaternion(q).add(pos), n = p.clone().normalize(); return { n, top: p.length() - R - height(n) } }
const tors = TORS.map((t, i) => {
  const way = CLIMB.map(([x, z, top]) => onTop(t, x, z, top)), view = LOOK.clone().sub(t.n).projectOnPlane(t.n).normalize()
  // from the middle of the top she sits down near its edge, so her legs hang over
  const dir = view.clone().applyQuaternion(place(t.n, 0, t.spin).q.invert()), out = .31 - .1 / t.s, seat = onTop(t, CLIMB[3][0] + dir.x * out, CLIMB[3][1] + dir.z * out, CLIMB[3][2] - .014)
  return { ...t, i, ...seat, steps: way, first: WAYS[i][0], pos: t.n.clone().multiplyScalar(R + height(t.n)), view, door: way[0].n.clone().multiplyScalar(R + height(way[0].n) + way[0].top) }
})
const tap = (vol) => window.__tpAudio?.fx?.('step_stone', { delay: 0, vol })
const seat = hopper({ stepped: () => tap(.7), landed: () => { rustle(.5); window.__camBehind?.(); window.__camShot = 'lookout' } }) // the view opens out in front of her as she sits
export const climb = (P, i) => seat.climb(P, tors[i])

// ---------- picking ----------
const matrix = ({ n, spin, s }) => { const at = place(n, -.006, spin); return new THREE.Matrix4().compose(at.pos, at.q, new THREE.Vector3().setScalar(HOME_S * s)) }
const growing = {
  heather: { list: SPRIGS, prop: 'heathSprigs', name: 'the tall heather', high: .16 },
  cloudberry: { list: CLOUDBERRIES, prop: 'cloudberries', name: 'the cloudberries', high: .16 },
  white_heather: { list: WHITES, prop: 'heathWhite', name: 'the lucky white heather', high: .16 },
}
const picked = { at: 0 } // the clump leaves the ground as her hand closes on it
for (const [item, g] of Object.entries(growing)) {
  g.at = g.list.map(matrix); g.pos = g.at.map((m, i) => new THREE.Vector3().setFromMatrixPosition(m).addScaledVector(g.list[i].n, g.high))
  g.there = (i) => ready(G.s.taken, item, i, G.s.day, g.list.length)
}
export function pick(P, item, i) {
  const g = growing[item]; if (!handsFree(P) || !g.there(i)) return
  takeOne(G.s.taken, item, i, G.s.day, g.list.length)
  const f = g.list[i].n.clone().sub(P.n).projectOnPlane(P.n).normalize(), from = g.pos[i].clone()
  P.target = null; P.fwd.copy(f); P.face?.copy(f); P.move = 0
  const dur = GESTURE_DUR[gestureOf(item)]; startAct('pick', { item, dur }); picked.at = performance.now() + 420
  send(item, from, from, P.n.clone(), .45, dur - .1); emit()
}

function offer({ P, consider }) {
  if (seat.sitting(P)) { const s = seat.hop.spot; consider({ kind: 'ext', id: 'heath-down', icon: 'boots', verb: 'Hop down', name: '', at: atPlanet(s.pos, s.top + .42), act: seat.down }, 0, 1); return }
  if (!handsFree(P) || P.n.distanceToSquared(HEATH) > .1) return
  for (const [item, g] of Object.entries(growing)) g.list.forEach((s, i) => {
    const d = P.n.distanceTo(s.n) * R
    if (d < .36 && g.there(i)) consider({ kind: 'ext', id: `heath-${item}-${i}`, icon: item, verb: 'Pick', name: g.name, at: atPlanet(g.pos[i], .08), act: () => pick(P, item, i) }, d * .6, .36)
  })
  for (const t of tors) { const d = P.n.distanceTo(t.first.n) * R - t.first.r; if (d < REACH) consider({ kind: 'ext', id: `heath-climb-${t.i}`, icon: 'boots', verb: 'Climb', name: 'the stones', at: atPlanet(t.door, .1), act: () => climb(P, t.i) }, Math.max(0, d), REACH) }
}
export function HeatherPlay() {
  useEffect(() => { NEAR.add(offer); return () => { NEAR.delete(offer); seat.release() } }, [])
  useFrame((_, dt) => seat.step(dt))
  return <><Cull n={HEATH} d={13}>{Object.entries(growing).map(([item, g]) => <Growing key={item} prop={g.prop} at={g.at} there={g.there} hold={picked} />)}</Cull><Gifts /></>
}
if (typeof window !== 'undefined') window.__heath = { climb, pick, hop: seat.hop, down: seat.down, tors, growing, gifts, at: HEATH }
