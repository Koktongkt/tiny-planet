// The market square, drawn (lazy chunk; layout data in ./square.js): the market stalls, tea house, well, lantern gate and
// dressing (props/items/market.js), the village-house catalog cottages and A-frames round it, the paving, and
// (?dev=square) every slot's footprint and name.
//
// Paving (layout in ./cobbles.js): worn white tiles in rings round the well, one instanced mesh (~150 tiles between the stalls), plus a sparse
// mix of soft domes and the meadow's grass clumps in the joints, on the tamped earth the ground paint lays down (App.jsx squareEarth). Toward the ragged rim
// (squareEdge) the tiles sink and go mossy and the grass creeps in, so the square settles into the meadow.
import * as THREE from 'three'
import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { place } from '../world.js'
import { q, paint, occ, Instanced, T } from '../common.jsx'
import { TOUCH } from '../touch.jsx'
import { plantGeo, plantMaterial, plantOutline } from '../art/vegetation/kit.js'
import { SWAY } from './vegLayer.js'
import { HOUSES, CATALOG_HOUSES, houseSpin } from './village.js'
import { SQUARE_C, SLOTS } from './square.js'
import { pavingLayout } from './cobbles.js'
import { houseChimneyTop } from '../props/houses/styles.js'
import { Smoke } from '../riverProps.jsx'
import { HOME_S } from '../home/yard.js'
import { buildHouse } from '../props/houses/buildHouse.js'
import { RAMP, makeProp } from '../props/kit.js'
import '../props/items/market.js'

// the paving: one instanced mesh of white tiles (a unit tile, 1 x 1 footprint and height 0 to 1, corners softened)
function tileGeo() {
  const s = new THREE.Shape(), h = 0.5, c = 0.1
  s.moveTo(-h + c, -h); s.lineTo(h - c, -h); s.quadraticCurveTo(h, -h, h, -h + c); s.lineTo(h, h - c); s.quadraticCurveTo(h, h, h - c, h)
  s.lineTo(-h + c, h); s.quadraticCurveTo(-h, h, -h, h - c); s.lineTo(-h, -h + c); s.quadraticCurveTo(-h, -h, -h + c, -h)
  const g = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false, curveSegments: 3 }); g.rotateX(-Math.PI / 2); return g
}
function Tiles({ items }) {
  const ref = useRef()
  const geo = useMemo(tileGeo, [])
  const mat = useMemo(() => paint(new THREE.MeshToonMaterial({ color: '#ffffff', gradientMap: RAMP, emissive: new THREE.Color('#3a2418'), emissiveIntensity: 0.18 }), 0.05, false, 9), []) // the prop kit's warm toon (shadows go peach, not grey), as her stepping stones
  useEffect(() => {
    const m = ref.current, o = new THREE.Object3D()
    items.forEach((it, i) => { o.position.copy(it.pos); o.quaternion.copy(it.q); o.scale.set(it.sx, it.sy, it.sz); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, it.c) })
    m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true
    m.computeBoundingSphere()
  }, [items])
  return <instancedMesh ref={ref} args={[geo, mat, items.length]} raycast={() => null} />
}

// grass in the joints and the lost tiles' holes, a mix of two kinds, kept sparse: soft low domes (lobed like the old
// lawn tufts) cushion the holes and some joints, the meadow's own leafy clumps (art/vegetation vegGrass, ink hull and
// sway, drawn like VegLayer's) grow from the rest. About a third of the spots stay bare.
const GRASS = [{ leaves: 3 }, { leaves: 4 }]
const hash = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x) }
function splitTufts(items) {
  const domes = [], clumps = [[], []]
  items.forEach((t, i) => { const r = hash(i); if (r < 0.32) return
    if (t.s >= 0.75 || r < 0.45) domes.push({ pos: t.pos, q: t.q, s: 0.55 + t.s * 0.35 }) // a hole, or a joint cushioned
    else clumps[i % 2].push({ pos: t.pos, q: t.q, s: 0.45 + t.s * 0.4, c: new THREE.Color().setScalar(0.9 + r * 0.1) }) })
  return { domes, clumps }
}
function Domes({ items }) {
  const ref = useRef()
  const geo = useMemo(() => { const g = new THREE.SphereGeometry(0.075, 9, 4, 0, Math.PI * 2, 0, Math.PI / 2); const p = g.attributes.position
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x), w = 1 + 0.22 * Math.sin(a * 5); p.setX(i, x * w); p.setZ(i, z * w); p.setY(i, p.getY(i) * 0.75 * (1 + 0.3 * Math.sin(a * 5))) }
    g.computeVertexNormals(); return g }, [])
  const mat = useMemo(() => new THREE.MeshToonMaterial({ color: '#7bb24a', gradientMap: RAMP, emissive: new THREE.Color('#2c3a10'), emissiveIntensity: 0.12 }), [])
  useEffect(() => { const m = ref.current, o = new THREE.Object3D()
    items.forEach((it, i) => { o.position.copy(it.pos); o.quaternion.copy(it.q); o.scale.setScalar(it.s); o.updateMatrix(); m.setMatrixAt(i, o.matrix) })
    m.instanceMatrix.needsUpdate = true; m.computeBoundingSphere() }, [items])
  return <instancedMesh ref={ref} args={[geo, mat, items.length]} raycast={() => null} />
}
function JointGrass({ items }) {
  const { domes, clumps } = useMemo(() => splitTufts(items), [items])
  const m = useMemo(() => plantMaterial(SWAY.vegGrass, false, 'grass'), []), o = useMemo(() => plantOutline(SWAY.vegGrass, 'grass'), [])
  const close = TOUCH ? 1 : 0
  return <><Domes items={domes} />{clumps.map((cl, k) => { const g = (t) => plantGeo('vegGrass', t, GRASS[k])
    return <Instanced key={k} items={cl} geo={g(close).body} lo={g(Math.min(2, close + 1)).body} lo2={g(2).body} mat={m} hull={{ geo: g(close).outline, mat: o }} minCluster={1} /> })}</>
}

// the market's stalls, tea house, well, lantern gate, lamps and dressing (props/items/market.js), each facing the well,
// at her house scale. The ones with lanterns swap to their lit build (an extra glowing mesh) from dusk until morning.
const MARKET = Object.values(SLOTS).filter(s => s.prop)
// one prop build per id; a prop used more than once (the street lamps, the flower barrels) is drawn as instances: one
// instanced mesh per baked part, so four lamps cost what one does
function propGroup(id, lit, slots) {
  const g = makeProp(id, { lit }), m = new THREE.Matrix4(), out = new THREE.Group()
  const at = slots.map(s => { const p = place(s.n, 0.012, s.d ? spinToWell(s) : 0); return new THREE.Matrix4().compose(p.pos, p.q, new THREE.Vector3().setScalar(HOME_S * (s.scale ?? 1))) })
  if (slots.length === 1) { at[0].decompose(g.position, g.quaternion, g.scale); return g }
  g.updateMatrixWorld(true)
  for (const c of g.children) { if (!c.isMesh) continue
    const im = new THREE.InstancedMesh(c.geometry, instancedOutline(c.material), at.length); im.renderOrder = c.renderOrder; im.frustumCulled = false
    at.forEach((a, i) => im.setMatrixAt(i, m.multiplyMatrices(a, c.matrix))); out.add(im) }
  return out
}
// the kit's ink outline shader knows nothing of instances: a copy that applies each instance's matrix first
const OUTLINES = new Map()
function instancedOutline(mat) {
  const from = 'vec4 mv = modelViewMatrix*vec4(position,1.); vec3 n = normalize(normalMatrix*normal);'
  if (!mat.isShaderMaterial || !mat.vertexShader.includes(from)) return mat
  if (!OUTLINES.has(mat)) { const m = mat.clone()
    m.vertexShader = mat.vertexShader.replace(from, 'vec4 p0 = vec4(position,1.); vec3 n0 = normal;\n#ifdef USE_INSTANCING\n p0 = instanceMatrix*p0; n0 = mat3(instanceMatrix)*n0;\n#endif\n vec4 mv = modelViewMatrix*p0; vec3 n = normalize(normalMatrix*n0);')
    OUTLINES.set(mat, m) }
  return OUTLINES.get(mat)
}
function MarketProps() {
  const objs = useMemo(() => { const by = new Map(); for (const s of MARKET) by.set(s.prop, [...(by.get(s.prop) || []), s])
    return [...by].map(([id, slots]) => { const day = propGroup(id, false, slots), lit = CATALOG_LIT.has(id) ? propGroup(id, true, slots) : null
      if (lit) lit.visible = false
      return { day, lit } }) }, [])
  const lamps = useRef(false)
  useFrame(() => { const on = T.night + T.dusk * 0.8 > 0.35; if (on === lamps.current) return; lamps.current = on
    for (const o of objs) if (o.lit) { o.lit.visible = on; o.day.visible = !on } })
  useEffect(() => { for (const { day } of objs) { let main = null; day.traverse(o => { if (!main && o.isMesh && o.material.type !== 'MeshBasicMaterial') main = o }); if (main) occ(main) } }, [objs])
  return objs.map((o, k) => <group key={k}><primitive object={o.day} />{o.lit && <primitive object={o.lit} />}</group>)
}
const CATALOG_LIT = new Set(['market-general-store', 'market-fuku-seed-stall', 'market-shizuka-tea-house', 'market-oharu-fish-stall', 'market-red-bakery-stall', 'market-teal-bakery-stall', 'market-soup-cart', 'market-indigo-kiosk', 'market-lantern-string', 'market-streetlamp'])
function spinToWell(s) { const q0 = place(s.n, 0, 0).q, z = new THREE.Vector3(0, 0, 1).applyQuaternion(q0), x = new THREE.Vector3(1, 0, 0).applyQuaternion(q0); return Math.atan2(s.fwd.dot(x), s.fwd.dot(z)) }

// the square's built cottages (village-house catalog props), doors to the well
function Cottages() {
  const objs = useMemo(() => Object.entries(CATALOG_HOUSES).map(([i, style]) => {
    const p = place(HOUSES[+i], 0, houseSpin(+i)), g = buildHouse(style, { scale: HOME_S })
    g.position.copy(p.pos); g.quaternion.copy(p.q); g.userData.square = style
    return g
  }), [])
  useEffect(() => { for (const g of objs) { let main = null; g.traverse(o => { if (!main && o.isMesh) main = o }); if (main) occ(main) } }, [objs]) // the camera pulls in past them like the other houses
  return objs.map((g, k) => <primitive key={k} object={g} />)
}

// ?dev=square: a flat footprint and a floating label for every slot that has no asset of its own yet
const DEV = (q.get('dev') || '').split(',').includes('square')
const KIND_COL = { stall: '#e2763f', house: '#6b6fa3', building: '#4a4f63', prop: '#3c8f7a' }
function labelTex(text) {
  const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 512; c.height = 96
  x.fillStyle = 'rgba(40,32,26,.82)'; x.beginPath(); x.roundRect(4, 8, 504, 80, 30); x.fill()
  x.fillStyle = '#fff8ec'; x.font = '600 40px Fredoka, Nunito, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 256, 50)
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t
}
const LABELS = {
  well: 'Well', kiko: "Kiko's Bakery", daikichi: "Daikichi's Noodle Cart", oharu: "Oharu's Fish Stall", fuku: "Fuku's Seed Stall",
  store: 'General store', kiosk: 'Kiosk', tea: "Shizuka's Tea House", aframe1: 'A-frame (woodpile)', aframe2: 'A-frame (laundry)',
  aframe3: 'A-frame (birdhouse)', teal: 'Teal cottage', terracotta: 'Terracotta cottage', dustyrose: 'Dusty-rose cottage',
  gate: 'Lantern gate', notice: 'Notice board', coin: 'Coin box', board: 'Errands board', bench: 'Bench', bench2: 'Bench', bus: 'Bus stop',
}
const SHOWN = Object.keys(SLOTS).filter(id => !id.startsWith('lamp') && !id.startsWith('barrel'))
function SlotMarkers() {
  const marks = useMemo(() => SHOWN.map(id => { const s = SLOTS[id], p = place(s.n, 0.012, 0)
    const label = LABELS[id] || id
    return { id, p, r: Math.max(0.12, s.r), col: KIND_COL[s.kind], tex: label && labelTex(label), tall: s.kind === 'prop' ? 0.9 : 1.8 } }), [])
  return marks.map(m => <group key={m.id} position={m.p.pos} quaternion={m.p.q}>
    <mesh rotation={[-Math.PI / 2, 0, 0]} renderOrder={2}><circleGeometry args={[m.r, 40]} /><meshBasicMaterial color={m.col} transparent opacity={0.45} depthWrite={false} /></mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} renderOrder={2}><ringGeometry args={[m.r - 0.03, m.r, 40]} /><meshBasicMaterial color={m.col} /></mesh>
    {m.tex && <sprite position={[0, m.tall, 0]} scale={[1.1, 0.21, 1]} renderOrder={3}><spriteMaterial map={m.tex} depthTest={false} transparent /></sprite>}
  </group>)
}

// chimney smoke for the cottages that have a chimney (the same drifting puffs as the other houses: riverProps Smoke)
const CHIMNEYS = Object.entries(CATALOG_HOUSES).map(([i, style]) => { const ct = houseChimneyTop(style); if (!ct) return null
  const p = place(HOUSES[+i], 0, houseSpin(+i)); return { top: p.pos.clone().add(new THREE.Vector3(...ct).multiplyScalar(HOME_S).applyQuaternion(p.q)), up: p.n } }).filter(Boolean)

const PAVING = pavingLayout()

export default function Square({ DM }) {
  return <><Cottages /><Tiles items={PAVING.tiles} /><MarketProps /><JointGrass items={PAVING.tufts} />{DM && CHIMNEYS.length > 0 && <Smoke DM={DM} CHIMNEYS={CHIMNEYS} />}{DEV && <SlotMarkers />}</>
}
if (typeof window !== 'undefined') window.__square = { SLOTS, SQUARE_C, tiles: PAVING.tiles.length }
