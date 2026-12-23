// The bee farm between her house and the meadow (docs/bee-farm.md). Layout: ./layout.js. Planting: ./planting.js. Evening glow, fireflies and
// bees: ./BeeLife.jsx. A lazy chunk under its own <Cull> and <OutdoorScenery> in App.jsx.
import * as THREE from 'three'
import React, { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { R, place } from '../world.js'
import { Instanced, VIEW, occ, q } from '../common.jsx'
import { TOUCH } from '../touch.jsx'
import { composeStatic as compose, makeProp } from '../props/kit.js'
import '../props/items/exterior.js'
import '../props/items/marketBench.js'
import '../props/items/beefarm.js'
import '../props/houses/honeyCottage.js'
import { plantGeo, worldPlantMaterials } from '../art/vegetation/kit.js'
import { SWAY } from '../world/vegLayer.js'
import { TreeSet } from '../world/TreeSet.jsx'
import { wildflowers, showCrowns } from '../world/MeadowField.jsx'
import { farmFlowers, farmTufts, meadowEdge } from './planting.js'
import { BeeLife } from './BeeLife.jsx'
import { TreeShake } from './TreeShake.jsx'
import { FarmWork } from './FarmWork.jsx'
import { ARCH, BASKET, BENCH, FARM_C, HIVES, HOUSE, NESTS, SHRUBS, TABLE, TREES, frame, pt, trailAt } from './layout.js'

const Residents=React.lazy(()=>import('./Residents.jsx'))
const FamilyReview = q.get('at') === 'bee-family' && React.lazy(() => import('../debug/BeeFamilyReview.jsx'))
// Do not hydrate or tick both fitted skeletons across the planet. Hysteresis
// keeps a short walk back and forth across the boundary from remounting them.
function NearbyFamily(){
  const [near,setNear]=React.useState(false)
  useFrame(()=>{
    const player=window.__player?.n
    if(!player)return
    const distance=player.distanceTo(FARM_C)*R
    if(!near&&distance<8.5)setNear(true)
    else if(near&&distance>10)setNear(false)
  })
  return near?<Residents/>:null
}
const S = 1.25
// inside a placed frame: move by (0, y, 0) room units, lean forward by rx, scale by s
const within = (m, y, rx = 0, s = 1) => m.clone().multiply(new THREE.Matrix4().makeRotationX(rx).setPosition(0, y, 0).scale(new THREE.Vector3(s, s, s)))

// Everything that stands and never moves, baked into one toon mesh, one ink hull and one contact-shadow mesh.
const yardArt = () => compose(k => {
  const use = (id, at, o = {}) => k.use(id, at, o)
  HIVES.forEach(h => use('bee-hive-box', frame(h.x, h.y, h.x + 1, h.y + h.turn), { kind: h.kind }))
  for (const t of NESTS) use('bee-tree-wild', within(frame(t.x, t.y, t.x + t.dx * 2, t.y + t.dy * 2), t.up, 0, t.s))
  for (const t of TREES) if (t.ladder) { const [dx, dy, h, s] = t.ladder, m = frame(t.x + dx, t.y + dy, t.x + dx * .1, t.y + dy * .1); k.within(m, () => k.shadow(.26, .16)); use('bee-ladder', within(m, 0, .3, s), { h }) }
  use('honey-table', frame(TABLE.x, TABLE.y, TABLE.fx, TABLE.fy), {working:!FamilyReview}); use('fruit-basket', frame(BASKET.x, BASKET.y, 1, -2))
  use('bee-arch', frame(ARCH.x, ARCH.y, ARCH.x - ARCH.tx, ARCH.y - ARCH.ty))
  use('market-bench', frame(BENCH.x, BENCH.y, BENCH.fx, BENCH.fy))
})
// Flat things on the grass: they have their own soft contact shadows, so they stay out of the sun's shadow pass.
const groundArt = () => compose(k => {
  const use = (id, at, o = {}) => k.use(id, at, o)
  // the yard's own stepping stones, leading from her house
  for (let i = 0; i < 15; i++) { const u = .02 + .43 * (i / 14) ** 1.12, p = trailAt(u), o = i % 2 ? .035 : -.035; use('farm-step-stone', frame(p.x - p.ty * o, p.y + p.tx * o, p.x + Math.sin(i * 2), p.y + 1, S - .02 * i), { r: .1 }) }
})
const at = (id, m, o) => { const g = makeProp(id, o); g.matrixAutoUpdate = false; g.matrix.copy(m); return g }

// The approved shrubs and tufts, drawn as the world's vegetation layer draws them: ink up close, lighter tiers further out.
const PLANTS = (() => { const sets = {}, add = (id, it) => (sets[id] ||= []).push(it)
  for (const [i, b] of SHRUBS.entries()) add(b.id, { ...place(pt(b.x, b.y), -.01, i * 2.4), s: b.s, c: new THREE.Color().setScalar(.95 + (i % 3) * .04) })
  for (const { id, ...it } of farmTufts()) add(id, it)
  return Object.entries(sets) })()
const KIND = { vegBush: 'grass', vegFlowerBush: 'grass', vegGrass: 'grass', vegTallGrass: 'grass' }
function Plants() {
  return PLANTS.map(([id, items]) => { const close = TOUCH || !id.endsWith('Bush') ? 1 : 0, g = t => plantGeo(id, t), m = worldPlantMaterials(SWAY[id], false, KIND[id])
    return <Instanced key={id} foliage items={items} geo={g(close).body} lo={g(Math.min(2, close + 1)).body} lo2={g(2).body} mat={m.body} hull={{ geo: g(close).outline, mat: m.outline }} minCluster={1} coarseClusters /> })
}

const CENTRE = FARM_C.clone().multiplyScalar(R), _c = new THREE.Vector3(), FAR = [8.2, 9] // back to full flowers inside, crowns outside
function Flowers() {
  const blooms = useMemo(() => wildflowers(farmFlowers(), meadowEdge()), [])
  useEffect(() => () => blooms.traverse(m => { if (m.isInstancedMesh) { m.userData.close.dispose(); m.userData.far?.dispose(); m.material.dispose(); m.dispose() } }), [blooms])
  useFrame(({ camera }) => { const d = blooms.worldToLocal(_c.copy(camera.position)).distanceTo(CENTRE); showCrowns(blooms, VIEW.mode === 'orbit' || d > (blooms.userData.far ? FAR[0] : FAR[1])) })
  return <primitive object={blooms} />
}

const SETS = Object.entries(TREES.reduce((o, t) => { (o[t.id] ||= []).push({ ...place(pt(t.x, t.y), -.02, t.r), s: t.s }); return o }, {}))
export default function BeeFarm() {
  const trees = useRef()
  const { yard, ground, cottage } = useMemo(() => ({ yard: yardArt(), ground: groundArt(), cottage: at('house-honey-cottage', frame(HOUSE.x, HOUSE.y, HOUSE.fx, HOUSE.fy, S, .012)) }), [])
  useEffect(() => { occ(cottage.children.find(m => m.isMesh && m.material.type !== 'MeshBasicMaterial')) }, [cottage]) // the follow camera pulls in past its walls
  useEffect(() => { ground.traverse(m => { m.castShadow = false }) }, [ground]) // after <OutdoorScenery> has switched its children on
  return <>
    <React.Suspense fallback={null}>{FamilyReview ? <FamilyReview /> : <NearbyFamily />}</React.Suspense>
    <primitive object={yard} /><primitive object={ground} /><primitive object={cottage} /><group ref={trees}>{SETS.map(([id, items]) => <TreeSet key={id} id={id} items={items} />)}</group><TreeShake trees={trees} /><FarmWork /><Plants /><Flowers /><BeeLife /></>
}
