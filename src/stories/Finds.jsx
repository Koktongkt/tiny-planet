// What there is to find in a story, drawn only while she is near (lazy, in World.jsx): the leaf, the bark and the hollow log
// with what is under them, Fuku's wooden half between the roots, the last moth at Ume's lamp, and whatever is in her hands.
// Where they stand: things/sites.js. What she does there: things/deeds.js. Shapes: things/models.js
import * as THREE from 'three'
import React, { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { subscribe } from '../game/store.js'
import { TALK } from '../talk/state.js'
import { harbourLift } from '../world/harbourPlan.js'
import { R, height } from '../world.js'
import { compose } from '../props/kit.js'
import { timber } from '../world/forestLayout.js'
import { enableOutdoorShadows } from '../world/outdoorLight.js'
import { deed, told } from './live.js'
import { SITES } from './things/sites.js'
import { FOUND } from './things/body.js'
import { FLIGHT, LIDS } from './things/lids.js'
import { FLOWERS, bug, jarAt, patch, rockBox, stripy } from './things/children.js'
import { HOLD } from './things/poses.js'
import { bottle, bucket } from './things/coast.js'
import { at, bigLeaf, half, hollowLog, looseBark, mossJar, snail, teapot } from './things/models.js'

const PI = Math.PI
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
  useEffect(() => { if (shade) enableOutdoorShadows(o); else o.updateWorldMatrix(true, true); return () => o.traverse(x => x.geometry?.dispose()) }, [o, shade])
  useFrame((_, dt) => { if (move) move(o, t.current += dt, dt) })
  return <group name={'story-' + id} matrixAutoUpdate={false} matrix={matrix}><primitive object={o} /></group>
}

const looked = () => told('moths').ch >= 1, called = () => told('club').ch >= 1
const lifted = place => FOUND.place === place && performance.now() < FOUND.until
const ease = (o, to, dt) => { o.k = (o.k || 0) + (to - (o.k || 0)) * Math.min(1, dt * 5); return o.k }
/** a thing and what hides it, which she lifts for a moment */
const covered = (thing, cover, open) => () => { const g = new THREE.Group(), lid = compose(cover); g.add(compose(thing), lid); g.userData = { lid, open }; return g }
const lid = place => (g, _, dt) => { const { lid, open } = g.userData; open(lid, ease(lid.userData, lifted(place) ? 1 : 0, dt)) }
const { leaf, bark, log } = { leaf: SITES['under leaf'], bark: SITES['under bark'], log: SITES['under log'] }, trunk = timber[1]
const LIST = [
  { id: 'leaf', n: leaf.at, on: looked, matrix: groundAt(leaf.at, leaf.n.clone().sub(leaf.at), -.004), move: lid('under leaf'),
    make: covered(k => k.within(at(0, 0, .15, 1, .6), () => snail(k)), bigLeaf, (o, k) => { o.rotation.x = -1.05 * k }) },
  // behind it is the beetle from Granny Ume's story, who turns out to be one of Sota's Captains
  { id: 'bark', n: bark.at, on: () => looked() || called(), matrix: groundAt(bark.at, bark.n.clone().sub(bark.at), .02),
    move(g, t, dt) { const { lid, open, one } = g.userData; open(lid, ease(lid.userData, lifted('under bark') || lifted('captain bark') ? 1 : 0, dt)); back(one, 'captain bark', dt) },
    make() { const g = covered(() => {}, looseBark, (o, k) => { o.position.set(-.05 * k, 0, .034); o.rotation.set(-.16, 0, 1.15 * k) })(), one = captain(); one.position.set(0, .075, .012); one.rotation.x = PI / 2; g.add(one); g.userData.one = one; return g } },
  { id: 'log', n: log.at, on: looked, matrix: groundAt(log.at, trunk.a.clone().sub(trunk.b), trunk.r * .62), make: () => compose(k => hollowLog(k, trunk.r)) },
  { id: 'half', n: SITES.half.at, on: () => { const e = told('bear'); return e.ch === 2 && e.step === 1 }, matrix: groundAt(SITES.half.at, SITES.half.n.clone().sub(SITES.half.at), .012).multiply(at(0, 0, 0, 1, .5)), make: () => compose(k => half(k)) },
  ...FLOWERS.map(kind => ({ id: 'flowers-' + kind, n: SITES['flower ' + kind].at, on: () => told('crown').ch >= 1, shade: false, matrix: groundAt(SITES['flower ' + kind].at, SITES['flower ' + kind].n.clone().sub(SITES['flower ' + kind].at), -.004), make: () => compose(k => patch(k, kind)) })),
  ...[['hat', .547, .01], ['lamp', 1.16, .05, PI / 2], ['bench', .004, .1]].map(([name, up, out, tilt = 0]) => { const s = SITES['captain ' + name], facing = s.n.clone().sub(s.at)
    return { id: 'captain-' + name, n: s.at, on: called, shade: false, matrix: groundAt(s.at, facing, up).multiply(at(0, 0, out, 1, 0, tilt)), make: captain, move: (g, _, dt) => back(g, 'captain ' + name, dt) } }),
  { id: 'box', n: SITES.box.at, on: () => { const e = told('sock'); return e.ch === 1 && !!(deed('box') || TALK.open?.key === 'dock boy') }, matrix: groundAt(SITES.box.at, SITES.box.n.clone().sub(SITES.box.at), harbourLift(SITES.box.at)), make: () => compose(k => rockBox(k)) },
  { id: 'flight', n: SITES.jars.at, on: () => LIDS.away > 0, shade: false, matrix: groundAt(SITES.jars.at, SITES.jars.n.clone().sub(SITES.jars.at)), make: () => { const g = new THREE.Group(); for (let i = 0; i < 9; i++) g.add(compose(k => i === 2 ? stripy(k) : bug(k, ...[['#4f7f6a', '#35584b'], ['#8a4b46', '#5e302d'], ['#5a6f9c', '#3c4c70']][i % 3]))); return g }, move: goodbye },
  { id: 'moth', n: SITES.moth.lamp, on: () => !!deed('moth') || lifted('moth'), shade: false, matrix: groundAt(SITES.moth.lamp, SITES.moth.n.clone().sub(SITES.moth.lamp), .41), make: moth, move: fly },
]
/** a Captain: called by his rank, he turns his back, very slowly */
function captain() { const g = new THREE.Group(), o = compose(k => bug(k)); o.scale.setScalar(1.6); g.add(o); g.userData.bug = o; return g }
function back(g, place, dt) { const o = g.userData.bug; o.k = (o.k || 0) + ((lifted(place) && FOUND.until - performance.now() < 4000 ? 1 : 0) - (o.k || 0)) * Math.min(1, dt * 1.7); o.rotation.y = PI * o.k + Math.sin(o.k * PI * 5) * .05 }
/** nine of them, on the edges of their jars; then one after another they go up past the lantern */
function goodbye(g) {
  const t = (performance.now() - LIDS.away) / 1000
  g.children.forEach((o, i) => { const [x, y, z] = jarAt(i), go = Math.max(0, t - 2.4 - (i * 5 % 9) * .28), u = go * go * .16 + go * .12, a = i * 2.1 + go * 1.4
    o.position.set(x + Math.sin(a) * u * .34 - u * .3, y + .066 + u * 1.25, z + .02 + Math.cos(a) * u * .3 + u * .2); o.rotation.set(-Math.min(1, go) * .7, go ? a : i * .9, go ? Math.sin(go * 40) * .3 : 0); o.visible = t < FLIGHT && u < 2.4 })
}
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

/** the pot of tea, the jar of moss, Margaret's bucket or Mina's bottle, between her two hands */
const HANDS = { pot: teapot, jar: mossJar, bucket: k => bucket(k, HOLD.who), bottle: k => k.within(at(0, -.01, .01, 1.15, .2), () => bottle(k)) }, LOWER = { pot: -.02, bucket: -.05 }
function Held() {
  const root = useRef(), [what, set] = useState(null), p = useMemo(() => [new THREE.Vector3(), new THREE.Vector3(), new THREE.Quaternion(), new THREE.Quaternion(), new THREE.Euler()], [])
  const [who, whom] = useState(null), o = useMemo(() => what && compose(k => k.within(at(0, 0, 0, 1.05), () => HANDS[what](k))), [what, who])
  useEffect(() => () => o?.traverse(x => x.geometry?.dispose()), [o])
  useFrame(() => {
    if (HOLD.what !== what) set(HOLD.what)
    if (HOLD.who !== who) whom(HOLD.who)
    const { B } = HOLD, g = root.current; if (!o || !g || !B?.foR) { if (g) g.visible = false; return }
    const hand = B.foR.getObjectByName('right-hand'); if (!hand) return
    const [a, b, q, q2, e] = p; a.copy(hand.position); b.set(-a.x, a.y, a.z); B.foR.localToWorld(a); B.foL.localToWorld(b); a.add(b).multiplyScalar(.5)
    B.root.getWorldQuaternion(q); a.add(b.set(0, LOWER[what] ?? -.03, .03).applyQuaternion(q)); g.parent.worldToLocal(a); g.position.copy(a)
    g.parent.getWorldQuaternion(q2).invert(); q2.multiply(q); g.quaternion.copy(q2).multiply(q.setFromEuler(e.set(.72 * HOLD.tip, 0, 0))); g.visible = true
  })
  return <group ref={root} visible={false} name="story-held">{o && <primitive object={o} />}</group>
}
export default function Finds() { return <><Near list={LIST} name="story-finds" /><Held /></> }
