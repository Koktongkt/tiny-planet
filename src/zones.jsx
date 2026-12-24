import {steam,effectCapacity,vapourMaterial} from './art/train/vapour.js'
import {drive} from './art/train/runningGear.js'
import {stationPlatforms} from './world/stationFloor.js'
import { forestEdge } from './world/forestGround.js'
import { northEdge } from './world/northWood.js'
import { woodland } from './world/forestLayout.js'
// Biomes / zones for the bigger planet: lake + dock, cliff + waterfall, rice terraces, train loop,
// harbour, mossy ruins, camphor forest, giant tree hill, meadow flowers.
// The reworked planet places its props from world/zoneLayout.js and runs the train on world/railway.js's coast ring
// (with its river trestle); ?world=old keeps the placement below verbatim.
import * as THREE from 'three'
import React, { useEffect, useState, useMemo, useRef, lazy, Suspense } from 'react'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { useFrame, useThree } from '@react-three/fiber'
import { Outlines } from '@react-three/drei'
import { R, K, height, rnd, place, around, zv, ZONES, TRAIN_LAT, SEA_LAT, SEA_W, LAKE_W, HARB_W, CLIFF_H, zoneAng, streamDist, wind, windify, dir, streamDir, pathDir, distToCurve, underWater, MUSEUM_DOOR } from './world.js'
import { INK, T, C, CC, toon, MAT, VIEW, planetRef, Instanced, paint, Surface, glow, occ } from './common.jsx'
import { VEG_OLD } from './world/vegFlag.js'
import { TREES_OLD } from './world/treeFlag.js'
import { thinWorldPlantings } from './world/scatter.js'
import { TreeSet } from './world/TreeSet.jsx'
import { TRAIN } from './world/village.js'
import { OLD_WORLD } from './world/flag.js'
import { WATER_DROP } from './world/shoreSetting.js'
import { useLook } from './world/useLook.js' // water drawn lower than its gameplay level (look A banks; 0 in the old world)
import { halts } from './world/railReview.js'
import { chunkGround } from './world/spatialChunks.js'
import { liveRail,travelActive,passenger,exhaustHistory,railTour,tourActive,halfGauge, axlePose, useLongD, reviewScale, bridgeEdge, railTerrain, bodyScale, padOffset, vergeHeight, railEngineering, railStudy, railDraft, seedRailOff, railDir, railPoint, railTangent, railHeight, railBehind, railOff, onTrestle, deckHeight, lonAtArc, RAIL_LEN, TRESTLE, railSpan } from './world/railway.js'
import { millSite } from './world/millLayout.js'
import {fieldDistance} from './world/meadowRelief.js'
import { tint as beeFarmTint } from './beefarm/layout.js'
import { FIELD_R, yardWear } from './world/meadowLayout.js'
import * as ZL from './world/zoneLayout.js'

const Zc = Object.fromEntries(Object.entries(ZONES).map(([k, z]) => [k, zv(z)]))
const angTo = (n, k) => zoneAng(n, ZONES[k])
const latOf = (n) => Math.asin(Math.max(-1, Math.min(1, n.y / n.length())))
export { Zc }

// ---------- placement helpers ----------
export const LAKE_DOCK_B = OLD_WORLD ? 3.6 : ZL.LAKE_DOCK_B, HARB_PIER_B = 1.2
export const HARBOUR_HOUSES = OLD_WORLD ? [0, 1, 2, 3, 4].map(k => around(Zc.harbour, ZONES.harbour.r * 1.3, 2.0 + k * 0.62)).filter(n => streamDist(n) > 0.05) : ZL.HARBOUR_HOUSES.map(h => h.n)
// each harbour house's spin (App.jsx House): today's i * 1.3 pattern, or (new) its door turned to the bay
export const HARBOUR_SPINS = OLD_WORLD ? HARBOUR_HOUSES.map((_, i) => (i + 3) * 1.3) : ZL.HARBOUR_HOUSES.map(h => h.spin)
export const MILL_FIELD = []
for (let i = 0; i < 9 && MILL_FIELD.length < 6; i++) { const n = around(Zc.mills, ZONES.mills.r * (0.25 + 0.7 * ((i * 0.37) % 1)), i * 2.2); if (distToCurve(n, pathDir, 200) > 0.05 && !MILL_FIELD.some(m => m.angleTo(n) < 0.07)) MILL_FIELD.push(n) }
const RUIN_COLS = OLD_WORLD ? [0, 1, 2, 3, 4, 5, 6].map(k => ({ n: around(Zc.ruins, 0.55 / R, k * 0.9 + 0.3), h: [0.75, 0.35, 0.6, 0.2, 0.8, 0.45, 0.3][k], tilt: [0, 0.1, 0, 0.25, 0, 0.05, 0.15][k] })) : ZL.RUIN_COLS // (new: from the lakebed)
export const CAMPHORS = []
for (let i = 0; i < 160 && CAMPHORS.length < 34; i++) { const n = around(Zc.forest, Math.sqrt(rnd()) * ZONES.forest.r, rnd() * 6.283); if (streamDist(n) < 0.06 * K || distToCurve(n, pathDir, 120) < 0.06 * K || angTo(n, 'giant') < 0.12 || CAMPHORS.some(c => c.n.angleTo(n) < 0.085)) continue; CAMPHORS.push({ n, s: 0.85 + rnd() * 0.5, spin: rnd() * 6 }) }

const visibleCamphors = TREES_OLD ? CAMPHORS : thinWorldPlantings(CAMPHORS)

export function zoneBusy(n) {
  return angTo(n, 'lake') < ZONES.lake.r * 1.2 || angTo(n, 'harbour') < ZONES.harbour.r * 1.15 || angTo(n, 'cliff') < ZONES.cliff.r + 0.035 || angTo(n, 'terraces') < ZONES.terraces.r + 0.02 ||
    angTo(n, 'ruins') < ZONES.ruins.r || angTo(n, 'mills') < ZONES.mills.r + 0.03 || angTo(n, 'meadow') < ZONES.meadow.r * 0.75 || angTo(n, 'giant') < 1.6 / R || Math.abs(seedRailOff(n)) < 0.3 / R || MILL_FIELD.some(m => m.angleTo(n) < 0.45 / R) || HARBOUR_HOUSES.some(h => h.angleTo(n) < 0.6 / R) || CAMPHORS.some(c => c.n.angleTo(n) < 0.35 / R) || underWater(n)
}
// (zoneBusy / zoneWet also keep scatter out of the sea and the other water on the reworked planet: world.js underWater)
export function zoneWet(n) { return angTo(n, 'lake') < ZONES.lake.r * 1.1 || angTo(n, 'harbour') < ZONES.harbour.r * 1.08 || angTo(n, 'terraces') < ZONES.terraces.r || Math.abs(seedRailOff(n)) < 0.18 / R || angTo(n, 'ruins') < 0.7 / R || underWater(n) }
export const ZONE_COLLIDERS = [
  ...(OLD_WORLD ? [] : [{n:millSite,r:.39/R}]),
  { n: Zc.lake, r: ZONES.lake.r * 0.98 }, { n: Zc.harbour, r: ZONES.harbour.r * 0.98 }, { n: Zc.cliff, r: ZONES.cliff.r + 0.012 }, { n: Zc.giant, r: 0.62 / R },
  ...RUIN_COLS.map(c => ({ n: c.n, r: 0.13 / R })), ...visibleCamphors.map(c => ({ n: c.n, r: 0.16 * c.s / R })), ...HARBOUR_HOUSES.map(n => ({ n, r: 0.42 / R })), ...MILL_FIELD.map(n => ({ n, r: 0.3 / R })),
]
// zone ground colours (applied in Ground vertex colours)
const cForestA = C('#5f9c4a') // look A: the forest floor, warmer
const cForestDeep = C('#4a7e3c') // moss under the closed canopy (the dense forest, KT 19 Dec 2026)
const cRock = C('#a8a294'), cPaddy = C('#a6dcc0'), cRiser = C('#8fb86a'), cForest = C('#4f8f52'), cMeadow = C('#c4e08a'), cSand = C('#e6d4a6'), cRuin = C('#9fb08a'), cBed = C('#7fb8b0')
// the ground under the meadow's tall grass (world/meadowLayout.js FIELD_R 0.45): its sage-gold, so the gaps read as field
const cMillPath = C("#d7af77")
const cMeadowField = C('#a3c264')
export function zoneColour(n, col, groundHeight) {
  let a = angTo(n, 'forest')
  if (woodland) {
    const edge = Math.min(forestEdge(n,R), northEdge(n))
    if (edge < 1.28) {
      const glade = THREE.MathUtils.smoothstep(angTo(n,'giant')*R,.92,2.05)
      col.lerp(cForestA,(.18+.5*glade)*(1-THREE.MathUtils.smoothstep(edge,.68,1.28)))
      col.lerp(cForestDeep,.62*glade*(1-THREE.MathUtils.smoothstep(edge,.55,1.05))) // a deeper moss floor under the canopy
    }
  } else if (a < ZONES.forest.r + 0.05) col.lerp(OLD_WORLD ? cForest : cForestA, 0.55 * Math.min(1, (ZONES.forest.r + 0.05 - a) / 0.08))
  a = angTo(n, 'meadow'); if (a < ZONES.meadow.r) col.lerp(cMeadow, 0.35 * (1 - a / ZONES.meadow.r))
  if (!OLD_WORLD) { a = fieldDistance(n,angTo(n, 'meadow')); if (a < FIELD_R) col.lerp(cMeadowField, 0.75 * Math.min(1, (FIELD_R - a) / 0.08)) }
  if (!OLD_WORLD) col.lerp(cMillPath, yardWear(n))
  beeFarmTint(n, col)
  // look A: grass runs right up to the carved banks, so the sandy ring round the lake and bay is legacy-only
  for (const k of ['lake', 'harbour']) {
    // The angular water cap extends past the carved edge. Do not tint dry grass.
    if (!OLD_WORLD && groundHeight >= (k === 'harbour' ? HARB_W : LAKE_W - .035)) continue // the lake's water is drawn lower than its level: low grass behind the bank stays dry
    a = angTo(n, k); const r = ZONES[k].r; if (a < r * 1.3) { if (a < r * 1.02) col.lerp(cBed, 0.8); else if (OLD_WORLD) col.lerp(cSand, Math.min(1, (r * 1.3 - a) / (r * 0.2)) * 0.85) } }
  a = angTo(n, 'terraces'); if (OLD_WORLD && a < ZONES.terraces.r) { const f = (1.05 * Math.max(0, 1 - a / ZONES.terraces.r)) / 0.15; col.copy((f - Math.floor(f)) > 0.8 ? cRiser : cPaddy).lerp(CC('#c8e8a0'), 0.25 * Math.sin(n.x * 90) ** 2) }
  a = angTo(n, 'ruins'); if (a < ZONES.ruins.r) col.lerp(cRuin, 0.4)
  if (Math.abs(railOff(n)) < 0.16 / R && !onTrestle(Math.atan2(n.x, n.z))) col.lerp(CC('#b9a58a'), 0.8) // the ballast (none under the trestle)
}
// rock: the cliff's steep faces (they keep flat facets and the rock colour)
export const rockAt = (n, nrm) => angTo(n, 'cliff') < ZONES.cliff.r + 0.05 && nrm.dot(n) < 0.86
export const rockify = (n, nrm, col) => { if (angTo(n, 'cliff') < ZONES.cliff.r + 0.05) { const d = nrm.dot(n); if (d < 0.86) col.copy(cRock).multiplyScalar(0.85 + 0.25 * Math.sin(n.y * 300)) } }

// ---------- distance culling ----------
const _w = new THREE.Vector3()
// also: more centres (any one within d keeps it drawn), e.g. the north wood beside the forest
export function Cull({ n, d = 14, area, also, children }) {
  const g = useRef(), camera = useThree(s => s.camera), c = useMemo(() => n.clone().normalize().multiplyScalar(R), []), cs = useMemo(() => (also || []).map(p => p.clone().normalize().multiplyScalar(R)), [])
  useFrame(() => { if (!g.current || !planetRef.current) return; if ((area==='harbour' && window.__player?.sailing) || VIEW.mode === 'orbit' || (!OLD_WORLD && VIEW.mode === 'zone' && (window.harbourView==='context'||window.harbourView==='wide'||(!window.harbourView&&lakeOverview)))) { g.current.visible = true; return } _w.copy(c).applyMatrix4(planetRef.current.matrixWorld); let on = camera.position.distanceTo(_w) < d; for (let i = 0; !on && i < cs.length; i++) on = camera.position.distanceTo(_w.copy(cs[i]).applyMatrix4(planetRef.current.matrixWorld)) < d; g.current.visible = on })
  return <group ref={g} userData={{ memoryRegion: area }}>{children}</group>
}
// absolute-radius frame on the sphere
export function Frame({ n, fwd, rad, children }) {
  const m = useMemo(() => { const nn = n.clone().normalize(), f = fwd.clone().addScaledVector(nn, -fwd.dot(nn)).normalize(), s = new THREE.Vector3().crossVectors(nn, f); return { p: nn.clone().multiplyScalar(rad ?? R + height(nn)), q: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(s, nn, f)) } }, [])
  return <group position={m.p} quaternion={m.q}>{children}</group>
}
const toward = (a, b) => b.clone().addScaledVector(a, -a.dot(b)).normalize()

// ---------- water ----------
function waterMaterial(deep, shallow) {
  const m = new THREE.ShaderMaterial({ uniforms: { uTime: wind.time, uN: { value: 0 }, uD: { value: 0 }, uDeep: { value: C(deep) }, uSh: { value: C(shallow) } },
    vertexShader: `varying vec2 vUv; varying vec3 vP; void main(){ vUv = uv; vP = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `varying vec2 vUv; varying vec3 vP; uniform float uTime,uN,uD; uniform vec3 uDeep,uSh;
    float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
    float n2(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
    void main(){ float e = vUv.y; vec2 p = vP.xz*2.2;
      vec3 c = mix(uDeep, uSh, smoothstep(.55,1.,1.-e));
      float r = n2(p + vec2(uTime*.25, uTime*.17)) + n2(p*1.7 - vec2(uTime*.2, -uTime*.1));
      c = mix(c, vec3(.93,.99,1.), smoothstep(1.32,1.45,r)*.75);
      c = mix(c, vec3(.97,1.,1.), smoothstep(.86,.97,1.-e)*.8);
      c = mix(c, c*vec3(1.,.82,.78)+vec3(.12,.05,.06), uD*.5); c = mix(c, vec3(.1,.16,.33)+vec3(.15,.13,.05)*smoothstep(1.3,1.45,r), uN*.8);
      gl_FragColor = vec4(c,1.); }` })
  return m
}
function LegacyWaterCap({ c, r, level, deep = '#3f9fc0', shallow = '#8fdcdc' }) {
  const mat = useMemo(() => waterMaterial(deep, shallow), [])
  const q = useMemo(() => new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), c.clone().normalize()), [])
  useFrame(() => { mat.uniforms.uN.value = T.night; mat.uniforms.uD.value = T.dusk })
  return <mesh quaternion={q} material={mat}><sphereGeometry args={[R + level - WATER_DROP, 72, 14, 0, Math.PI * 2, 0, r]} /></mesh>
}
// look A water and lily pads live in their own lazy chunk (src/world/WaterBits.jsx): keeps the startup chunk small
const ShapedWaterCap = lazy(() => import('./world/WaterBits.jsx').then(m => ({ default: m.ShapedWaterCap })))
const LilyPads = lazy(() => import('./world/WaterBits.jsx').then(m => ({ default: m.LilyPads })))
function WaterCap(props) { return OLD_WORLD ? <LegacyWaterCap {...props} /> : <Suspense fallback={null}><ShapedWaterCap {...props} segs={[96, 24]} /></Suspense> }
const fallMat = () => new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, uniforms: { uTime: wind.time, uN: { value: 0 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `varying vec2 vUv; uniform float uTime,uN; float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
  void main(){ float x = vUv.x*14.; float col = floor(x); float sp = .7 + h(vec2(col,1.))*.6; float s = fract(vUv.y*3. + uTime*sp*1.4 + h(vec2(col,3.)));
    vec3 c = mix(vec3(.55,.85,.95), vec3(.97,1.,1.), smoothstep(.55,.95,s)); c = mix(c, vec3(1.), smoothstep(.15,0.,vUv.y)*.8);
    float edge = smoothstep(0.,.12,vUv.x)*smoothstep(1.,.88,vUv.x); c = mix(c, vec3(.12,.2,.38)+vec3(.2)*smoothstep(.6,.95,s), uN*.75);
    gl_FragColor = vec4(c, (.82 + .18*s)*edge); }` })
const stripMat = () => new THREE.ShaderMaterial({ uniforms: { uTime: wind.time, uN: { value: 0 } }, polygonOffset: true, polygonOffsetFactor: -3,
  vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `varying vec2 vUv; uniform float uTime,uN; void main(){ float e = abs(vUv.x-.5)*2.; vec3 c = mix(vec3(.38,.72,.86), vec3(.6,.88,.9), e);
    float f = sin(vUv.y*1.3 - uTime*3.5 + sin(vUv.x*9.)*1.5); c = mix(c, vec3(.92,.99,1.), smoothstep(.8,.9,f)*.8); c = mix(c, vec3(.96,1.,1.), smoothstep(.75,.95,e)); c = mix(c, vec3(.13,.2,.38), uN*.75); gl_FragColor = vec4(c,1.); }` })
function rib(a, b, width, lift, N = 40, fixedR) {
  const pos = [], uv = [], idx = []
  for (let i = 0; i <= N; i++) { const t = i / N, n = a.clone().lerp(b, t).normalize(), side = new THREE.Vector3().crossVectors(b.clone().sub(a), n).normalize()
    for (const s of [-1, 1]) { const d = n.clone().addScaledVector(side, s * width / R).normalize(); pos.push(...d.multiplyScalar(fixedR ?? (R + height(d) + lift)).toArray()); uv.push(s * 0.5 + 0.5, t * 10) }
    if (i < N) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2) } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g
}

const ZM = { bridge: railTerrain ? paint(toon('#ffffff',{vertexColors:true}), .18, true, 12) : null, plank: paint(toon('#b07a4f'), 0.18, true, 12), post: toon('#7a4e34'), hull: paint(toon('#c96a4a'), 0.12, false, 10), hullIn: toon('#e8d2a8'), stone: paint(toon('#c2bbaa'), 0.18, true, 9), mossy: paint(toon('#b8b8a2'), 0.22, true, 7), moss: toon('#7fae5f'), ivy: toon('#5f9a52'), rope: toon('#e8dcc0'), paper: toon('#ffffff', { side: THREE.DoubleSide }), red: toon('#d9534f'), white: toon('#f8f4ea'), rail: toon('#8a8f98'), sleeper: paint(toon('#7a5a42'), 0.2, false, 20), eng: toon('#3f6f5a'), engRed: toon('#c9473f'), black: toon('#33302e'), brass: toon('#e0b24a'), coach: [toon('#f2e2c4'), toon('#7fb8c8'), toon('#e8a24a')], coachRoof: toon('#6a4a3a'), crate: paint(toon('#c99a62'), 0.2, false, 15), barrel: toon('#9a6a42'), smoke: toon('#f4f1ee', { transparent: true, opacity: 0.85 }), foam: toon('#ffffff', { transparent: true, opacity: 0.8 }), trunk: paint(toon('#7a5a46'), 0.2, false, 6), lantern: glow('#ffd27a'), win: MAT.win }

function Boat({ n, fwd, level, i = 0 }) {
  const g = useRef(); useFrame(() => { const t = wind.time.value; g.current.position.y = Math.sin(t * 1.4 + i) * 0.02; g.current.rotation.z = Math.sin(t * 1.1 + i) * 0.06; g.current.rotation.x = Math.sin(t * 0.9 + i * 2) * 0.03 })
  return <Frame n={n} fwd={fwd} rad={R + level - WATER_DROP}><group ref={g}>
    <mesh position={[0, 0.02, 0]} scale={[0.2, 0.11, 0.45]} material={ZM.hull}><sphereGeometry args={[1, 18, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} /><Outlines thickness={0.01} color={INK} /></mesh>
    <mesh position={[0, 0.021, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[0.18, 0.42, 1]} material={ZM.hullIn}><circleGeometry args={[1, 18]} /></mesh>
    <mesh position={[0, 0.04, 0.05]} material={ZM.plank}><boxGeometry args={[0.34, 0.018, 0.08]} /></mesh>
    {[-1, 1].map(s => <mesh key={s} position={[s * 0.22, 0.03, -0.05]} rotation={[0.25, 0, s * 1.2]} material={ZM.post}><cylinderGeometry args={[0.008, 0.008, 0.5, 5]} /></mesh>)}
  </group></Frame>
}
function Dock({ c, zr, b, level, len = 1.3 }) {
  const shore = around(c, zr * 1.06, b), f = toward(shore, c)
  return <Frame n={shore} fwd={f} rad={R + level + 0.12}>
    {Array.from({ length: 12 }, (_, k) => <mesh key={k} position={[0, 0, k * len / 12 - 0.05]} rotation={[0, (k % 3 - 1) * 0.03, 0]} material={ZM.plank}><boxGeometry args={[0.34, 0.025, len / 12 * 0.86]} /><Outlines thickness={0.006} color={INK} /></mesh>)}
    {[0.15, 0.6, 1.05].flatMap(z => [-1, 1].map(s => <mesh key={z + '' + s} position={[s * 0.16, -0.2, z]} material={ZM.post}><cylinderGeometry args={[0.022, 0.025, 0.5, 6]} /></mesh>))}
    <mesh position={[0.15, 0.06, len - 0.12]} material={ZM.barrel}><cylinderGeometry args={[0.05, 0.05, 0.1, 10]} /></mesh>
    <mesh position={[-0.13, 0.25, len - 0.1]} material={ZM.post}><cylinderGeometry args={[0.012, 0.014, 0.5, 5]} /></mesh>
    <mesh position={[-0.13, 0.46, len - 0.1]} material={ZM.lantern}><boxGeometry args={[0.05, 0.06, 0.05]} /></mesh>
  </Frame>
}

// the sea: one cap around the south pole at R + SEA_W, up to just past the shoreline band (the terrain shelf makes the
// visible shore). Its mesh sits at the planet's centre, so the horizon cull (which skips anything near the centre) never
// drops it; walking, it only draws while the camera is within ~0.9 rad of the south cap.
function Sea() { const L = useLook(); return OLD_WORLD || L ? <SeaL L={L} /> : null }
function SeaL({ L }) {
  const mat = useMemo(() => OLD_WORLD ? waterMaterial('#2f86b0', '#7fd0d8') : L.shoreWater({ flow: false, centre: new THREE.Vector3(0, -1, 0) }), []), g = useRef(), camera = useThree(s => s.camera)
  const q = useMemo(() => new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, -1, 0)), [])
  const edge = Math.PI / 2 + SEA_LAT + 0.02 // angle from the south pole to the cap's rim
  const geo = useMemo(() => { const sg = new THREE.SphereGeometry(R + SEA_W - WATER_DROP, 192, OLD_WORLD ? 12 : 56, 0, Math.PI * 2, 0, edge); sg.applyQuaternion(q); return OLD_WORLD ? sg : L.bakeShore(sg) }, [])
  useFrame(() => { mat.uniforms.uN.value = T.night; mat.uniforms.uD.value = T.dusk
    if(mat.uniforms.uRain)mat.uniforms.uRain.value=T.rain||0
    if (!g.current || !planetRef.current) return
    if (VIEW.mode === 'orbit' || (!OLD_WORLD && VIEW.mode === 'zone' && (window.harbourView==='context'||window.harbourView==='wide'||(!window.harbourView&&lakeOverview)))) { g.current.visible = true; return }
    _w.copy(camera.position); planetRef.current.worldToLocal(_w); g.current.visible = Math.asin(_w.y / _w.length()) < SEA_LAT + 0.9 })
  return <mesh ref={g} geometry={geo} material={mat} />
}
const Lakeside = lazy(() => import('./world/Lakeside.jsx'))
function Lake() {
  const z = ZONES.lake, c = Zc.lake
  // Preserve the historical world scatter sequence even with the new bank.
  const legacyReed = useMemo(()=>new THREE.CylinderGeometry(.006,.01,.32,3).translate(0,.16,0),[])
  const legacyGreen = useMemo(()=>windify(toon('#6f9a4a'),2),[])
  const reeds = useMemo(() => Array.from({ length: 70 }, (_, k) => ({ ...place(around(c, z.r * (1.0 + rnd() * 0.08), rnd() * 6.283), -0.02, rnd() * 6), s: 0.7 + rnd() * 0.6 })), [])
  return <>
    <WaterCap c={c} r={z.r * 1.12} level={LAKE_W} />{!OLD_WORLD && <Suspense fallback={null}><LilyPads /></Suspense>}
    {OLD_WORLD ? <>
    <Dock c={c} zr={z.r} b={LAKE_DOCK_B} level={LAKE_W} />
    <Boat n={around(c, z.r * 0.62, LAKE_DOCK_B + 0.35)} fwd={around(c, z.r * 0.3, LAKE_DOCK_B + 1.2).sub(around(c, z.r * 0.62, LAKE_DOCK_B + 0.35))} level={LAKE_W} />
    {[0, 1, 2, 3, 4, 5].map(k => { const n = around(c, z.r * (1.04 + 0.04 * (k % 2)), k * 1.05 + 0.5); return <Surface key={k} n={n} spin={k}><mesh position={[0, 0.02, 0]} scale={[1, 0.5, 0.8]} material={ZM.stone}><icosahedronGeometry args={[0.09 + 0.03 * (k % 3), 0]} /><Outlines thickness={0.006} color={INK} /></mesh></Surface> })}
    {/* reeds */}
    <Instanced items={reeds} geo={legacyReed} mat={legacyGreen} />
    </> : <Suspense fallback={null}><Lakeside/></Suspense>}
  </>
}

// the falling sheet, its foam and the plunge pool: hung from `edge` (facing `d`, from radius topR) down to footN
function Falls({ edge, d, topR, footN, w = 0.42, w2 = 0.3, spread = 0.18, poolR = 0.32 / R, children }) {
  const H = topR - (R + height(footN)) + 0.08, m1 = useMemo(fallMat, []), foam = useRef()
  useFrame(() => { m1.uniforms.uN.value = T.night; const t = wind.time.value; foam.current.children.forEach((f, k) => { const u = (t * 0.8 + k / 7) % 1; f.position.set(Math.sin(k * 2.3) * spread, u * 0.25, 0.05 + Math.cos(k * 1.7) * 0.08); f.scale.setScalar(0.06 + u * 0.08) }) })
  return <>
    <Frame n={edge} fwd={d} rad={topR}>
      <mesh position={[0, -H / 2, 0.06]} material={m1}><planeGeometry args={[w, H, 1, 1]} /></mesh>
      <mesh position={[0, -H / 2 + 0.02, 0.03]} rotation={[0.04, 0, 0]} material={m1}><planeGeometry args={[w2, H, 1, 1]} /></mesh>
    </Frame>
    <Frame n={footN} fwd={d}><group ref={foam}>{Array.from({ length: 7 }, (_, k) => <mesh key={k} material={ZM.foam}><icosahedronGeometry args={[1, 1]} /></mesh>)}</group></Frame>
    {children}
    <WaterCap c={footN} r={poolR} level={height(footN) + 0.012} />
  </>
}
// today's falls: off the cliff toward the lake, with a creek strip across the mesa top and one on to the lake
function OldWaterfall() {
  const c = Zc.cliff, z = ZONES.cliff, lake = Zc.lake
  const d = toward(c, lake), edge = around(c, 0, 0).multiplyScalar(Math.cos(z.r + 0.02)).addScaledVector(d, Math.sin(z.r + 0.02)).normalize()
  const topR = R + height(around(c, z.r * 0.4, 0)) + 0.02, footN = c.clone().multiplyScalar(Math.cos(z.r + 0.075)).addScaledVector(d, Math.sin(z.r + 0.075)).normalize()
  const m2 = useMemo(stripMat, []), m3 = useMemo(stripMat, [])
  const lakeEdge = lake.clone().multiplyScalar(Math.cos(ZONES.lake.r * 0.92)).addScaledVector(toward(lake, c), Math.sin(ZONES.lake.r * 0.92)).normalize()
  const creek = useMemo(() => rib(footN, lakeEdge, 0.16, 0.02), [])
  const top = useMemo(() => rib(around(c, 0.02, 1), edge, 0.14, 0.012), [])
  useFrame(() => { m2.uniforms.uN.value = T.night; m3.uniforms.uN.value = T.night })
  return <Falls edge={edge} d={d} topR={topR} footN={footN}>
    <mesh geometry={creek} material={m2} />
    <mesh geometry={top} material={m3} />
  </Falls>
}
// the reworked planet: the river itself runs across the mesa and on from the pool (riverProps Stream), so only the falls
// are drawn here, where the river drops off the cliff's downhill face (world/zoneLayout.js WATERFALL)
const CliffFalls = lazy(() => import('./world/CliffFalls.jsx'))
const RiceFarmLazy = lazy(() => import('./world/RiceFarm.jsx').then(m => ({ default: m.RiceFarm }))) // own chunk: keeps the startup chunk small
function RiverFalls() {
  const W = ZL.WATERFALL
  return <><Suspense fallback={null}><CliffFalls /></Suspense><WaterCap c={W.foot} r={W.poolR} level={height(W.foot)+.012}/></>
}
const Waterfall = OLD_WORLD ? OldWaterfall : RiverFalls

function Terraces() {
  const c = Zc.terraces, z = ZONES.terraces
  const items = useMemo(() => { const a = []; for (let i = 0; i < 1400; i++) { const n = around(c, Math.sqrt(rnd()) * z.r * 0.95, rnd() * 6.283); const f = (1.05 * Math.max(0, 1 - zoneAng(n, z) / z.r)) / 0.15; if (f - Math.floor(f) > 0.7) continue; a.push({ ...place(n, -0.005, rnd() * 6), s: 0.7 + rnd() * 0.5, c: C('#9ccc5a').lerp(CC('#c8dc6a'), rnd()) }) } return a }, [])
  const geo = useMemo(() => { const g = new THREE.ConeGeometry(0.03, 0.11, 5); g.translate(0, 0.055, 0); return g }, [])
  const mat = useMemo(() => windify(toon('#ffffff'), 5), [])
  return <>
    <Instanced items={items} geo={geo} mat={mat} />
    <FieldProps c={c} z={z} />
  </>
}
function FieldProps({c,z}) {
  return <>
    {OLD_WORLD && <Surface n={around(c,z.r*.15,1)} spin={0.5}>
      <mesh position={[0, 0.25, 0]} material={ZM.post}><cylinderGeometry args={[0.015, 0.015, 0.5, 5]} /></mesh>
      <mesh position={[0, 0.36, 0]} rotation={[0, 0, Math.PI / 2]} material={ZM.post}><cylinderGeometry args={[0.012, 0.012, 0.32, 5]} /></mesh>
      <mesh position={[0, 0.34, 0]} material={ZM.coach[1]}><boxGeometry args={[0.12, 0.12, 0.06]} /><Outlines thickness={0.004} color={INK} /></mesh>
      <mesh position={[0, 0.45, 0]} material={ZM.hullIn}><sphereGeometry args={[0.045, 10, 8]} /></mesh>
      <mesh position={[0, 0.49, 0]} material={MAT.roofs[2]}><coneGeometry args={[0.09, 0.05, 12]} /><Outlines thickness={0.004} color={INK} /></mesh>
    </Surface>}
    <Surface n={OLD_WORLD ? around(c, z.r * 1.18, 4.0) : around(c,z.r*1.32,1.65)} spin={1.2}>
      <mesh position={[0, 0.15, 0]} material={ZM.trunk}><boxGeometry args={[0.36, 0.3, 0.3]} /><Outlines thickness={0.008} color={INK} /></mesh>
      <mesh position={[0, 0.38, 0]} rotation={[0, Math.PI / 4, 0]} material={toon('#d8c07a')}><coneGeometry args={[0.32, 0.26, 4]} /><Outlines thickness={0.008} color={INK} /></mesh>
    </Surface>
  </>
}

const TRAIN_SPEED = 0.05, TRAIN_LIFT = 0.055
const lakeOverview = new URLSearchParams(location.search).get('z')==='wide'
const trainAt = new URLSearchParams(location.search).get('trainAt')
const _tn = new THREE.Vector3(), _ts = new THREE.Vector3(), _tu = new THREE.Vector3(), _tm = new THREE.Matrix4()
// the ring (world/railway.js): today's constant latitude under ?world=old; the coast ring round the Harbour bay and over
// the river trestle otherwise. Rails, sleepers and carriages sit on railHeight (the ground, or the trestle deck).
const ringPos = (lon, lift = TRAIN_LIFT) => railDir(lon).multiplyScalar(R + railHeight(lon) + lift)
const _rt = (lon) => { const t = railTangent(lon); return new THREE.Vector3(t.x, t.y, t.z) }

// Preserve the painted edges and UVs while allowing the camera to skip distant track.
function trackSections(g){
  if(!liveRail)return [g]
  const sections=chunkGround(g)
  g.dispose()
  return sections
}
const PlatformLife=liveRail||travelActive?lazy(()=>import('./art/train/PlatformLife.jsx')):null
const SurveyCars = railStudy || liveRail ? lazy(()=>import('./art/train/TrainSkin.jsx')) : null
function SurveyHalts(){
  const [details,setDetails]=useState(null)
  useFrame(({camera})=>{
    details?.userData.cullRail(camera)
    const lamps=details?.userData.lamps
    if(!lamps)return
    const glow=Math.min(1,T.night+.48*T.dusk)
    for(const lamp of lamps){lamp.visible=glow>.02;lamp.scale.setScalar(.338*glow)}
  })
  useEffect(()=>{
    if(!railEngineering)return
    let active=true
    import('./world/railEngineering.js').then(({buildDetails})=>{
      if(active)setDetails(buildDetails())
    })
    return ()=>{active=false}
  },[])
  useEffect(()=>()=>details?.dispose(),[details])
  const geometry=useMemo(()=>{
    const wood=[], pos=[], idx=[]
    function board(lon,x,y,w,h,d){
      const n=railPoint(lon,x), f=_rt(lon).projectOnPlane(n).normalize()
      const frame=new THREE.Matrix4().makeBasis(n.clone().cross(f),n,f)
      const g=new THREE.BoxGeometry(w,h,d)
      wood.push(g.applyMatrix4(frame.setPosition(n.multiplyScalar(R+y))))
    }
    if(railTerrain){
      for(const stop of stationPlatforms())for(const b of stop.boards){
        const cap=b.run?.018:0
        board(b.l,b.x,b.y-(b.depth+cap)/2,b.w,b.depth-cap,b.d)
      }
    }else for(const {lon,side,access,length} of halts){
      const at=railBehind(lon,-access), top=railHeight(lon)+.095
      for(let j=0;j<16;j++){
        const l=railBehind(lon,(j-7.5)*.08)
        board(l,side*padOffset,top-.093,.34,.186,.078)
      }
      // Short timber approaches, descending from the raised platform.
      const end=height(railPoint(at,side*(padOffset+.17+length)))+.014
      const count=Math.ceil(length/.085)
      for(let j=0;j<count;j++){
        const t=(j+.5)/count
        board(at,side*(padOffset+.17+length*t),top+(end-top)*t-.033,length/count-.002,.066,.27)
      }
    }
    const crossings=[1.35558,1.83759,...halts.filter(h=>h.side<0).map(h=>railBehind(h.lon,-h.access))]
    if(!railEngineering)for(const lon of crossings)for(let j=-2;j<=2;j++){
      const l=railBehind(lon,j*.066)
      for(const x of [-.215,0,.215]) board(l,x,railHeight(l)+.026,x===0?.105:.258,.041,.063)
    }
    // Ballast shoulders run down to the actual bank and stop at the bridge.
    const uv=[], ties=Math.floor(RAIL_LEN/.13)
    let prev=false
    for(let i=0;i<=1800;i++){
      const l=lonAtArc(i*RAIL_LEN/1800)
      if(onTrestle(l)){prev=false;continue}
      const base=pos.length/3
      const phase=2*Math.PI*i/1800
      for(const offset of [-.23,-.125,.125,.23]){
        let x=offset
        if(railEngineering){
          if(Math.abs(x)>.2)x+=.008*Math.sin(phase*127+x*17)+.006*Math.sin(phase*384+x*29)
          const turns=TRESTLE && i<1800 && l<TRESTLE.lon0 ? 1 : 0
          uv.push((offset+.23)/.46,(i/1800+turns)*ties/9)
        }
        const n=railPoint(l,x), h=Math.abs(x)>.2?vergeHeight(l,x,n)-.016:railHeight(l)+.018
        pos.push(...n.multiplyScalar(R+h).toArray())
      }
      if(prev)for(let k=base;k<base+3;k++)idx.push(k-4,k,k-3,k-3,k,k+1)
      prev=true
    }
    const bed=new THREE.BufferGeometry()
    bed.setAttribute('position',new THREE.Float32BufferAttribute(pos,3))
    if(railEngineering)bed.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2))
    bed.setIndex(idx); bed.computeVertexNormals()
    const deck=mergeGeometries(wood)
    wood.forEach(g=>g.dispose())
    return {deck,bed:trackSections(bed)}
  },[])
  return <>{details && <primitive object={details}/>}<mesh geometry={geometry.deck} material={ZM.plank}/>{geometry.bed.map((g,i)=><mesh key={i} geometry={g} material={details?.userData.bedMaterial ?? ZM.stone}/>)}</>
}
function Train() {
  const rails = useMemo(() => { const mk = (off) => { const pos = [], idx = []; const N = 900; for (let i = 0; i <= N; i++) { const lon = (i / N) * Math.PI * 2; for (const s of [-1, 1]) { const n = railPoint(lon, off + s * (-0.011)); pos.push(...n.multiplyScalar(R + railHeight(lon) + 0.05).toArray()) } if (i < N) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2) } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g }
    const pair=[mk(-halfGauge),mk(halfGauge)]
    if(!liveRail)return pair
    const steel=mergeGeometries(pair)
    pair.forEach(g=>g.dispose())
    return trackSections(steel)
  }, [])
  const sleepers = useMemo(() => { const a = [], L = OLD_WORLD ? 2 * Math.PI * R * Math.cos(TRAIN_LAT) : RAIL_LEN, N = Math.floor(L / 0.13); for (let i = 0; i < N; i++) {
    const lon = OLD_WORLD ? (i / N) * Math.PI * 2 : lonAtArc(i / N * L), n = railDir(lon), pos = OLD_WORLD ? place(n, 0.025, 0).pos : n.clone().multiplyScalar(R + railHeight(lon) + 0.025)
    const f = OLD_WORLD ? toward(n, new THREE.Vector3(Math.cos(lon), 0, -Math.sin(lon))) : _rt(lon); a.push({ pos, q: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(n, f), n, f)), s: 1 }) } return a }, [])
  const cars = useRef([]), puffs = useRef()
  const o = useMemo(() => new THREE.Object3D(), [])
  function pose(t,lon0){
    TRAIN.cars = cars.current
    const {size,width,length}=reviewScale
    cars.current.forEach((g, k) => { if (!g) return; const lon = railBehind(lon0, k * 0.44 * length)
      if(railTerrain)g.scale.set(width,size,length)
      if(useLongD)return axlePose(lon,k===0,g.position,g.quaternion)
      const p = ringPos(lon), p2 = ringPos(lon + 0.01); const n = _tn.copy(p).normalize(), f = p2.sub(p).normalize(); g.position.copy(p); g.quaternion.setFromRotationMatrix(_tm.makeBasis(_ts.crossVectors(n, f), n, f)); g.position.addScaledVector(n, railDraft ? .005*(size-1) : Math.abs(Math.sin(t * 12 + k)) * 0.004) })
    if(useLongD){
      const running=tourActive
      const distance=running ? railTour.travel(t) : 0
      const before=running ? railTour.travel(t-.065) : 0
      const after=running ? railTour.travel(t+.065) : 0
      const speed=(after-before)/.13,acceleration=(before+after-2*distance)/(.065**2)
      drive(cars.current,distance,speed,acceleration,T.night+.32*T.dusk)
      passenger.current?.doors(cars.current[2])
      steam(puffs.current,o,cars.current,t,speed,acceleration,Math.min(1,T.night+.32*T.dusk),exhaustHistory,T.rain||0)
      return
    }
    const eng = cars.current[0]; if (eng) { const up = _tu.copy(eng.position).normalize(); for (let k = 0; k < 8; k++) { const u = (t * 0.6 + k / 8) % 1; o.position.set(0, (railTerrain?.375*size-.005:.26) + u * 0.5, (railTerrain?.107*length:.12) - u * 0.5).applyQuaternion(eng.quaternion).add(eng.position); o.scale.setScalar((0.03 + u * 0.09) * Math.min(1, u * 6) * (1 - u) ** 0.5); o.updateMatrix(); puffs.current.setMatrixAt(k, o.matrix) } puffs.current.instanceMatrix.needsUpdate = true }
  }
  useFrame(() => {
    const t = passenger.current?.time ?? wind.time.value, lon0 = liveRail && trainAt!=null ? +trainAt : tourActive ? lonAtArc(railTour.position(t)) : railStudy && window.railSurvey ? window.railSurvey[0] : (trainAt != null ? +trainAt : TRAIN.fn ? TRAIN.fn(t) : t * TRAIN_SPEED)
    pose(t,lon0)
  })
  return <>
    {rails.map((g, i) => <mesh key={i} geometry={g} material={ZM.rail} />)}
    <Instanced items={sleepers} geo={useMemo(() => new THREE.BoxGeometry(2*halfGauge+.08, 0.02, 0.05), [])} mat={ZM.sleeper} />
    {liveRail ? [0,1,2,3,4].map(k=><group key={k} ref={el=>cars.current[k]=el}/>) : <>
    <group ref={el => cars.current[0] = el}>
      <group scale={[bodyScale,bodyScale,1]} position={[0,.07*(1-bodyScale),0]}>
      <mesh position={[0, 0.12, 0.04]} rotation={[Math.PI / 2, 0, 0]} material={ZM.eng}><cylinderGeometry args={[0.07, 0.07, 0.26, 16]} /><Outlines thickness={0.006} color={INK} /></mesh>
      <mesh position={[0, 0.17, 0.17]} rotation={[Math.PI / 2, 0, 0]} material={ZM.brass}><cylinderGeometry args={[0.04, 0.04, 0.01, 12]} /></mesh>
      <mesh position={[0, 0.22, 0.11]} material={ZM.black}><cylinderGeometry args={[0.025, 0.018, 0.08, 10]} /></mesh>
      <mesh position={[0, 0.2, 0.0]} material={ZM.brass}><sphereGeometry args={[0.025, 10, 8]} /></mesh>
      <mesh position={[0, 0.15, -0.14]} material={ZM.engRed}><boxGeometry args={[0.16, 0.18, 0.12]} /><Outlines thickness={0.006} color={INK} /></mesh>
      <mesh position={[0, 0.25, -0.14]} material={ZM.black}><boxGeometry args={[0.19, 0.02, 0.15]} /></mesh>
      {[-1, 1].map(s => <mesh key={s} position={[s * 0.081, 0.17, -0.14]} rotation={[0, s * Math.PI / 2, 0]} material={ZM.win}><planeGeometry args={[0.06, 0.05]} /></mesh>)}
      </group>
      <mesh position={[0, 0.045, 0.19]} rotation={[0.6, 0, 0]} material={ZM.engRed}><boxGeometry args={[0.14, 0.05, 0.05]} /></mesh>
      {[-0.12, 0, 0.12].flatMap(z => [-1, 1].map(s => <mesh key={z + '' + s} position={[s * 0.07, 0.04, z]} rotation={[0, 0, Math.PI / 2]} material={ZM.engRed}><cylinderGeometry args={[0.035, 0.035, 0.015, 12]} /></mesh>))}
    </group>
    {(railTerrain ? [1,2,3,4] : [1,2,3]).map(k => <group key={k} ref={el => cars.current[k] = el}>
      <mesh position={[0, 0.13, 0]} material={ZM.coach[(k - 1) % 3]}><boxGeometry args={[0.17, 0.15, 0.36]} /><Outlines thickness={0.006} color={INK} /></mesh>
      <mesh position={[0, 0.215, 0]} rotation={[0, 0, Math.PI / 2]} scale={[0.35, 1, 1]} material={ZM.coachRoof}><cylinderGeometry args={[0.1, 0.1, 0.38, 14, 1, false, 0, Math.PI]} /></mesh>
      {[-1, 1].flatMap(s => [-0.11, 0, 0.11].map(z => <mesh key={s + '' + z} position={[s * 0.0855, 0.15, z]} rotation={[0, s * Math.PI / 2, 0]} material={ZM.win}><planeGeometry args={[0.07, 0.055]} /></mesh>))}
      {[-0.12, 0.12].flatMap(z => [-1, 1].map(s => <mesh key={z + '' + s} position={[s * 0.07, 0.04, z]} rotation={[0, 0, Math.PI / 2]} material={ZM.black}><cylinderGeometry args={[0.03, 0.03, 0.015, 10]} /></mesh>))}
    </group>)}
    </>}
    <instancedMesh ref={puffs} args={[useMemo(() => useLongD ? new THREE.PlaneGeometry() : new THREE.IcosahedronGeometry(1, 1), []), useMemo(()=>useLongD ? vapourMaterial() : ZM.smoke,[]), useLongD ? effectCapacity : 8]} frustumCulled={!useLongD} />
  </>
}

// the plank trestle where the coast railway crosses the river (new layout): a plank deck under the sleepers, timber bents
// (three posts, a cap beam, an X brace) down to the valley floor every ~0.34, and a hand rail each side. Two merged
// meshes (planks, timber), each with an ink hull.
function Trestle() {
  const geos = useMemo(() => {
    const T = TRESTLE, planks = [], timber = [], stone = [], m = new THREE.Matrix4(), _x = new THREE.Vector3(), _z = new THREE.Vector3(), _p = new THREE.Vector3()
    // a box w x h x d placed in the track frame at lon: x across (off), y up (y above R), z along the track
    const put = (out, w, h, d, lon, off, y, rotZ = 0, len) => { const n = railPoint(lon, off), f = _rt(lon); _x.crossVectors(n, f).normalize(); _z.crossVectors(_x, n)
      const g = new THREE.BoxGeometry(w, h, len ?? d); m.makeBasis(_x, n, _z).setPosition(_p.copy(n).multiplyScalar(R + y)); if (rotZ) g.applyMatrix4(new THREE.Matrix4().makeRotationZ(rotZ)); g.applyMatrix4(m); out.push(g) }
    const span = (T.lon1 - T.lon0), L = railSpan(T.lon0, T.lon1) // along the ring (it climbs the bay ramp)
    // Follow the actual chord between supports on the curved, climbing bank.
    const link = (out, a, b, w, h) => {
      const mid = a.clone().lerp(b, .5), along = b.clone().sub(a).normalize()
      const side = mid.clone().cross(along).normalize()
      m.makeBasis(side, along.clone().cross(side), along).setPosition(mid)
      out.push(new THREE.BoxGeometry(w, h, a.distanceTo(b) + .006).applyMatrix4(m))
    }
    const anchor = (lon, off, rise) => railPoint(lon, off).multiplyScalar(R + deckHeight(lon) + rise)
    for (let i = 0, N = Math.ceil(L / (railTerrain ? .081 : .11)); i < N; i++) {
      const lon = T.lon0 + span * i / N
      link(planks, anchor(lon, 0, .004), anchor(lon + span / N, 0, .004), 2*bridgeEdge-.01, .022)
      if (railTerrain) {
        planks.at(-1).userData.tint = ['#bc8659','#b07c51','#b98255'][i % 3]
        put(planks, 2*bridgeEdge-.01, .002, .003, lon, 0, deckHeight(lon) + .015)
        planks.at(-1).userData.tint = '#70503b'
      }
    }
    const B = Math.max(2, Math.round(L / 0.34))
    for (let i = 0; i <= B; i++) { const lon = T.lon0 + span * i / B, dh = deckHeight(lon)
      if (i === 1 || i === B - 1) {
        // Stagger the joints and step the lowest course into the bank.
        put(stone, .62, .055, .23, lon, 0, dh - .083)
        for (const x of [-.15, .15]) put(stone, .295, .102, .20, lon, x, dh - .164)
        for (const x of [-.21, 0, .21]) put(stone, .205, .125, .24, lon, x, dh - .281)
      }
      const foot = (off) => Math.min(dh - 0.1, height(railPoint(lon, off))) - 0.08 // posts reach into the valley floor
      for (const off of [-0.22, 0, 0.22]) { const g = foot(off), h = dh - 0.03 - g; if (h > 0.03) put(timber, 0.045, h, 0.045, lon, off, g + h / 2) }
      put(timber, 2*bridgeEdge+.02, 0.04, 0.07, lon, 0, dh - 0.03) // cap beam under the deck
      const lo = Math.max(foot(-0.22), foot(0.22)) + 0.04, hb = dh - 0.07 - lo // X brace between the outer posts
      if (hb > 0.12) for (const sg of [-1, 1]) put(timber, Math.hypot(0.44, hb), 0.025, 0.025, lon, 0, lo + hb / 2, sg * Math.atan2(hb, 0.44))
      for (const off of [-bridgeEdge, bridgeEdge]) {
        if (railTerrain) {
          put(timber, .043, .20, .043, lon, off, dh + .064)
          timber.at(-1).userData.tint = '#925f36'
        } else put(timber, 0.03, 0.15, 0.03, lon, off, dh + 0.085)
      } } // hand-rail posts
    for (let i = 0; i < B; i++) { const a = T.lon0 + span * i / B, b = T.lon0 + span * (i + 1) / B // hand rails, post to post
        for (const sign of [-1, 1]) {
          const edge = sign * bridgeEdge
          if (railTerrain) {
            // Use the village bridge's beam courses on the changing grade.
            for (const [rise,w,h,tint] of [[-.042,.052,.079,'#835439'],[.072,.024,.018,'#ac7645'],[.135,.04,.033,'#cb9152']]) {
              link(timber, anchor(a,edge,rise), anchor(b,edge,rise), w,h)
              timber.at(-1).userData.tint = tint
            }
            link(timber,anchor(a,sign*(halfGauge+.017),-.047),anchor(b,sign*(halfGauge+.017),-.047),.061,.084)
          } else {
            link(planks, anchor(a, edge, .16), anchor(b, edge, .16), .036, .03)
            link(timber, anchor(a, edge, -.036), anchor(b, edge, -.036), .048, .064)
          }
          if (i >= 2 && i < B - 2) {
            for (const slope of [-1, 1]) {
              const x = sign * (.225 + slope * .014)
              link(planks, anchor(a, x, -.135 + slope * .089), anchor(b, x, -.135 - slope * .089), .024, .033)
            }
          }
        }
    }
    const mg = (list) => {
      if (railTerrain) for (const [i,part] of list.entries()) {
        const base = list === stone ? (i%2 ? '#948975' : '#b0a089') : list === planks ? '#b07a4f' : '#7a4e34'
        const c = new THREE.Color(part.userData.tint ?? base)
        const rgb = new Float32Array(part.attributes.position.count*3)
        for(let j=0;j<rgb.length;j+=3)c.toArray(rgb,j)
        part.setAttribute('color',new THREE.BufferAttribute(rgb,3))
      }
      const g = mergeGeometries(list); list.forEach(x => x.dispose()); g.computeBoundingSphere(); return g }
    return { planks: mg(planks), timber: mg(timber), stone: stone.length ? mg(stone) : null }
  }, [])
  return <>
    {geos.stone && <mesh geometry={geos.stone} material={ZM.bridge ?? ZM.stone}><Outlines thickness={.004} color={INK}/></mesh>}
    <mesh geometry={geos.planks} material={ZM.bridge ?? ZM.plank}><Outlines thickness={0.005} color={INK} /></mesh>
    <mesh geometry={geos.timber} material={ZM.bridge ?? ZM.post}><Outlines thickness={0.005} color={INK} /></mesh>
  </>
}

function Lighthouse({ n }) {
  return <Surface n={n}>
    <mesh position={[0, 0.5, 0]} material={ZM.white}><cylinderGeometry args={[0.11, 0.16, 1.0, 14]} /><Outlines thickness={0.01} color={INK} /></mesh>
    {[0.25, 0.65].map(y => <mesh key={y} position={[0, y, 0]} material={ZM.red}><cylinderGeometry args={[0.14 - y * 0.04, 0.15 - y * 0.04, 0.14, 14]} /></mesh>)}
    <mesh position={[0, 1.08, 0]} material={ZM.lantern}><cylinderGeometry args={[0.08, 0.08, 0.14, 10]} /></mesh>
    <mesh position={[0, 1.2, 0]} material={ZM.red}><coneGeometry args={[0.12, 0.14, 12]} /><Outlines thickness={0.008} color={INK} /></mesh>
  </Surface>
}
const Cargo = ({ n, k }) => <Surface n={n} spin={k}>{k % 2 ? <mesh position={[0, 0.06, 0]} material={ZM.barrel}><cylinderGeometry args={[0.055, 0.05, 0.12, 10]} /><Outlines thickness={0.005} color={INK} /></mesh> : <mesh position={[0, 0.06, 0]} material={ZM.crate}><boxGeometry args={[0.12, 0.12, 0.12]} /><Outlines thickness={0.005} color={INK} /></mesh>}</Surface>
function OldHarbour() {
  const z = ZONES.harbour, c = Zc.harbour
  const lh = around(c, z.r * 1.08, 0.9)
  return <>
    <WaterCap c={c} r={z.r * 1.1} level={HARB_W} deep="#2f86b0" shallow="#7fd0d8" />
    <Dock c={c} zr={z.r} b={HARB_PIER_B} level={HARB_W} len={1.7} />
    <Dock c={c} zr={z.r} b={HARB_PIER_B + 0.9} level={HARB_W} len={1.1} />
    {[0, 1, 2].map(k => { const n = around(c, z.r * (0.7 - k * 0.12), HARB_PIER_B + 0.3 + k * 0.4); return <Boat key={k} i={k} n={n} fwd={toward(n, c).negate()} level={HARB_W} /> })}
    <Lighthouse n={lh} />
    {[0, 1, 2, 3, 4].map(k => <Cargo key={k} k={k} n={around(c, z.r * 1.14, HARB_PIER_B - 0.25 + k * 0.12)} />)}
  </>
}
// the reworked bay (world/zoneLayout.js): piers from the east (by the fishers) and west shores out into the bay, boats
// moored off the long pier, cargo on its quay, the lighthouse on the west headland at the mouth, open to the sea
const GraniteCoast=lazy(()=>import('./world/GraniteCoast.jsx').then(m=>({default:m.GraniteCoast})))
const HarbourScene=lazy(()=>import('./world/HarbourScene.jsx'))
function BayHarbour() {
  const z = ZONES.harbour, c = Zc.harbour
  return <>
    <WaterCap c={c} r={z.r * 1.1} level={HARB_W} deep="#2f86b0" shallow="#7fd0d8" />
    <Suspense fallback={null}><HarbourScene/></Suspense>
  </>
}
const Harbour = OLD_WORLD ? OldHarbour : BayHarbour

// a standing keeper arch on dry ground (the old ruins' arch; the reworked museum door reuses it in phase 1)
function KeeperArch({ n, fwd }) {
  return <Frame n={n} fwd={fwd}>
    {[-1, 1].map(s => <mesh key={s} position={[s * 0.32, 0.4, 0]} material={ZM.mossy}><boxGeometry args={[0.14, 0.8, 0.14]} /><Outlines thickness={0.006} color={INK} /></mesh>)}
    <mesh position={[0, 0.84, 0]} rotation={[0, 0, 0.04]} material={ZM.mossy}><boxGeometry args={[0.86, 0.1, 0.16]} /><Outlines thickness={0.006} color={INK} /></mesh>
    <mesh position={[0.1, 0.9, 0]} scale={[2.5, 0.35, 1]} material={ZM.moss}><sphereGeometry args={[0.09, 10, 6]} /></mesh>
    <mesh position={[0.55, 0.06, 0.3]} rotation={[0, 0.5, Math.PI / 2]} material={ZM.mossy}><cylinderGeometry args={[0.08, 0.085, 0.55, 10]} /><Outlines thickness={0.006} color={INK} /></mesh>
    <mesh position={[0, 0.03, 0.0]} rotation={[0, 0.3, 0]} material={ZM.mossy}><boxGeometry args={[0.3, 0.06, 0.2]} /></mesh>
  </Frame>
}
function OldRuins() {
  const c = Zc.ruins
  const slabs = useMemo(() => { const a = []; for (let i = 0; i < 40; i++) { const n = around(c, Math.sqrt(rnd()) * 0.75 / R, rnd() * 6.283); a.push({ ...place(n, 0.005, rnd() * 6), s: 0.7 + rnd() * 0.6 }) } return a }, [])
  const ivy = useMemo(() => { const a = []; RUIN_COLS.forEach(col => { for (let k = 0; k < 6; k++) { const p = place(col.n, 0, 0); const local = new THREE.Vector3(Math.cos(k * 2.1) * 0.095, rnd() * col.h, Math.sin(k * 2.1) * 0.095); a.push({ pos: p.pos.clone().add(local.applyQuaternion(p.q)), q: p.q, s: 0.6 + rnd() * 0.7, c: C('#5f9a52').lerp(CC('#8fbf5a'), rnd()) }) } }); return a }, [])
  const arch = around(c, 0.15 / R, 2.4), archF = toward(arch, c)
  return <>
    <Instanced items={slabs} geo={useMemo(() => new THREE.BoxGeometry(0.16, 0.03, 0.12), [])} mat={ZM.mossy} />
    {RUIN_COLS.map((col, k) => <Surface key={k} n={col.n} spin={k}><group rotation={[col.tilt, 0, col.tilt * 0.5]}>
      <mesh position={[0, col.h / 2, 0]} material={ZM.mossy}><cylinderGeometry args={[0.085, 0.095, col.h, 10]} /><Outlines thickness={0.006} color={INK} /></mesh>
      <mesh position={[0, col.h + 0.012, 0]} scale={[1, 0.3, 1]} material={ZM.moss}><sphereGeometry args={[0.09, 10, 6]} /></mesh>
      {col.h > 0.5 && <mesh position={[0, col.h + 0.03, 0]} material={ZM.mossy}><boxGeometry args={[0.22, 0.05, 0.22]} /></mesh>}
    </group></Surface>)}
    <KeeperArch n={arch} fwd={archF} />
    <Instanced items={ivy.filter((_,i)=>[0,2,6].includes(Math.floor(i/6)) && i%6<2)} geo={useMemo(() => { const g = new THREE.IcosahedronGeometry(0.035, 0); g.scale(1, 1.3, 0.6); return g }, [])} mat={useMemo(() => toon('#ffffff'), [])} />
  </>
}

// Retain the old ivy RNG draws so later seeded scenery stays in place.
// The ring now carries its own surface growth in Lakeside.
function DrownedRuins(){
  useMemo(()=>{for(let i=0;i<RUIN_COLS.length*12;i++)rnd()},[])
  return null
}
const Ruins = OLD_WORLD ? OldRuins : DrownedRuins
const MuseumDoor = lazy(()=>import("./world/MuseumExterior.jsx"))

function Camphors() {
  const { trunks, crowns } = useMemo(() => {
    const trunks = [], crowns = [], cols = ['#4f8f4a', '#5fa055', '#6fb060', '#86c064'].map(C)
    CAMPHORS.forEach((t, i) => { const p = place(t.n, -0.03, t.spin); trunks.push({ ...p, s: t.s })
      for (let k = 0; k < 7; k++) { const a = k * 0.9 + i, rr = k === 6 ? 0 : 0.42 + rnd() * 0.12; const local = new THREE.Vector3(Math.cos(a) * rr, 1.3 + (k === 6 ? 0.42 : rnd() * 0.25), Math.sin(a) * rr).multiplyScalar(t.s); crowns.push({ pos: p.pos.clone().add(local.applyQuaternion(p.q)), q: p.q, s: t.s * (0.85 + rnd() * 0.35) * (k === 6 ? 1.1 : 1), c: cols[(i + k) % 4].clone().multiplyScalar(0.92 + rnd() * 0.16) }) } })
    return { trunks, crowns }
  }, [])
  const ferns = useMemo(() => { const a = []; for (let i = 0; i < 260; i++) { const n = around(Zc.forest, Math.sqrt(rnd()) * ZONES.forest.r, rnd() * 6.283); if (zoneWet(n)) continue; a.push({ ...place(n, -0.01, rnd() * 6), s: 1.6 + rnd() * 1.4, c: C('#3f7f45').lerp(CC('#6aa85a'), rnd()) }) } return a }, [])
  const geos = useMemo(() => { const tr = new THREE.CylinderGeometry(0.075, 0.13, 1.45, 8); tr.translate(0, 0.72, 0); const cr = new THREE.IcosahedronGeometry(0.42, 1); cr.scale(1.15, 0.8, 1.15); const fe = new THREE.SphereGeometry(0.07, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2); fe.scale(1.4, 0.7, 1.4); return { tr, cr, fe } }, [])
  const mats = useMemo(() => ({ cr: windify(toon('#ffffff'), 0.04, -0.3), fe: windify(toon('#ffffff'), 3) }), [])
  // house-style camphors at the same spots (the old crown layout above still runs: it keeps the shared rnd stream)
  const camphors = useMemo(() => visibleCamphors.map(t => ({ ...place(t.n, -0.03, t.spin), s: t.s })), [])
  return <>{TREES_OLD ? <><Instanced items={trunks} geo={geos.tr} mat={ZM.trunk} /><Instanced items={crowns} geo={geos.cr} mat={mats.cr} isOcc /></> : woodland ? null : <TreeSet id="treeCamphor" items={camphors} minCluster={1} />}{VEG_OLD && <Instanced items={ferns} geo={geos.fe} mat={mats.fe} />}</>
}

// same shapes, one draw: flat-coloured parts that share a material and have no ink hull
function fuse(src, parts) {
  const geos = parts.map(([x, y, z, rx, ry, rz]) => { const g = src.clone(); g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0)).setPosition(x, y, z)); return g })
  const m = mergeGeometries(geos); geos.forEach(g => g.dispose()); return m
}
const ForestSettlement = lazy(()=>import('./KeeperAssets.jsx').then(m=>({default:m.ForestSettlement})))
const SacredCamphor = lazy(()=>import('./KeeperAssets.jsx').then(m=>({default:m.SacredCamphor})))
function GiantTree() {
  const c = Zc.giant
  const trunk = useMemo(() => new THREE.LatheGeometry([[0.0, 0], [0.78, 0], [0.55, 0.25], [0.4, 0.8], [0.37, 1.6], [0.42, 2.3], [0.32, 2.85], [0.0, 3.0]].map(([x, y]) => new THREE.Vector2(x, y)), 18), [])
  const paper = useMemo(() => fuse(new THREE.PlaneGeometry(0.05, 0.16), [0, 1, 2, 3, 4, 5, 6].map(k => [Math.cos(k * 0.9) * 0.46, 1.0, Math.sin(k * 0.9) * 0.46, 0, -k * 0.9 + Math.PI / 2, 0.15])), [])
  const torii = useMemo(() => { const post = new THREE.CylinderGeometry(0.035, 0.04, 0.7, 8), beam = new THREE.BoxGeometry(0.68, 0.04, 0.05); const g = mergeGeometries([fuse(post, [[-0.3, 0.35, 1.25], [0.3, 0.35, 1.25]]), fuse(beam, [[0, 0.6, 1.25]])]); post.dispose(); beam.dispose(); return g }, [])
  const crowns = useMemo(() => { const a = [], cols = ['#4f9a4f', '#62ad58', '#7cc062', '#4a8a50'].map(C), p = place(c, 0, 0); for (let k = 0; k < 18; k++) { const ang = k * 2.4, rr = k < 12 ? 1.1 + rnd() * 0.6 : 0.4 + rnd() * 0.4, y = k < 12 ? 2.7 + rnd() * 0.5 : 3.4 + rnd() * 0.5; const local = new THREE.Vector3(Math.cos(ang) * rr, y, Math.sin(ang) * rr); a.push({ pos: p.pos.clone().add(local.applyQuaternion(p.q)), q: p.q, s: 2.0 + rnd() * 0.9, c: cols[k % 4] }) } return a }, [])
  const crGeo = useMemo(() => { const g = new THREE.IcosahedronGeometry(0.42, 2); g.scale(1.2, 0.8, 1.2); return g }, []), crMat = useMemo(() => windify(toon('#ffffff'), 0.02, -0.3), [])
  const giant = useMemo(() => [{ ...place(c, -0.05, 0), s: 1 }], []) // the house-style giant tree, where the old one stood
  return <>
    <Surface n={c} lift={-0.05}>
      {TREES_OLD && <mesh geometry={trunk} material={ZM.trunk}><Outlines thickness={0.02} color={INK} /></mesh>}
      {TREES_OLD && [0, 1, 2, 3, 4, 5].map(k => <mesh key={k} position={[Math.cos(k * 1.05) * 0.55, 0.08, Math.sin(k * 1.05) * 0.55]} rotation={[Math.sin(k * 1.05) * 1.1, 0, -Math.cos(k * 1.05) * 1.1]} material={ZM.trunk}><capsuleGeometry args={[0.1, 0.5, 4, 8]} /></mesh>)}
      {TREES_OLD && [0, 1, 2, 3, 4].map(k => <mesh key={'b' + k} position={[Math.cos(k * 1.26) * 0.55, 2.55, Math.sin(k * 1.26) * 0.55]} rotation={[Math.sin(k * 1.26) * 0.9, 0, -Math.cos(k * 1.26) * 0.9]} material={ZM.trunk}><cylinderGeometry args={[0.07, 0.13, 1.3, 7]} /></mesh>)}
      {!woodland && <>
      <mesh position={[0, 1.15, 0]} rotation={[Math.PI / 2, 0, 0]} material={ZM.rope}><torusGeometry args={[0.43, 0.055, 8, 32]} /><Outlines thickness={0.008} color={INK} /></mesh>
      <mesh geometry={paper} material={ZM.paper} />
      <mesh geometry={torii} material={ZM.red} />
      <mesh position={[0, 0.72, 1.25]} material={ZM.red}><boxGeometry args={[0.85, 0.06, 0.07]} /><Outlines thickness={0.006} color={INK} /></mesh>
      </>}
    </Surface>
    {woodland && <Cull area="forest" n={Zc.forest} d={17}><Suspense fallback={null}><ForestSettlement/></Suspense></Cull>}
    {woodland && <Cull area="forest" n={c} d={15}><Surface n={c}><Suspense fallback={null}>
      <SacredCamphor/>
    </Suspense></Surface></Cull>}
    {TREES_OLD ? <Instanced items={crowns} geo={crGeo} mat={crMat} isOcc /> : <TreeSet id="treeGiant" items={giant} minCluster={1} />}
  </>
}

function MeadowFlowers() {
  const { heads, stems } = useMemo(() => {
    const heads = [], stems = [], fc = ['#fff4f0', '#ffd36e', '#f59ab0', '#c9b3ff', '#ff9a7a', '#a8d8ff'].map(C)
    for (let i = 0; i < 1500; i++) { const n = around(Zc.meadow, Math.sqrt(rnd()) * ZONES.meadow.r, rnd() * 6.283); if (distToCurve(n, pathDir, 120) < 0.04 * K || MILL_FIELD.some(m => m.angleTo(n) < 0.3 / R)) continue; const s = 0.8 + rnd() * 0.7, col = fc[Math.floor((Math.sin(n.x * 30) * 0.5 + 0.5) * 5.99)]; stems.push({ ...place(n, 0, rnd() * 6), s }); heads.push({ ...place(n, 0.075 * s), s, c: col }) }
    return { heads, stems }
  }, [])
  const geos = useMemo(() => { const st = new THREE.CylinderGeometry(0.004, 0.005, 0.075, 3); st.translate(0, 0.0375, 0); const hd = new THREE.IcosahedronGeometry(0.024, 0); hd.scale(1, 0.6, 1); return { st, hd } }, [])
  const mats = useMemo(() => ({ st: windify(toon('#6aa65a'), 9), hd: toon('#ffffff') }), [])
  return VEG_OLD ? <><Instanced items={stems} geo={geos.st} mat={mats.st} /><Instanced items={heads} geo={geos.hd} mat={mats.hd} /></> : null // vegetation layer's meadow preset draws them now
}

export function Zones() {
  return <>
    {!OLD_WORLD && <Sea />}
    <Cull area="lakeside" n={Zc.lake} d={16}><Lake /></Cull>
    <Cull area="mountain" n={Zc.cliff} d={16}><Waterfall /></Cull>
    <Cull area="agriculture" n={Zc.terraces} d={16}>{OLD_WORLD ? <Terraces /> : <Suspense fallback={null}><RiceFarmLazy /></Suspense>}</Cull>
    <Train />
    {PlatformLife && <Suspense fallback={null}><PlatformLife/></Suspense>}
    {railDraft && <SurveyHalts />}
    {SurveyCars && <Suspense fallback={null}><SurveyCars heritage={railTerrain} wheelAspect={reviewScale.size/reviewScale.length} upperScale={bodyScale} /></Suspense>}
    {TRESTLE && <Cull n={railDir(TRESTLE.lonC)} d={16}><Trestle /></Cull>}
    {!OLD_WORLD && <Suspense fallback={null}><GraniteCoast/></Suspense>}
    <Cull area="harbour" n={Zc.harbour} d={16}><Harbour /></Cull>
    <Cull area="lakeside" n={Zc.ruins} d={OLD_WORLD ? 14 : 18}><Ruins /></Cull>{/* (new: the drowned ruins read from across the lake) */}
    {MUSEUM_DOOR && <Cull area="lakeside" n={MUSEUM_DOOR} d={16}><Suspense fallback={null}><MuseumDoor /></Suspense></Cull>}
    <Cull area="forest" n={Zc.forest} d={18}><Camphors /></Cull>
    <GiantTree />
    <Cull area="meadow" n={Zc.meadow} d={16}><MeadowFlowers /></Cull>
  </>
}
