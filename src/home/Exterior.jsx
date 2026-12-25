// Her house from outside (lazy chunk): the round chibi cottage, two puffy trees, the entrance from the interior
// (lantern posts, stone steps + mat, daisy pots, bushes), flowering bushes round the walls, stepping stones, rocks,
// sprouts, the crop beds' corner, and a fence round the whole yard with a gate on the path. Everything is a reusable catalog prop (props/items/exterior.js);
// here they are composed into ONE baked mesh (toon + outline + glow + contact shadows) so the whole yard costs a
// handful of draw calls. Each item sits on the real ground (the planet curves away ~0.1 over the garden), upright to
// the local surface. Layout numbers: home/yard.js.
import * as THREE from 'three'
import React, { useMemo } from 'react'
import { R, height, place } from '../world.js'
import { useFrame } from '@react-three/fiber'
import { HOME } from './state.js'
import { RoofVisitor } from './RoofVisitor.jsx'
import { composeStatic as compose, makeProp } from '../props/index.js'
import { mat } from '../props/items/exterior.js'
import '../props/items/lane.js'
import { YARD, HOME_S, COTTAGE, fenceRuns, yardGate } from './yard.js'

const S = HOME_S
// round parts of the yard's bushes and dog house: a middle sphere step (default 20x14; the daisy pots use 12x8)
const BUSH_LO = (() => { const v = new URLSearchParams(location.search).get('bushlo'); return v === '0' ? undefined : (v ? v.split('x').map(Number) : [16, 11]) })()
// the yard composition, built in the house's own frame (the group it is mounted under: place(homeN, lift, 0))
function yardFrame(homeN, onHouse, lift) {
  const H = place(homeN, lift, 0), inv = new THREE.Matrix4().compose(H.pos, H.q, new THREE.Vector3(1, 1, 1)).invert(), qi = H.q.clone().invert()
  // a frame on the ground at house-frame (x, z): position on the real surface, y = local up, facing yaw (house frame)
  const at = (x, z, yaw = 0, s = S, sink = 0.006) => { const n = onHouse(0, x, z), p = n.clone().multiplyScalar(R + height(n) - sink).applyMatrix4(inv), up = n.clone().applyQuaternion(qi).normalize()
    const f = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw)); f.addScaledVector(up, -f.dot(up)).normalize(); const xx = new THREE.Vector3().crossVectors(up, f)
    return new THREE.Matrix4().makeBasis(xx, up, f).setPosition(p).multiply(new THREE.Matrix4().makeScale(s, s, s)) }
  return at
}
export function buildYard(homeN, onHouse, lift) {
  const at = yardFrame(homeN, onHouse, lift)
  const polar = (deg, r) => [Math.sin(deg * Math.PI / 180) * r, -Math.cos(deg * Math.PI / 180) * r]
  return compose((k) => {
    // the house (at the frame origin, on the house's own lift like every village house)
    k.use('cottage', mat(0, 0, 0, 0, S), { chimney: COTTAGE.chimney, shadow: false })
    k.shadow(1.5, 1.5)
    // entrance, matching the interior's: lantern posts hugging the door frame, steps + mat, daisy pots, bushes
    const fz = 0.55 * S
    for (const s of [-1, 1]) k.use('lanternPost', at(s * 0.42, fz - 0.02, -s * 0.25))
    k.use('steps', at(0, fz + 0.02, 0), { w: 0.4, mat: true })
    for (const s of [-1, 1]) k.use('flowerPot', at(s * 0.56, fz + 0.0, s), { lo: true })
    // flowering bushes round the foot of the wall, plain bushes toward the back
    ;[[-150, 1, 5], [150, 1, 4], [-100, 0.72, 3, 0.62], [100, 0.95, 4], [-65, 0.85, 0], [70, 0.85, 2], [-20, 0.8, 0], [20, 0.8, 0]].forEach(([deg, sc, fl, r = 0.66], i) => {
      const [x, z] = polar(deg, r * S), m = at(x, z, -deg * Math.PI / 180 + Math.PI, S * sc)
      fl ? k.use('flowerBush', m, { flowers: fl, lo: BUSH_LO }) : k.use('bush', m, { lo: BUSH_LO }) })
    { const d = YARD.dogHouse; k.use('dogHouse', at(d.x, d.z, d.yaw), { bowlSide: -1, bowlX: d.bowlX, bowlZ: d.bowlZ, food: 0, lo: BUSH_LO }) } // Pip's house; his bowl baked empty (the kibble is Dog.jsx's, shown when she fills it)
    for (const t of YARD.trees) k.use('puffTree', at(t.x, t.z, t.seed), { seed: t.seed, crown: t.crown })
    for (const [x, z, a] of YARD.stones) k.use('stepStone', at(x, z, a, S, 0.0))
    for (const [x, z, a] of YARD.rocks) k.use('rocks', at(x, z, a))
    YARD.sprouts.forEach(([x, z], i) => k.use('sprout', at(x, z, i * 1.7)))
    // the crop corner (the beds themselves are the Stage B garden's, art/garden): path, watering can, bushes
    for (const [x, z, a] of YARD.gardenStones) k.use('stepStone', at(x, z, a, S * 0.8, 0.0))
    k.use('scarecrow', at(...YARD.scarecrow))
    k.use('workbench', at(...YARD.bench))
    k.use('wateringCan', at(YARD.gardenCan[0], YARD.gardenCan[1], YARD.gardenCan[2]))
    YARD.gardenBushes.forEach(([x, z, sc], i) => k.use('flowerBush', at(x, z, i * 2.1, S * sc), { flowers: 3, lo: BUSH_LO }))
    // the yard fence: an oval of fence runs round everything (a post where each run starts, so joints aren't doubled)
    const runs = fenceRuns()
    runs.forEach(([[x0, z0], [x1, z1]], i) => {
      const L = Math.hypot(x1 - x0, z1 - z0), yaw = Math.atan2(z0 - z1, x1 - x0) // the run's +x along (x0,z0) -> (x1,z1)
      k.use('fence', at((x0 + x1) / 2, (z0 + z1) / 2, yaw), { len: L / S, every: 0.24, posts: i === 0 ? 'none' : 'start' }) // the gate's own posts close both ends
    })
    // the gate on the path, its posts in line with the fence; flowering bushes either side, outside
    const G = yardGate(), gy = Math.atan2(G.a[1] - G.b[1], G.b[0] - G.a[0]), gw = Math.hypot(G.b[0] - G.a[0], G.b[1] - G.a[1])
    k.use('gate', at((G.a[0]+G.b[0])/2, (G.a[1]+G.b[1])/2, gy), { w: gw / S - 0.06, part: 'posts' })
    for (const s of [-1, 1]) k.use('flowerBush', at(G.c[0] + s * (gw / 2 + 0.2), G.c[1] + 0.14, s, S * 0.85), { flowers: 3, lo: BUSH_LO })
  })
}

export function HomeExterior({ homeN, onHouse, lift }) {
  const obj = useMemo(() => buildYard(homeN, onHouse, lift), [])
  const { pivot, leaf } = useMemo(() => {
    const G = yardGate(), w = Math.hypot(G.b[0]-G.a[0],G.b[1]-G.a[1])/S - 0.06
    const yaw = Math.atan2(G.a[1]-G.b[1],G.b[0]-G.a[0])
    const pivot = new THREE.Group()
    const frame = yardFrame(homeN, onHouse, lift)((G.a[0]+G.b[0])/2,(G.a[1]+G.b[1])/2,yaw)
    frame.multiply(new THREE.Matrix4().makeTranslation(-w/2,0,0))
    frame.decompose(pivot.position,pivot.quaternion,pivot.scale)
    const leaf = makeProp('gate', { w, part:'leaf', open:0 })
    leaf.rotation.y = HOME.gateOpen ? -Math.PI/2 : 0
    pivot.add(leaf)
    return { pivot, leaf }
  }, [homeN, onHouse, lift])
  useFrame((_, dt) => { leaf.rotation.y = THREE.MathUtils.damp(leaf.rotation.y, HOME.gateOpen ? -Math.PI/2 : 0, 15, dt); HOME.gatePassable = HOME.gateOpen && leaf.rotation.y < -1.38 })
  return <><primitive object={obj} /><primitive object={pivot} /><RoofVisitor homeN={homeN} /></>
}
export default HomeExterior
