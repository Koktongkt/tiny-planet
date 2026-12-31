// What there is to find in a story, drawn only while she is near (lazy, in World.jsx): the leaf, the bark and the hollow log
// with what is under them, Fuku's wooden half between the roots, the last moth at Ume's lamp, and whatever is in her hands.
// Where they stand: things/sites.js. What she does there: things/deeds.js. Shapes: things/models.js
import * as THREE from 'three'
import React, { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { subscribe } from '../game/store.js'
import { R, height } from '../world.js'
import { compose } from '../props/kit.js'
import { timber } from '../world/forestLayout.js'
import { enableOutdoorShadows } from '../world/outdoorLight.js'
import { deed, told } from './live.js'
import { SITES } from './things/sites.js'
import { FOUND } from './things/deeds.js'
import { HOLD } from './things/poses.js'
import { at, beetle, bigLeaf, half, hollowLog, looseBark, mossJar, snail, teapot } from './things/models.js'

/** a frame on the ground at `n`: z toward `to`, y up */
export function groundAt(n, to, lift = 0) {
  const z = to.clone().addScaledVector(n, -n.dot(to)).normalize()
  return new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(n, z), n, z).setPosition(n.clone().multiplyScalar(R + height(n) + lift))
}
/** `make` near her, let go when she is far: [{ id, n, on(), make(), matrix, move?(object, clock, dt) }] */
export function Near({ list, far = 10, name }) {
  const [near, set] = useState(''), clock = useRef(0)
  const look = () => { const her = window.__player?.n; if (her) set(old => list.filter(k => her.distanceTo(k.n) * R < (old.includes(k.id) ? far + 2 : far) && k.on()).map(k => k.id).join()) }
  useEffect(() => subscribe(look), [])
  useFrame((_, dt) => { if ((clock.current += dt) > .5) { clock.current = 0; look() } })
  const ids = near.split(',')
  return <group name={name}>{list.filter(k => ids.includes(k.id)).map(k => <One key={k.id} {...k} />)}</group>
}
function One({ id, make, matrix, move, shade = true }) {
  const o = useMemo(make, [make]), t = useRef(0)
  useEffect(() => { if (shade) enableOutdoorShadows(o); return () => o.traverse(x => x.geometry?.dispose()) }, [o, shade])
  useFrame((_, dt) => { if (move) move(o, t.current += dt, dt) })
  return <group name={'story-' + id} matrixAutoUpdate={false} matrix={matrix}><primitive object={o} /></group>
}

const looked = () => told('moths').ch >= 1
const lifted = place => FOUND.place === place && performance.now() < FOUND.until
const ease = (o, to, dt) => { o.k = (o.k || 0) + (to - (o.k || 0)) * Math.min(1, dt * 5); return o.k }
/** a thing and what hides it, which she lifts for a moment */
const covered = (thing, cover, open) => () => { const g = new THREE.Group(), lid = compose(cover); g.add(compose(thing), lid); g.userData = { lid, open }; return g }
const lid = place => (g, _, dt) => { const { lid, open } = g.userData; open(lid, ease(lid.userData, lifted(place) ? 1 : 0, dt)) }
const { leaf, bark, log } = { leaf: SITES['under leaf'], bark: SITES['under bark'], log: SITES['under log'] }, trunk = timber[1]
const LIST = [
  { id: 'leaf', n: leaf.at, on: looked, matrix: groundAt(leaf.at, leaf.n.clone().sub(leaf.at), -.004), move: lid('under leaf'),
    make: covered(k => k.within(at(0, 0, .15, 1, .6), () => snail(k)), bigLeaf, (o, k) => { o.rotation.x = -1.05 * k }) },
  { id: 'bark', n: bark.at, on: looked, matrix: groundAt(bark.at, bark.n.clone().sub(bark.at), .02), move: lid('under bark'),
    make: covered(k => k.within(at(0, .028, .012, 1.25), () => beetle(k)), looseBark, (o, k) => { o.position.set(-.05 * k, 0, .034); o.rotation.set(-.16, 0, 1.15 * k) }) },
  { id: 'log', n: log.at, on: looked, matrix: groundAt(log.at, trunk.a.clone().sub(trunk.b), trunk.r * .62), make: () => compose(k => hollowLog(k, trunk.r)) },
  { id: 'half', n: SITES.half.at, on: () => { const e = told('bear'); return e.ch === 2 && e.step === 1 }, matrix: groundAt(SITES.half.at, SITES.half.n.clone().sub(SITES.half.at), .012).multiply(at(0, 0, 0, 1, .5)), make: () => compose(k => half(k)) },
  { id: 'moth', n: SITES.moth.lamp, on: () => !!deed('moth') || lifted('moth'), shade: false, matrix: groundAt(SITES.moth.lamp, SITES.moth.n.clone().sub(SITES.moth.lamp), .41), make: moth, move: fly },
]
/** two wings that beat, about .05 across */
function moth() {
  const g = new THREE.Group(), wings = [-1, 1].map(s => { const w = new THREE.Group(); w.add(compose(k => k.within(at(0, 0, 0, 1.5, 0, 0, s * -.5), () => { k.ball([.0085, .002, .0125], [s * .009, 0, -.002], '#f1dfbd', { lo: [8, 6] }); k.ball([.0025, .001, .0028], [s * .011, .0018, -.001], '#a9835c', { out: false, lo: [8, 6] }) }))); return w })
  g.add(...wings); g.userData.wings = wings; return g
}
const gone = new THREE.Vector3(...(() => { const m = groundAt(SITES.moth.lamp, SITES.moth.n.clone().sub(SITES.moth.lamp), .41).invert(); return SITES.moth.at.clone().multiplyScalar(R + height(SITES.moth.at) + .12).applyMatrix4(m).toArray() })())
/** round the lamp, slower and slower; when she watches it lets go, comes low over the herbs and goes in under the porch */
function fly(g, t, dt) {
  const [l, r] = g.userData.wings, on = FOUND.place === 'moth', left = on ? (FOUND.until - performance.now()) / 1000 : 9
  const go = THREE.MathUtils.smoothstep(4.4 - left, 0, 3), a = g.userData.a = (g.userData.a || 0) + dt * (on ? 1.6 : 2.6), rad = .085 * (1 - go)
  g.position.set(Math.cos(a) * rad + gone.x * go, .035 + Math.sin(a * 2.3) * .02 + gone.y * go + Math.sin(Math.PI * go) * -.05, Math.sin(a) * rad + .05 + gone.z * go + Math.sin(Math.PI * go) * .22)
  g.rotation.y = -a; const beat = Math.sin(t * 24) * .85; l.rotation.z = -beat; r.rotation.z = beat; g.visible = left > .9 || !on
}

/** the pot of tea or the jar of moss, between her two hands */
function Held() {
  const root = useRef(), [what, set] = useState(null), p = useMemo(() => [new THREE.Vector3(), new THREE.Vector3(), new THREE.Quaternion(), new THREE.Quaternion(), new THREE.Euler()], [])
  const o = useMemo(() => what && compose(k => what === 'jar' ? k.within(at(0, 0, 0, 1.05), () => mossJar(k)) : k.within(at(0, 0, 0, 1.05), () => teapot(k))), [what])
  useEffect(() => () => o?.traverse(x => x.geometry?.dispose()), [o])
  useFrame(() => {
    if (HOLD.what !== what) set(HOLD.what)
    const { B } = HOLD, g = root.current; if (!o || !g || !B?.foR) { if (g) g.visible = false; return }
    const hand = B.foR.getObjectByName('right-hand'); if (!hand) return
    const [a, b, q, q2, e] = p; a.copy(hand.position); b.set(-a.x, a.y, a.z); B.foR.localToWorld(a); B.foL.localToWorld(b); a.add(b).multiplyScalar(.5)
    B.root.getWorldQuaternion(q); a.add(b.set(0, what === 'jar' ? -.03 : -.02, .03).applyQuaternion(q)); g.parent.worldToLocal(a); g.position.copy(a)
    g.parent.getWorldQuaternion(q2).invert(); q2.multiply(q); g.quaternion.copy(q2).multiply(q.setFromEuler(e.set(.72 * HOLD.tip, 0, 0))); g.visible = true
  })
  return <group ref={root} visible={false} name="story-held">{o && <primitive object={o} />}</group>
}
export default function Finds() { return <><Near list={LIST} name="story-finds" /><Held /></> }
