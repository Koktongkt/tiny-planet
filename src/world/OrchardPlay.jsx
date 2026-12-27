// What she does in the apple orchard: shake a tree for apples (the picture is shakeTrees.jsx), climb onto a hay bale and hop down again,
// and pull a bundle of hay. The rules are in ./orchardWork.js; this file shows them and offers the prompts. Guide: docs/orchard.md.
import * as THREE from 'three'
import React, { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { R, height, place } from '../world.js'
import { RAMP } from '../props/kit.js'
import { fieldAsset } from '../collections/fieldSet.js'
import { ACT, startAct } from '../act.js'
import { HOME } from '../home/state.js'
import { GESTURE_DUR } from '../game/actItems.js'
import { ITEMS } from '../game/items.js'
import { NEAR } from '../game/near.js'
import { atPlanet } from '../game/prompt/anchors.js'
import { G, add, emit, toast } from '../game/store.js'
import { SHAKE } from '../beefarm/rhythm.js'
import { MARKET_SEAT_TOP, takeMarketSeat } from './marketSeat.js'
import { depth, insideBlocker } from './blockers.js'
import { handsFree, shaker } from './shakeTrees.jsx'
import { BALES, BIG_TREES, ORCHARD, ORCHARD_BLOCKERS } from './orchardLayout.js'
import { HOP, hasHay, hopAt, pullHay, shakeApple, triesLeft } from './orchardWork.js'

const UP = new THREE.Vector3(0, 1, 0), HIP = new THREE.Vector3(.07, .17, .02) // her satchel, in her own frame
const REACH = .27, STRAWS = 16 // world units from a bale's side; loose straws in one puff
const ground = (n) => n.clone().multiplyScalar(R + height(n))
const smooth = THREE.MathUtils.smoothstep

// ---------- things on their way into the satchel: { item, from, rest, n, fall, hop } (seconds after t0) ----------
const FALL = .42, SETTLE = .33, FLY = .42
const gifts = []
const send = (item, from, rest, n, fall, hop) => gifts.push({ item, from, rest, n, fall, hop, t0: performance.now(), text: G.s.seen[item] ? `+1 ${ITEMS[item].name}` : `New: ${ITEMS[item].name}!`, model: null, given: false })
function give(g) { if (g.given) return; g.given = true; add(g.item, 1, true); G.onGather?.(g.item); G.onActivity?.('gather') }

// ---------- apples ----------
const LANDINGS = [[.27, .1], [-.27, .1], [.3, -.1], [-.3, -.1], [.2, .3], [-.2, .3]] // to her side, toward her (world units from the trunk)
const trees = BIG_TREES.map(t => ({ ...t, pos: ground(t.n), hold: t.bark + .092 }))
const apples = shaker({
  id: 'apple-tree-', icon: 'apple', name: 'the apple tree', item: 'apple_tree', trees, left: triesLeft, shake: shakeApple,
  dropped({ item }, t, P) {
    if (!item) return
    const out = P.n.clone().sub(t.n).projectOnPlane(t.n).normalize(), side = out.clone().cross(t.n)
    // it lands beside her, clear of the trunk and of anything standing there
    const spot = ([along, toward]) => t.n.clone().addScaledVector(out, toward / R).addScaledVector(side, along / R).normalize()
    const n = LANDINGS.map(spot).find(p => !insideBlocker(p, { grow: .05 })) || spot([0, .42]), rest = ground(n)
    send(item, rest.clone().addScaledVector(n, .72 * t.s), rest, n, SHAKE.grip + .5, SHAKE.dur + .1)
  },
})

// ---------- hay ----------
const boxes = ORCHARD_BLOCKERS.filter(b => b.what === 'hayBale')
const bales = BALES.map((b, i) => ({ ...b, pos: ground(b.n), box: { ...boxes[i], hw: b.hw, hd: b.hd }, fwd: new THREE.Vector3(0, 0, 1).applyQuaternion(place(b.n, 0, b.spin).q) }))
const hop = { bale: null, P: null, phase: null, t: 0, from: new THREE.Vector3(), seat: new THREE.Vector3(), n: new THREE.Vector3(), out: new THREE.Vector3(), turn: new THREE.Vector3(), rest: 0 }
const puff = { at: new THREE.Vector3(), n: new THREE.Vector3(), t0: -1e9 }
const straw = (at, n) => { puff.at.copy(at); puff.n.copy(n); puff.t0 = performance.now() }
const rustle = (vol = .8) => { for (const d of [0, .09, .2]) window.__tpAudio?.fx?.('step_grass', { delay: d, vol: vol - d * 2 }) }

const _hop = {}
// Legs over the hay: knees up while she hops, then heels resting on the bale with a slow, happy kick.
function sitOnHay(B, t, w) {
  const air = hop.phase === 'sit' ? 0 : _hop.bend || 0, round = hop.bale?.round ? 1 : 0, kick = hop.phase === 'sit' ? .13 : 0
  for (const [k, s] of [['L', -1], ['R', 1]]) {
    B['th' + k].rotation.x -= (.12 * round + .3 * air) * w
    B['sh' + k + 'n'].rotation.x -= (.62 * round - .5 * air + kick * Math.sin(t * 2.3 + s * 1.3)) * w
  }
  B.head.rotation.y += .16 * Math.sin(t * .5) * w
  B.head.rotation.x -= .07 * w
}
export function climb(P, i) {
  const b = bales[i]; if (hop.phase || !handsFree(P)) return
  const away = P.n.clone().sub(b.n).projectOnPlane(b.n).normalize()
  hop.out.copy(b.fwd).multiplyScalar(away.dot(b.fwd) < 0 ? -1 : 1) // she sits facing the side she came from
  hop.from.copy(P.n); hop.turn.copy(P.fwd)
  hop.seat.copy(b.n).addScaledVector(hop.out, (b.round ? .01 : .035) / R).normalize(); hop.n.copy(P.n)
  P.target = null
  takeMarketSeat(P, { n: hop.n, bench: hop.n, fwd: P.fwd.clone(), top: FLOOR, pose: sitOnHay, leave: hopDown })
  if (!P.marketSeat) return
  Object.assign(hop, { bale: b, P, phase: 'up', t: 0 }); rustle(.5)
}
const FLOOR = MARKET_SEAT_TOP - .063 // the seat height that leaves her feet where they stand
export function hopDown() { if (hop.phase === 'sit') { hop.phase = 'down'; hop.t = 0; rustle(.4) } }
function release() { if (hop.P?.marketSeat?.leave === hopDown) { hop.P.n.copy(hop.from); hop.P.marketSeat = null } hop.phase = hop.P = hop.bale = null }
function stepHop(dt) {
  const { P, bale } = hop; if (!hop.phase) return
  if (P.marketSeat?.leave !== hopDown || HOME.inside || HOME.alt) return release()
  hop.t += Math.min(dt, .05)
  const seat = P.marketSeat, up = hop.phase === 'up', dur = up ? HOP.up : HOP.down, k = hop.phase === 'sit' ? 1 : Math.min(1, hop.t / dur)
  hopAt(up ? k : hop.phase === 'down' ? 1 - k : 1, bale.top - .012 - FLOOR, _hop)
  hop.n.copy(hop.from).lerp(hop.seat, _hop.along).normalize(); P.n.copy(hop.n); seat.n = seat.bench = hop.n
  seat.top = FLOOR + _hop.high
  if (up) P.fwd.copy(hop.turn).applyAxisAngle(P.n, signed(hop.turn, hop.out, P.n) * smooth(k, .1, .85)).projectOnPlane(P.n).normalize() // she turns in the air to sit facing out
  P.face?.copy(P.fwd)
  if (k < 1 || hop.phase === 'sit') return
  if (up) { hop.phase = 'sit'; hop.t = 0; straw(bale.pos.clone().addScaledVector(bale.n, bale.top), bale.n); rustle(); emit() } else release()
}
const _c = new THREE.Vector3()
const signed = (a, b, n) => Math.atan2(_c.crossVectors(a, b).dot(n), a.dot(b))

export function pull(P, i) {
  const b = bales[i]; if (!handsFree(P) || !hasHay(G.s.taken, i, G.s.day)) return
  const f = b.n.clone().sub(P.n).projectOnPlane(P.n).normalize(), hands = ground(P.n).addScaledVector(f, .15).addScaledVector(P.n, .16)
  if (!pullHay(G.s.taken, i, G.s.day)) return
  P.target = null; P.fwd.copy(f); P.face?.copy(f); P.move = 0
  startAct('pick', { item: 'hay', dur: GESTURE_DUR.pull, sound: false }); rustle()
  setTimeout(() => straw(hands, P.n), 620)
  send('hay', hands, hands, P.n.clone(), .5, GESTURE_DUR.pull - .1); emit()
}
function offer({ P, consider }) {
  if (hop.phase === 'sit' && P.marketSeat?.leave === hopDown) { consider({ kind: 'ext', id: 'hay-down', icon: 'boots', verb: 'Hop down', name: '', at: atPlanet(hop.bale.pos, hop.bale.top + .42), act: hopDown }, 0, 1); return }
  if (!handsFree(P) || P.n.distanceToSquared(ORCHARD) > .12) return
  let best = null, near = REACH
  for (const b of bales) { const d = -depth(b.box, P.n); if (d < near) { near = d; best = b } }
  if (!best) return
  consider({ kind: 'ext', id: `hay-${best.i}-${hasHay(G.s.taken, best.i, G.s.day)}`, icon: 'hay', verb: 'Climb', name: 'the hay bale', at: atPlanet(best.pos, best.top + .06), act: () => climb(P, best.i),
    alt: hasHay(G.s.taken, best.i, G.s.day) ? { verb: 'Pull some hay', icon: 'hay', act: () => pull(P, best.i) } : null }, Math.max(0, near), REACH)
}

const _o = new THREE.Object3D(), _p = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3()
const drop = (g) => { if (g.model) { g.model.removeFromParent(); g.model.traverse(o => o.isMesh && o.geometry.dispose()); g.model = null } }
export function OrchardPlay({ trees: root }) {
  const pile = useRef(), straws = useRef()
  const { stick, mat } = useMemo(() => ({ stick: new THREE.CylinderGeometry(.0035, .0035, 1, 5), mat: new THREE.MeshToonMaterial({ gradientMap: RAMP, color: '#e8c564' }) }), [])
  useEffect(() => {
    NEAR.add(offer)
    return () => { NEAR.delete(offer); release(); gifts.forEach(g => { give(g); drop(g) }); gifts.length = 0; stick.dispose(); mat.dispose() }
  }, [stick, mat])
  useFrame((_, dt) => {
    stepHop(dt)
    for (const g of [...gifts]) {
      const e = (performance.now() - g.t0) / 1000 - g.fall; if (e < 0) continue
      if (!g.model) { g.model = fieldAsset(g.item); g.size = g.model.scale.x * (g.item === 'hay' ? 1.7 : 1.25); pile.current.add(g.model) }
      const m = g.model, k = Math.min(1, e / FALL), rest = Math.min(1, Math.max(0, (e - FALL) / SETTLE)), up = Math.min(1, Math.max(0, (e + g.fall - g.hop) / FLY)), u = up * up * (3 - 2 * up)
      m.position.copy(g.from).lerp(g.rest, k * k).addScaledVector(g.n, .05 * Math.sin(Math.PI * rest))
      m.quaternion.setFromUnitVectors(UP, g.n); m.rotateY(g.t0 % 6); if (g.from !== g.rest) m.rotateZ((1 - Math.min(1, (k + rest) / 2)) * 2.6)
      if (e >= FALL && !g.given && g.item === 'gold_apple') ACT.spark = { t0: performance.now(), pos: g.rest.clone(), n: 12, col: '#ffe08a' }
      if (e >= FALL) give(g)
      if (up > 0) { HOME.playerObj?.localToWorld(_p.copy(HIP)); pile.current.worldToLocal(_p); m.position.lerp(_p, u).addScaledVector(g.n, .14 * Math.sin(Math.PI * up)) }
      m.scale.setScalar(g.size * Math.min(1, k * 3 + .3) * (1 - .7 * up * up))
      if (up >= 1) { toast(g.text, g.item); window.__tpAudio?.fx?.('bag', { delay: 0 }); drop(g); gifts.splice(gifts.indexOf(g), 1) }
    }
    const s = straws.current, e = (performance.now() - puff.t0) / 1000; s.visible = e < 1.3
    if (!s.visible) return
    _a.set(0, 1, 0).cross(puff.n).normalize(); _b.crossVectors(puff.n, _a)
    for (let i = 0; i < STRAWS; i++) {
      const a = i * 2.4, v = .16 + .2 * ((i * .618) % 1), lift = .5 + .4 * ((i * .381) % 1)
      _o.position.copy(puff.at).addScaledVector(_a, Math.cos(a) * v * e * 1.4).addScaledVector(_b, Math.sin(a) * v * e * 1.4).addScaledVector(puff.n, .03 + lift * e - 1.5 * e * e * (.6 + .3 * ((i * .29) % 1)))
      _o.quaternion.setFromUnitVectors(UP, puff.n); _o.rotateX(a + e * 4); _o.rotateZ(i + e * 3)
      const w = 1 - smooth(e, .7, 1.25); _o.scale.set(w, .05 * w + 1e-4, w); _o.updateMatrix(); s.setMatrixAt(i, _o.matrix)
    }
    s.instanceMatrix.needsUpdate = true
  })
  return <>
    <apples.Leaves trees={root} />
    <instancedMesh ref={straws} args={[stick, mat, STRAWS]} visible={false} frustumCulled={false} />
    <group ref={pile} />
  </>
}
if (typeof window !== 'undefined') window.__orchard = { shake: apples.start, climb, pull, hopDown, hop, trees, bales, gifts }
