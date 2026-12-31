// The living crop and the farm yard (world/riceCycle.js decides what is where, world/farmYard.js where the yard is):
// the rice in the four paddies (seedlings -> tall green -> ears out -> bowed gold -> stubble), the seedling nursery,
// the drying rack with today's sheaves, the thresher and its mat, the stack of straw bales, and the parked handcart.
// The rice is two instanced meshes (leaves and ears) over every planted spot; they are re-posed a few times a second.
import React, {useMemo, useRef} from 'react'
import * as THREE from 'three'
import {useFrame} from '@react-three/fiber'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {PADDIES, R, height} from '../world.js'
import {farmPoint} from './millLayout.js'
import {mulberry32} from './scatter.js'
import {toon, INK} from '../common.jsx'
import {mkOutline} from '../props/kit.js'
import {rot} from '../time/clock.js'
import {NPCS} from '../talk/state.js'
import {farmClock, plantState, yardState, cartBales, LIVE, BALES} from './riceCycle.js'
import {YARD, hutPoint, hutNormal, hutForward, CART_PARK} from './farmYard.js'
import {buildCart, baleGeo, cartMaterial} from './FarmCart.js'

const leafMat = toon('#ffffff', {vertexColors: true, side: THREE.DoubleSide})
const propMat = toon('#ffffff', {vertexColors: true})
const ink = mkOutline(.005, INK)
const V = (x, y, z) => new THREE.Vector3(x, y, z)
function tris(list) { // [[points], colour]...
  const pos = [], col = [], c = new THREE.Color()
  for (const [pts, colour] of list) { c.set(colour); for (const p of pts) { pos.push(p.x, p.y, p.z); col.push(c.r, c.g, c.b) } }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
  g.computeVertexNormals(); return g
}
function tint(g, colour) {
  g = g.index ? g.toNonIndexed() : g
  const c = new THREE.Color(colour), n = g.attributes.position.count, a = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) c.toArray(a, i * 3)
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g
}
// One clump of rice at full height (~.13): six leaves in pairs of blades. Vertex colours are shades only; the hue
// (seedling green, deep green, gold, straw) comes from each instance's colour.
function clumpGeo() {
  const list = []
  for (let l = 0; l < 6; l++) {
    const a = l * 2.4, dx = Math.cos(a), dz = Math.sin(a), h = .105 + .011 * (l % 3), reach = .030 + .007 * ((l * 5) % 3)
    const root = V(0, 0, 0), knee = V(dx * .011, h * .7, dz * .011), tip = V(dx * reach, h, dz * reach)
    const left = V(dx * .013 - dz * .009, h * .62, dz * .013 + dx * .009), right = V(dx * .013 + dz * .009, h * .62, dz * .013 - dx * .009)
    list.push([[root, left, knee, knee, left, tip], l % 2 ? '#a3a3a3' : '#bdbdbd'], [[root, knee, right, right, knee, tip], l % 2 ? '#e8e8e8' : '#ffffff'])
  }
  return tris(list)
}
// Three ears on their stalks, upright; the instance leans them over as they fill (bow).
function earGeo() {
  const list = []
  for (let e = 0; e < 3; e++) {
    const a = e * 2.1 + .4, dx = Math.cos(a) * .012, dz = Math.sin(a) * .012, top = .135 + .012 * e
    const base = V(dx * .3, .06, dz * .3), neck = V(dx, top, dz)
    list.push([[V(base.x - .002, base.y, base.z), V(base.x + .002, base.y, base.z), neck], '#cfcfcf'])
    const side = V(-dz, 0, dx).normalize().multiplyScalar(.0055)
    const mid = neck.clone().add(V(dx * .4, .024, dz * .4)), tip = neck.clone().add(V(dx * .9, .052, dz * .9))
    list.push([[neck, mid.clone().add(side), tip, neck, tip, mid.clone().sub(side)], e % 2 ? '#ffffff' : '#e2e2e2'])
  }
  return tris(list)
}
// A sheaf hung over a bar: two straw halves hanging either side of the bar, bound at the top.
function hungSheafGeo() {
  const parts = []
  for (const s of [-1, 1]) {
    parts.push(tint(new THREE.CylinderGeometry(.012, .019, .085, 7).translate(0, -.040, 0).rotateX(s * .32).translate(0, 0, s * .010), s > 0 ? '#e3c97c' : '#d4b666'))
    parts.push(tint(new THREE.ConeGeometry(.020, .034, 7).rotateX(Math.PI).translate(0, -.098, 0).rotateX(s * .32).translate(0, 0, s * .010), '#c9a656'))
  }
  parts.push(tint(new THREE.CylinderGeometry(.015, .015, .010, 7).rotateZ(Math.PI / 2).translate(0, .002, 0), '#8f6d3c'))
  return mergeGeometries(parts)
}
// Ground frame at a yard point: x along the hut, y up, z toward the trail.
function yardFrame(x, z, lift = 0) {
  const n = hutPoint(x, z), side = hutNormal.clone().cross(hutForward).projectOnPlane(n).normalize(), fwd = hutForward.clone().projectOnPlane(n).normalize()
  return new THREE.Matrix4().makeBasis(side, n, fwd).setPosition(n.clone().multiplyScalar(R + height(n) + lift))
}
const grounded = (g, x, z, lift = 0) => g.applyMatrix4(yardFrame(x, z, lift))
const bx = (w, h, d, x, y, z, colour, rx = 0, ry = 0, rz = 0) => tint(new THREE.BoxGeometry(w, h, d).rotateX(rx).rotateY(ry).rotateZ(rz).translate(x, y, z), colour)
const cyl = (r, len, x, y, z, colour, rx = 0, rz = 0) => tint(new THREE.CylinderGeometry(r, r, len, 6).rotateX(rx).rotateZ(rz).translate(x, y, z), colour)

// The planted spots: the same rows the paddies have always had (5 rows along x, y = -.64 .. .64), each row split in
// two halves (segment 2*row + half); f orders the spots in a segment from the bank inward, the way they are planted.
export function cropLayout() {
  const rng = mulberry32(915), spots = []
  for (const [k, plot] of PADDIES.entries()) for (let row = 0; row < 5; row++) {
    const y = (row - 2) * .32, span = .87 * Math.sqrt(1 - y * y), count = Math.max(3, Math.round(span * plot.width * 24))
    for (let j = 0; j < count; j++) {
      const x = ((j + .5) / count * 2 - 1) * span, half = x < 0 ? 0 : 1
      const n = farmPoint(plot.x + plot.width * x, plot.y + plot.depth * y)
      const f = half ? 1 - (j + .5 - count / 2) / (count / 2) : (j + .5) / (count / 2)
      spots.push({k, s: 2 * row + half, f: Math.min(.999, Math.max(0, f)), n, size: .85 + .32 * rng(), spin: rng() * Math.PI * 2, lean: (rng() - .5) * .2})
    }
  }
  return spots
}
const NURSERY_N = 28
function nurseryLayout() {
  const rng = mulberry32(77), out = []
  const {x, z, w, d} = YARD.nursery
  for (let i = 0; i < NURSERY_N; i++) {
    const gx = (i % 7 + .5) / 7 - .5, gz = (Math.floor(i / 7) + .5) / 4 - .5
    out.push({n: hutPoint(x + gx * w * .86, z + gz * d * .8), size: .5 + .2 * rng(), spin: rng() * 6.28})
  }
  return out
}
const RACK_N = 18
function yardGeometry() {
  const {rack, thresher, stack, nursery} = YARD, parts = []
  // nursery bed: a low earth rim round a sheet of water over the seedling mud
  const nb = []
  for (const s of [-1, 1]) { nb.push(bx(nursery.w + .03, .022, .016, 0, .008, s * nursery.d / 2, '#8a6b47')); nb.push(bx(.016, .022, nursery.d, s * nursery.w / 2, .008, 0, '#8a6b47')) }
  nb.push(bx(nursery.w, .006, nursery.d, 0, .006, 0, '#6f5a3c'), bx(nursery.w - .01, .002, nursery.d - .01, 0, .011, 0, '#a9d3c2'))
  parts.push(...nb.map(g => grounded(g, nursery.x, nursery.z, -.004)))
  // hazakake: crossed-pole legs at both ends and the middle, two bars, along the hut (z)
  const half = rack.len / 2
  for (const z of [-half, 0, half]) for (const s of [-1, 1]) parts.push(grounded(cyl(.0055, .33, 0, .155, 0, '#7a5534', 0, s * .16), rack.x, rack.z + z))
  for (const y of [.215, .135]) parts.push(grounded(cyl(.0055, rack.len + .06, 0, y, 0, '#8b6340', Math.PI / 2), rack.x, rack.z))
  // senba-koki: a low trestle with a comb of iron teeth along its top, on a straw mat (goza)
  const t = []
  t.push(bx(.24, .003, .20, -.03, .002, 0, '#d8c48a'), bx(.24, .0035, .006, -.03, .004, -.07, '#bfa766'), bx(.24, .0035, .006, -.03, .004, .07, '#bfa766'))
  for (const z of [-.05, .05]) t.push(bx(.012, .09, .012, -.04, .045, z, '#7a5534', 0, 0, .18), bx(.012, .09, .012, .03, .045, z, '#7a5534', 0, 0, -.18))
  t.push(bx(.020, .016, .13, -.005, .092, 0, '#8b6340'))
  for (let i = 0; i < 13; i++) t.push(bx(.003, .03, .003, -.005, .113, -.054 + i * .009, '#5d6066'))
  t.push(bx(.07, .008, .04, .07, .004, 0, '#8b6340')) // the board he stands on
  t.push(tint(new THREE.SphereGeometry(.03, 8, 5).scale(1.4, .45, 1).translate(-.075, 0, .03), '#e4c574')) // threshed grain
  parts.push(...t.map(g => grounded(g, thresher.x, thresher.z)))
  // straw pile beside the stack
  parts.push(grounded(tint(new THREE.SphereGeometry(.05, 8, 5).scale(1.2, .55, .9).translate(.09, 0, 0), '#d7bf78'), stack.x, stack.z))
  return mergeGeometries(parts)
}
// A back basket (seoi-kago) standing against the hut wall, leaning in a little: a tapered woven drum with bands.
function basketGeo(k) {
  const prof = [[0, 0], [.044, 0], [.050, .02], [.061, .10], [.071, .178], [.075, .190], [.069, .192], [.065, .180], [.055, .10], [.044, .014], [0, .014]]
  const parts = [tint(new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 14), '#ad7640')]
  for (const y of [.04, .08, .12, .16]) parts.push(tint(new THREE.TorusGeometry(.050 + .021 * (y - .02) / .16 + .0015, .0028, 4, 14).rotateX(Math.PI / 2).translate(0, y, 0), '#c9955a'))
  return mergeGeometries(parts).scale(k, k, k).rotateZ(-.10)
}
// three bales side by side on the ground, one on top between two of them
const stackFrames = [[-.07, 0], [0, 0], [.07, 0], [-.035, .059]].map(([x, lift]) =>
  yardFrame(YARD.stack.x + x, YARD.stack.z, .034 + lift).multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2)))
// Planted positions and row headings stay fixed while the farmers work.
// Keep the original double precision all the way to setMatrixAt.
const up = V(0, 1, 0), leanAxis = V(1, 0, 0), bowAxis = V(0, 0, 1)
const ripeLeaf = new THREE.Color('#e0bd5c'), ripeEar = new THREE.Color('#efcc6c')
function plantedSpots(rows, lift) {
  const turn = new THREE.Quaternion()
  return rows.map(({n, spin, ...spot}) => ({
    ...spot,
    p: n.clone().multiplyScalar(R + height(n) + lift),
    facing: new THREE.Quaternion().setFromUnitVectors(up, n).multiply(turn.setFromAxisAngle(up, spin)),
  }))
}
function rackFrames() {
  const turn = new THREE.Matrix4().makeRotationY(Math.PI / 2)
  return Array.from({length:RACK_N}, (_, i) => {
    const along = (Math.floor(i / 2) + .5) / (RACK_N / 2) - .5
    return yardFrame(YARD.rack.x, YARD.rack.z + along * YARD.rack.len * .96, i % 2 ? .135 : .215).multiply(turn)
  })
}
export function RiceCrop() {
  const crop = useMemo(() => plantedSpots(cropLayout(), .044), [])
  const nursery = useMemo(() => plantedSpots(nurseryLayout(), .008), [])
  const rack = useMemo(rackFrames, [])
  const pose = useMemo(() => ({
    m:new THREE.Matrix4(), q:new THREE.Quaternion(), s:new THREE.Vector3(), c:new THREE.Color(),
    tilt:new THREE.Quaternion(), st:{},
  }), [])
  const art = useMemo(() => {
    const leaves = new THREE.InstancedMesh(clumpGeo(), leafMat, crop.length + NURSERY_N), ears = new THREE.InstancedMesh(earGeo(), leafMat, crop.length)
    const sheaves = new THREE.InstancedMesh(hungSheafGeo(), propMat, RACK_N), bales = new THREE.InstancedMesh(baleGeo(), propMat, BALES)
    for (const m of [leaves, ears, sheaves, bales]) { m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage) }
    const yard = yardGeometry(), cart = buildCart()
    // the parked cart
    const n = CART_PARK.n, f = CART_PARK.fwd.clone().projectOnPlane(n).normalize()
    cart.group.matrixAutoUpdate = false
    cart.group.matrix.makeBasis(n.clone().cross(f).normalize(), n, f).setPosition(n.clone().multiplyScalar(R + height(n)))
    const baskets = YARD.baskets.map(({x, z}, i) => { const g = grounded(basketGeo(i ? 1 : 1.08), x, z, -.003); return [new THREE.Mesh(g, propMat), new THREE.Mesh(g, ink)] })
    return {leaves, ears, sheaves, bales, yard, cart, baskets}
  }, [])
  const clock = useRef(9)
  useFrame((_, dt) => {
    clock.current += dt
    if (clock.current < .35) return
    clock.current = 0
    const {day, u} = farmClock(rot.a), {leaves, ears, sheaves, bales, cart} = art
    const {m, q, s, c, tilt, st} = pose
    crop.forEach((o, i) => {
      plantState(o.k, o.s, o.f, day, u, LIVE, st)
      q.copy(o.facing).multiply(tilt.setFromAxisAngle(leanAxis, o.lean * st.h))
      const k = st.show ? o.size : 0
      leaves.setMatrixAt(i, m.compose(o.p, q, s.set(k * (.55 + .45 * st.h), k * st.h, k * (.55 + .45 * st.h))))
      if (st.stubble) c.set('#c8ab69')
      else c.set(st.h < .45 ? '#b9d86f' : '#a6c45a').lerp(ripeLeaf, st.gold)
      leaves.setColorAt(i, c)
      const e = st.show && !st.stubble ? st.ear * k * (.7 + .3 * st.h) : 0
      q.multiply(tilt.setFromAxisAngle(bowAxis, -1.0 * st.bow))
      ears.setMatrixAt(i, m.compose(o.p, q, s.set(e, e, e)))
      ears.setColorAt(i, c.set('#9fbf58').lerp(ripeEar, st.gold))
    })
    const yd = yardState(day, u, LIVE)
    nursery.forEach((o, j) => {
      const i = crop.length + j, k = j < Math.round(yd.nursery * NURSERY_N) ? o.size : 0
      leaves.setMatrixAt(i, m.compose(o.p, o.facing, s.set(k * .7, k * .32, k * .7)))
      leaves.setColorAt(i, c.set('#c3e07c'))
    })
    const hung = Math.round(yd.rack * RACK_N)
    rack.forEach((f, i) => sheaves.setMatrixAt(i, i < hung ? f : m.makeScale(0, 0, 0)))
    stackFrames.forEach((f, i) => bales.setMatrixAt(i, i < yd.bales ? f : m.makeScale(0, 0, 0)))
    for (const mesh of [leaves, ears, sheaves, bales]) { mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true }
    const sachi = NPCS.find(o => o.key === 'farm wife')
    cart.group.visible = !sachi?.st?.cart && !sachi?.st?.cartShown
    cart.load(cartBales(day))
    // each back basket stands at the wall unless its farmer is wearing it
    ;['farmer', 'farm wife'].forEach((key, i) => { const on = NPCS.find(o => o.key === key)?.st?.basket === true; for (const mesh of art.baskets[i]) mesh.visible = !on })
  })
  return <>
    <primitive object={art.leaves}/><primitive object={art.ears}/><primitive object={art.sheaves}/><primitive object={art.bales}/>
    <mesh geometry={art.yard} material={propMat}/><mesh geometry={art.yard} material={ink}/>
    <primitive object={art.cart.group}/>
    {art.baskets.flat().map((mesh, i) => <primitive key={i} object={mesh}/>)}
  </>
}
export {cartMaterial}
