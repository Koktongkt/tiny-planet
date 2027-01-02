// What there is to see in the stories of the rice farm, the mill, the bee farm and the lake, while they happen and afterwards
// (lazy, in World.jsx): the scarecrow on his boot and his stick, the last gate, the mill's door with its sign and its handle,
// the petal and the floury bee she follows, and the twelfth colour in the lake. Shapes: things/farm.js. Where: things/fields.js.
// What she does there: things/fieldwork.js. Everything is made while she is near, and let go when she has gone on.
import * as THREE from 'three'
import React, { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { G } from '../game/store.js'
import { outfits } from '../home/personal.js'
import { TALK, periodAt } from '../talk/state.js'
import { compose } from '../props/kit.js'
import { MILL, millFrame } from '../world/meadowLayout.js'
import { farmPoint, hutForward, hutNormal } from '../world/farmHut.js'
import { lake, waterRadius } from '../world/lakeRide.js'
import { bankSeat } from '../world/lakeBank.js'
import { SCARECROW } from '../world/RiceFarm.jsx'
import { HOME_S } from '../home/yard.js'
import { onHouse } from '../world/village.js'
import { R, around, height } from '../world.js'
import { isRainDay } from '../systems/weather.js'
import { enableOutdoorShadows } from '../world/outdoorLight.js'
import { deed, told } from './live.js'
import { Near, groundAt } from './Finds.jsx'
import { ashore, honeyToday, mudToday, wears } from './things/afterFields.js'
import { PETALS, bee, bloom, boat, doorSign, doorway, drake, dug, gate, hat, honey, leaf, legs, petal, sack, sheet, wing } from './things/farm.js'
import { LAST, WATER } from './things/fields.js'
import { LAKE, DUCK, FLOATED } from './things/fieldwork.js'
import { FOLLOW } from './things/follow.js'
import { SITES } from './things/sites.js'
import { at, snail } from './things/models.js'

const PI = Math.PI, over = id => told(id).done != null
/** she is in the talk of chapter `ch` of a story now, from its page `from` on */
const scene = (id, ch, from = 0) => !!TALK.open && TALK.lines?.story?.id === id && told(id).ch === ch && TALK.page >= from
const morning = () => periodAt(window.__rot?.a ?? .4) === 'morning'

// ---------- the scarecrow ----------
const HEAD = at(0, .33, .013).multiply(new THREE.Matrix4().makeRotationZ(-.085)).multiply(at(0, .052, 0))
const shade = (c, k) => '#' + new THREE.Color(c).lerp(new THREE.Color(k > 0 ? '#ffffff' : '#4a3a35'), Math.abs(k)).getHexString()
const lent = o => ({ shirt: o.top, cuff: o.cuffs, denim: o.bottom, denimLight: shade(o.bottom, .34), denimDark: shade(o.bottom, -.22), ribbon: o.scarf })
/** what he has on: 'own 0 1' is his own things, no new hat, and two boots */
function look() {
  const { ch, step } = told('boot'), hatted = over('boot') || ch === 3 && (step > 0 || scene('boot', 3) && !TALK.lines.replies)
  return `${wears(G.s)} ${+hatted} ${+(ch >= 3 || scene('boot', 2))}`
}
/** he is made again, boots and all, on the post that Tetsuo tugs at (world/RiceFarm.jsx) */
function Scarecrow() {
  const [now, set] = useState(''), clock = useRef(0)
  useFrame((_, dt) => {
    if ((clock.current += dt) < .3) return
    clock.current = 0; const her = window.__player?.n, far = her ? her.distanceTo(SITES.boot.at) * R : 99
    set(old => G.scarecrow && far < (old ? 13 : 11) ? look() : '')
  })
  useEffect(() => {
    const post = G.scarecrow; if (!now || !post) return
    const [id, hatted, pair] = now.split(' '), pal = id === 'own' ? SCARECROW : lent(outfits[id]), was = [...post.children]
    const o = compose(k => { k.use('scarecrow', new THREE.Matrix4(), { hat: hatted !== '1', pal }); legs(k, pair === '1', pal.denim); if (hatted === '1') k.within(HEAD, () => hat(k)) })
    for (const x of was) x.visible = false
    post.add(o); enableOutdoorShadows(o)
    return () => { post.remove(o); for (const x of was) x.visible = true; o.traverse(x => x.geometry?.dispose()) }
  }, [now])
  return null
}

// ---------- the bee ----------
function floury() {
  const g = new THREE.Group(), wings = [-1, 1].map(s => { const w = new THREE.Group(); w.position.set(s * .004, .011, .003); w.add(compose(k => wing(k, s))); return w }), flour = compose(k => bee(k, true)), plain = compose(k => bee(k, false))
  flour.visible = true; plain.visible = false; g.add(flour, plain, ...wings); g.scale.setScalar(2); g.userData = { wings, flour, plain }; return g
}
const beat = (g, t, k = 1) => { const a = .25 + Math.sin(t * 46) * .75 * k; g.userData.wings[0].rotation.z = -a; g.userData.wings[1].rotation.z = a }

// ---------- what stands still ----------
const mill = (() => { const { pos, q } = millFrame(MILL), s = HOME_S * 1.15; return new THREE.Matrix4().compose(pos, q, new THREE.Vector3(s, s, s)).multiply(at(0, .039, .29 * 1.3 * Math.cos(PI / 8))) })()
const hut = new THREE.Matrix4().makeBasis(hutNormal.clone().cross(hutForward), hutNormal, hutForward).setPosition(hutNormal.clone().multiplyScalar(R + height(hutNormal) + .012))
const wet = (n, to, lift = .05) => groundAt(n, to, lift)
/** the door: shut, but for the one morning when he pulls it */
const door = pull => () => {
  const g = new THREE.Group(), hinge = new THREE.Group(); hinge.position.set(.056, 0, .0405)
  hinge.add(compose(k => { leaf(k); k.within(at(-.056, .087, .0095, .7), () => doorSign(k, pull ? 'PULL' : 'PUSH')) })); g.add(compose(doorway), hinge); g.userData.hinge = hinge; return g
}
const swing = (g, _, dt) => { const { hinge } = g.userData, open = scene('door', 3, 2); hinge.rotation.y += ((open ? 1.85 : 0) - hinge.rotation.y) * Math.min(1, dt * (open ? 5 : 3)) }
const nod = (g, t) => { g.position.y = Math.sin(t * 1.5) * .003; g.rotation.y = Math.sin(t * .5) * .12; g.rotation.z = Math.sin(t * 1.1) * .05 }
const MINE = () => PETALS[told('petal').set.petal] || PETALS.yellow
const FLOWER = { flower: '#f3a6b4', lavender: '#a98bd6', sunpetal: '#f6cd4f', sunflower: '#f2b83c', sakura: '#ffc9d6', snowdrop: '#fffaf0' }
const MOORED = [[.235, .475, 'yellow'], [.255, .075, 'white'], [.265, -.325, 'violet'], [-.5, -.655, 'yellow']]
const wrap = fn => () => { const g = new THREE.Group(); g.add(compose(fn)); return g }
const inner = move => (g, t, dt) => move(g.children[0], t, dt)
const topGate = WATER[0].n, bed = onHouse(0, -.72, .98), step = SITES.honey, hive = SITES.dust, down = WATER.at(-1).n
const LIST = [
  { id: 'last-gate', n: LAST.n, on: () => true, make: () => compose(gate), matrix: groundAt(LAST.n, LAST.along.clone().add(LAST.n), .012) },
  { id: 'push', n: MILL, on: () => told('door').ch < 3, shade: false, make: () => compose(k => k.within(at(0, .087, .0375, .7), () => doorSign(k))), matrix: mill },
  { id: 'door', n: MILL, on: () => told('door').ch === 3, make: door(false), move: swing, matrix: mill },
  { id: 'pull', n: MILL, on: () => over('door'), make: door(true), move: swing, matrix: mill },
  { id: 'sack', n: SITES.flour.at, on: () => true, make: () => compose(k => k.within(at(0, 0, .03, 1.3), () => sack(k))), matrix: groundAt(SITES.flour.at, SITES.flour.n.clone().sub(SITES.flour.at), -.004) },
  { id: 'song', n: hutNormal, on: () => over('song'), shade: false, make: () => compose(k => sheet(k)), matrix: hut.clone().multiply(at(-.12, .335, -.2285, 1, 0, 0, .04)) },
  // Yui's water: a boat for every gate, her own petal come round again, the snail, and whatever she sent off herself
  ...MOORED.map(([x, y, c], i) => ({ id: 'boat-' + i, n: farmPoint(x, y), on: () => over('petal'), shade: false, make: wrap(k => k.within(at(0, 0, 0, 1.7), () => boat(k, PETALS[c]))), move: inner(nod), matrix: wet(farmPoint(x, y), topGate.clone().sub(down)) })),
  { id: 'back', n: topGate, on: () => { const e = told('petal'); return e.ch === 2 && (!!deed('hello') || scene('petal', 2)) }, shade: false, make: wrap(k => petal(k, MINE(), 1.5)), move: inner(nod), matrix: wet(topGate, down) },
  { id: 'snail', n: farmPoint(.15, .035), on: () => FOLLOW.on?.place === 'petal', shade: false, make: () => compose(k => k.within(at(0, 0, 0, 1.3), () => snail(k))), matrix: wet(farmPoint(.15, .035), topGate.clone().sub(down).negate(), .055) },
  { id: 'round', n: topGate, on: () => !!ashore(G.s), shade: false, make: wrap(k => bloom(k, FLOWER[ashore(G.s)?.id])), move: inner(nod), matrix: wet(topGate, down) },
  { id: 'off', n: down, on: () => FLOATED.until > performance.now(), shade: false, make: wrap(k => bloom(k, FLOWER[FLOATED.id])), matrix: wet(down, topGate.clone().negate()), move: inner((o, t) => { const u = Math.max(0, t - 1.4); o.visible = u > 0; o.position.set(Math.sin(u * 1.8) * .05 * Math.max(0, 1 - u / 4), 0, u * u * .022); o.rotation.y = u * 1.5; o.scale.setScalar(Math.max(.01, Math.min(1, 8 - u))) }) },
  { id: 'mud', n: SITES.mud.at, on: () => !!mudToday(G.s), shade: false, make: () => compose(dug), matrix: groundAt(farmPoint(.24, .425), topGate.clone().sub(down), .04) },
  { id: 'honey', n: step.n, on: () => !!honeyToday(G.s), make: () => compose(k => k.within(at(0, 0, 0, 1.5), () => honey(k))), matrix: groundAt(step.n, onHouse(0, -.2, 2).sub(step.n), .004) },
  // the bee: on the front of her hive until she sets off, and most mornings at work in her garden
  { id: 'bee', n: hive.at, on: () => { const e = told('late-bee'); return e.ch === 1 && e.step > 0 || e.ch === 2 && !FOLLOW.on }, shade: false, make: floury, matrix: groundAt(hive.at, hive.n.clone().sub(hive.at), .3),
    move(g, t) { const e = told('late-bee'), { flour, plain } = g.userData; flour.visible = e.ch === 2 || scene('late-bee', 1) && !TALK.lines.replies; plain.visible = !flour.visible; g.position.set(.02 + Math.sin(t * .7) * .012, Math.sin(t * 1.3) * .008, .2); g.rotation.y = -.5 + Math.sin(t * .5) * .3; beat(g, t, Math.sin(t * .8) > .7 ? 1 : .08) } },
  { id: 'early', n: bed, on: () => told('late-bee').ch >= 3 && morning() && !isRainDay(G.s.day), shade: false, make: floury, matrix: groundAt(bed, onHouse(0, 0, 3).sub(bed), .26),
    move(g, t) { const a = t * .55; g.position.set(Math.sin(a) * .3, Math.sin(t * 1.7) * .03 + Math.sin(a * 3) * .04, Math.sin(a * 2) * .14); g.rotation.y = Math.atan2(Math.cos(a) * .3, Math.cos(a * 2) * .28); beat(g, t) } },
]

// ---------- what she follows ----------
const v = new THREE.Vector3(), z = new THREE.Vector3(), x = new THREE.Vector3(), m = new THREE.Matrix4()
/** the petal or the bee on its way (things/follow.js), and behind it a ring on the water or a little flour in the air */
function Ahead() {
  const [what, set] = useState(null), root = useRef(), clock = useRef(0), behind = useRef([])
  const o = useMemo(() => what === 'petal' ? wrap(k => petal(k, MINE(), 1.7))() : what === 'bee' ? floury() : null, [what])
  const trail = useMemo(() => what && Array.from({ length: what === 'bee' ? 9 : 2 }, () => compose(k => what === 'bee' ? k.ball(.011, [0, 0, 0], '#fffdf6', { out: false, lo: [8, 6] }) : k.ring(.05, .0028, [0, 0, 0], '#e9fbf4', { rot: [PI / 2, 0, 0], out: false }))), [what])
  useEffect(() => () => { for (const g of [o, ...trail || []]) g?.traverse(x => x.geometry?.dispose()) }, [o, trail])
  useFrame((_, dt) => {
    const f = FOLLOW.on, now = f && ['petal', 'bee'].includes(f.place) ? f.place : null; if (now !== what) { behind.current = []; set(now) }
    const g = root.current; if (!f || !o || !g) return
    const t = clock.current += dt, flies = what === 'bee', n = f.pos
    z.copy(f.fwd).addScaledVector(n, -f.fwd.dot(n)); if (z.lengthSq() < 1e-9) z.copy(f.way[1].n).addScaledVector(n, -f.way[1].n.dot(n)); z.normalize(); x.crossVectors(n, z)
    v.copy(n).multiplyScalar(R + height(n) + (flies ? f.up + Math.sin(t * 2.3) * .025 : .052)); if (flies) v.addScaledVector(x, Math.sin(t * 1.7) * .06)
    if (g.userData.at) z.lerp(x.copy(g.userData.z), Math.max(0, 1 - dt * 5)).normalize(); (g.userData.z ||= new THREE.Vector3()).copy(z); g.userData.at = true
    x.crossVectors(n, z).normalize(); m.makeBasis(x, n, z).setPosition(v); g.matrix.copy(m); g.matrixWorldNeedsUpdate = true
    if (flies) beat(o, t); else { nod(o.children[0], t * 1.4); o.children[0].rotation.y = t * .6 }
    const past = behind.current; if (flies) { if (!past.length || past[0].distanceTo(v) > .12) { past.unshift(v.clone()); past.length = Math.min(past.length, trail.length) } }
    trail.forEach((p, i) => { if (flies) { p.visible = !!past[i]; if (past[i]) { p.position.copy(past[i]).addScaledVector(n, -.012 * i); p.scale.setScalar(1 - i / trail.length) } } else { const u = (t * .45 + i / 2) % 1; p.position.copy(v).addScaledVector(n, -.004); p.quaternion.setFromUnitVectors(UP, n); p.scale.setScalar(.5 + u * 1.1); p.visible = u < .86 } })
  })
  return <group name="story-ahead"><group ref={root} matrixAutoUpdate={false}>{o && <primitive object={o} />}</group>{trail?.map((p, i) => <primitive key={i} object={p} />)}</group>
}
const UP = new THREE.Vector3(0, 1, 0)

// ---------- the twelfth colour ----------
const COLOURS = { shell: ['#ffd3c4', '#c79cec'], lamp: ['#ffdf8c', '#f59a68'], yawn: ['#f0cdf7', '#8fa6f0'] }
/** a patch of colour on the water, deepest in the middle, with no edge */
export function sheen([mid, rim]) {
  const rings = 9, round = 40, pos = [], col = [], index = [], a = new THREE.Color(mid), b = new THREE.Color(rim), c = new THREE.Color()
  for (let r = 0; r <= rings; r++) for (let i = 0; i < round; i++) {
    const u = r / rings, t = i / round * 2 * PI, wide = 1 + .1 * Math.sin(t * 3 + 1) + .06 * Math.sin(t * 5), px = Math.cos(t) * u * wide * 1.5, pz = Math.sin(t) * u * wide * .95; pos.push(px, -(px * px + pz * pz) / (2 * waterRadius), pz) // the lake is round like everything else
    c.copy(a).lerp(b, Math.min(1, u * 1.15)); col.push(c.r, c.g, c.b, (1 - u) ** 1.3 * (.8 + .2 * Math.sin(u * 17 + t * 2)))
    if (r < rings) { const j = (i + 1) % round, p = r * round; index.push(p + i, p + j, p + round + i, p + j, p + round + j, p + round + i) }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); g.setIndex(index); g.computeVertexNormals()
  const patch = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, opacity: 0 })); patch.material.userData.own = true
  patch.renderOrder = 3 // on top of the water, which is see-through too
  return patch
}
/** out on the open water, a little to the left of straight ahead, so that she and Ren do not sit in front of it */
const middle = bankSeat.n.clone().addScaledVector(bankSeat.fwd, 1.05 / R).addScaledVector(bankSeat.fwd.clone().cross(bankSeat.n), -.5 / R).normalize(), LAKEWARD = (() => { const z = bankSeat.fwd.clone().addScaledVector(middle, -bankSeat.fwd.dot(middle)).normalize(); return new THREE.Matrix4().makeBasis(x.crossVectors(middle, z).clone(), middle, z).setPosition(middle.clone().multiplyScalar(waterRadius + .012)) })()
const rise = (t, a, b) => THREE.MathUtils.smoothstep(t, a, b)
function Twelfth() {
  const [on, set] = useState(false), clock = useRef(0), root = useRef()
  const made = useMemo(() => { if (!on) return null; const colour = sheen(COLOURS[told('twelfth').set.colour] || COLOURS.shell), duck = new THREE.Group(); duck.add(compose(k => k.within(at(0, 0, 0, 1.5), () => drake(k)))); return { colour, duck } }, [on])
  useEffect(() => () => { if (made) { made.colour.material.dispose(); for (const o of [made.colour, made.duck]) o.traverse(x => x.geometry?.dispose()) } }, [made])
  useFrame((_, dt) => {
    if ((LAKE.on != null) !== on) set(LAKE.on != null)
    if (!made || LAKE.on == null) return
    const t = LAKE.on, go = t - DUCK.after, { colour, duck } = made; clock.current += dt
    colour.material.opacity = .95 * rise(t, 0, 2.6) * (1 - rise(t, DUCK.after + 1.4, DUCK.after + 4.6)); colour.scale.setScalar(.8 + .25 * rise(t, 0, 6) + Math.sin(clock.current * .9) * .015 + .25 * rise(t, DUCK.after + 1, DUCK.after + 5))
    duck.visible = go > 0; const u = go / DUCK.long; duck.position.set(1.9 - 3.8 * u, -.008 + Math.sin(clock.current * 2.4) * .004, .12 + .2 * Math.sin(u * PI)); duck.rotation.y = -PI / 2 + .22 * Math.cos(u * PI); duck.scale.setScalar(Math.max(.01, rise(u, 0, .08) * (1 - rise(u, .92, 1))))
  })
  return <group ref={root} name="story-twelfth" matrixAutoUpdate={false} matrix={LAKEWARD} onUpdate={o => { o.matrixWorldNeedsUpdate = true }}>{made && <><primitive object={made.colour} /><primitive object={made.duck} /></>}</group>
}
export default function Fields() { return <><Near list={LIST} name="story-fields" /><Scarecrow /><Ahead /><Twelfth /></> }
