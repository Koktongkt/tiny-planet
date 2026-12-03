// The market square, drawn (lazy chunk; layout data in ./square.js): the village-house catalog cottages round it, the
// cobbles, and (?dev=square) the footprints of the slots still waiting for their assets.
//
// Paving: one instanced mesh of flat pale slabs like her stepping stones (~96 triangles each, a few hundred: one draw call) on the tamped earth
// the ground paint lays down (App.jsx squareEarth). They are dense inside the ragged edge (squareEdge) and thin out into
// the grass past it, so the square fades into the meadow instead of ending at a kerb.
import * as THREE from 'three'
import { useEffect, useMemo, useRef } from 'react'
import { place } from '../world.js'
import { q, paint, occ } from '../common.jsx'
import { HOUSES, CATALOG_HOUSES, houseSpin } from './village.js'
import { SQUARE_C, SLOTS } from './square.js'
import { cobbleLayout, tileLayout, wornLayout } from './cobbles.js'
import { houseChimneyTop } from '../props/houses/styles.js'
import { Smoke } from '../riverProps.jsx'
import { HOME_S } from '../home/yard.js'
import { buildHouse } from '../props/houses/buildHouse.js'
import { RAMP } from '../props/kit.js'

// draft: ?tiles=grid|bond|rings|hex swaps the slabs for a solid tiled floor
const TILES = q.get('tiles'), WORN = TILES === 'worn' && wornLayout()
function tileGeo(hex) { // a unit tile (1 x 1 footprint, height 0 to 1), corners softened; the hexagon is across-flats 1
  const s = new THREE.Shape()
  if (hex) { for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + k * Math.PI / 3, r = 0.5 / Math.cos(Math.PI / 6); k ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r) } }
  else { const h = 0.5, c = 0.1; s.moveTo(-h + c, -h); s.lineTo(h - c, -h); s.quadraticCurveTo(h, -h, h, -h + c); s.lineTo(h, h - c); s.quadraticCurveTo(h, h, h - c, h); s.lineTo(-h + c, h); s.quadraticCurveTo(-h, h, -h, h - c); s.lineTo(-h, -h + c); s.quadraticCurveTo(-h, -h, -h + c, -h) }
  const g = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false, curveSegments: 3 }); g.rotateX(-Math.PI / 2); return g
}
function Cobbles() {
  const ref = useRef()
  const items = useMemo(() => WORN ? WORN.tiles : TILES ? tileLayout(TILES) : cobbleLayout(), [])
  // a flat slab with a rounded rim (unit radius, height 0 to 1; 96 triangles), scaled per instance
  const geo = useMemo(() => { if (TILES) return tileGeo(TILES === 'hex'); const g = new THREE.LatheGeometry([[1, 0], [1, 0.45], [0.94, 0.82], [0.8, 1], [0, 1]].map(([x, y]) => new THREE.Vector2(x, y)), 16)
    const p = g.attributes.position, nm = g.attributes.normal // the top is dead flat: point its normals straight up so it shades as one even face
    for (let i = 0; i < p.count; i++) if (p.getY(i) > 0.999) nm.setXYZ(i, 0, 1, 0)
    return g }, [])
  const mat = useMemo(() => paint(new THREE.MeshToonMaterial({ color: '#ffffff', gradientMap: RAMP, emissive: new THREE.Color('#3a2418'), emissiveIntensity: 0.18 }), 0.05, false, 9), []) // the prop kit's warm toon (shadows go peach, not grey), as her stepping stones
  useEffect(() => {
    const m = ref.current, o = new THREE.Object3D()
    items.forEach((it, i) => { o.position.copy(it.pos); o.quaternion.copy(it.q); o.scale.set(it.sx, it.sy, it.sz); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, it.c) })
    m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true
    m.computeBoundingSphere()
  }, [items])
  return <instancedMesh ref={ref} args={[geo, mat, items.length]} raycast={() => null} />
}

// grass tufts in the worn draft's joints and lost tiles: lobed domes like the lawn's
function Tufts({ items }) {
  const ref = useRef()
  const geo = useMemo(() => { const g = new THREE.SphereGeometry(0.095, 9, 4, 0, Math.PI * 2, 0, Math.PI / 2); const p = g.attributes.position
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x), w = 1 + 0.22 * Math.sin(a * 5); p.setX(i, x * w); p.setZ(i, z * w); p.setY(i, p.getY(i) * 0.8 * (1 + 0.3 * Math.sin(a * 5))) }
    g.computeVertexNormals(); return g }, [])
  const mat = useMemo(() => new THREE.MeshToonMaterial({ color: '#8cc456', gradientMap: RAMP, emissive: new THREE.Color('#2c3a10'), emissiveIntensity: 0.15 }), [])
  useEffect(() => { const m = ref.current, o = new THREE.Object3D()
    items.forEach((it, i) => { o.position.copy(it.pos); o.quaternion.copy(it.q); o.scale.setScalar(it.s); o.updateMatrix(); m.setMatrixAt(i, o.matrix) })
    m.instanceMatrix.needsUpdate = true; m.computeBoundingSphere() }, [items, geo])
  return <instancedMesh ref={ref} args={[geo, mat, items.length]} raycast={() => null} />
}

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
  well: 'Well',
  kiko: "Kiko's Bakery",
  daikichi: "Daikichi's Noodle Cart",
  oharu: "Oharu's Fish Stall",
  fuku: "Fuku's Seed Stall",
  store: 'General store',
  tea: "Shizuka's Tea House",
  teaSeat: 'Tea parasol + table',
  aframe1: 'A-frame house 1',
  aframe2: 'A-frame house 2',
  aframe3: 'A-frame house 3',
  teal: 'Teal flower-box cottage',
  terracotta: 'Terracotta lantern cottage',
  dustyrose: 'Dusty-rose laundry cottage',
  gateW: 'Lantern gate post',
  gateE: 'Lantern gate post',
  board: 'Errands board',
  crate: 'Shipping crate',
  bench: 'Bench',
  bench2: 'Bench',
  bus: 'Bus stop',
}
const SHOWN = ['well', 'kiko', 'daikichi', 'oharu', 'fuku', 'store', 'tea', 'teaSeat', 'aframe1', 'aframe2', 'aframe3', 'gateW', 'gateE', 'crate']
function SlotMarkers() {
  const marks = useMemo(() => SHOWN.map(id => { const s = SLOTS[id], p = place(s.n, 0.012, 0)
    const label = id === 'gateE' ? null : id === 'gateW' ? 'Lantern gate' : s.built ? LABELS[id] + ' (stall pending)' : LABELS[id]
    return { id, p, r: Math.max(0.12, s.r), col: KIND_COL[s.kind], tex: label && labelTex(label), tall: s.kind === 'house' || s.kind === 'building' ? 1.0 : 0.6 } }), [])
  return marks.map(m => <group key={m.id} position={m.p.pos} quaternion={m.p.q}>
    <mesh rotation={[-Math.PI / 2, 0, 0]} renderOrder={2}><circleGeometry args={[m.r, 40]} /><meshBasicMaterial color={m.col} transparent opacity={0.45} depthWrite={false} /></mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} renderOrder={2}><ringGeometry args={[m.r - 0.03, m.r, 40]} /><meshBasicMaterial color={m.col} /></mesh>
    {m.tex && <sprite position={[0, m.tall, 0]} scale={[1.1, 0.21, 1]} renderOrder={3}><spriteMaterial map={m.tex} depthTest={false} transparent /></sprite>}
  </group>)
}

// chimney smoke for the cottages that have a chimney (the same drifting puffs as the other houses: riverProps Smoke)
const CHIMNEYS = Object.entries(CATALOG_HOUSES).map(([i, style]) => { const ct = houseChimneyTop(style); if (!ct) return null
  const p = place(HOUSES[+i], 0, houseSpin(+i)); return { top: p.pos.clone().add(new THREE.Vector3(...ct).multiplyScalar(HOME_S).applyQuaternion(p.q)), up: p.n } }).filter(Boolean)

export default function Square({ DM }) {
  return <><Cottages /><Cobbles />{WORN && <Tufts items={WORN.tufts} />}{DM && CHIMNEYS.length > 0 && <Smoke DM={DM} CHIMNEYS={CHIMNEYS} />}{DEV && <SlotMarkers />}</>
}
if (typeof window !== 'undefined') window.__square = { SLOTS, SQUARE_C, cobbles: () => cobbleLayout().length }
