// What she does in the apple orchard: shake a tree for apples (the picture is shakeTrees.jsx), climb onto a hay bale and hop down again,
// and pull a bundle of hay. The rules are in ./orchardWork.js; this file shows them and offers the prompts. Guide: docs/orchard.md.
import * as THREE from 'three'
import React, { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { R, height, place } from '../world.js'
import { RAMP } from '../props/kit.js'
import { NEAR } from '../game/near.js'
import { atPlanet } from '../game/prompt/anchors.js'
import { G } from '../game/store.js'
import { SHAKE } from '../beefarm/rhythm.js'
import { giftPile } from './gifts.jsx'
import { gather, inHand } from './growing.jsx'
import { hopper, rustle } from './hopSeat.js'
import { depth, insideBlocker } from './blockers.js'
import { handsFree, shaker } from './shakeTrees.jsx'
import { BALES, BIG_TREES, ORCHARD, ORCHARD_BLOCKERS } from './orchardLayout.js'
import { hasHay, pullHay, shakeApple, triesLeft } from './orchardWork.js'

const UP = new THREE.Vector3(0, 1, 0)
const REACH = .27, STRAWS = 16 // world units from a bale's side; loose straws in one puff
const ground = (n) => n.clone().multiplyScalar(R + height(n))
const smooth = THREE.MathUtils.smoothstep
const { gifts, send, Gifts } = giftPile({ spark: { gold_apple: '#ffe08a' } })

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
const puff = { at: new THREE.Vector3(), n: new THREE.Vector3(), t0: -1e9 }
const straw = (at, n) => { puff.at.copy(at); puff.n.copy(n); puff.t0 = performance.now() }

// she climbs on, sits facing the side she came from, and hops down again (hopSeat.js)
const seat = hopper({ landed: (b) => { straw(b.pos.clone().addScaledVector(b.n, b.top), b.n); rustle() } })
export const hop = seat.hop, climb = (P, i) => seat.climb(P, bales[i]), hopDown = seat.down

export function pull(P, i) {
  const b = bales[i]; if (!handsFree(P) || !hasHay(G.s.taken, i, G.s.day)) return
  const f = b.n.clone().sub(P.n).projectOnPlane(P.n).normalize()
  tug.at.copy(ground(P.n)).addScaledVector(f, .15).addScaledVector(P.n, .1); tug.n.copy(P.n); tug.due = true
  gather('hay', b.n, () => pullHay(G.s.taken, i, G.s.day)); rustle()
}
const tug = { at: new THREE.Vector3(), n: new THREE.Vector3(), due: false } // straw flies as the bundle comes free
function offer({ P, consider, focus }) {
  if (seat.sitting(P)) { consider({ kind: 'ext', id: 'hay-down', icon: 'boots', verb: 'Hop down', name: '', at: atPlanet(hop.spot.pos, hop.spot.top + .42), act: hopDown }, 0, 1); return }
  if (!handsFree(P) || P.n.distanceToSquared(ORCHARD) > .12) return
  if (focus?.item === 'hay') for (const b of bales) {
    if (hasHay(G.s.taken, b.i, G.s.day)) focus.offer(b.pos, b.top)
  }
  let best = null, near = REACH
  for (const b of bales) { const d = -depth(b.box, P.n); if (d < near) { near = d; best = b } }
  if (!best) return
  consider({ kind: 'ext', id: `hay-${best.i}-${hasHay(G.s.taken, best.i, G.s.day)}`, icon: 'hay', verb: 'Climb', name: 'the hay bale', at: atPlanet(best.pos, best.top + .06), act: () => climb(P, best.i),
    alt: hasHay(G.s.taken, best.i, G.s.day) ? { verb: 'Pull some hay', icon: 'hay', act: () => pull(P, best.i) } : null }, Math.max(0, near), REACH)
}

const _o = new THREE.Object3D(), _a = new THREE.Vector3(), _b = new THREE.Vector3()
export function OrchardPlay({ trees: root }) {
  const straws = useRef()
  const { stick, mat } = useMemo(() => ({ stick: new THREE.CylinderGeometry(.0035, .0035, 1, 5), mat: new THREE.MeshToonMaterial({ gradientMap: RAMP, color: '#efc45f' }) }), [])
  useEffect(() => {
    NEAR.add(offer)
    return () => { NEAR.delete(offer); seat.release(); stick.dispose(); mat.dispose() }
  }, [stick, mat])
  useFrame((_, dt) => {
    seat.step(dt)
    if (tug.due && inHand('hay')) { tug.due = false; straw(tug.at, tug.n) }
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
    <Gifts />
  </>
}
if (typeof window !== 'undefined') window.__orchard = { shake: apples.start, climb, pull, hopDown, hop, trees, bales, gifts }
