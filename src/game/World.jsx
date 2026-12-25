import {FieldResponse} from '../collections/FieldResponse.jsx'
import {activity} from '../collections/activity.js'
import {castSite,CAST_SECONDS} from './castSites.js'
import {wind} from '../world.js'
import {actors,bodyRadius} from '../world/blockers.js'
import {clearCottageForage} from '../world/apothecarySite.js'
import {woodland} from '../world/forestLayout.js'
import {overlook,marketBench} from '../world/harbourPlan.js'
import {peak} from '../world/peakLayout.js'
import {teaSeats} from '../world/teaHouse.js'
import {TEA, playerMaySit, setPlayerStool, orderTea} from '../world/teaSeats.js'
import {NPCS} from '../talk/state.js'
import {hutSeats} from '../world/farmHut.js'
import { benchSeat, bench2Seat, BENCH, BENCH2 } from '../npc/routines.js'
import { OLD_WORLD } from '../world/flag.js'
import { SLOTS } from '../world/square.js'
import { advanceBucket, millBucket, wellBucket, pullBucket, BUCKET_TRAVEL } from '../world/wellBucket.js'
import {bankSeat,lawn,lieOnBank,riseFromBank} from '../world/lakeBank.js'
import {board,canBoard,canLand,boatAnchor,pierAnchor,dockSeat,canInspect,inspect,ruins,waterRadius} from '../world/lakeRide.js'
import { takeMarketSeat, leaveMarketSeat } from '../world/marketSeat.js'
import { MILL_WELL, MILL_BENCH } from '../world/meadowLayout.js'
import { NEAR } from './near.js'
// 3D side of Gather & Craft: gatherable props, sheep, fireflies, the Home bench, placed decor + ghost preview,
// the rope bridge + cliff-top reward, the player's lantern, and the proximity/interaction loop.
import { onTap, TOUCH } from '../touch.jsx'
import { startAct, ACT, FREEZE } from '../act.js'
import * as THREE from 'three'
import React, { useMemo, useRef, useEffect, useLayoutEffect, useReducer, useState, lazy, Suspense } from 'react'
const StageBWorld = lazy(() => import('../systems/World3D.jsx')) // Stage B garden + errands board (lazy)
import { useFrame, useThree } from '@react-three/fiber'
import { R, height, place, around, ZONES, LAKE_W, HARB_W, CLIFF_H, seaDepth } from '../world.js'
import { T, C, toon, glow, planetRef } from '../common.jsx'
import { G, emit, subscribe, setPanel, add, markTaken, available, toast, count, take } from './store.js'
import { watchReady } from '../signals.js'
import { YARD } from '../home/yard.js'
import { ITEMS, decorName } from './items.js'
import { toolRack } from '../collections/gatherTools.js'
import { repeatNearby } from '../collections/gatherMotion.js'
import { satchelController } from '../collections/satchel.js'
import { NEEDS_TOOL } from './recipes.js'
import { placeSpots, toward } from './spotLayout.js'
import { FORAGE, forageSpawns } from './forageTable.js'
import { bakePropMeshes } from './propBake.js'
import { notePickup } from './prompt/hints.js'
import { pickTarget, promptWeight } from './prompt/logic.js'
import { atPlanet, facingCos } from './prompt/anchors.js'
import { placePrompt } from './prompt/WorldPrompt.jsx'
import { createFindCue } from '../collections/findCue.js'
import { setOutline } from './prompt/outline.js'
// the traveller stands between the camera and the item: on screen near each other, and she is the closer one
const _cv = new THREE.Vector3(), _cp = new THREE.Vector3(), _ca = new THREE.Vector3()
function covers(camera, player, at) {
  player.getWorldPosition(_cp); _cv.set(0, 1, 0).transformDirection(player.matrixWorld); _cp.addScaledVector(_cv, 0.22); at(_ca) // her chest
  if (camera.position.distanceTo(_cp) >= camera.position.distanceTo(_ca)) return false
  _cv.copy(_cp).project(camera); _ca.project(camera)
  return Math.hypot((_cv.x - _ca.x) * innerWidth / 2, (_cv.y - _ca.y) * innerHeight / 2) < Math.min(innerWidth, innerHeight) * 0.13
}
const CANDS = []
const ForageProp = lazy(() => import('../art/forage/MergedForage.jsx')) // Stage C seasonal forage props (Studio's, merged to 2 calls each)

const q = new URLSearchParams(location.search)
const UPV = new THREE.Vector3(0, 1, 0)
export const GAME = { P: null, blocked: () => false, village: null, Zc: null, home: null, actions: {} }
const posOf = (n, lift = 0) => n.clone().normalize().multiplyScalar(R + height(n) + lift)

// ---------- layout (deterministic, so saved respawn state keeps matching) ----------
let LAYOUT = null
export function layout(Zc, village, homeN, blocked0) {
  if (LAYOUT) return LAYOUT
  const blocked = (n) => blocked0(n) || seaDepth(n) > 0 // nothing laid out in the sea (seaDepth is 0 under ?world=old)
  GAME.Zc = Zc; GAME.village = village; GAME.blocked = blocked
  // gatherables (spotLayout.js: pure, so the unit tests run the same layout)
  const spots = placeSpots(Zc, village, blocked, GAME.P ? GAME.P.n : Zc.meadow)
  if(woodland)clearCottageForage(spots,blocked)
  // home bench
  const hp = place(homeN, 0, 0)
  const benchN = posOf(homeN).add(new THREE.Vector3(YARD.bench[0], 0, YARD.bench[1]).applyQuaternion(hp.q)).normalize()
  // rope bridge up the cliff, on the side away from the lake
  const cc = Zc.cliff, cr = ZONES.cliff.r, awayAz = toward(cc, Zc.lake, 0.2).clone()
  const out = toward(cc, cc.clone().multiplyScalar(2).sub(awayAz), 1) // dummy init
  const dirAway = cc.clone().sub(toward(cc, Zc.lake, 0.05)).normalize()
  const A = toward(cc, cc.clone().add(dirAway), cr + 0.24), B = toward(cc, cc.clone().add(dirAway), cr - 0.03)
  const top = toward(cc, cc.clone().add(dirAway), cr * 0.35)
  G.benchPos = posOf(benchN); LAYOUT = window.__layout = { spots, bench: { n: benchN, pos: posOf(benchN), q: place(benchN, 0, 0).q }, homeN, homePos: posOf(homeN), bridge: { A, B, hA: height(A) + 0.03, hB: height(B) + 0.012, top, chest: toward(top, B, 0.022).applyAxisAngle(top, 1.3).normalize() } }
  void out
  if (q.get('decor') === 'demo') { const hpos = posOf(homeN); G.s.placed = [['wreath', 0.3, 0.55, 0], ['basket', 0.62, 0.2, 0.6], ['mosslamp', 0.18, 0.72, 0], ['chime', 0.75, -0.15, 0.3]].map(([item, x, z, rot], i) => ({ uid: 'demo' + i, item, rot, n: hpos.clone().add(new THREE.Vector3(x, 0, z).applyQuaternion(hp.q)).normalize().toArray() })) }
  if (q.has('place')) G.ui.place = { item: q.get('place'), rot: 0.6 }
  return LAYOUT
}
// rope-bridge helpers used by the player controller
export function ropeT(n) { // returns {t, s} along the bridge or null
  if (!LAYOUT || !G.s.unlocked.bridge) return null
  const { A, B } = LAYOUT.bridge, ab = B.clone().sub(A), L2 = ab.lengthSq(), t = n.clone().sub(A).dot(ab) / L2
  const side = n.clone().sub(A.clone().addScaledVector(ab, t)).length() * R
  return { t, side }
}
export function ropeLift(n) {
  const r = ropeT(n); if (!r || r.t < 0 || r.t > 1.02 || r.side > 0.14) return 0
  const { hA, hB } = LAYOUT.bridge, tt = Math.min(1, r.t), h = hA + (hB - hA) * tt - 0.05 * Math.sin(Math.PI * tt)
  return Math.max(0, h - height(n))
}
export const ropePass = (n) => { const r = ropeT(n); return !!r && r.t > -0.05 && r.t < 1.2 && r.side < 0.16 }

// ---------- prop meshes ----------
const _sx = new THREE.Vector3(), _sm = new THREE.Matrix4()
const hullMat = new THREE.MeshBasicMaterial({ color: '#4a3a35', side: THREE.BackSide })
const M = {}; const m = (k, c) => (M[k] = M[k] || toon(c))
function Mx({ geo, mat, hull = 1.12, ...p }) { return <group {...p}><mesh geometry={geo} material={mat} />{hull && <mesh geometry={geo} material={hullMat} scale={hull} />}</group> }
const GE = (() => {
  const g = {}
  g.sph = new THREE.SphereGeometry(1, 16, 12); g.cyl = new THREE.CylinderGeometry(1, 1, 1, 12); g.cone = new THREE.ConeGeometry(1, 1, 12); g.box = new THREE.BoxGeometry(1, 1, 1)
  g.cap = new THREE.SphereGeometry(1, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2); g.ico = new THREE.IcosahedronGeometry(1, 0); g.tor = new THREE.TorusGeometry(1, 0.18, 8, 24)
  g.ring = new THREE.RingGeometry(0.8, 1, 32)
  return g
})()
// in-season forage counts, refreshed when the season or the wet level (0.1 steps) changes; empty until liveC sets __T.season
const FORAGE_N = {}, FORAGE_SET = new Set(FORAGE.map(f => f.id)); let forageKey = ''
function forageTick(onChange) { const k = T.season ? T.season + ((T.wet || 0) * 10 | 0) : ''; if (k === forageKey) return; forageKey = k; if (onChange) setTimeout(onChange, 0)
  for (const id in FORAGE_N) FORAGE_N[id] = 0; if (k) for (const [, id, n] of forageSpawns(T.season, T.wet || 0)) FORAGE_N[id] = n }
export function Prop({ item, s = 1 }) {
  const t = (k, c) => m(k, c)
  switch (item) {
    case 'wood': return <group scale={s}><Mx geo={GE.cyl} mat={t('wood', '#a8744c')} scale={[0.028, 0.16, 0.028]} position={[0, 0.03, 0]} rotation={[0, 0, Math.PI / 2 - 0.15]} /><Mx geo={GE.cyl} mat={t('wood2', '#8a5a3c')} scale={[0.024, 0.13, 0.024]} position={[0.01, 0.07, 0.02]} rotation={[0.3, 0.6, Math.PI / 2 + 0.1]} /><Mx geo={GE.sph} mat={t('leaf', '#9cc46a')} scale={[0.02, 0.012, 0.03]} position={[0.05, 0.1, 0.03]} /></group>
    case 'pinecone': return <group scale={s}><Mx geo={GE.cone} mat={t('pine', '#a8744c')} scale={[0.032, 0.07, 0.032]} position={[0, 0.035, 0]} rotation={[Math.PI, 0, 0]} /><Mx geo={GE.sph} mat={t('pine', '#a8744c')} scale={0.03} position={[0, 0.06, 0]} /></group>
    case 'mushroom': return <group scale={s}><Mx geo={GE.cyl} mat={t('stem', '#fbf3e4')} scale={[0.018, 0.06, 0.018]} position={[0, 0.03, 0]} /><Mx geo={GE.cap} mat={t('mush', '#d9564a')} scale={[0.05, 0.04, 0.05]} position={[0, 0.058, 0]} />{[[0.02, 0.085, 0.018], [-0.022, 0.08, 0.008], [0.004, 0.096, -0.016]].map((p, i) => <mesh key={i} geometry={GE.sph} material={t('dots', '#fffaf0')} scale={0.008} position={p} />)}<Mx geo={GE.cap} mat={t('mush', '#d9564a')} scale={[0.028, 0.024, 0.028]} position={[0.05, 0.03, 0.02]} /><mesh geometry={GE.cyl} material={t('stem', '#fbf3e4')} scale={[0.01, 0.03, 0.01]} position={[0.05, 0.015, 0.02]} /></group>
    case 'acorn': return <group scale={s}><Mx geo={GE.sph} mat={t('acorn', '#c98a4a')} scale={[0.026, 0.032, 0.026]} position={[0, 0.03, 0]} /><Mx geo={GE.cap} mat={t('acap', '#7a5236')} scale={[0.029, 0.02, 0.029]} position={[0, 0.045, 0]} /><Mx geo={GE.sph} mat={t('acorn', '#c98a4a')} scale={[0.02, 0.025, 0.02]} position={[0.04, 0.022, 0.01]} rotation={[0, 0, 1.2]} /></group>
    case 'moss': case 'glowmoss': { const gm = item === 'glowmoss'; return <group scale={s}><Mx geo={GE.ico} mat={gm ? G_MOSS : t('mossm', '#6f9e4f')} scale={[0.07, 0.035, 0.06]} position={[0, 0.012, 0]} hull={gm ? 0 : 1.1} /><Mx geo={GE.ico} mat={gm ? G_MOSS : t('mossl', '#8fbf6a')} scale={[0.04, 0.03, 0.04]} position={[0.04, 0.02, 0.02]} hull={gm ? 0 : 1.1} /><Mx geo={GE.ico} mat={t('rock', '#b8b0a4')} scale={[0.05, 0.03, 0.04]} position={[-0.04, 0.01, -0.03]} /></group> }
    case 'flower': return <group scale={s}>{[[0, 0], [0.03, 0.02], [-0.025, 0.025], [0.01, -0.03]].map(([x, z], i) => <group key={i} position={[x, 0, z]}><mesh geometry={GE.cyl} material={t('stemg', '#5a8a44')} scale={[0.004, 0.09, 0.004]} position={[0, 0.045, 0]} /><Mx geo={GE.ico} mat={t('fl' + i, ['#f59ab0', '#ffd36e', '#c9b3ff', '#fffaf0'][i])} scale={[0.022, 0.012, 0.022]} position={[0, 0.092, 0]} /></group>)}</group>
    case 'herbs': return <group scale={s}>{[0, 1, 2, 3, 4].map(i => <Mx key={i} geo={GE.sph} mat={t('herb', '#8fbf6a')} scale={[0.012, 0.045, 0.02]} position={[Math.cos(i * 1.3) * 0.02, 0.04, Math.sin(i * 1.3) * 0.02]} rotation={[Math.sin(i) * 0.5, i, Math.cos(i) * 0.5]} />)}</group>
    case 'berries': return <group scale={s}><Mx geo={GE.ico} mat={t('bush', '#5f8f4a')} scale={[0.08, 0.06, 0.07]} position={[0, 0.05, 0]} />{[[0.05, 0.07, 0.04], [-0.04, 0.08, 0.05], [0.02, 0.1, -0.05], [-0.05, 0.05, -0.02], [0.06, 0.04, -0.02]].map((p, i) => <Mx key={i} geo={GE.sph} mat={t('berry', '#c94a6a')} scale={0.014} position={p} hull={1.2} />)}</group>
    case 'fluff': return <group scale={s}><mesh geometry={GE.cyl} material={t('stemg', '#5a8a44')} scale={[0.004, 0.11, 0.004]} position={[0, 0.055, 0]} /><Mx geo={GE.sph} mat={t('fluffm', '#fffaf0')} scale={0.032} position={[0, 0.12, 0]} hull={1.08} /></group>
    case 'shell': return <group scale={s}><Mx geo={GE.cone} mat={t('shell', '#f6c8b0')} scale={[0.03, 0.05, 0.022]} position={[0, 0.012, 0]} rotation={[Math.PI / 2, 0, 0.3]} /></group>
    case 'reed': return <group scale={s}>{[0, 1, 2].map(i => <group key={i} position={[(i - 1) * 0.025, 0, (i % 2) * 0.02]} rotation={[0, 0, (i - 1) * 0.15]}><mesh geometry={GE.cyl} material={t('reedg', '#7fae5f')} scale={[0.004, 0.2, 0.004]} position={[0, 0.1, 0]} /><Mx geo={GE.sph} mat={t('cat', '#a8744c')} scale={[0.01, 0.03, 0.01]} position={[0, 0.2, 0]} hull={1.2} /></group>)}</group>
    case 'clay': return <group scale={s}><Mx geo={GE.sph} mat={t('clay', '#b8aca0')} scale={[0.06, 0.025, 0.05]} position={[0, 0.008, 0]} /><Mx geo={GE.sph} mat={t('clay', '#b8aca0')} scale={[0.03, 0.02, 0.03]} position={[0.04, 0.015, 0.02]} /></group>
    case 'driftwood': return <group scale={s}><Mx geo={GE.cyl} mat={t('drift', '#c8bca8')} scale={[0.02, 0.2, 0.02]} position={[0, 0.015, 0]} rotation={[0.2, 0.4, Math.PI / 2]} /><Mx geo={GE.cyl} mat={t('drift', '#c8bca8')} scale={[0.012, 0.07, 0.012]} position={[0.04, 0.035, 0.02]} rotation={[0, 0, 0.6]} /></group>
    case 'rice': return <group scale={s}>{[0, 1, 2, 3].map(i => <group key={i} position={[Math.cos(i * 1.6) * 0.015, 0, Math.sin(i * 1.6) * 0.015]} rotation={[Math.sin(i) * 0.25, 0, Math.cos(i) * 0.25]}><mesh geometry={GE.cyl} material={t('ricest', '#a8944a')} scale={[0.003, 0.12, 0.003]} position={[0, 0.06, 0]} /><Mx geo={GE.sph} mat={t('riceg', '#f2d27a')} scale={[0.009, 0.028, 0.009]} position={[0.008, 0.12, 0]} rotation={[0, 0, -0.5]} hull={1.2} /></group>)}<Mx geo={GE.cyl} mat={t('tie', '#d9655b')} scale={[0.014, 0.008, 0.014]} position={[0, 0.05, 0]} /></group>
    case 'bamboo': return <group scale={s}>{[-2,-1,0,1,2].map(i=><Mx key={i} geo={GE.cyl} mat={t('straw','#e4b353')} scale={[.009,.105+.007*Math.abs(i),.009]} position={[i*.014,.058,Math.cos(i)*.013]} rotation={[0,0,-i*.086]} />)}<Mx geo={GE.cyl} mat={t('twine','#935331')} position={[0,.043,0]} scale={[.041,.012,.041]} /></group>
    case 'tea': return <group scale={s}><Mx geo={GE.ico} mat={t('teab', '#5a8a44')} scale={[0.08, 0.055, 0.075]} position={[0, 0.045, 0]} />{[0, 1, 2, 3].map(i => <mesh key={i} geometry={GE.sph} material={t('teal', '#9cc46a')} scale={[0.016, 0.006, 0.01]} position={[Math.cos(i * 1.6) * 0.05, 0.09, Math.sin(i * 1.6) * 0.05]} />)}</group>
    case 'stone': return <group scale={s}><Mx geo={GE.ico} mat={t('stone', '#b8b0a4')} scale={[0.05, 0.03, 0.045]} position={[0, 0.015, 0]} /><Mx geo={GE.ico} mat={t('stone2', '#a8a094')} scale={[0.028, 0.02, 0.026]} position={[0.05, 0.01, 0.02]} /></group>
    case 'crystal': return <group scale={s}><Mx geo={GE.cone} mat={G_CRYS} scale={[0.022, 0.1, 0.022]} position={[0, 0.05, 0]} /><Mx geo={GE.cone} mat={G_CRYS} scale={[0.016, 0.07, 0.016]} position={[0.03, 0.035, 0.01]} rotation={[0, 0, -0.4]} /><Mx geo={GE.cone} mat={G_CRYS} scale={[0.014, 0.06, 0.014]} position={[-0.025, 0.03, -0.01]} rotation={[0.2, 0, 0.45]} /></group>
    case 'water': return <group scale={s}><Mx geo={GE.ico} mat={t('rock', '#b8b0a4')} scale={[0.12, 0.04, 0.1]} position={[0, 0.0, 0]} /><mesh geometry={GE.cyl} material={G_WATER} scale={[0.07, 0.01, 0.06]} position={[0, 0.03, 0]} /><mesh geometry={GE.ring} material={G_SPARK} scale={0.05} position={[0, 0.037, 0]} rotation={[-Math.PI / 2, 0, 0]} /></group>
    case 'coin': return <group scale={s}><Mx geo={GE.cyl} mat={t('coin', '#e8b84a')} scale={[0.024, 0.006, 0.024]} position={[0, 0.006, 0]} rotation={[0.25, 0, 0.1]} /><Mx geo={GE.ico} mat={t('rock', '#b8b0a4')} scale={[0.03, 0.02, 0.03]} position={[-0.03, 0.01, -0.01]} /></group>
    case 'shard': return <group scale={s}><Mx geo={GE.box} mat={t('pot', '#e8dcc8')} scale={[0.05, 0.006, 0.035]} position={[0, 0.006, 0]} rotation={[0.1, 0.4, 0.15]} /><mesh geometry={GE.box} material={t('potb', '#5f8fc4')} scale={[0.04, 0.007, 0.008]} position={[0, 0.007, 0.006]} rotation={[0.1, 0.4, 0.15]} /></group>
    case 'firefly': return <group scale={s}><mesh geometry={GE.sph} material={G_FLY} scale={0.012} position={[0, 0.25, 0]} /><mesh geometry={GE.sph} material={G_HALO} scale={0.04} position={[0, 0.25, 0]} /></group>
    case 'fish': return <group scale={s}><mesh geometry={GE.ring} material={G_SPARK} scale={0.12} rotation={[-Math.PI / 2, 0, 0]} /><mesh geometry={GE.ring} material={G_SPARK} scale={0.07} rotation={[-Math.PI / 2, 0, 0]} /><Mx geo={GE.sph} mat={t('fishb', '#7aa2b8')} scale={[0.012, 0.012, 0.04]} position={[0.02, 0.006, 0]} rotation={[0, 0.6, 0]} hull={0} /></group>
    default: return FORAGE_SET.has(item) ? <Suspense fallback={null}><ForageProp item={item} s={s} /></Suspense> : null
  }
}
// Field moss keeps its shading even at night. The crafted lamp still uses the lamp glow.
const G_MOSS = new THREE.MeshToonMaterial({color:'#77ad55',emissive:'#8fc761',emissiveIntensity:.42})
const G_GLOW = glow('#b8ff7a'), G_CRYS = new THREE.MeshToonMaterial({ color: '#b8d4ff', emissive: '#6a7ad0', emissiveIntensity: 0.4 }), G_WATER = new THREE.MeshBasicMaterial({ color: '#9fe6f0' }), G_SPARK = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.75, side: THREE.DoubleSide, depthWrite: false })
// each gather prop was ~6-14 draws (a mesh plus an ink hull per part). Bake once per item into one vertex-coloured
// body + one hull (same triangles, colours and transforms). Glow and glass return null and stay as <Prop>.
// Touch has baked since the mobile forest fix; desktop bakes too now, which frees the forest calls the bike needs.
const PROP_BAKE = {}
let propBody = null
function MergedProp({ item, s }) {
  const ref = useRef(), [, force] = useReducer(x => x + 1, 0), c = PROP_BAKE[item]
  useLayoutEffect(() => { if (PROP_BAKE[item] === undefined && ref.current) { PROP_BAKE[item] = bakePropMeshes(ref.current) || false; force() } }, [item])
  if (c) { if (!propBody) propBody = toon('#ffffff', { vertexColors: true }); return <group scale={s}>{c.body && <mesh geometry={c.body} material={propBody} />}{c.hull && <mesh geometry={c.hull} material={hullMat} />}</group> }
  if (c === false) return <Prop item={item} s={s} />
  return <group ref={ref} visible={false}><Prop item={item} s={1} /></group>
}
const G_FLY = glow('#f2ff8a'), G_HALO = new THREE.MeshBasicMaterial({ color: '#e8ff9a', transparent: true, opacity: 0.25, depthWrite: false, toneMapped: false })

// decor meshes (placed + ghost)
function MadeDecor({item}){
  const obj=useMemo(()=>G.making?.object(item),[item])
  return obj?<primitive object={obj} dispose={null}/>:null
}
const PrizeDecor=lazy(()=>import('../ui/museum/PrizeDecor.jsx'))
export function Decor({ item }) {
  if(item.startsWith('museum_'))return <Suspense fallback={null}><PrizeDecor id={item.slice(7)}/></Suspense>
  const t = (k, c) => m(k, c)
  if (item === 'wreath') return <group><Mx geo={GE.cyl} mat={t('wood', '#a8744c')} scale={[0.012, 0.36, 0.012]} position={[0, 0.18, -0.02]} /><group position={[0, 0.3, 0]}><Mx geo={GE.tor} mat={t('wreathg', '#7fae5f')} scale={0.09} hull={1.06} />{[...Array(8)].map((_, i) => <Mx key={i} geo={GE.ico} mat={t('fl' + (i % 4), ['#f59ab0', '#ffd36e', '#c9b3ff', '#fffaf0'][i % 4])} scale={0.022} position={[Math.cos(i / 8 * 6.28) * 0.09, Math.sin(i / 8 * 6.28) * 0.09, 0.012]} />)}<Mx geo={GE.box} mat={t('bow', '#d9564a')} scale={[0.05, 0.03, 0.01]} position={[0, -0.095, 0.015]} /></group></group>
  if (item === 'mosslamp' || item === 'lantern') return <group><Mx geo={GE.cyl} mat={t('jar', '#e8f6f0')} scale={[0.06, 0.12, 0.06]} position={[0, 0.06, 0]} /><mesh geometry={GE.ico} material={G_GLOW} scale={[0.05, 0.03, 0.05]} position={[0, 0.03, 0]} /><Mx geo={GE.cyl} mat={t('lid', '#b8aca0')} scale={[0.065, 0.02, 0.065]} position={[0, 0.125, 0]} /><mesh geometry={GE.sph} material={G_HALO} scale={0.1} position={[0, 0.07, 0]} /></group>
  if (item === 'basket') return <group><Mx geo={GE.cyl} mat={t('bask', '#d4a868')} scale={[0.09, 0.07, 0.09]} position={[0, 0.035, 0]} /><Mx geo={GE.tor} mat={t('bask2', '#a8744c')} scale={[0.08, 0.08, 0.08]} position={[0, 0.07, 0]} rotation={[0, Math.PI / 2, 0]} hull={1.05} />{[[0.03, 0.08, 0.02, '#d9564a'], [-0.03, 0.08, -0.01, '#ffd36e'], [0.0, 0.085, -0.03, '#9cc46a']].map(([x, y, z, c], i) => <Mx key={i} geo={GE.sph} mat={t('fr' + i, c)} scale={0.025} position={[x, y, z]} />)}</group>
  if (item === 'chime') return <group><Mx geo={GE.cyl} mat={t('wood', '#a8744c')} scale={[0.012, 0.42, 0.012]} position={[0, 0.21, 0]} /><Mx geo={GE.cyl} mat={t('wood2', '#8a5a3c')} scale={[0.008, 0.16, 0.008]} position={[0.07, 0.41, 0]} rotation={[0, 0, Math.PI / 2]} /><ChimeShells /></group>
  return G.making?<MadeDecor item={item}/>:null
}
function ChimeShells() {
  const g = useRef()
  useFrame(({ clock }) => { const t = clock.elapsedTime; g.current.children.forEach((c, i) => { c.rotation.z = Math.sin(t * 2.3 + i * 1.3) * 0.25; c.rotation.x = Math.sin(t * 1.7 + i) * 0.15 }) })
  return <group ref={g}>{[0.02, 0.06, 0.1, 0.14].map((x, i) => <group key={i} position={[x, 0.41, 0]}><mesh geometry={GE.cyl} material={m('str', '#4a3a35')} scale={[0.0015, 0.06 + i * 0.015, 0.0015]} position={[0, -0.03 - i * 0.008, 0]} /><Mx geo={GE.cone} mat={m('shell', '#f6c8b0')} scale={[0.014, 0.03, 0.01]} position={[0, -0.07 - i * 0.015, 0]} rotation={[Math.PI, 0, 0]} /></group>)}</group>
}

function SurfaceGroup({ n, lift = 0, spin = 0, children, gref }) {
  const p = useMemo(() => place(n, lift, spin), [n, lift, spin])
  return <group ref={gref} position={p.pos} quaternion={p.q}>{children}</group>
}

function Bench({ b }) {
  return <group position={b.pos} quaternion={b.q}>
    {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z], i) => <Mx key={i} geo={GE.box} mat={m('wood2', '#8a5a3c')} scale={[0.025, 0.14, 0.025]} position={[x * 0.12, 0.07, z * 0.06]} />)}
    <Mx geo={GE.box} mat={m('wood', '#a8744c')} scale={[0.32, 0.03, 0.18]} position={[0, 0.15, 0]} hull={1.06} />
    <Mx geo={GE.cyl} mat={m('jar', '#e8f6f0')} scale={[0.025, 0.05, 0.025]} position={[-0.09, 0.19, 0.02]} />
    <Mx geo={GE.box} mat={m('wood2', '#8a5a3c')} scale={[0.012, 0.012, 0.09]} position={[0.06, 0.172, 0]} rotation={[0, 0.5, 0]} /><Mx geo={GE.box} mat={m('stone', '#b8b0a4')} scale={[0.04, 0.025, 0.025]} position={[0.08, 0.175, -0.035]} rotation={[0, 0.5, 0]} />
    <Mx geo={GE.cyl} mat={m('bask', '#d4a868')} scale={[0.04, 0.03, 0.04]} position={[0.0, 0.18, -0.04]} />
    <Mx geo={GE.ico} mat={m('leaf', '#9cc46a')} scale={0.02} position={[-0.03, 0.18, 0.04]} />
  </group>
}
function RopeBridge({ br }) {
  const items = useMemo(() => {
    const out = [], N = 22, ab = br.B.clone().sub(br.A)
    for (let i = 0; i <= N; i++) { const t = i / N, n = br.A.clone().addScaledVector(ab, t).normalize(); const h = br.hA + (br.hB - br.hA) * t - 0.05 * Math.sin(Math.PI * t); out.push({ n, h, t }) }
    return out }, [br])
  const fwd = br.B.clone().sub(br.A).normalize()
  return <group>
    {items.map(({ n, h }, i) => { const pos = n.clone().multiplyScalar(R + h - 0.012), up = n.clone(), f = fwd.clone().addScaledVector(up, -fwd.dot(up)).normalize(), s = new THREE.Vector3().crossVectors(up, f); const qq = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(s, up, f))
      const slope = Math.atan2((br.hB - br.hA), br.A.angleTo(br.B) * R)
      return <group key={i} position={pos} quaternion={qq}><group rotation={[-slope, 0, 0]}>
        <Mx geo={GE.box} mat={m(i % 2 ? 'wood' : 'wood2', i % 2 ? '#a8744c' : '#c98a5a')} scale={[0.26, 0.014, 0.05]} hull={1.08} />
        {i % 4 === 0 && [-1, 1].map(x => <Mx key={x} geo={GE.cyl} mat={m('wood2', '#8a5a3c')} scale={[0.011, 0.2, 0.011]} position={[x * 0.14, 0.1, 0]} />)}
        {[-1, 1].map(x => <mesh key={'r' + x} geometry={GE.cyl} material={m('rope', '#e2c78e')} scale={[0.005, 0.11, 0.005]} position={[x * 0.14, 0.17, 0]} rotation={[Math.PI / 2, 0, 0]} />)}
      </group></group> })}
  </group>
}
function Reward({ br }) {
  return <group>
    <SurfaceGroup n={br.top} lift={0.035} spin={0.6}><mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.006, 0]}><planeGeometry args={[0.36, 0.3]} /><meshToonMaterial color="#e86f5a" /></mesh>
      {[-0.12, 0, 0.12].map(x => <mesh key={x} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.008, 0]}><planeGeometry args={[0.04, 0.3]} /><meshToonMaterial color="#fffaf0" /></mesh>)}
      <Mx geo={GE.cyl} mat={m('bask', '#d4a868')} scale={[0.05, 0.04, 0.05]} position={[0.08, 0.03, 0.06]} /><Mx geo={GE.cyl} mat={m('jar', '#e8f6f0')} scale={[0.02, 0.045, 0.02]} position={[-0.08, 0.03, -0.05]} />
      <Mx geo={GE.cyl} mat={m('wood2', '#8a5a3c')} scale={[0.01, 0.5, 0.01]} position={[0.22, 0.25, -0.1]} /><mesh position={[0.28, 0.44, -0.1]}><planeGeometry args={[0.12, 0.07]} /><meshToonMaterial color="#5f8fc4" side={THREE.DoubleSide} /></mesh>
    </SurfaceGroup>
    {!G.s.chest && <SurfaceGroup n={br.chest} lift={0.03} spin={2.2}><Mx geo={GE.box} mat={m('chest', '#a8744c')} scale={[0.16, 0.09, 0.1]} position={[0, 0.045, 0]} /><Mx geo={GE.cyl} mat={m('chest2', '#8a5a3c')} scale={[0.05, 0.16, 0.05]} position={[0, 0.09, 0]} rotation={[0, 0, Math.PI / 2]} /><Mx geo={GE.box} mat={m('coin', '#e8b84a')} scale={[0.025, 0.03, 0.015]} position={[0, 0.07, 0.052]} /><mesh geometry={GE.sph} material={G_HALO} scale={0.16} position={[0, 0.08, 0]} /></SurfaceGroup>}
  </group>
}

const CloudFlock = lazy(() => import('../meadow/CloudFlock.jsx'))

// polish: sparkle burst for her actions (gather pop, catch, craft, place). One instanced mesh of 16 little stars,
// only visible for ~0.9 s after an action, so it costs one draw call while it shows and nothing otherwise.
const SPARK_COL = { gold: ['#fff3b0', '#ffd36e', '#ffffff'], water: ['#dff6ff', '#9fe0f0', '#ffffff'] }
const SPARK_GEO = (() => { const g = new THREE.OctahedronGeometry(1, 0); g.scale(1, 1.6, 1); return g })()
const SPARK_MAT = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, depthWrite: false, toneMapped: false })
function Sparkles() {
  const P = GAME.P
  const ref = useRef(), o = useMemo(() => new THREE.Object3D(), []), seeds = useMemo(() => [...Array(16)].map((_, i) => ({ a: i * 2.399, u: 0.5 + ((i * 37) % 11) / 11, s: 0.6 + ((i * 53) % 7) / 10 })), []), col = useMemo(() => new THREE.Color(), [])
  useFrame(() => { const m = ref.current; if (!m) return; if (FREEZE && !ACT.spark && GAME.P && ['water', 'craft', 'place', 'reel'].includes(FREEZE.kind)) { const P = GAME.P; const n = P.n.clone().addScaledVector(P.fwd, 0.13 / R).normalize(); ACT.spark = { pos: n.multiplyScalar(R + height(n) + 0.02), n: 12, col: FREEZE.kind === 'water' || FREEZE.kind === 'reel' ? 'water' : 'gold', freeze: 0.42 } } const sp = ACT.spark
    if (!sp) { m.visible = false; return } const k = sp.freeze ?? (performance.now() - sp.t0) / 900
    if (k < 0) { m.visible = false; return } if (k > 1) { if (!sp.freeze) ACT.spark = null; m.visible = false; return }
    m.visible = true; const up = _sp.copy(sp.pos).normalize(), a = _sa.set(0, 1, 0).cross(up); if (a.lengthSq() < 1e-6) a.set(1, 0, 0); a.normalize(); const b = _sb.crossVectors(up, a)
    const pal = SPARK_COL[sp.col] || SPARK_COL.gold
    for (let i = 0; i < 16; i++) { const sd = seeds[i]; if (i >= sp.n) { o.scale.setScalar(0); o.updateMatrix(); m.setMatrixAt(i, o.matrix); continue }
      const r = 0.04 + k * 0.2 * sd.u, h = 0.04 + k * (0.22 + 0.1 * sd.u) - k * k * 0.08
      o.position.copy(sp.pos).addScaledVector(a, Math.cos(sd.a + k * 2) * r).addScaledVector(b, Math.sin(sd.a + k * 2) * r).addScaledVector(up, h)
      o.quaternion.setFromUnitVectors(_sa.set(0, 1, 0), up); o.rotateY(k * 6 + i); o.scale.setScalar(0.016 * sd.s * Math.sin(Math.min(1, k * 1.15) * Math.PI)); o.updateMatrix(); m.setMatrixAt(i, o.matrix)
      m.setColorAt(i, col.set(pal[i % 3])) }
    m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true })
  return <instancedMesh ref={ref} args={[SPARK_GEO, SPARK_MAT, 16]} frustumCulled={false} visible={false} renderOrder={6} />
}
const _sp = new THREE.Vector3(), _sa = new THREE.Vector3(), _sb = new THREE.Vector3()
// ---------- the world + interaction loop ----------
const wells=[{n:SLOTS.well.n,bucket:wellBucket,id:'well'},{n:MILL_WELL.n,bucket:millBucket,id:'mill-well'}].map(w=>({...w,pos:posOf(w.n)}))
const lookoutSeat=peak.site?.lookoutSeat
import {forestSeats} from '../world/forestStops.js'
import { BENCH as FARM_BENCH, facing as farmFacing, pt as farmPt } from '../beefarm/layout.js'
// the bee farm's bench (docs/bee-farm.md): she looks over the hives
const farmBench = { n: farmPt(FARM_BENCH.x, FARM_BENCH.y), fwd: farmFacing(FARM_BENCH.x, FARM_BENCH.y, FARM_BENCH.fx, FARM_BENCH.fy) }
const lawnPos=posOf(lawn)
const marketSeats = [
  ...forestSeats,
  ...(!OLD_WORLD?[{n:overlook.n,bench:overlook.n,fwd:overlook.fwd,label:'the lighthouse bench'},{n:marketBench.n,bench:marketBench.n,fwd:marketBench.fwd,label:'the harbour bench'}]:[]),
  { n: benchSeat(0), bench: BENCH.n, fwd: BENCH.fwd }, { n: bench2Seat(.17), bench: BENCH2.n, fwd: BENCH2.fwd }, ...(OLD_WORLD ? [] : [hutSeats[2], ...teaSeats.map((s, k) => ({ ...s, stool: k })), { n: MILL_BENCH.n, bench: MILL_BENCH.n, fwd: MILL_BENCH.fwd, label: 'the mill bench' }, { ...farmBench, bench: farmBench.n, label: 'the bee yard bench' }]),
  ...(lookoutSeat ? [lookoutSeat] : []), ...(OLD_WORLD ? [] : [dockSeat,bankSeat])
].map(seat => ({ ...seat, pos: posOf(seat.stool != null ? seat.n : seat.approach ?? seat.n) })) // a tea stool's prompt sits on the stool itself
const _host = new THREE.Vector3(), TEA_REACH = .42, TEA_FACING = .3
export function GameWorld() {
  const L = LAYOUT, camera = useThree(s => s.camera)
  const refs = useRef({}), anim = useRef(null), [, force] = React.useReducer(x => x + 1, 0)
  const sheep = GAME.sheep = useMemo(() => [0, 1, 2, 3].map(i => { const n = around(GAME.Zc.meadow, 0.06 + i * 0.04, i * 1.6); const t0 = new THREE.Vector3(0, 1, 0); return { id: `wool-sheep-${i}`, item: 'wool', n, f: t0.clone().addScaledVector(n, -n.dot(t0)).normalize().applyAxisAngle(n, i), t: i * 3, walk: 0, pos: new THREE.Vector3() } }), [])
  useEffect(() => { const u = () => force(); const unsub = (window.__gameSub = window.__gameSub || []); unsub.push(u); return () => { const k = unsub.indexOf(u); if (k >= 0) unsub.splice(k, 1) } }, [])
  const _pp = useMemo(() => new THREE.Vector3(), []), _w = useMemo(() => new THREE.Vector3(), [])
  const tools=useMemo(toolRack,[]), previous=useRef(null)
  useEffect(()=>()=>tools.dispose(),[tools])
  const beginStow = useMemo(satchelController, [])
  const cancelPickup = () => {
    const a = anim.current
    if (!a) return
    if (ACT.stow === a) { ACT.stow = null; ACT.kind = null }
    a.cancel()
    anim.current = null
  }
  useEffect(() => cancelPickup, [])
  // Milestone C review uses a disposable world and never changes a player's save.
  const cue = useRef(null)
  useEffect(() => {
    cue.current = createFindCue()
    return () => { cue.current.dispose(); cue.current = null }
  }, [])
  const field=useRef(null)
  const review=import.meta.env.DEV&&q.has('nosave')&&q.has('fieldReview')
  // Keep the old meshes for comparison and as a chunk failure fallback only.
  const [legacyProps,setLegacyProps]=React.useState(OLD_WORLD||review)
  useEffect(()=>{
    if(!L||OLD_WORLD)return
    let active=true
    const context={review,L,G,GAME,T,add,touch:TOUCH,toast,refs:refs.current,planetRef,camera,force}
    import('../collections/fieldPass.js').then(({setup})=>{
      if(active){field.current=setup(context);force();emit()}
    },()=>{if(active)setLegacyProps(true)})
    return ()=>{active=false;field.current?.dispose();field.current=null}
  },[L,camera])
  // act on the nearest interactable (E / tap)
  useEffect(() => {
    GAME.actions.act = (invitation) => {
      const nr = invitation?.water && invitation?.freeCast ? {kind:'spot',spot:invitation} : G.near; if (!nr || G.ui.fish) return
      if (nr.kind === 'ext') { nr.act(); return }
      if (nr.kind === 'bench') { // the Workshop; the old Recipe Book until it has loaded
        if (G.making) G.making.bench(); else { G.ui.atBench = true; setPanel('recipes') }
        return }
      if (nr.kind === 'chest') { G.s.chest = true; add('skyseed', 1, true); add('crystal', 3, true); toast('You found the cliff-top picnic! +1 Sky Seed, +3 Crystal', 'skyseed', 4200); emit(); force(); return }
      if (nr.kind === 'decor') { const k = G.s.placed.findIndex(p => p.uid === nr.uid); if (k >= 0) { const [p] = G.s.placed.splice(k, 1); G.s.inv[p.item] = count(p.item) + 1; notePickup(G.s.hints, p.item, G.s.day); toast(`Picked up ${decorName(p.item)}`, p.item); emit(); force() } return }
      const sp = nr.spot, need = NEEDS_TOOL[sp.item]
      if (need && !G.s.tools[need]) { toast(`You need a ${ITEMS[need].name} for that.`, need); return }
      if (sp.item === 'fish') {
        if(G.ui.fish||!available(sp.id))return
        const p=GAME.P
        if(!p.rowing&&!p.sailing)p.fwd.copy(sp.n).projectOnPlane(p.n).normalize()
        p.target=null
        G.onActivity?.('fish')
        const hands=q.get('fishing')==='hands' // rough try-out: her cast waits for the player's own wind-up
        if(!hands)startAct('cast',{dur:CAST_SECONDS,lock:CAST_SECONDS,item:'rod',sound:false})
        const now=performance.now()
        G.ui.fish={companion:sp.companion,spot:sp.id,target:sp,t0:now,castStart:hands?null:now,hands,design:q.get('rodStyle')||G.s.unlocked['wear:rod']||(p.sailing||p.rowing?'tide':'willow')}
        emit();return
      }
      pickup(sp)
    }
    GAME.actions.fishResult = (ok) => {
      const sp = G.ui.fish?.target || L.spots.find(s => s.id === G.ui.fish?.spot)
      if (!sp) return false
      G.ui.fish = null
      // The rig already played the landing or miss before resolving this cast.
      if (!ok) toast('It got away… try again!', 'fish')
      else if (!sp.freeCast) markTaken(sp.id)
      emit()
      return true
    }
    GAME.actions.tapSpot = (sp) => {
      if(G.ui.fish)return
      if(sp.water){
        if(G.near?.spot?.id===sp.id){GAME.actions.act();return}
        if(GAME.P.sailing||GAME.P.rowing)return
      }
      GAME.P.target = sp.stand.clone()
      GAME.P.fieldStand = field.current && !field.current.before && !sp.water ? GAME.P.target : null
      G.autoAct = sp.id
    }
  }, [])
  // A plot, herb bed or dig site stays in the world. Only the harvested
  // model travels. The source retains its own yield, quest and daily rules.
  useEffect(()=>{
    let bank,live=true
    // from: where a flying find starts. after: called once it is stored or let go.
    G.gatherAt=async(item,position,award,{from,after}={})=>{
      const {P,H}=GAME
      if(!P||!H?.playerObj||ACT.kind||anim.current||H.inside||H.alt){after?.();return}
      const day=G.s.day, start=P.n.clone()
      const n=new THREE.Vector3().copy(position).normalize()
      let prop,loan
      const release=()=>{
        prop?.removeFromParent()
        if(loan)bank.release(item,loan)
        after?.()
      }
      const pending={pending:true,cancel:release}
      anim.current=pending
      try{
        if(!bank){
          const {artBank}=await import('../collections/fieldArt.js')
          if(!live||anim.current!==pending)return
          bank=artBank()
        }
        if(ACT.kind||day!==G.s.day||H.inside||H.alt||start.distanceTo(P.n)*R>.05)return
        prop=new THREE.Group()
        loan=bank.borrow(item)
        const d=P.n.distanceTo(n)*R
        const at=d>.206?P.n.clone().lerp(n,.206/d).normalize():n
        const {pos,q}=place(at)
        const sp={item,pos}
        prop.add(loan.find)
        if(from)for(const m of [new THREE.Mesh(GE.sph,G_FLY),new THREE.Mesh(GE.sph,G_HALO)]){ // still aglow in her hands
          m.scale.setScalar(m.material===G_FLY?.014:.045);m.position.y=.15;m.userData.olMine=true;prop.add(m)
        }
        prop.position.copy(pos);prop.quaternion.copy(q)
        planetRef.current.add(prop)
        P.target=G.autoAct=null
        if(d>.01)P.fwd.copy(n).projectOnPlane(P.n).normalize()
        const action=beginStow(sp,prop,H.playerObj,null,()=>{
          if(anim.current!==action||day!==G.s.day||H.inside||H.alt)return
          award()
          previous.current={item,pos,time:performance.now()}
        },{tools,from,first:!G.s.seen[item],repeat:repeatNearby(previous.current,sp,performance.now())})
        const cancel=action.cancel
        action.cancel=()=>{cancel();release()}
        anim.current=action
        startAct('pick',{item,dur:action.duration,stow:action,sound:false})
      }catch(error){
        console.error(error)
        toast('Could not gather this time. Please try again.',item)
      }finally{
        if(anim.current===pending){release();anim.current=null}
      }
    }
    return ()=>{live=false;delete G.gatherAt;bank?.dispose()}
  },[tools,beginStow])
  const pickup = (sp) => {
    const prop = refs.current[sp.id], player = GAME.H?.playerObj
    if (anim.current || !player || !prop?.visible || field.current?.deny(sp)) return
    if (sp.stand === sp.n && GAME.P.n.distanceTo(sp.n)*R > .22) {
      GAME.actions.tapSpot(sp)
      return
    }
    const day = G.s.day
    let action
    const deposit = () => {
      if (anim.current !== action || G.s.day !== day || !available(sp.id) ||
          GAME.H.inside || GAME.H.alt || field.current?.live(sp) === false) return
      markTaken(sp.id)
      previous.current={item:sp.item,pos:sp.pos.clone(),time:performance.now()}
      field.current?.picked(sp)
      add(sp.item, 1, true)
      if (sp.item !== 'wool' && sp.item !== 'water') notePickup(G.s.hints, sp.item, day)
      G.onGather?.(sp.item)
      G.onActivity?.(sp.forage !== undefined ? 'forage' : 'gather')
      force()
    }
    // Leave the spring itself in place. C+ already provides a detachable flask.
    const fill=sp.item==='water' && !field.current?.records.get(sp)?.find
    const item=fill?tools.get('flask'):prop
    if(fill){
      item.visible=true
      prop.parent.add(item)
      item.position.copy(sp.pos).addScaledVector(sp.n,.025)
      item.quaternion.copy(prop.quaternion)
      item.scale.setScalar(1)
    }
    if (GAME.P.n.distanceToSquared(sp.n) > 1e-9) GAME.P.fwd.copy(sp.n).projectOnPlane(GAME.P.n).normalize()
    cue.current?.reset()
    setOutline(null,0,false)
    action = beginStow(sp,item,player,field.current?.poseFor(sp.item),deposit,{
      tools,base:field.current?.records?.get(sp)?.base,first:!G.s.seen[sp.item],
      repeat:repeatNearby(previous.current,sp,performance.now())
    })
    if(fill){
      const cancel=action.cancel
      action.cancel=()=>{cancel();item.removeFromParent()}
    }
    anim.current = action
    startAct('pick', {item:sp.item, dur:action.duration, stow:action,sound:false})
  }
  useFrame((_, dt) => {
    const P = GAME.P; if (!P || !L) return
    _pp.copy(P.n).multiplyScalar(R + height(P.n) + P.h)
    const night = T.night > 0.5; G.night = night
    const H = GAME.H, inside = !!(H && (H.inside || H.alt)) // H.alt: the Stage C museum interior
    const active = anim.current
    if (active && (inside || (!active.pending && (ACT.stow !== active || ACT.kind !== 'pick')))) cancelPickup()
    const cands = CANDS; cands.length = 0
    const consider = (o, d, lim) => { if (inside && !o.inside) return; if (d < lim) cands.push({ o, d, lim, cos: null }) } // indoors only the house's own interactables count
    forageTick(force)
    field.current?.tick(P,dt,FORAGE_N)
    let forageShown = 0, find = null, range = 1.75
    for (const sp of L.spots) {
      const g = refs.current[sp.id]; if (!g) continue
      const live = (legacyProps||sp.water||!!field.current) && (field.current?.live(sp) ?? available(sp.id)) && (!sp.night || night) && (field.current&&!field.current.before || !!field.current?.seasonOverride || sp.forage === undefined || sp.forage < (FORAGE_N[sp.item] || 0))
      const dc = camera.position.distanceTo(_w.copy(sp.pos).applyMatrix4(planetRef.current.matrixWorld))
      if (anim.current?.sp === sp) continue
      g.visible = live && !(sp.water && (G.ui.fish || P.rowing || P.sailing)) && (field.current && !field.current.before && sp.forage!==undefined ? _pp.distanceTo(sp.pos)<(TOUCH?3:4) : dc < (sp.item === 'glowmoss' && G.s.tools.lantern ? 14 : sp.forage !== undefined ? (TOUCH ? 3 : 4) : 10)) // forage props are small (and not instanced yet: ~14 calls each):
      if (g.visible && sp.forage !== undefined && ++forageShown > (TOUCH ? 1 : 2)) g.visible = false //   a short draw range, at most 2 on screen (1 on touch: mobile.village sits at its 350k cap)
      if (g.visible) {
        g.position.copy(sp.pos); g.scale.setScalar(1)
        field.current?.pose(sp,g)
        if (sp.item === 'firefly') g.position.addScaledVector(sp.n, Math.sin(performance.now() / 600 + sp.spin) * 0.05)
        if (sp.item === 'glowmoss') g.scale.setScalar(G.s.tools.lantern && night ? 1.25 : 1)
        if (!anim.current && !sp.water && !inside && !G.ui.panel && !field.current?.before) {
          const gap = _pp.distanceTo(sp.pos)
          if (gap < range) { range = gap; find = sp }
        }
        const d = _pp.distanceTo(sp.standPos); consider({ kind: 'spot', spot: sp, id: sp.id, at: atPlanet(sp.water ? sp.standPos : sp.pos, sp.water ? 0.05 : sp.item === 'firefly' ? 0.18 : 0.1), obj: sp.water ? null : g }, d, sp.water ? 0.75 : sp.item === 'firefly' ? 0.5 : 0.42)
      }
    }
    // CloudFlock registers the animal prompts through NEAR.
    consider({ kind: 'bench', id: 'bench', at: atPlanet(L.bench.pos, 0.45) }, _pp.distanceTo(L.bench.pos), 0.5)
    if (G.s.unlocked.bridge && !G.s.chest) { const cp = posOf(L.bridge.chest); consider({ kind: 'chest', id: 'chest', at: atPlanet(cp, 0.35) }, _pp.distanceTo(cp), 0.45) }
    for (const p of G.s.placed) if (!G.ui.place && !p.in) { const dp = posOf(new THREE.Vector3(...p.n)); consider({ kind: 'decor', id: 'decor' + p.uid, uid: p.uid, item: p.item, at: atPlanet(dp, 0.25) }, _pp.distanceTo(dp), 0.35) }
    if (H) for (const f of H.near) f(consider, _pp) // door, pets, dug-up finds, indoor decor
    if (!inside && NEAR.size) { const ctx = { consider, P, pp: _pp, night, dt }; for (const f of NEAR) f(ctx) } // world chunks' own (game/near.js)
    if (!OLD_WORLD && !inside) for(const {n,bucket,id,pos:wellPos} of wells){
      const distance = _pp.distanceTo(wellPos)
      const lifted=advanceBucket(bucket,dt)
      if(bucket.miller && bucket.phase==='full')pullBucket(bucket)
      if(lifted && bucket.miller)bucket.miller=false
      else if (lifted && distance < .85 && G.s.tools.can) {
        activity('pour',.78)
        add('water', 1, true)
        toast('Filled your watering can. +1 Water', 'can')
        G.onActivity?.('gather')
      }
      const raising = bucket.phase === 'full'
      if (distance < .85 && (raising || bucket.phase === 'ready')) {
        consider({kind:'ext', id:id+(raising?'-raise':'-lower'), icon:'water',
          verb:raising?'Raise':'Lower', name:'the bucket', at:atPlanet(wellPos,.38),
          act:() => {
            if (!G.s.tools.can) { toast('Bring a watering can to draw water.', 'can'); return }
            if (!pullBucket(bucket)) return
            P.target = null
            P.fwd.copy(n).projectOnPlane(P.n).normalize()
            startAct(raising?'water':'pick', {item:raising?'water':null, dur:BUCKET_TRAVEL, sound:false})
          }
        }, distance, .85)
      }
    }
    const court=peak.site
    if(court && !inside && !P.marketSeat && P.h<.045 && !window.__bike?.shown?.() && !window.__scRide?.riding){
      const dist=P.n.distanceTo(court.center)*R
      if(dist<.61)consider({kind:'ext',id:'keeper-resonance',verb:'Touch',name:'the sacred stone',icon:'leaf',
        at:atPlanet(posOf(court.center),.74),act:()=>court.touchStone(P)},dist,.61)
    }
    setPlayerStool(P.marketSeat ? teaSeats.findIndex(s => s.n.distanceToSquared(P.marketSeat.n) < 1e-12) : -1)
    // Shizuka, for the tea stools: which way she faces decides between sitting down and talking to her
    const host = NPCS.find(o => o.key === 'yukata lady'), hostCos = host?.obj?.visible ? facingCos(out => host.obj.getWorldPosition(out)) : null
    if(P.lakeLawn && (inside || P.move>.05 || P.target || P.marketSeat || P.n.distanceToSquared(lawn)>(.09/R)**2 || window.__act?.kind))riseFromBank(P)
    if(!OLD_WORLD && !inside && !P.marketSeat && !P.rowing && !P.moveTrolley && !window.__bike?.shown?.() && !window.__kiteMove && !window.__act?.kind){
      const d=P.n.distanceTo(lawn)*R
      if(P.lakeLawn){
        cands.length=0
        consider({kind:'ext',id:'lake-lawn-up',icon:'leaf',verb:'Get up',name:'',at:atPlanet(lawnPos,.24),act:()=>riseFromBank(P)},0,1)
      }else if(d<.4 && P.h<.045 && actors.available(lawn,bodyRadius.player,P)){
        consider({kind:'ext',id:'lake-lawn',icon:'leaf',verb:'Lie down',name:'by the lake',at:atPlanet(lawnPos,.15),
          act:()=>{if(actors.available(lawn,bodyRadius.player,P))lieOnBank(P)}},d,.4)
      }
    }
    if (!inside && !P.rowing) for (const [i,seat] of marketSeats.entries()) {
      const seated = P.marketSeat?.n === seat.n
      if(!seated && !OLD_WORLD && NPCS.some(o=>o.quayBench===seat.n))continue
      const tea = seat.stool != null, at = atPlanet(seat.pos, tea ? .16 : .27)
      // a tea stool: close by and turned toward it (not just anywhere round the parasol), and not taken by a guest
      const reach = tea ? TEA_REACH : seat.n===lookoutSeat?.n ? .48 : .34
      const dist = tea ? P.n.distanceTo(seat.n)*R : _pp.distanceTo(seat.pos)
      if (!seated && (dist >= reach || window.__herRest || !actors.available(seat.n,bodyRadius.player,P) || P.marketSeat || P.h > .04 || window.__bike?.shown?.() || window.__scRide?.riding)) continue
      const cos = tea && !seated ? facingCos(at) : null
      if (tea && !seated && ((cos ?? 1) < TEA_FACING || !playerMaySit(seat.stool))) continue
      if (seated) cands.length = 0
      // seated at the tea house, F asks Shizuka for tea: she pours, then she drinks it (App.jsx)
      const alt = seated && tea && !TEA.order && !TEA.sip ? { verb: 'Drink tea', icon: 'teacup', act: () => orderTea() } : null
      consider({ kind:'ext', id:'square-seat-'+i+(seated?'-up':'')+(alt?'-tea':''), seatPriority: tea && (seated || hostCos == null || cos >= hostCos), icon:'leaf', alt,
        verb:seated?'Stand up':'Sit on', name:seated?'':seat.label ? seat.label : seat.approach?'the hut bench':'the market bench', at,
        act:() => { if (seated) { leaveMarketSeat(P); window.__camShot = null; return } takeMarketSeat(P,seat); if(seat.forest==='root' && P.marketSeat)window.__camShot='root'; if (seat.n === farmBench.n && P.marketSeat) { window.__camBehind?.(); window.__camShot = 'lookout' } // over her shoulder, at the hives
          if (seat.n===bankSeat.n || seat.n===marketBench.n || seat.n===overlook.n || seat.label === 'the mill bench' || seat.n===lookoutSeat?.n) { window.__camBehind?.(); window.__camShot = 'bench' } } // the mill bench: look out over the field with her
      }, seated ? 0 : dist, reach)
      if (seated) break
    }
    if(!OLD_WORLD && !inside && !P.marketSeat && !P.sailing && !P.moveTrolley &&
       !window.__bike?.shown?.() && !window.__kiteMove && !window.__act?.kind && canBoard(P)){
      // The bench approach is the landing itself and otherwise scores zero.
      cands.length=0
      consider({kind:'ext',id:'lake-board',seatPriority:true,verb:'Board',name:'the rowboat',icon:'water',
        at:atPlanet(boatAnchor,.18),act:()=>{if(canBoard(P))board(P,true)}},.01,1)
    }
    if(P.rowing){
      cands.length=0
      if(canLand(P) && actors.available(P.rowing.entry,bodyRadius.player,P)){
        consider({kind:'ext',id:'lake-land',seatPriority:true,verb:'Alight',name:'at the pier',icon:'water',
          at:atPlanet(pierAnchor,.18),act:()=>{
            if(canLand(P)&&actors.available(P.rowing.entry,bodyRadius.player,P))P.rowing.leave()
          }},0,1)
      }else if(canInspect(P,wind.time.value)){
        consider({kind:'ext',id:'lake-inspect',verb:'Inspect',name:'the wave seal',icon:'water',
          at:atPlanet(ruins.clone().multiplyScalar(waterRadius),.24),
          act:()=>{
            if(inspect(P,wind.time.value))toast('A carved wave points toward Keeper’s Peak. The stones hum in reply.','water',3900)
          }},0,1)
      }
    }
    if(P.sailing)cands.length=0
    if(!inside&&P.harbour&&!window.__bike?.RIDE?.mounted&&!window.__kiteMove&&!window.__act?.kind&&!window.__scRide?.riding){
      const boat=P.harbour.prompt(P,msg=>toast(msg,'leaf'))
      if(boat)consider(boat,.01,1)
    }
    if(!OLD_WORLD&&!inside&&!G.ui.fish&&!G.ui.panel&&!G.ui.lock&&G.s.tools.rod&&!ACT.kind&&!cands.length&&!window.__bike?.RIDE?.mounted&&!window.__kiteMove){
      const sp=castSite(P)
      if(sp&&available(sp.id))consider({kind:'spot',spot:sp,id:sp.id,at:atPlanet(sp.pos,.055)},.28,.8)
    }
    // Keep neighbouring prompts hidden until the handoff finishes.
    if(ACT.stow||ACT.kind==='cloudCare'&&ACT.item==='brush')cands.length=0
    for (const c of cands) c.cos = facingCos(c.o.at) // in-range only: prefer what she faces, the current target holds
    // In a cluster the explicitly tapped find wins once its stand is reached.
    const tapped = G.autoAct && cands.find(c => c.o.kind === 'spot' && c.o.id === G.autoAct &&
      c.d < .22)
    const pick = tapped || pickTarget(cands, G.near && G.near.id), best = pick ? pick.o : null
    if (best) best.weight = promptWeight(best)
    const id = best ? best.id : null
    if (id !== (G.near && G.near.id)) { G.near = best; emit() } else G.near = best // same target: keep its anchor and fields fresh
    if (G.autoAct && best && best.id === G.autoAct && (!field.current || !best.spot || best.spot.water || field.current.arrived(best.spot,P))) { G.autoAct = null; GAME.actions.act() }
    placePrompt(camera, dt, H && H.playerObj) // the in-world bubble follows its anchor
    const now = performance.now() / 1000
    // light-weight target: gold outline on the item (see-through while the traveller covers it); water: a ring of sparkles
    const lt = best && best.weight === 'light' && best.obj && !G.ui.panel ? best : null
    const covered = !!(lt && H?.playerObj && covers(camera, H.playerObj, best.at))
    // Keep the existing through-player silhouette. Never swap its hull and the soft rim together.
    const land = best?.kind === 'spot' && !best.spot.water
    if (land) {
      find = inside || G.ui.panel || covered || field.current?.before || anim.current ? null : best.spot
      if (find) range = _pp.distanceTo(find.pos)
    }
    const legacy = !land || covered || field.current?.before
    if (legacy && lt) { cue.current?.reset(); find = null }
    setOutline(legacy ? lt : null, now, covered, land && find ? find.id : null)
    cue.current?.update(find, find && refs.current[find.id], range, land, T.night, now, dt,G.s.settings.reduceMotion)
    const ws = refs.current.__wsp, wsp = best && best.kind === 'spot' && best.spot.water && !G.ui.panel && !G.ui.fish ? best.spot : null
    if (ws) { ws.visible = !!wsp; if (wsp) { const p = place(wsp.stand, 0.02, 0); ws.position.copy(wsp.pos); ws.quaternion.copy(p.q)
      ws.children.forEach((c, i) => { if(!i)return; const a = i / (ws.children.length-1) * 6.283 + now * 0.5; c.position.set(Math.cos(a) * 0.16, 0.02 + Math.sin(now * 2 + i) * 0.015, Math.sin(a) * 0.16); c.scale.setScalar(0.014 + 0.006 * Math.sin(now * 3 + i)) }) } }
    // placement ghost
    const gh = refs.current.__ghost
    if (gh) { const pl = G.ui.place; gh.visible = !!pl
      if (pl && inside) H.ghost(gh, pl, GHOST)
      else if (pl) { pl.in = null; gh.scale.setScalar(1); const n = P.n.clone().addScaledVector(P.fwd, 0.32 / R).normalize(), p = place(n, 0, pl.rot); gh.position.copy(p.pos); gh.quaternion.copy(p.q); pl.n = n.toArray(); pl.ok = n.angleTo(L.homeN) < 2.2 / R; GHOST.color.set(pl.ok ? '#bff0c8' : '#ffb8a8') } }
  })
  useFrame(()=>field.current?.reviewCamera(),.9)
  if (!L) return null
  return <group>
    {L.spots.map(sp => <group key={sp.id} ref={el => { if (el) refs.current[sp.id] = el }} position={sp.pos} quaternion={place(sp.water ? sp.n : sp.n, 0, sp.spin).q}
      onPointerDown={e => { if (!refs.current[sp.id]?.visible) return; e.stopPropagation(); onTap(e.nativeEvent || e, () => GAME.actions.tapSpot(sp)) }}>{(legacyProps||sp.water) && !sp.extra && (sp.forage === undefined || sp.forage < (FORAGE_N[sp.item] || 0)) && <MergedProp item={sp.item} s={sp.s} />}</group>)}
    <group ref={el => { if (el) refs.current.__wsp = el }} visible={false}
      onPointerDown={e=>{
        const sp=G.near?.spot
        if(!refs.current.__wsp?.visible||!sp?.water)return
        e.stopPropagation()
        onTap(e.nativeEvent||e,()=>{if(G.near?.spot?.id===sp.id)GAME.actions.act()})
      }}>
      <mesh rotation={[-Math.PI/2,0,0]}><circleGeometry args={[.19,20]}/><meshBasicMaterial color="#eefefb" transparent opacity={.075} depthWrite={false}/></mesh>{[...Array(8)].map((_, i) => <mesh key={i} geometry={GE.ico} material={i % 2 ? G_FLY : G_SPARK} />)}</group>
    <Suspense fallback={null}><CloudFlock game={GAME} sheep={sheep}/></Suspense>
    <Bench b={L.bench} /><Sparkles /><FieldResponse/>
    {G.s.placed.filter(p => !p.in).map(p => <SurfaceGroup key={p.uid} n={new THREE.Vector3(...p.n)} spin={p.rot}><Decor item={p.item} /></SurfaceGroup>)}
    <group ref={el => { if (el) refs.current.__ghost = el }} visible={false}><GhostDecor /></group>
    {G.s.unlocked.bridge && <><RopeBridge br={L.bridge} /><Reward br={L.bridge} /></>}
    <StageBSlot L={L} />
  </group>
}
// mounts once the Stage B systems chunk is in (UI.jsx loads it in an idle slot), so the garden never delays the first frame
function StageBSlot({ L }) {
  const [on, setOn] = useState(!!window.__sbReady)
  useEffect(() => { if (on) return; return watchReady(() => !!window.__sbReady, subscribe, () => setOn(true)) }, [on])
  return on ? <Suspense fallback={null}><StageBWorld L={L} GAME={GAME} /></Suspense> : null
}
const GHOST = new THREE.MeshBasicMaterial({ color: '#bff0c8', transparent: true, opacity: 0.55, depthWrite: false })
function GhostDecor() {
  const [, force] = React.useReducer(x => x + 1, 0), g = useRef(), last = useRef(null)
  useFrame(() => { const it = G.ui.place?.item || null; if (it !== last.current) { last.current = it; force() } if (g.current) g.current.traverse(o => { if (o.isMesh) o.material = o.material === hullMat || o.userData.hull ? (o.userData.hull = true, hullMat) : GHOST }) })
  return <group ref={g}>{last.current && <Decor item={last.current} />}<mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0]} material={GHOST}><ringGeometry args={[0.1, 0.13, 32]} /></mesh></group>
}
// carried lantern (shown at dusk/night once crafted)
// the bicycle loads the first time she is actually riding (zero draw calls and zero bytes until then): Studio's
// Village Pet Bike GLB, 2 draw calls (toon body + skinned ink hull). Nothing is drawn while it loads. `st` is her pose
// state (App.jsx PST): wheels roll by the distance she covers, the fork follows her turn, and she sits in POSES.ride_bike.
const BIKE_Z = 0.04 // saddle under her hips (the GLB origin is the placeholder's centre; the old mesh sat at z 0.012)
export function PlayerBike({ st }) {
  const host = useRef(), bike = useRef(null), loading = useRef(false)
  useFrame((_, dt) => {
    const g = host.current; if (!g) return
    const on = !!(window.__bike && window.__bike.shown())
    g.visible = on
    if (!on) { if (st && st.act === 'ride_bike') { st.act = null; st.actW = 0 } return }
    if (!loading.current) {
      loading.current = true
      import('../art/bike/mesh.js').then(m => m.loadBike()).then(b => { if (host.current) { host.current.add(b.root); bike.current = b } })
    }
    const b = bike.current; if (!b) return
    const P = GAME.P
    b.update({ dist: st ? st.dist : P ? P.phase * 2.4 * b.wheelRadius : 0, steer: st ? THREE.MathUtils.clamp((st.turn || 0) * 0.12, -0.45, 0.45) : 0 })
    if (st && b.empties.seat && !st.ownAct) { if (st.act !== 'ride_bike') { st.act = 'ride_bike'; st.actW = 0 } st.actW = Math.min(1, st.actW + Math.min(dt, 0.05) * 6) }
  })
  return <group ref={host} visible={false} position={[0, 0, BIKE_Z]} />
}
export function PlayerLantern() {
  const g = useRef(), l = useRef()
  useFrame(({ clock }) => { const on = !!G.s.tools.lantern && (T.night > 0.3 || T.dusk > 0.5); g.current.visible = on; if (on) { g.current.rotation.z = Math.sin(clock.elapsedTime * 3) * 0.15; l.current.intensity = 1.2 + Math.sin(clock.elapsedTime * 7) * 0.08 } })
  return <group ref={g} position={[0.14, 0.2, 0.05]}><mesh geometry={GE.cyl} material={m('wood2', '#8a5a3c')} scale={[0.003, 0.05, 0.003]} position={[0, 0.03, 0]} /><mesh geometry={GE.cyl} material={glow('#ffd27a')} scale={[0.022, 0.04, 0.022]} position={[0, -0.01, 0]} /><mesh geometry={GE.cyl} material={m('lantcap', '#5a8a44')} scale={[0.026, 0.008, 0.026]} position={[0, 0.012, 0]} /><mesh geometry={GE.sph} material={G_HALO} scale={0.12} /><pointLight ref={l} color="#ffcf8a" intensity={1.2} distance={1.6} decay={1.5} /></group>
}
// place a decor item from the bag
export function startPlace(item) { if (!count(item)) return; G.ui.place = { item, rot: 0 }; G.ui.panel = null; emit() }
export function confirmPlace() { const pl = G.ui.place; if (!pl || !pl.n) return; if (!pl.ok) { toast('Decor goes in or around your Home.', 'leaf'); return } startAct('place', { spark: pl.in ? null : new THREE.Vector3(...pl.n).multiplyScalar(R + height(new THREE.Vector3(...pl.n))), sparkN: 8 }); take(pl.item); G.s.placed.push({ uid: Date.now().toString(36) + Math.random().toString(36).slice(2, 5), item: pl.item, n: pl.n, rot: pl.rot, ...(pl.in ? { in: pl.in } : {}) }); toast(`Placed ${decorName(pl.item)}`, pl.item); G.ui.place = count(pl.item) ? { ...pl } : null; emit(); (window.__gameSub || []).forEach(f => f()) }
export function teleport(P, where) {
  const L = LAYOUT; if (!L) return
  const Zc = GAME.Zc; let n, look
  const spot = (pred) => L.spots.find(pred)
  if (where === 'forest') { const s = spot(s => s.id === 'mushroom-show-0'); n = toward(s.n, Zc.forest, -0.05).applyAxisAngle(s.n, 0.35).normalize(); look = s.n }
  else if (where === 'home') { n = toward(L.bench.n, L.homeN, -0.06); look = L.bench.n }
  else if (where === 'decor') { n = toward(L.homeN, L.bench.n, 0.12); look = L.homeN }
  else if (where === 'onbridge') { n = L.bridge.A.clone().lerp(L.bridge.B, 0.3).normalize(); look = L.bridge.B; P.h = ropeLift(n) }
  else if (where === 'bridge') { n = toward(L.bridge.A, L.bridge.B, -0.11).applyAxisAngle(L.bridge.A, -0.3).normalize(); look = L.bridge.B }
  else if (where === 'top') { n = toward(L.bridge.top, L.bridge.B, 0.034); look = L.bridge.top }
  else if (where === 'lake' || where === 'harbour') { const s = spot(s => s.item === 'fish' && s.zone === where); n = toward(s.stand, s.n, -0.01); look = s.n }
  else if (where === 'cliff') { const s = spot(s => s.item === 'water'); n = toward(s.n, Zc.cliff, -0.05); look = s.n }
  else if (Zc[where]) { const s = spot(s => s.zone === where); n = toward(s.n, Zc[where], -0.04); look = s.n }
  if (!n) return
  P.n.copy(n); const f = look.clone().sub(n); P.fwd.copy(f.addScaledVector(n, -f.dot(n)).normalize())
}
export { LAYOUT }
window.__game = { get L() { return LAYOUT }, get P() { return GAME.P }, G }
