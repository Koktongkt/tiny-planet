import {passenger} from '../world/railway.js'
import {stationLevel} from '../world/stationFloor.js'
import {forestPose} from './forestPip.js'
import {shelter} from '../world/wildlifeWeather.js'
import {deckLevel} from '../world/harbourPlan.js'
import {overSea,pierLevel} from '../world/walkDeck.js'
import {actors,bodyRadius,insideBlocker,depth} from '../world/blockers.js'
import {fishWatch,restingAtLake} from '../world/lakeBank.js'
import {dockSeat,dockCompanion} from '../world/lakeRide.js'
import {dockRest} from '../world/lakeEvents.js'
import {peak} from '../world/peakLayout.js'
// Pip, her dog. Lives in the cottage yard or follows her on adventures: loose-distance follow with walk / trot / run gaits, steering
// on the sphere around trees, rocks and houses (the world's own collider list), sniffing stops, chasing butterflies
// and little birds, barking at sheep, rolling in the grass, splashing in the lake, digging (sometimes something
// turns up to gather), fetch (E), tail wag by mood, and independent kennel, garden and gate activities.
// Round 10: he no longer sits staring at her. Sitting or lying, his body settles at a lazy angle and his attention
// wanders (glances at her, watching something off to the side, a slow look round, sniffing the air, yawns, dozing off);
// new idle side-quests (pottering about, the odd burst of zoomies, a polite "woof?" when she's been still a long while,
// a stretch when he gets up), the rare chase after Kinako, the market calico, and his recorded woofs, barks and panting
// (audio/pip.js, through window.__tpAudio.pip).
import * as THREE from 'three'
import { startAct } from '../act.js'
import React, { useEffect, useMemo, useRef, Suspense, lazy } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Quadruped, newPet, POSE0 } from './Quadruped.jsx'
import { rideSeat, sitInCrate, placeAtSeat, hopOffSpot, hopArc, hopPose, hopFrom, HOP_S, RIDE_SCALE, SEAT_LIFT } from './petRide.js'
import { HOME } from '../home/state.js'
import { DOG_BOWL } from '../home/yard.js'
import { DOG_YARD, YARD_STATES, IN_DOGHOUSE, yardActivity, yardIntent } from './dogYard.js'
import { inYard, routeDogYard, resolveFence } from '../home/fenceWorld.js'
import { DOG_RADIUS } from '../home/fence.js'
import { onHouse } from '../world/village.js'
import { animalOutline } from '../animals/ink.js'
import { mkOutline } from '../props/kit.js'
import { GEO, cel, OUT } from '../home/kit.jsx'
import { R, height, ZONES, LAKE_W, HARB_W, around, zoneAng, pathDir, distToCurve, streamNear, onBridgeDeck, bridgeLift, BRIDGES, JUMPS, BL, streamHalf, streamDir, streamAcross, streamSides, waterAt } from '../world.js'
import { TALK, NPCS } from '../talk/state.js'
import { summit as KEEPER_SUMMIT } from '../world/keeperLayout.js'
import { OLD_WORLD } from '../world/flag.js'
import { T, q } from '../common.jsx'
import { G, add, toast } from '../game/store.js'
import { ITEMS } from '../game/items.js'
import { notePickup } from '../game/prompt/hints.js'
import { atPlanet } from '../game/prompt/anchors.js'
import { STILL } from '../game/prompt/still.js'
import { newRest, petOffer, petLeft } from './petPrompt.js'
import { CALICO, calicoAbout } from './calicoState.js'
import { leaveGround, pawContact, drivePip, scent, dig, rub, shake, greet, fuss } from './pipMotion.js'
import { idleAttention } from './gaze.js'
const DREST = newRest() // Pip's bubble: offered after 3 s standing still beside him, then rests 10 min
import { Bubble, Puffs, Hearts, burst } from './fx.jsx'

import { visit, stepVisit, finishVisit } from './houseVisit.js'
import { DOG_CFG } from './dogConfig.js'
export { DOG_CFG }
const _t = new THREE.Vector3(), _a = new THREE.Vector3(), _s = new THREE.Vector3(), _m = new THREE.Matrix4(), _x = new THREE.Vector3(), _y = new THREE.Vector3()
const tan = (n, v, out) => out.copy(v).addScaledVector(n, -n.dot(v)).normalize()
// nearby colliders: the planet has hundreds (every tree), so the dog keeps a short list around itself, refreshed at
// ~5 Hz or when it has moved, instead of scanning them all twice per frame
function onDeck(c,n){
  return (c.what==='harbour' && deckLevel(n)!==null) || (c.what==='lake' && pierLevel(n)!==null)
}
const NEAR = [], _nc = new THREE.Vector3(); let nearT = 0
function nearColliders(n, dt) { nearT -= dt; if (nearT > 0 && n.dot(_nc) > Math.cos(0.08)) return NEAR
  nearT = 0.2; _nc.copy(n); NEAR.length = 0; for (const c of HOME.colliders) if ((c.r !== undefined || c.kind==="lookout") && angTo(n, c.n) < (c.r ?? 0) + 0.25) NEAR.push(c); return NEAR }
const FETCHING = new Set(['fetchRun', 'fetchBack'])
const CAT_STATES = new Set(['catSpot', 'catChase', 'catBay'])
// his voice (audio/pip.js via ambient.js): 'woof' is soft and low, 'bark' bright and happy. No-op until audio has started.
const voice = (kind, o) => { const A = typeof window !== 'undefined' && window.__tpAudio; if (A && A.pip) A.pip(kind, o) }
// his two favourite villagers: now and then, when she's near one of them, he trots over to say hello (and they turn to
// him: App.jsx holds them while DOG.state is 'visitGreet' for their key)
const FRIENDS = {
  masaru:{name:'Masaru',lines:['Pip noses the apron pocket. Masaru shows him the pencil.','Masaru crouches down for Pip. His tail goes into a blur.']},
  grandma: { name: 'Grandma Fuku', lines: ['Grandma Fuku bends down to scratch behind Pip\'s ears.', 'Pip trots over to Grandma Fuku, tail a blur. She tells him he\'s a good boy.', 'Grandma Fuku lets Pip sniff her knitting bag. Gently.'] },
  grandpa: { name: 'Grandpa Ishi', lines: ['Grandpa Ishi gives Pip a gruff pat. "Hmph. Good dog."', 'Pip pays Grandpa Ishi a visit. Ishi pretends not to be pleased.', 'Grandpa Ishi tells Pip a story. Pip listens to all of it.'] },
}
const FORCE_VISIT = q.has('dogvisit') // debug: ?dogvisit visits whenever one of them is near
const FORCE_CAT = q.has('dogcat') // debug: ?dogcat always chases Kinako the moment she is about and he is near her
const angTo = (a, b) => Math.acos(Math.min(1, Math.max(-1, a.dot(b) / (a.length() * b.length()))))
const surf = (n, out) => out.copy(n).multiplyScalar(R + (stationLevel(n) ?? deckLevel(n) ?? pierLevel(n) ?? Math.max(height(n), LAKE_W - 0.07)))
function rejoin(d,p) {
  const side = p.n.clone().cross(p.fwd).normalize()
  for (const [back,across] of [[.31,0],[.05,.32],[.05,-.32],[-.29,0],[0,0]]) {
    d.n.copy(p.n).addScaledVector(p.fwd,-back/R).addScaledVector(side,across/R).normalize()
    if (!dogBlocked(d.n) && !insideBlocker(d.n,{who:'pet',grow:.055}) && inYard(d.n)===inYard(p.n)) break
  }
  d.f.copy(p.fwd)
  d.speed=0
  d.route=null
}
const atPip = (out) => atPlanet(surf(DOG.n, out), 0.36)(out)
const DIG = ['acorn', 'stone', 'coin', 'shell', 'pinecone', 'clay', 'shard']
export const DOG = { n: new THREE.Vector3(0, 1, 0), f: new THREE.Vector3(1, 0, 0), speed: 0, state: 'follow', t: 0, dur: 0, mood: 0.6, side: 1, idleT: 0, barkCD: 4, splashCD: 0, name: 'Pip',
  petCD: 0, ex: 0, wetT: 0, decT: 2, playWin: 0, playRoll: 20, lastFetchH: -99, throws: 0, cd: {}, route: null, routeT: 0, stick: { mode: 'none', n: new THREE.Vector3(), a: new THREE.Vector3(), b: new THREE.Vector3(), t: 0 }, critter: { on: false, kind: 'fly', n: new THREE.Vector3(), d: new THREE.Vector3(), t: 0, up: 0 }, dug: [], onBike: 0, hop: 0, obj: null,
  gz: null, breath: 0, catCD: 20, nudgeCD: 45, stillT: 0, visitCD: 40, visited: {}, visitKey: null }
DOG.houseVisit = visit
if (typeof window !== 'undefined') window.__dog = DOG
const visitPreview = q.get('dogyard') === 'visit' ? () => .1 : undefined
const DEMO = q.has('petsdemo') // ?petsdemo: both pets side by side outdoors (Mochi's rig sits beside Pip), close camera
const FORCE = q.get('dog') || (DEMO ? 'sit' : null)
// debug: ?petsdemo puts a sitting Mochi rig beside Pip for the side-by-side shot (Mochi really lives indoors)
const PetsDemo = q.has('petsdemo') ? lazy(() => import('./Cat.jsx').then(m => ({ default: function CatDemo() { const st = useMemo(() => { const s = newPet(); s.goal.sit = 1; s.goal.tailUp = 0.6; return s }, []); return <group position={[0.17, 0, 0.05]} rotation={[0, -0.5, 0]} scale={m.CAT_SCALE}><Quadruped cfg={m.CAT_CFG} st={st} /></group> } }))) : null

const DOGCAM = q.get('dogcam') || (DEMO ? '0.75' : null) // debug: close camera on the dog (?dogcam=angle)
if (DOGCAM) HOME.camOverride = (camera, g) => { const D = DOG, a = window.__camA ?? (+DOGCAM || 0.6), dd = window.__camD ?? (DEMO ? 0.85 : 0.62), side = _s.crossVectors(D.n, D.f); const p = surf(D.n, new THREE.Vector3()); const c = p.clone().addScaledVector(D.f, Math.cos(a) * dd).addScaledVector(side, Math.sin(a) * dd).addScaledVector(D.n, 0.38 * dd / 0.75 + (window.__camH ?? 0.1) - 0.1)
  camera.position.copy(c.applyMatrix4(g.matrixWorld)); camera.up.copy(D.n).transformDirection(g.matrixWorld); camera.lookAt(p.addScaledVector(D.n, window.__camH ?? 0.1).applyMatrix4(g.matrixWorld)); return true }
// ---- round6 helpers ----
// river crossing gates (bridges + jump spots) for anything that has to path across (Pip)
const GATES = [...BRIDGES.map(b => ({ kind: 'bridge', t: b.t, c: b.c, b })), ...JUMPS.map(j => ({ kind: 'jump', t: j.t, c: j.c, j }))]
// a point on the given side of the river at gate g, `off` units out from that side's bank
function gateSide(g, side, off = 0.18, out = new THREE.Vector3()) {
  const t = g.t, h = streamHalf(t)
  if (g.kind === 'bridge') { const b = g.b; const L = b.L || BL; out.copy(b.c).addScaledVector(b.tan, (L / 2 + off * 0.5) / R).normalize(); if (streamNear(out).side !== side) out.copy(b.c).addScaledVector(b.tan, -(L / 2 + off * 0.5) / R).normalize(); return out }
  return streamAcross(streamDir(t), side, h + off, out)
}
if (typeof window !== 'undefined' && window.__river) Object.assign(window.__river, { GATES, gateSide })

// sticks lie about on the meadow and along the trail; fetch is only offered there, when he's playful, and not again
// for a few in-game hours after the last game (debug: ?fetch=1 always offers it)
const FETCH_DBG = q.get('fetch') === '1'
export const FETCH_COOLDOWN_H = 3
function stickArea(n) { return zoneAng(n, ZONES.meadow) < ZONES.meadow.r * 1.15 || distToCurve(n, pathDir, 120) * R < 0.9 }
function fetchOffered(P) { const D = DOG; if (FETCH_DBG) return true
  if (D.throws > 0 && D.throws < 3 && D.state === 'sitWait') return true // a short game: up to three throws in a row
  const playful = D.mood > 0.72 || D.playWin > 0
  return playful && T.h - D.lastFetchH >= FETCH_COOLDOWN_H && stickArea(P.n) && !onBridgeDeck(P.n) }
// water he can't go into (he still wades the edges): river away from the decks, deep lake / harbour
const _sn = { d: 9, half: 0, t: 0, side: 1 }
function dogBlocked(n, edge = 0.1) { if(deckLevel(n)!==null || pierLevel(n)!==null)return false; if(overSea(n))return true; const s = streamNear(n, _sn); if (s.d < s.half - edge && !onBridgeDeck(n, 0.02)) return true
  if (zoneAng(n, ZONES.lake) < ZONES.lake.r * 1.2 && height(n) < LAKE_W - 0.09) return true
  if (zoneAng(n, ZONES.harbour) < ZONES.harbour.r * 1.2 && height(n) < HARB_W - 0.09) return true; return false }
const _sn2 = { d: 9, half: 0, t: 0, side: 1 }, _sn3 = { d: 9, half: 0, t: 0, side: 1 }
// same river side? (the open river doesn't split the planet: world.js streamSides compares sides only across water)
const sameSide = (a, b) => streamSides(a, b).same
const pickW = (w) => { let s = 0; for (const k in w) s += w[k]; if (s <= 0) return null; let r = Math.random() * s; for (const k in w) { r -= w[k]; if (r <= 0) return k } return null }
const beforeTurn = new THREE.Vector3()
const _ga = new THREE.Vector3(), _gb = new THREE.Vector3(), _prev = new THREE.Vector3(), _f0 = new THREE.Vector3()
// Keeper's Peak: he stands on the same rock floor as her and is stopped by the same faces (world/keeperFloor.js,
// the module she fetches near the peak; whichever of them gets there first loads it, and its baked grid is shared)
let KF = null, kfLoading = false
const nearPeak = (n) => !OLD_WORLD && KEEPER_SUMMIT.dot(n) > .76
function peakFloor(n) {
  if (!KF && !kfLoading && !OLD_WORLD && KEEPER_SUMMIT.dot(n) > .6) { kfLoading = true; import('../world/keeperFloor.js').then(m => { m.keeperGrid(); KF = m }) }
  return KF
}
const peakLift = (n) => (KF && nearPeak(n) ? KF.keeperLift(n) : 0)
// Pip's food bowl: the one in front of his dog house (home/yard.js DOG_BOWL; the bowl itself is baked into the yard,
// home/Exterior.jsx). She fills it (E); he trots over (through the gate if he is outside the fence) and eats from its open front side.
const BOWLD = { n: null, eat: null, full: 0 }
// the yard fence (home/yard.js): is a point inside it, and the gate's two sides (just outside, just inside)
function bowlN() { if (BOWLD.n || !HOME.homeN) return BOWLD.n
  BOWLD.n = onHouse(0, DOG_BOWL.x, DOG_BOWL.z); BOWLD.eat = onHouse(0, DOG_BOWL.x - 0.04, DOG_BOWL.z + 0.17) // he eats from the open front side
  BOWLD.away = tan(BOWLD.n, BOWLD.eat.clone().sub(BOWLD.n), new THREE.Vector3()); return BOWLD.n }
if (typeof window !== 'undefined') window.__dogBowl = BOWLD
export function Dog() {
  useEffect(()=>()=>{actors.remove(DOG)},[])
  const forestNose=useRef(null)
  const st = useMemo(() => newPet(), []), root = useRef(), rig = useRef(), stickW = useRef(), stickM = useRef(), crit = useRef(), bub = useRef(), puff = useRef(), drops = useRef(), hearts = useRef(), dugRefs = useRef([]), bowlR = useRef()
  const D = DOG
  const yard = useMemo(() => ({
    ...Object.fromEntries(['side', 'scarecrow', 'porch', 'bed', 'gate', 'gateOut'].map(k => [k, onHouse(0, ...DOG_YARD[k])])),
    garden: DOG_YARD.garden.map(p => onHouse(0, ...p)),
  }), [])
  const go = (s, dur, x = {}) => { D.state = s; D.t = 0; D.dur = dur; D.woofC = -1; if (s === 'yardGate') { D.gateWait = 0; D.lastYard = s } Object.assign(D, x) }
  const chooseYard = (away, spawn = false) => {
    const preview = spawn && q.get('dogyard')
    const next = ({ visit: 'yardSide', side: 'yardSide', garden: 'yardPlay', sleep: 'yardToBed' })[preview] || yardActivity(D.lastYard, away)
    D.lastYard = next; D.afterYard = null; D.route = null; D.critter.on = false; D.stick.mode = 'none'; D.throws = 0
    D.yardSpot = Math.random() < 0.5 ? yard.scarecrow : yard.garden[Math.floor(Math.random() * yard.garden.length)]
    if (spawn) {
      D.speed = 0
      D.n.copy(next === 'yardToBed' ? yard.bed : next === 'yardPlay' ? D.yardSpot : yard.side)
      tan(D.n, (next === 'yardToBed' ? yard.porch : HOME.outN).clone().sub(D.n), D.f)
    }
    go(spawn && next === 'yardToBed' ? 'yardSleep' : next, 10 + Math.random() * 12)
  }
  const wakeFor = (state, dur) => { D.afterYard = { state, dur }; go('yardExit', 999) }
  useMemo(() => {
    HOME.onExit = () => {
      const together=visit.active
      finishVisit(visit)
      if(together && HOME.P){rejoin(D,HOME.P); go("follow",0); return}
      if (D.forced) return
      // The iris is closed here. Vary his location without a visible teleport;
      // do not teleport him across a gate if he was left outside the yard.
      if (inYard(D.n)) chooseYard(false, true)
      else go('follow', 0)
      D.mood = Math.min(1, D.mood + 0.3)
    }
    HOME.near.push((consider, pp) => {
      if (HOME.inside || HOME.busy) return
      const P = HOME.P; if (!P) return
      const d = angTo(D.n, P.n) * R
      const bn = bowlN(); if (bn && D.state !== 'eat') consider({ kind: 'ext', id: 'dogbowl', at: (out) => atPlanet(surf(bn, out), 0.15)(out), icon: 'fish', verb: BOWLD.full ? 'Pip\'s bowl is' : 'Feed', name: BOWLD.full ? 'full' : D.name, act: feedDog }, pp.distanceTo(surf(bn, _a)), 0.36)
      if (FETCHING.has(D.state) || IN_DOGHOUSE.has(D.state) || D.stick.mode === 'fly') return
      // round6: the default near Pip is a small 'Pet' chip; the stick is only offered sometimes, as a second small chip
      const fetchOK = (FETCH_DBG || !inYard(D.n)) && fetchOffered(P)
      if (d >= 0.42) petLeft(DREST, performance.now())
      if (d < 0.42) { const throwO = { verb: D.throws ? 'Throw again' : 'Throw stick', icon: 'wood', key: 'F', act: throwStick }
        const quiet = petOffer(DREST, { asking: D.state === 'greet' || D.state === 'sitWait', stillMs: STILL.ms, now: performance.now() }) === 'quiet', qs = quiet ? '~q' : ''
        if (D.petCD <= 0) consider({ kind: 'ext', id: 'dog' + (fetchOK ? '+f' : '') + qs, quiet, at: atPip, icon: 'hand', verb: 'Pet', name: D.name, chip: true, alt: fetchOK ? throwO : null, act: petDog }, d, 0.42)
        else if (fetchOK) consider({ kind: 'ext', id: 'dog-f' + qs, quiet, at: atPip, icon: 'wood', verb: throwO.verb, name: '', chip: true, act: throwStick }, d, 0.42) }
      for (const it of D.dug) if (!it.taken) consider({ kind: 'ext', id: 'dug' + it.id, at: (out) => atPlanet(surf(it.n, out), 0.1)(out), icon: it.item, verb: 'Pick up', name: ITEMS[it.item].name, act: () => { it.taken = true; add(it.item); notePickup(G.s.hints, it.item, G.s.day) } }, pp.distanceTo(surf(it.n, _a)), 0.45)
    })
  }, [])
  function petDog() { const P = HOME.P; petLeft(DREST, performance.now()); startAct('pet', { dur: 1.3, item: 'dog' }); D.route = null; D.petCD = 6; D.mood = Math.min(1, D.mood + 0.25); go('petted', 2.6); burst(hearts.current, 3); setTimeout(() => burst(hearts.current, 2), 900) /* two strokes, two little waves */; toast(`${D.name} leans into your hand, tail going ♥`, 'hand'); window.__lastAct = { kind: 'dog', t: performance.now() } }
  function feedDog() { if (BOWLD.full) { toast(`${D.name}'s bowl is already full.`, 'fish', 1800); return } startAct('feed', { dur: 1.3 }); setTimeout(() => { BOWLD.full = 1; puff.current?.emit(0, 0, 0) }, 650); D.route = null; D.stick.mode = 'none'; D.throws = 0; if (IN_DOGHOUSE.has(D.state)) wakeFor('eat', 25); else go('eat', 25); voice('bark', { delay: 0.7 }); toast(`You fill ${D.name}'s bowl — he comes running, tail a blur!`, 'fish', 2600) }
  function throwStick() { startAct('cast', { dur: 0.7, sound: 'cast' })
    const P = HOME.P, s = D.stick
    s.a.copy(P.n); let dist = 1.6 + Math.random() * 0.6
    for (let i = 0; i < 8; i++) { s.b.copy(P.n).addScaledVector(P.fwd, dist / R).normalize(); if (!HOME.colliders.some(c => angTo(s.b, c.n) < c.r + 0.01) && !dogBlocked(s.b, 0.15) && sameSide(s.b, P.n)) break; dist *= 0.75 }
    s.mode = 'fly'; s.t = 0; D.route = null; D.throws++; go('fetchRun', 12); D.mood = Math.min(1, D.mood + 0.15); toast(`Go on, ${D.name}!`, 'wood', 1600)
  }
  // spawn by the door / near her
  if (!D.init && HOME.outN && HOME.P) { D.init = true; HOME.dogN = D.n
    if (HOME.inside || inYard(HOME.P.n)) chooseYard(false, true)
    else { D.n.copy(HOME.P.n).addScaledVector(HOME.P.fwd, -0.5 / R).normalize(); tan(D.n, HOME.P.n.clone().sub(D.n), D.f) }
    if (FORCE === 'splash') { const P = HOME.P, L = ZONES.lake, lc = new THREE.Vector3(L.x, L.y, L.z); let b = 2.2; while (waterAt(around(lc, L.r * 1.18, b)) && b < 8.4) b += 0.3; P.n.copy(around(lc, L.r * 1.18, b)) /* first dry bank from today's bearing (new world: 2.2 is the river inlet) */; tan(P.n, lc.clone().sub(P.n), P.fwd) }
    if (FORCE) { const P = HOME.P; D.n.copy(P.n).addScaledVector(P.fwd, 0.55 / R).addScaledVector(_s.crossVectors(P.n, P.fwd), 0.2 / R).normalize(); tan(D.n, P.n.clone().sub(D.n), D.f)
      if (DOGCAM) { P.n.copy(D.n).addScaledVector(D.f, -0.9 / R).normalize(); tan(P.n, D.n.clone().sub(P.n), P.fwd) }
      if (FORCE === 'fetch') { throwStick(); D.n.copy(P.n).addScaledVector(P.fwd, 0.25 / R).normalize() } else if (FORCE !== 'follow') go(FORCE, 999, { forced: true }); if (FORCE === 'wait') { D.n.copy(HOME.outN); tan(D.n, HOME.homeN.clone().sub(D.n), D.f) } }
  }
  // lazy chunk: warm his shaders as soon as he mounts (async where the GPU allows), so stepping outside never hitches
  const gl = useThree(x => x.gl), scene = useThree(x => x.scene), camera = useThree(x => x.camera)
  useEffect(() => { const gs = [root.current, stickW.current, crit.current].filter(Boolean); if (!gs.length) return; const lights = []; scene.traverse(o => { if (o.isLight) lights.push(o) })
    const proxy = { traverse: f => { gs.forEach(g => g.traverse(f)); lights.forEach(f) }, traverseVisible: f => proxy.traverse(f) }
    try { (gl.compileAsync ? gl.compileAsync(proxy, camera, scene) : Promise.resolve(gl.compile(proxy, camera, scene))).catch(() => {}) } catch {} }, [])
  useFrame((_, dt) => {
    D.farmOpen=false
    dt = Math.min(dt, 0.05); const P = HOME.P; if (!P || !D.init) { if (!D.init && HOME.outN && HOME.P) { D.init = false } return }
    const train=passenger.current
    if(P.sailing || P.rowing || (train && train.mode!=='platform')){
      actors.remove(D)
      root.current.visible=stickW.current.visible=crit.current.visible=false
      D.critter.on=false
      D.stick.mode='none'
      leaveGround(st,D)
      D.aboard=true
      st.frozen=true
      return
    }
    if(D.aboard){
      D.aboard=false
      rejoin(D,P)
      if(train?.arrived){
        const landing=train.companion()
        if(stationLevel(landing)!==null && actors.available(landing,bodyRadius.dog,D))D.n.copy(landing)
      }
      go('follow',0)
    }
    root.current.visible=true
    const porch = D.state === 'yardSide' && D.t > 3 && angTo(D.n, yard.side) * R < .09
    const canVisit = !D.forced && !D.photo && !BOWLD.full && D.stick.mode === 'none' && (visit.active || (!HOME.iris && !HOME.fade))
    if (stepVisit(visit, dt, HOME.inside, porch, canVisit && (visit.active || !HOME.busy), visitPreview)) {
      actors.remove(D)
      leaveGround(st,D)
      st.frozen = true
      return
    }
    st.frozen = false
    st.ride = 0 // far pet LOD unless the crate branch below says otherwise (no extra face-mesh draw calls)
    D.t += dt; D.barkCD -= dt; D.catCD -= dt; D.nudgeCD -= dt; D.visitCD -= dt; D.splashCD -= dt; D.petCD -= dt; D.mood = Math.max(0.25, D.mood - dt * 0.004); D.clock = (D.clock || 0) + dt; D.decT -= dt; D.routeT -= dt
    D.playWin -= dt; D.playRoll -= dt; if (D.playRoll < 0) { D.playRoll = 40 + Math.random() * 30; if (Math.random() < 0.4) D.playWin = 30 + Math.random() * 20 } // playful moods come and go
    D.ex = Math.max(0, D.ex + (D.speed > 1.8 ? dt : -dt * 0.25)) // exertion -> panting
    const g = st.goal; Object.assign(g, POSE0); bub.current.visible = false
    st.skipRest = !!D.photo || D.state === 'roll'
    if (D.photo) { leaveGround(st,D); D.breath = 0; D.photo(st, D); D.speed = 0; root.current.position.copy(surf(D.n, _a)); root.current.quaternion.setFromRotationMatrix(_m.makeBasis(_x.crossVectors(D.n, D.f), D.n, D.f)); return } // Stage C photo mode: brain frozen, pose held
    D.obj = root.current
    // bicycle crate: the GLB pet_seat, and only while she is actually mounted (same RIDE flag PlayerBike draws).
    // Placeholder bikes and a GLB that has not loaded yet have no empty, so he keeps following on the ground.
    const bk = window.__bike
    const seat = D.forced || (inYard(D.n) && !inYard(P.n)) || IN_DOGHOUSE.has(D.state) ? null : rideSeat(!!(bk && bk.RIDE.mounted), window.__bikeArt && window.__bikeArt.bike)
    if (seat) {
      leaveGround(st,D)
      if (!D.onBike) { D.onBike = 1; D.hop = 0; D.route = null; D.stick.mode = 'none'; D.critter.on = false; if (stickW.current) stickW.current.visible = false; if (stickM.current) stickM.current.visible = false; if (crit.current) crit.current.visible = false }
      actors.remove(D)
      D.state = 'onBike'; D.breath = 0; D.speed = 0; st.speed = sitInCrate(g, D.t); st.run = 0; st.ride = 1
      placeAtSeat(root.current, seat, undefined, SEAT_LIFT)
      if (rig.current) rig.current.scale.setScalar(RIDE_SCALE)
      return
    }
    if (D.onBike || D.hop > 0) {
      if (D.onBike) { D.onBike = 0; hopFrom.copy(root.current.position); D.hop = HOP_S; const fwd = P.face && P.face.lengthSq() > 0.5 ? P.face : P.fwd; hopOffSpot(P.n, fwd, D.n, _s, R); tan(D.n, _a.copy(P.n).sub(D.n), D.f) }
      D.hop = Math.max(0, D.hop - dt); const k = 1 - D.hop / HOP_S
      hopPose(g, k); D.speed = 0; st.speed = 0; st.run = 0; st.ride = D.hop > 0 ? 1 : 0; D.state = D.hop > 0 ? 'hopOff' : 'follow'
      hopArc(hopFrom, surf(D.n, _a).addScaledVector(D.n, bridgeLift(D.n)), D.n, k, root.current.position)
      root.current.quaternion.setFromRotationMatrix(_m.makeBasis(_x.crossVectors(D.n, D.f), D.n, D.f))
      if (rig.current) rig.current.scale.setScalar(RIDE_SCALE + (DOG_CFG.s - RIDE_SCALE) * k)
      return
    }
    if (rig.current && rig.current.scale.x !== DOG_CFG.s) rig.current.scale.setScalar(DOG_CFG.s)
    beforeTurn.copy(D.f)
    const dHer = angTo(D.n, P.n) * R, herMoving = P.move > 0.2, herStill = (D.stillT = herMoving ? 0 : D.stillT + dt), sN = streamNear(D.n, _sn3), sGap = sN.d - sN.half, wet = height(D.n) < LAKE_W - 0.03 || (sGap < -0.02 && !onBridgeDeck(D.n))
    if (wet) D.wetT += dt; else if (D.wetT > 0.6 && !FETCHING.has(D.state) && D.state !== 'splash' && D.state !== 'shake' && D.state !== 'wait' && D.state !== 'toDoor') { D.wasWet = true; D.wetT = 0; go('shake', 1.1) } else if (!wet) D.wetT = 0
    g.tailUp = 0.6 + 0.6 * D.mood; g.tailWag = 0.25 + 0.75 * D.mood; g.tailSpeed = 8 + 8 * D.mood; g.tongue = D.speed > 1 || D.ex > 1.2 ? 1 : 0.4 * D.mood; g.mouth = g.tongue * 0.25; if (D.ex > 1.2 && D.speed < 0.6) { g.pant = Math.min(1, D.ex / 3); g.mouth = 0.55 }
    let target = null, spd = 0, face = null, arrive = 0.08, still = false // still: turn on the spot to face (no walking round)
    const s = D.stick
    // ---------- stick physics ----------
    if (s.mode === 'fly') { s.t += dt / 0.75; const k = Math.min(1, s.t); s.n.copy(s.a).lerp(s.b, k).normalize(); stickW.current.position.copy(surf(s.n, _a)).addScaledVector(s.n, 0.2 * (1 - k) + Math.sin(k * Math.PI) * 0.5); stickW.current.quaternion.setFromAxisAngle(s.n, s.t * 9); if (k >= 1) s.mode = 'ground' }
    if (s.mode === 'ground') { stickW.current.position.copy(surf(s.n, _a)).addScaledVector(s.n, 0.012); stickW.current.quaternion.setFromUnitVectors(_y.set(0, 1, 0), s.n) }
    stickW.current.visible = s.mode === 'fly' || s.mode === 'ground'; stickM.current.visible = s.mode === 'mouth'
    // ---------- brain ----------
    const intent = yardIntent(inYard(D.n), inYard(P.n), HOME.inside, HOME.gatePassable)
    const oldIntent = D.yardIntent
    D.yardIntent = intent
    // Start following as she heads towards an open gate rather than waiting until she is already outside.
    const leaving = intent === 'home' && !HOME.inside && HOME.gateOpen && herMoving &&
      angTo(P.n, yard.gate) * R < 0.4 && P.fwd.dot(_a.copy(yard.gateOut).sub(yard.gate).normalize()) > 0.35
    if (!D.forced) {
      if (intent === 'stay' && oldIntent !== 'stay') {
        D.route = null; D.critter.on = false; D.stick.mode = 'none'; D.throws = 0
        if (IN_DOGHOUSE.has(D.state)) { if (D.state === 'yardExit') D.afterYard = { state: 'yardGate', dur: 8 } }
        else go('yardGate', 8)
      } else if ((intent === 'follow' || leaving) && YARD_STATES.has(D.state)) {
        if (IN_DOGHOUSE.has(D.state)) { if (D.state !== 'yardExit') wakeFor('follow', 0); else if (D.afterYard?.state !== 'eat') D.afterYard = { state: 'follow', dur: 0 } }
        else { D.route = null; go('follow', 0) }
      } else if (intent === 'home' && oldIntent === 'stay' && D.state === 'yardGate') {
        go('greet', 1.6)
      } else if (intent === 'home' && !YARD_STATES.has(D.state) && (HOME.inside || oldIntent === 'return' || oldIntent === 'stay')) {
        chooseYard(false)
      } else if (intent === 'return' && HOME.inside && !YARD_STATES.has(D.state) && !['toDoor', 'wait'].includes(D.state)) go('toDoor', 999)
      if (intent === 'stay' && !YARD_STATES.has(D.state) && !['eat', 'petted'].includes(D.state)) chooseYard(true)
    }
    const S = D.state
    st.frozen = HOME.inside && D.t > 1.5 && (S === 'yardSleep' || S === 'yardSide' || S === 'wait')
    let kennel = false, kennelLift = 0
    const activityDone = () => chooseYard(intent === 'stay')
    const site=peak.site
    const perch=restingAtLake(P) && intent==='follow' && (T.rain||0)<.15 ? fishWatch : P.marketSeat?.companion && intent==='follow' && G.s.day%3!==0 && (T.rain||0)<.15 ? P.marketSeat.companion : P.marketSeat?.n===dockSeat.n && dockRest(G.s.day,T.rain||0) ? dockCompanion :
      site && P.marketSeat?.n===site.lookoutSeat.n && site.mayRest() ? site.companion : null
    const flockCue=P.cloudDog?.(D,g,dt,intent==='follow'&&!HOME.inside&&!TALK.open)
    let restingTogether=flockCue || perch && !HOME.inside && !D.forced &&
      ['follow','sit','lie','catchup','potter','pant'].includes(S)
    const monkey=!flockCue&&!perch&&!D.forced&&intent==='follow'&&S==='follow'&&dHer<1.4&&!HOME.inside&&!TALK.open&&P.monkeyDog?.(D.n,forestNose.current??=rig.current?.getObjectByName('pipNose'))
    D.farmOpen=!restingTogether&&!monkey&&!D.forced&&!HOME.inside&&!TALK.open&&
      intent==='follow'&&dHer<2.4&&D.mood>.25&&!D.route&&
      (S==='follow'||S==='potter'||S==='sit')&&!wet
    const garden=D.farmOpen&&D.farmInvite
    if(garden){
      restingTogether=true
      garden.nose=forestNose.current??=rig.current?.getObjectByName('pipNose')
      const play=garden.id==='F8',t=garden.t
      if(D.n.distanceTo(garden.target)*R>.021){
        target=garden.target;arrive=.017;spd=Math.min(play?.54:.4,D.n.distanceTo(target)*R*3)
      }else{
        face=garden.face;still=true;D.speed=0
        g.sit=play&&t>4.55||garden.id==='F7'?1:0
        if(garden.id==='F6'&&t>.8)g.sniff=.48+.24*Math.sin(t*8)
        if(play&&t>0&&t<1.3)g.crouch=Math.sin(t*Math.PI/1.3)*.82
      }
      g.tailWag=1.25;g.tailSpeed=16
    }else if(monkey){
      target=forestPose(monkey,g)
      if(target){still=false;face=null;arrive=.07;spd=.42}
      else {face=monkey.n;still=true;D.speed=0}
    }else if(flockCue){
      target=flockCue.target;face=flockCue.face;spd=flockCue.speed;arrive=.018;still=true
      if(!target)D.speed=0
    }else if(restingTogether){
      target=perch.n;arrive=.065;spd=dHer>1?1.55:.72
      if(D.n.angleTo(target)*R<.08){
        face=perch.at;target=null;still=true
        if(perch===fishWatch&&fishWatch.pond){
          face=fishWatch.pondAt;g.sit=1;g.sniff=0;g.eyes=1
          g.headPitch=.19;g.headTilt=(fishWatch.pond===1?.37:-.28)*Math.sin(D.t*3.5)
          g.tailWag=.9;g.earBack=-.18
        }else if(perch===fishWatch&&fishWatch.ducks>.08){
          face=fishWatch.duckAt
          g.sit=1;g.sniff=0;g.eyes=1
          g.headPitch=.08;g.headTilt=.38*Math.sin(D.t*2.14)*fishWatch.ducks
          g.tailWag=.4+.55*fishWatch.ducks;g.earBack=-.22
        }else if(perch===fishWatch){
          const sniff=fishWatch.alert ? 0 : THREE.MathUtils.smoothstep(Math.sin(D.t*.82),.45,.95)
          g.sniff=sniff;g.sit=1-sniff;g.headYaw=.23*Math.sin(D.t*2.4)
          g.headPitch=fishWatch.alert ? -.17 : .14;g.headTilt=.16*Math.sin(D.t*1.25);g.tailWag=fishWatch.alert ? 1 : .46;g.eyes=1
        }else{g.lie=1;g.tailWag=.18;g.headPitch=.08;g.eyes=perch===dockCompanion ? .85 : .3}
      }
    } else if (S === 'yardSide') {
      // Stay on the doghouse side of the entrance; then come with her if she walks away.
      target = yard.side; spd = 0.9; arrive = 0.055
      if (angTo(D.n, yard.side) * R < 0.09) { target = null; face = HOME.outN; still = true; g.tailWag = 1; g.headTilt = Math.sin(D.t * 1.2) * 0.12 }
      if (!HOME.inside && dHer > 0.95 && intent === 'home') go('follow', 0)
      else if (D.t > D.dur) activityDone()
    } else if (S === 'yardPlay') {
      if (!D.yardSpot) D.yardSpot = yard.scarecrow
      if (angTo(D.n, D.yardSpot) * R > 0.09 && D.t < D.dur) { target = D.yardSpot; spd = 0.9; arrive = 0.07 }
      else { face = yard.scarecrow; still = true; const play = D.t % 4; g.sniff = play < 2 ? 1 : 0; g.crouch = play < 2 ? 0.3 : 0; g.hop = play >= 2 ? Math.max(0, Math.sin(D.t * 8)) * 0.028 : 0; g.pawL = play >= 2 ? Math.max(0, Math.sin(D.t * 8)) * 0.5 : 0; g.tailWag = 1.1; g.tailSpeed = 14 }
      if (D.t > D.dur) activityDone()
    } else if (S === 'yardGate') {
      target = yard.gate; spd = 1.45; arrive = 0.045
      if (angTo(D.n, yard.gate) * R < 0.075) { target = null; face = yard.gateOut; still = true; g.sit = 1; g.headTilt = Math.sin(D.t * 1.2) * 0.15; g.tailWag = 0.2; D.gateWait = (D.gateWait || 0) + dt }
      else D.gateWait = 0
      if ((D.gateWait || 0) > D.dur || D.t > D.dur + 12) { D.gateWait = 0; activityDone() }
    } else if (S === 'yardToBed') {
      target = yard.porch; spd = 0.85; arrive = 0.03
      if (angTo(D.n, yard.porch) * R < 0.045) { D.n.copy(yard.porch); D.speed = 0; go('yardEnter', 999) }
      else if (D.t > 14) activityDone()
    } else if (IN_DOGHOUSE.has(S)) {
      // Only these controlled centerline motions may enter the kennel collider.
      // Walk through the actual opening, settle on the cushion, and exit via the same opening.
      kennel = true; const dest = S === 'yardExit' ? yard.porch : yard.bed
      const dist = angTo(D.n, dest) * R
      if (S === 'yardTurn') {
        D.speed = 0; g.crouch = 0.35
        const want = tan(D.n, _a.copy(yard.porch).sub(D.n), _a)
        const turn = Math.atan2(_x.crossVectors(D.f, want).dot(D.n), D.f.dot(want))
        D.f.applyAxisAngle(D.n, Math.sign(turn) * Math.min(Math.abs(turn), dt * 5))
        if (Math.abs(turn) < 0.08) go('yardSleep', 15 + Math.random() * 15)
      } else if (S === 'yardSleep') {
        D.speed = 0; D.n.copy(yard.bed); tan(D.n, _a.copy(yard.porch).sub(D.n), D.f)
        g.lie = 1; g.eyes = 0; g.tongue = 0; g.mouth = 0; g.headPitch = 0.24; g.tailWag = 0.02; g.tailUp = 0.15
        if (D.t > D.dur) wakeFor('yardResume', 0)
      } else {
        const step = Math.min(1, 0.4 * dt / Math.max(dist, 1e-6))
        if (dist > 0.002) {
          const want = tan(D.n, _a.copy(dest).sub(D.n), _a)
          const turn = Math.atan2(_x.crossVectors(D.f, want).dot(D.n), D.f.dot(want))
          D.f.applyAxisAngle(D.n, Math.sign(turn) * Math.min(Math.abs(turn), dt * 6))
          D.speed = 0; g.crouch = 0.45
          if (Math.abs(turn) < 0.25) { D.n.lerp(dest, step).normalize(); D.speed = 0.4 }
        }
        else { D.n.copy(dest); D.speed = 0
          if (S === 'yardEnter') go('yardTurn', 999)
          else { const next = D.afterYard; D.afterYard = null; if (next && next.state !== 'yardResume') go(next.state, next.dur); else activityDone() }
        }
      }
      kennelLift = 0.055 * THREE.MathUtils.clamp(1 - angTo(D.n, yard.bed) * R / 0.29, 0, 1)
    }
    if (S === 'toDoor') { target = HOME.outN; spd = 1.4; if (angTo(D.n, HOME.outN) * R < 0.1) go('wait', 999) }
    else if (S === 'wait') { if (!HOME.inside && !D.forced) go('greet', 1.4); face = _t.copy(HOME.homeN); const long = D.t > 8; g.sit = long ? 0 : 1; g.lie = long ? 1 : 0; g.headPitch = long ? 0.25 : -0.15; g.tailWag = 0.12; g.tailUp = 0.2; g.tongue = 0; g.mouth = 0; g.earBack = long ? 0.35 : 0; if (Math.sin(D.t * 0.7) > 0.95) { g.headTilt = 0.4; g.earBack = -0.2 } }
    else if (S === 'greet') { if (D.woofC < 0) { D.woofC = 0; voice('bark') } face = P.n; greet(g,D.t); g.tailWag = 1.4; g.tailSpeed = 20; g.tongue = 1; g.mouth = 0.5; g.headPitch = -0.3; if (D.t > D.dur) go('follow', 0) }
    else if (S === 'fetchRun') { if (s.mode === 'fly' || s.mode === 'ground') { target = s.mode === 'fly' ? s.b : s.n; const gap = angTo(D.n,target)*R
        spd = Math.min(3,.35+gap*3); arrive = .1
        g.sniff = Math.max(0,1-gap*2.5); g.earBack = 0.5; if (s.mode === 'ground' && gap < .14) { s.mode = 'mouth'; go('fetchBack', 15) } } else go('follow', 0) }
    else if (S === 'fetchBack') { target = P.n; spd = 2.4; arrive = .26; g.sniff = Math.max(0,.7-D.t*3,1.2-dHer*2); g.tailWag = 1.2; g.tailSpeed = 18; g.tongue = 0; g.mouth = 0
      if (dHer < .32) { s.mode = 'ground'; s.n.copy(D.n).addScaledVector(D.f, 0.06 / R).normalize(); if (D.throws >= 3) D.lastFetchH = T.h; go('sitWait', 6); D.mood = Math.min(1, D.mood + 0.2); burst(hearts.current, 2) } }
    else if (S === 'sitWait') { if (D.woofC < 0) { D.woofC = 0; if (D.throws < 3) voice('woof', { delay: 0.5 }) } if (D.t<1.4) face=P.n; g.sit = 1; g.tailWag = 1.3; g.tailSpeed = 18; g.headPitch = -0.25; g.headTilt = Math.sin(D.t * 1.3) * 0.3; if (D.ex > 1.2) { g.pant = 1; g.mouth = 0.7; g.tongue = 1 } if (D.t>=1.4) idleGaze('sit'); if (dHer > 0.9 || D.t > D.dur) { D.lastFetchH = T.h; D.throws = 0; go('follow', 0) } }
    else if (S === 'eat') { const bn = BOWLD.eat
      if (!bn) go('follow', 0); else if (angTo(D.n, bn) * R > (D.ate ? 0.14 : 0.05) || !BOWLD.full) { target = bn; // once he's tucked in, small shuffles don't stop him eating
         spd = D.t < 3 ? 2.2 : 1.2; arrive = 0.03; g.tailWag = 1.3; g.tailSpeed = 18; if (!BOWLD.full) { face = BOWLD.n; g.sit = 1; g.headTilt = 0.35; target = null } }
      else { face = BOWLD.n; still = true; const chomp = Math.sin(D.t * 12); g.crouch = 0.35; g.sniff = 1; g.headPitch = 0.3 + chomp * 0.08; g.mouth = Math.max(0, chomp) * 0.5; g.tongue = 0; g.tailWag = 1.2; g.tailSpeed = 16; g.eyes = 0.6
        D.ate = (D.ate || 0) + dt; if (D.ate > 5) { D.ate = 0; BOWLD.full = 0; toast(`${D.name} wolfs it down and licks his nose. ♥`, 'hand', 2600); burst(hearts.current, 3); D.mood = Math.min(1, D.mood + 0.2); go('sit', 999) } }
      if (D.t > D.dur) { BOWLD.full = 0; go('follow', 0) } }
    else if (S === 'sniff') { scent(g,D.t); g.tailWag = 0.5; g.earBack = -0.2; g.mouth = 0; g.tongue = 0; if (D.t % 0.6 < dt) puff.current?.emit(1, 0.15, 0.1, [0, 0.01, 0.1]); if (D.t > D.dur && !D.forced) go('follow', 0) }
    else if (S === 'dig') { const scraping = dig(g,D.t); g.tailWag = 1; g.tailSpeed = 14; g.tailUp = 1
      if (scraping && D.t % 0.12 < dt) puff.current?.emit(2, 0.6, 0.3, [0, 0.015, 0.085])
      if (D.t > D.dur && !D.forced) { if (Math.random() < 0.4 || D.forceFind) { const item = DIG[Math.floor(Math.random() * DIG.length)], it = { id: Date.now() + '' + Math.random(), item, n: D.n.clone().addScaledVector(D.f, 0.1 / R).normalize() }; D.dug = [...D.dug.filter(x => !x.taken).slice(-2), it]; toast(`${D.name} dug up something — a ${ITEMS[item].name}!`, item, 3200) } go('follow', 0) }
      if (D.forced && D.t > 2.5 && !D.dug.length) { const it = { id: 'f', item: 'coin', n: D.n.clone().addScaledVector(D.f, 0.1 / R).normalize() }; D.dug = [it] } }
    else if (S === 'roll') { const k = D.forced ? (D.t % 3.2) / 3.2 : D.t / Math.max(1, D.dur); rub(g,k); g.tongue = 1; g.mouth = .6; g.eyes = .4; g.tailWag = 0.8; if (D.t > D.dur && !D.forced) go('shake', 0.9) }
    else if (S === 'shake') { shake(g,D.t,D.dur); g.eyes = 0.2; if (D.t % 0.1 < dt && D.wasWet) drops.current?.emit(3, 0.55, 0.7, [0, 0.085, 0]); if (D.t > D.dur) { D.wasWet = false; go('follow', 0) } }
    else if (S === 'bark') { const sh = D.sheep; if (sh) face = sh.n; const k = (D.t * 2.2) % 1, cyc = Math.floor(D.t * 2.2); if (cyc !== D.woofC) { D.woofC = cyc; if (cyc === 0 || Math.random() < 0.6) voice('bark') } const woof = k < 0.25; g.mouth = woof ? 1 : 0.1; g.tongue = 0; g.headPitch = woof ? -0.35 : 0; g.hop = woof ? 0.025 : 0; g.earBack = woof ? -0.3 : 0; g.tailWag = 1; g.tailSpeed = 16; g.crouch = 0.3; bub.current.visible = woof || k < 0.5
      if (D.t > D.dur && !D.forced) { bub.current.visible = false; go('follow', 0) } }
    else if (S === 'splash') { const lake = ZONES.lake, lc = _x.set(lake.x, lake.y, lake.z)
      if (!wet && !D.forced && D.t < 6) { target = D.splashT; spd = 2.0 } else { target = null; const k = Math.sin(D.t * 10); g.hop = Math.max(0, k) * 0.06; g.pawL = Math.max(0, k) * 0.7; g.pawR = Math.max(0, -k) * 0.7; g.tongue = 1; g.mouth = 0.7; g.tailWag = 1.3; g.tailSpeed = 18; if (D.t % 0.09 < dt) drops.current?.emit(3, 0.8, 0.6, [0, 0.02, 0.055]) ; if (Math.random() < dt * 0.8) tan(D.n, _a.copy(D.splashC || lc).applyAxisAngle(D.n, (Math.random() - 0.5) * 3), D.f) ; spd = 0.4; target = _a.copy(D.n).addScaledVector(D.f, 0.15 / R) }
      if (D.t > D.dur && !D.forced) { D.wasWet = true; go('shake', 1.1) } }
    else if (S === 'chase') { const c = D.critter; target = c.n; spd = c.up > 0 ? 2.2 : 2.7; g.earBack = 0.3; g.tailWag = 1.2; g.tailSpeed = 16; g.tongue = 1; g.mouth = 0.4; if (c.kind === 'fly' || c.up > 0) g.headPitch = -0.5
      if (!c.on || D.t > D.dur) { c.on = false; go('follow', 0) } }
    else if (S === 'trail') { // nose-down meander along a scent: slow, wobbly heading, little dust puffs
      g.sniff = 1; g.headYaw = Math.sin(D.t * 3.1) * 0.3; g.tailWag = 0.7; g.tailSpeed = 10; g.earBack = -0.15; g.mouth = 0; g.tongue = 0
      D.f.applyAxisAngle(D.n, (Math.sin(D.t * 1.7 + D.seed) * 1.1 + Math.sin(D.t * 4.3) * 0.5) * dt); target = _ga.copy(D.n).addScaledVector(D.f, 0.25 / R).normalize(); spd = 0.45; arrive = 0.02
      if (D.t % 0.5 < dt) puff.current?.emit(1, 0.12, 0.1, [0, 0.01, 0.1]); if ((D.t > D.dur || dHer > 3.2) && !D.forced) go(dHer > 1.4 ? 'catchup' : 'follow', 0) }
    else if (S === 'dawdle') { // something fascinating here: he stays put until she's well ahead, then hurries after her
      g.sniff = D.t % 3 < 1.8 ? 1 : 0; g.headTilt = D.t % 3 >= 1.8 ? 0.35 : 0; g.tailWag = 0.5; g.tongue = 0; g.mouth = 0; if (D.t % 0.7 < dt && g.sniff) puff.current?.emit(1, 0.12, 0.1, [0, 0.01, 0.1])
      if (!D.forced && (dHer > 1.7 || D.t > D.dur)) go('catchup', 0) }
    else if (S === 'catchup') { target = P.n; spd = 2.6; arrive = 0.5; g.earBack = 0.4; g.tailWag = 1.1; g.tailSpeed = 16; g.tongue = 1; g.mouth = 0.5; if (dHer < 0.65 && !D.forced) go(D.ex > 1.2 ? 'pant' : 'follow', 4.5) }
    else if (S === 'pant') { g.sit = 1; g.pant = 1; g.tongue = 1; g.mouth = 0.75; g.headPitch = -0.15; g.tailWag = 0.6; g.eyes = 0.8; idleGaze('pant'); if (!D.forced && (D.t > D.dur || (herMoving && dHer > 1.15))) { D.ex = 0; go('follow', 0) } }
    else if (S === 'explore') { // off on his own for a bit, then back
      if (D.sub === 0) { target = D.exT; spd = 1.25; arrive = 0.12; g.tailWag = 0.8; if (angTo(D.n, D.exT) * R < 0.14 || D.t > 9) { D.sub = 1; D.t2 = 0 } }
      else { D.t2 += dt; g.sniff = 1; g.headYaw = Math.sin(D.t * 2.2) * 0.4; g.tongue = 0; g.mouth = 0; if (D.t2 % 0.6 < dt) puff.current?.emit(1, 0.12, 0.1, [0, 0.01, 0.1]); if (D.t2 > 3.2) D.sub = 2 }
      if (D.sub === 2) { target = P.n; spd = 1.5; arrive = 0.45; if (dHer < 0.6) go('follow', 0) }
      if (!D.forced && (dHer > 4.2 || D.t > D.dur)) go('catchup', 0) }
    else if (S === 'talkSit') { // she's chatting with someone: he trots to her side, sits and listens, head tilting
      const side = _s.crossVectors(P.n, P.fwd), spot = _t.copy(P.n).addScaledVector(side, 0.26 / R).addScaledVector(P.fwd, 0.05 / R).normalize()
      if (angTo(D.n, spot) * R > 0.08 && D.t < 6) { target = spot; spd = 1.2; arrive = 0.06 } else { face = TALK.open?.obj ? _gb.copy(TALK.open.obj.position).normalize() : P.n; g.sit = 1; g.headTilt = Math.sin(D.t * 0.9) > 0.6 ? 0.4 : 0; g.tailWag = 0.4; g.earBack = Math.sin(D.t * 0.9) > 0.6 ? -0.25 : 0 }
      if (!TALK.open && !D.forced) go('follow', 0) }
    else if (S === 'petted') { if (D.t<.48) face=P.n; g.sit=1; fuss(g,D.t); g.tongue = 1; g.mouth = 0.6; g.earBack = 0.5; if (D.t > D.dur) go('sit', 999) }
    else if (S === 'sit' || S === 'lie') { g.sit = S === 'sit' ? 1 : 0; g.lie = S === 'lie' ? 1 : 0; g.tailWag = 0.35 + 0.6 * D.mood; if (D.ex > 1.2) { g.pant = 1; g.tongue = 1; g.mouth = 0.7 }
      idleGaze(S)
      if ((herMoving && dHer > .92 || dHer > 1.65) && !D.forced) go(S === 'lie' && D.t > 4 ? 'stretchUp' : 'follow', 0.85); if (D.t > 7 && S === 'sit' && !D.forced && D.ex < 1) go('lie', 999); D.idleT = 0
      // she has been standing about a long while: a polite "woof?" to ask what's next (now and then, not every time)
      if (D.state === S && !D.forced && herStill > 35 && D.nudgeCD < 0 && dHer < 1.6) { D.nudgeCD = 100 + Math.random() * 80; if (Math.random() < 0.6) go('nudge', 2.4) } }
    else if (S === 'stretchUp') { // getting up after lying a while: a long play-bow stretch with a half yawn, then off after her
      const k = Math.min(1, D.t / D.dur); g.stretch = Math.sin(Math.PI * k**.8)**.72 * 1.1; g.tailUp = 1.2; g.tailWag = 0.6; g.mouth = Math.max(0, Math.sin(Math.PI * k * 1.4)) * 0.7; g.eyes = 1 - 0.6 * g.mouth; g.earBack = 0.3 * g.mouth
      if (D.t > D.dur) go('follow', 0) }
    else if (S === 'nudge') { face = P.n; g.sit = 1; g.headTilt = 0.4; g.earBack = -0.3; g.tailWag = 1; g.tailSpeed = 14; g.headPitch = -0.25
      if (D.t > 0.6 && D.woofC < 0) { D.woofC = 0; voice('woof') } if (D.t > 0.6 && D.t < 0.85) { g.mouth = 0.8; g.headPitch = -0.4 }
      if (D.t > D.dur || (herMoving && dHer > .45)) go(herMoving ? 'follow' : 'sit', 999) }
    else if (S === 'potter') { // she's stopped for a while: he ambles about close by, nose down, and settles somewhere new
      if (D.sub === 0) { target = D.ptT; spd = 0.55; arrive = 0.06; g.tailWag = 0.6; if (angTo(D.n, D.ptT) * R < 0.08 || D.t > 6) { D.sub = 1; D.t2 = 0 } }
      else { D.t2 += dt; scent(g,D.t2); g.tailWag = 0.7; g.mouth = 0; g.tongue = 0; if (D.t2 % 0.6 < dt) puff.current?.emit(1, 0.12, 0.1, [0, 0.01, 0.1])
        if (D.t2 > 1.6 + D.seed * 0.3) { if (D.ptN-- > 0 && pickPotter()) D.sub = 0; else go(Math.random() < 0.5 ? 'lie' : 'sit', 999) } }
      if (!D.forced && (herMoving && dHer > 1.15)) go('follow', 0) }
    else if (S === 'zoomies') { // a sudden burst of joy: a couple of tearing laps round her, ears pinned, then flop and pant
      const side = _s.crossVectors(P.n, P.fwd), rel = _a.copy(D.n).sub(P.n), ang = Math.atan2(rel.dot(side), rel.dot(P.fwd)) + D.zDir * 0.75
      target = _t.copy(P.n).addScaledVector(P.fwd, Math.cos(ang) * 0.75 / R).addScaledVector(side, Math.sin(ang) * 0.75 / R).normalize()
      if (dogBlocked(target, -0.05) || !sameSide(target, P.n) || inYard(target) !== inYard(P.n)) D.zDir = -D.zDir
      spd = 2.6; arrive = 0.02; g.earBack = 0.7; g.tailWag = 1.5; g.tailSpeed = 22; g.tongue = 1; g.mouth = 0.6; D.ex += dt * 0.6
      if (D.t > D.dur || herMoving) { D.ex = Math.max(D.ex, 2); go('pant', 4.5) } }
    // ---------- saying hello to Grandma Fuku / Grandpa Ishi ----------
    else if (S === 'visitGo') { const fr = friend(D.visitKey)
      if (!fr || TALK.open || dHer > 4.5 || D.t > D.dur) { D.visitKey = null; go('follow', 0) }
      else { const spot = _t.copy(fr.n).addScaledVector(tan(fr.n, _ga.copy(D.n).sub(fr.n), _ga), 0.27 / R).normalize()
        target = spot; spd = angTo(D.n, spot) * R > 0.6 ? 1.6 : 1.1; arrive = 0.05; g.tailWag = 1.3; g.tailSpeed = 18; g.tongue = 1; g.mouth = 0.4; g.earBack = 0.25
        if (angTo(D.n, spot) * R < 0.07) { const L = FRIENDS[D.visitKey].lines; toast(L[Math.floor(Math.random() * L.length)], 'hand', 3200); go('visitGreet', 4.6) } } }
    else if (S === 'visitGreet') { const fr = friend(D.visitKey)
      if (!fr || TALK.open) { D.visitKey = null; go('follow', 0) }
      else { face = fr.n; still = true
        if (D.t < 1.3) { g.hop = Math.abs(Math.sin(D.t * 9)) * 0.035; g.bodyYaw = Math.sin(D.t * 11) * 0.12; g.tailWag = 1.6; g.tailSpeed = 22; g.headPitch = -0.35; g.earBack = 0.45; g.tongue = 1; g.mouth = 0.5 } // the whole-body wiggle hello
        else { g.sit = 1; g.headPitch = -0.45; g.headTilt = Math.sin(D.t * 1.6) * 0.25; g.eyes = D.t > 1.8 && D.t < 3.4 ? 0.2 : 1; g.earBack = 0.5; g.tailWag = 1.3; g.tailSpeed = 16; g.tongue = 1; g.mouth = 0.55 } // sits for a fuss, eyes squeezed happy
        if (D.woofC < 0 && D.t > 0.35) { D.woofC = 0; voice('woof') }
        if (D.woofC === 0 && D.t > 1.9) { D.woofC = 1; burst(hearts.current, 3) }
        if (D.t > D.dur || (herMoving && dHer > 1.6)) { D.visitKey = null; D.mood = Math.min(1, D.mood + 0.15); go('follow', 0) } } }
    // ---------- Kinako, the market calico: the rare chase ----------
    else if (S === 'catSpot') { // freeze: ears up, low, tail stiff, eyes locked on her... then he's off
      if (!calicoAbout() || herMoving && dHer > 2.5) go('follow', 0)
      else { face = CALICO.n; still = true; g.crouch = 0.35; g.earBack = -0.6; g.tailWag = 0.05; g.tailUp = 1.3; g.headPitch = -0.1; g.mouth = 0; g.tongue = 0; g.headTilt = Math.sin(D.t * 3) * 0.05
        if (D.t > D.dur) { CALICO.spook(); voice('bark'); toast(`${D.name} spots ${CALICO.name} — and he's off after her!`, 'hand', 2400); go('catChase', 9) } } }
    else if (S === 'catChase') { const C = CALICO; target = C.n; spd = 2.15; arrive = 0.18; g.earBack = 0.45; g.tailWag = 1.4; g.tailSpeed = 18; g.tongue = 1; g.mouth = 0.45
      const cyc = Math.floor((D.t + 0.4) / 1.4); if (cyc !== D.woofC) { D.woofC = cyc; if (cyc > 0) voice('bark', { vol: 0.85 }) }
      if (C.mode === 'hopUp' || C.mode === 'perch' || C.mode === 'nap') go('catBay', 4.5)
      else if (!C.ready || D.t > D.dur || dHer > 5.5) go('follow', 0) }
    else if (S === 'catBay') { // she's up on her rail: paws up, tail going, a few indignant barks, then he gives it up
      const C = CALICO, foot = C.landing
      if (foot && angTo(D.n, foot) * R > 0.1 && D.t < 2.2) { target = foot; spd = 1.6; arrive = 0.08 }
      else { face = C.n || foot; still = true; const up = Math.min(1, D.t * 3), k = Math.sin(D.t * 6.5), bark = (D.t * 1.5) % 1 < 0.22 && D.t < 3.4
        g.sit = 0.55 * up; g.pawL = (0.75 + 0.15 * k) * up; g.pawR = (0.75 - 0.15 * k) * up; g.hop = bark ? 0.03 : Math.max(0, k) * 0.012; g.headPitch = -0.6 * up; g.tailWag = 1.4; g.tailSpeed = 20; g.mouth = bark ? 1 : 0.35; g.tongue = bark ? 0 : 1
        const cyc = Math.floor(D.t * 1.5); if (cyc !== D.woofC && D.t < 3.4) { D.woofC = cyc; if (cyc === 0 || Math.random() < 0.7) voice('bark') } }
      if (D.t > D.dur) { D.ex = Math.max(D.ex, 1.8); D.mood = Math.min(1, D.mood + 0.15); toast(`${CALICO.name} looks down from her rail, unimpressed. ${D.name} looks very pleased with himself.`, 'hand', 3200); go('pant', 4) } }
    if (!restingTogether && D.state === 'follow' && !kennel) { // ---------- the default: keep a loose distance, choose little side-quests ----------
      const side = _s.crossVectors(P.n, P.fwd); if (Math.random() < dt * 0.05) D.side *= -1
      const slot = _t.copy(P.n).addScaledVector(P.fwd, -0.36 / R).addScaledVector(side, D.side * 0.24 / R).normalize()
      if (inYard(slot) !== inYard(P.n) || !sameSide(slot, P.n) || dogBlocked(slot, -0.08)) slot.copy(P.n) // her back is to the water: just come to her
      const dSlot = angTo(D.n, slot) * R
      const nearby = !herMoving && dHer > .25 && dHer < .85 && !D.route &&
        inYard(D.n) === inYard(P.n) && sameSide(D.n,P.n) && !dogBlocked(D.n,0)
      if (!nearby && (dSlot > 0.12 || herMoving)) { target = slot; spd = dHer > 2.2 ? 2.7 : dHer > 1.0 ? 1.7 : herMoving ? 1.2 : 0.6; arrive = 0.09 }
      if (nearby) {
        D.idleT += dt
        // Ease out of a direct approach before planting his haunches.
        const toward = tan(D.n,_ga.copy(P.n).sub(D.n),_ga)
        const yaw = Math.atan2(_x.crossVectors(D.f,toward).dot(D.n),D.f.dot(toward))
        if (Math.abs(yaw)<1.15 && D.speed<.32) D.f.applyAxisAngle(D.n,-(Math.sign(yaw)||D.side)*dt*1.9)
        if (D.idleT>.9) { D.idleT=0; go('sit',999) }
      } else D.idleT=0
      // side-quests
      const sheep = HOME.GAME?.sheep; if (!P.cloudDog && sheep && D.barkCD < 0) for (const sh of sheep) if (angTo(D.n, sh.n) * R < 1.2) { D.barkCD = 18; D.sheep = sh; go('bark', 2.6); break }
      const lake = ZONES.lake, lc = _x.set(lake.x, lake.y, lake.z), toLake = angTo(D.n, lc)
      if (D.state === 'follow' && D.splashCD < 0 && toLake < lake.r * 1.6 && dHer < 1.5) { D.splashCD = 25; D.splashT = lakeEdge(lc); go('splash', 4.5) }
      if (D.state === 'follow' && D.splashCD < 0 && sGap < 0.35 && sGap > 0 && dHer < 1.2 && !D.route && sameSide(P.n, D.n)) { if (Math.random() < 0.5) { D.splashCD = 30; D.splashT = riverEdge(); go('splash', 3.5) } else D.splashCD = 12 }
      if (D.state === 'follow' && D.decT < 0) chooseQuest(herMoving)
    }
    if (!restingTogether && (D.state === 'sit' || D.state === 'lie') && !D.forced && D.t > 2.5 && D.gz?.mode !== 'doze' && D.decT < 0) chooseQuest(false)
    if (intent === 'follow' && TALK.open && D.state !== 'talkSit' && !FETCHING.has(D.state) && D.state !== 'wait' && D.state !== 'toDoor' && dHer < 3.5 && !D.forced) go('talkSit', 999)
    function idleGaze(pose) {
      if (D.clock-D.gzClock>.2) D.gz=null
      D.gzClock=D.clock
      const toward=tan(D.n,_ga.copy(P.n).sub(D.n),_ga)
      const yaw=Math.atan2(_x.crossVectors(D.f,toward).dot(D.n),D.f.dot(toward))
      idleAttention(D,g,pose,D.t,dt,yaw)
    }
    function pickPotter() { for (let i = 0; i < 8; i++) { const a = Math.random() * 6.283, r = 0.35 + Math.random() * 0.4, n = _t.copy(D.n).addScaledVector(D.f, Math.cos(a) * r / R).addScaledVector(_s.crossVectors(D.n, D.f), Math.sin(a) * r / R).normalize()
        if (angTo(n, P.n) * R < 1.3 && angTo(n, P.n) * R > 0.2 && !dogBlocked(n, -0.15) && sameSide(n, P.n) && inYard(n) === inYard(P.n) && !HOME.colliders.some(c => angTo(n, c.n) < c.r + 0.03)) { D.ptT = (D.ptT || new THREE.Vector3()).copy(n); D.sub = 0; return true } } return false }
    function friend(key) { if(key==='masaru')return TALK.keeper?.pipReady?TALK.keeper:null; if (!key) return null; for (const c of NPCS) if (c.key === key && c.ready && c.n && c.obj && c.obj.visible !== false) return c; return null }
    // Grandma Fuku and Grandpa Ishi: when she is near one of them, a roll every ~12 s; each is visited at most every few minutes
    function visitCheck() {
      if (D.visitCD > 0 || D.forced || TALK.open || inYard(D.n) || HOME.inside || dHer > 2.5) return
      D.visitCD = 2
      const keys = Object.keys(FRIENDS); if (Math.random() < 0.5) keys.reverse() // both near: either may get the visit
      for (const key of keys) { const fr = friend(key); if (!fr || (D.visited[key] ?? -1) > D.clock) continue
        const dd = angTo(D.n, fr.n) * R; if (dd > 3.2 || angTo(P.n, fr.n) * R > 3.5 || !sameSide(fr.n, D.n) || dogBlocked(fr.n, -0.1)) continue
        D.visitCD = 12; if (!FORCE_VISIT && Math.random() > 0.35) return
        D.visited[key] = D.clock + (FORCE_VISIT ? 20 : 150 + Math.random() * 120); D.visitKey = key; D.route = null; go('visitGo', 12); return } }
    if (!restingTogether && (D.state === 'follow' || D.state === 'sit' || D.state === 'lie' || D.state === 'potter')) visitCheck()
    // Kinako: if she's down off her rail and he's close by, now and then he spots her (rare: a roll every ~25 s while
    // she's about, then a long rest after a chase)
    function catCheck() {
      if (D.catCD > 0 || D.forced || TALK.open || inYard(D.n) || HOME.inside) return
      D.catCD = 1; if (!calicoAbout()) return
      const d = angTo(D.n, CALICO.n) * R; if (d > 2.2 || d < 0.2 || dHer > 3) return
      D.catCD = 25; if (!FORCE_CAT && Math.random() > 0.3) return
      D.catCD = 180 + Math.random() * 120; D.route = null; CALICO.notice(D.n); go('catSpot', 1.1) }
    if (!restingTogether && (D.state === 'follow' || D.state === 'sit' || D.state === 'lie' || D.state === 'pant' || D.state === 'potter')) catCheck()
    // weighted random side-quests with per-kind cooldowns, so it never settles into a loop
    function chooseQuest(moving) { D.decT = 1.1 + Math.random() * 0.8; if (Math.random() > (moving ? 0.16 : 0.24)) return
      const now = D.clock, cd = D.cd, W = moving ? { trail: 1.1, chase: 0.7, dawdle: 0.55, explore: 0.3, dig: 0.2, roll: 0, potter: 0, zoomies: 0 } : { dig: 0.9, trail: 0.7, roll: 0.55, chase: 0.6, explore: 0.5, dawdle: 0, potter: 2.4, zoomies: D.mood > 0.7 && !inYard(D.n) ? 0.2 : 0 }
      for (const k in W) if ((cd[k] ?? -1) > now) W[k] = 0; if (D.lastQ) W[D.lastQ] *= 0.3
      const k = pickW(W); if (!k) return; D.lastQ = k; cd[k] = now + ({ trail: 14, chase: 20, dawdle: 35, explore: 60, dig: 18, roll: 40, potter: 12, zoomies: 180 }[k]) * (0.7 + Math.random() * 0.6)
      if (k === 'trail') { D.seed = Math.random() * 6; go('trail', 3 + Math.random() * 3) } else if (k === 'chase') startChase(); else if (k === 'dawdle') go('dawdle', 7)
      else if (k === 'dig') go('dig', 2.4 + Math.random()); else if (k === 'roll') go('roll', 3.2)
      else if (k === 'explore') pickExplore()
      else if (k === 'potter') { D.ptN = Math.random() < 0.5 ? 1 : 0; D.seed = Math.random() * 3; if (pickPotter()) go('potter', 30) }
      else if (k === 'zoomies') { D.zDir = Math.random() < 0.5 ? -1 : 1; go('zoomies', 3.6 + Math.random() * 1.2); toast(`${D.name} has the zoomies!`, 'hand', 1800) } }
    function pickExplore() { const side = _s.crossVectors(P.n, P.fwd); for (let i = 0; i < 10; i++) { const a = Math.random() * 6.283, r = 1.4 + Math.random() * 1.1; const n = _t.copy(P.n).addScaledVector(P.fwd, Math.cos(a) * r / R).addScaledVector(side, Math.sin(a) * r / R).normalize(); if (!dogBlocked(n, -0.2) && sameSide(n, P.n) && !HOME.colliders.some(c => angTo(n, c.n) < c.r + 0.03)) { D.exT = n.clone(); D.sub = 0; go('explore', 14 + Math.random() * 6); return true } } return false }
    function lakeEdge(lc) { const n = _ga.copy(D.n); for (let i = 0; i < 60; i++) { if (height(n) < LAKE_W - 0.04) break; n.lerp(lc, 0.04).normalize() } D.splashC = lc.clone(); return n.clone() }
    function riverEdge() { const toward = -streamNear(D.n, _sn).side, n = D.n.clone(); let k = 0
      for (let i = 0; i < 60; i++) { const q = streamNear(n, _sn); if (q.d < q.half - 0.05) break; k += 0.02; streamAcross(D.n, toward, k, n) } D.splashC = streamAcross(D.n, toward, k + 0.3); return n }
    function startChase() { const c = D.critter; c.on = true; c.kind = Math.random() < 0.55 ? 'fly' : 'bird'; c.t = 0; c.up = 0; c.n.copy(D.n).addScaledVector(D.f, 0.5 / R).addScaledVector(_s.crossVectors(D.n, D.f), (Math.random() - 0.5) * 0.6 / R).normalize(); tan(c.n, _a.randomDirection(), c.d); go('chase', 4.5) }
    if (FORCE === 'chase' && D.forced && !D.critter.on) startChase()
    // ---------- critter (butterfly / ground bird) ----------
    const c = D.critter
    if(c.kind==='bird' && shelter(T)) c.on=false
    if (c.on) { c.t += dt; const k = c.kind === 'fly'
      if (!k && c.up === 0 && angTo(D.n, c.n) * R < 0.45) c.up = 0.001
      if (k || c.up > 0) { c.d.applyAxisAngle(c.n, Math.sin(c.t * 2.3) * dt * 2); tan(c.n, c.d, c.d); c.n.addScaledVector(c.d, (k ? 1.9 : 2.6) / R * dt).normalize(); if (c.up > 0) c.up += dt } else if (c.t % 0.8 < dt) c.n.addScaledVector(c.d, 0.05 / R).normalize()
      if (c.t > 4.3 || c.up > 2.2) c.on = false
      const cr = crit.current; cr.visible = true; cr.position.copy(surf(c.n, _a)).addScaledVector(c.n, k ? 0.22 + Math.sin(c.t * 5) * 0.06 + c.t * 0.03 : c.up * c.up * 0.5 + c.up * 0.2); cr.quaternion.setFromRotationMatrix(_m.makeBasis(_x.crossVectors(c.n, c.d), c.n, c.d))
      const fl = Math.sin(c.t * (k ? 18 : c.up > 0 ? 26 : 0)) * 0.9; cr.children[0].visible = k; cr.children[1].visible = !k; const wg = cr.children[k ? 0 : 1]; wg.children[0].rotation.z = 0.25 + fl; wg.children[1].rotation.z = -0.25 - fl; if (!k && c.up === 0) wg.position.y = Math.abs(Math.sin(c.t * 6)) * 0.01 } else crit.current.visible = false
    // ---------- steering on the sphere (seek + collider avoidance) ----------
    // ---------- her fenced yard: the gate is the only way through, so a goal across the fence goes via the gate ----------
    // Prioritize following her across the yard boundary, even if she stops just beyond it.
    if (!D.forced && !kennel && !HOME.inside && intent !== 'stay' && !YARD_STATES.has(D.state) && inYard(D.n) !== inYard(P.n) && !FETCHING.has(D.state) && D.state !== 'eat') {
      if (D.state !== 'follow') go('follow', 0)
      target = P.n; face = null; spd = 1.4; g.sit = 0; g.lie = 0
    }
    if (target && HOME.homeN) {
      const routed = routeDogYard(D.n, target, HOME.gatePassable)
      if (routed !== target) { target = routed; arrive = 0.045; spd = Math.min(spd, 1.2) }
    }
    // ---------- river crossings: if the goal is across the water, go by the nearest bridge or jump spot ----------
    if (target && !HOME.inside) { const ss = streamSides(D.n, target), ts = ss.b, ms = ss.a, cross = !ss.same, rt = D.route
      if (rt && rt.phase === 1) { const dB = angTo(D.n, rt.B) * R; if (dB < 0.1 || (streamNear(D.n, _sn2).side === rt.to && !dogBlocked(D.n, -0.05) && dB < 0.35)) D.route = null; else { target = rt.B; spd = Math.max(spd, 1.1); arrive = 0.04 } }
      else if (cross && !dogBlocked(target)) {
        if (!rt || rt.to !== ts) { D.routeT = 1.5; let best = null, bc = 1e9; for (const gt of GATES) { const A = gateSide(gt, ms, 0.2, new THREE.Vector3()), B = gateSide(gt, ts, 0.2, new THREE.Vector3()); const c = angTo(D.n, A) + angTo(B, target) + (gt.kind === 'jump' ? 0.02 : 0); if (c < bc) { bc = c; best = { g: gt, A, B, to: ts, phase: 0 } } } D.route = best }
        const r2 = D.route; if (r2) { if (angTo(D.n, r2.A) * R < 0.1) { r2.phase = 1; r2.t0 = D.clock; r2.d0 = angTo(r2.A, r2.B) * R } else { target = r2.A; spd = Math.max(spd, 1.1); arrive = 0.04 } } }
      else if (rt && rt.phase === 0) D.route = null }
    const crossing = D.route && D.route.phase === 1, jumpX = crossing && D.route.g.kind === 'jump'
    if (!kennel) {
    let moveSpd = 0; const CL = nearColliders(D.n, dt)
    if (target) { const d = angTo(D.n, target) * R
      if (d > arrive) { const want = tan(D.n, _a.copy(target).sub(D.n), _a)
        for (const cl of CL) {
          if (cl.r===undefined || onDeck(cl,D.n) || onDeck(cl,target)) continue
          const ca = angTo(D.n, cl.n); if (ca > cl.r + 0.09 || d / R < ca - cl.r) continue // (no need to steer round a thing farther off than the goal)
          const away = tan(D.n, _y.copy(D.n).sub(cl.n), _y), toward = -want.dot(away); if (toward <= 0 && ca > cl.r + 0.02) continue
          const w = 1.6 * (1 - Math.max(0, ca - cl.r) / 0.09); const lat = _x.copy(want).addScaledVector(away, toward); if (lat.lengthSq() < 1e-6) lat.crossVectors(D.n, away); lat.normalize(); want.addScaledVector(lat, w).addScaledVector(away, w * 0.5).normalize() }
        moveSpd = Math.min(spd, 0.6 + d * 2.5); const turn = Math.atan2(_x.crossVectors(D.f, want).dot(D.n), D.f.dot(want)), near = d < 0.3, mr = (moveSpd > 2 ? 5 : 4) * (near ? 2.5 : 1) * dt
        D.f.applyAxisAngle(D.n, Math.max(-mr, Math.min(mr, turn))); if (Math.abs(turn) > 1.6) moveSpd *= 0.4
        if (near) moveSpd *= Math.max(0.15, Math.cos(Math.min(1.57, Math.abs(turn)))) } } // close in: turn on the spot and step in (no orbiting a small goal)
    if (face) { const want = tan(D.n, _a.copy(face).sub(D.n), _a); const turn = Math.atan2(_x.crossVectors(D.f, want).dot(D.n), D.f.dot(want)); D.f.applyAxisAngle(D.n, turn * Math.min(1, dt * 3)); if (Math.abs(turn) > 0.6 && !g.sit && !g.lie && !still) { moveSpd = 0.25; g.sit = 0 } }
    D.speed += (moveSpd - D.speed) * Math.min(1, dt * (moveSpd > D.speed ? 3 : 5))
    _prev.copy(D.n); D.n.addScaledVector(D.f, D.speed / R * dt).normalize()
    if (!crossing && !D.forced && dogBlocked(D.n) && !dogBlocked(_prev)) { // he wades the edge but won't swim: slide along the bank
      D.n.copy(_prev); _f0.copy(D.f); let ok = false; for (const a of [0.7, -0.7, 1.3, -1.3]) { _ga.copy(_f0).applyAxisAngle(_prev, a); _gb.copy(_prev).addScaledVector(_ga, D.speed * Math.cos(a) / R * dt).normalize(); if (!dogBlocked(_gb)) { D.n.copy(_gb); D.f.lerp(_ga, 0.3).normalize(); ok = true; break } } if (!ok) D.speed *= 0.5 }
    // safety: if he ever ends up in deep river water (outside a crossing), paddle him out to his own bank
    if (!crossing && !D.forced && dogBlocked(D.n, 0.1) && !onBridgeDeck(D.n, 0.02)) { const q2 = streamNear(D.n, _sn2); if (q2.d < q2.half) streamAcross(D.n, q2.side, 0.7 * dt, D.n) }
    if (jumpX) { const r = D.route, k = Math.min(1, Math.max(0, 1 - angTo(D.n, r.B) * R / Math.max(0.1, r.d0))); g.hop = Math.sin(k * Math.PI) * 0.12 * (r.d0 > 0.3 ? 1 : 0.6); g.stretch = k > 0.2 && k < 0.8 ? 0.8 : 0; D.speed = Math.max(D.speed, 1.6) }
    for (const cl of CL) { if (cl.r===undefined || onDeck(cl,D.n)) continue; const a = angTo(D.n, cl.n); if (a < cl.r) { const dd = tan(cl.n, D.n, _y); D.n.copy(cl.n).multiplyScalar(Math.cos(cl.r)).addScaledVector(dd, Math.sin(cl.r)).normalize() } }
    if (dHer < 0.18 && !HOME.inside && !crossing) D.n.addScaledVector(tan(D.n, _a.copy(D.n).sub(P.n), _a), 0.4 / R * dt).normalize()
    if (resolveFence(_prev, D.n, HOME.gatePassable, DOG_RADIUS)) D.speed *= 0.65
    if (nearPeak(D.n) || nearPeak(_prev)) { // the peak's rock faces: slide along them, as she does; only the carved steps climb
      const kf = peakFloor(D.n), foot = D.kh || 0
      if (!kf) { if (KEEPER_SUMMIT.dot(D.n) > KEEPER_SUMMIT.dot(_prev)) D.n.copy(_prev) }
      else if (kf.keeperBlocked(_prev, D.n, foot)) {
        const s2 = kf.keeperSlide(_prev, D.n, foot)
        if (s2) D.n.copy(s2); else { D.n.copy(_prev); D.speed *= 0.5 }
        D.kStuck = (D.kStuck || 0) + dt
      } else D.kStuck = Math.max(0, (D.kStuck || 0) - dt)
      // held at a face for a while with her out of reach: catch up just behind her, on her side of every face
      if (kf && D.kStuck > 1.5 && dHer > 0.8 && !HOME.inside && D.state !== 'wait') {
        D.n.copy(P.n).addScaledVector(P.fwd, -0.3 / R).normalize()
        if (kf.keeperBlocked(P.n, D.n, P.h || 0)) D.n.copy(P.n)
        D.kStuck = 0; D.route = null; tan(D.n, _a.copy(P.n).sub(D.n), D.f)
      }
    } else peakFloor(D.n)
    if (dHer > 7 && !HOME.inside && D.state !== 'wait' && !YARD_STATES.has(D.state) && inYard(D.n) === inYard(P.n)) { D.n.copy(P.n).addScaledVector(P.fwd, -1.2 / R).normalize(); if (inYard(D.n) !== inYard(P.n) || dogBlocked(D.n, -0.1) || !sameSide(D.n, P.n)) D.n.copy(P.n).addScaledVector(P.fwd, -0.3 / R).normalize(); if (inYard(D.n) !== inYard(P.n)) D.n.copy(P.n); D.route = null; tan(D.n, _a.copy(P.n).sub(D.n), D.f) } // lost? catch up off-screen
    if (overSea(D.n) || CL.some(b=>b.kind==='lookout' && depth(b,D.n,.035)>0)) {
      if (D.n.distanceTo(_prev)*R > .5) rejoin(D,P)
      else D.n.copy(_prev)
      D.speed=0
    }
    if(actors.place(D,D.n,bodyRadius.dog,p=>
      !overSea(p) && (crossing||!dogBlocked(p)) && !insideBlocker(p,{who:'pet'}) &&
      !resolveFence(_prev,p,HOME.gatePassable,DOG_RADIUS))){
      D.speed=Math.min(D.speed,D.n.distanceTo(_prev)*R/Math.max(dt,.001))
    }
    tan(D.n, D.f, D.f)
    D.kh = peakLift(D.n) // on the peak's rock and carved treads, not the ground under them
    if (D.speed > 0.05 && Math.random() < dt * 0.3 && !wet) puff.current?.emit(1, 0.1, 0.12, [0, 0.005, -0.055])
    }
    // ---------- breath (audio/pip.js panting loop): hard after a run, light at a gallop or being fussed; none with his mouth shut ----------
    { const s2 = D.state; D.breath = g.tongue < 0.3 ? 0 : Math.max(D.breath*Math.exp(-dt*1.8), g.pant || 0, D.speed > 1.7 ? 0.55 : 0, s2 === 'greet' || s2 === 'petted' || s2 === 'sitWait' ? 0.35 : 0, s2 === 'zoomies' ? 0.7 : 0) }
    // ---------- gait + placement ----------
    st.speed = D.speed / DOG_CFG.s; st.run = D.speed > 1.9 ? 1 : 0; st.phase += dt * D.speed / (DOG_CFG.stride * DOG_CFG.s) * (st.run ? 1.1 : 1.5)
    drivePip(st, Math.atan2(_x.crossVectors(beforeTurn,D.f).dot(D.n),beforeTurn.dot(D.f)), dt)
    if (pawContact(st) && st.run && !g.hop && dHer < 1.4 &&
        (onBridgeDeck(D.n) || stationLevel(D.n) != null || pierLevel(D.n) != null || deckLevel(D.n) != null)) {
      window.__tpAudio?.fx?.('paws',{source:D.n,range:1.4,vol:.6})
    }
    const bnow = bowlN(); if (bnow && bowlR.current) { bowlR.current.position.copy(surf(bnow, _ga)); bowlR.current.quaternion.setFromRotationMatrix(_m.makeBasis(_x.crossVectors(bnow, BOWLD.away), bnow, BOWLD.away)); bowlR.current.children[0].visible = !!BOWLD.full; bowlR.current.visible = !HOME.inside }
    root.current.position.copy(surf(D.n, _a)).addScaledVector(D.n, bridgeLift(D.n) + peakLift(D.n) + kennelLift); root.current.quaternion.setFromRotationMatrix(_m.makeBasis(_x.crossVectors(D.n, D.f), D.n, D.f))
  })
  return <>
    <group ref={root}>
      <group ref={rig} scale={DOG_CFG.s}><Quadruped pipRest cfg={DOG_CFG} st={st}
        headAccessory={<group ref={stickM} position={[0,-.025,.077]} visible={false}><Stick /></group>} /></group>
      {PetsDemo && <Suspense fallback={null}><PetsDemo /></Suspense>}
      <group position={[0.04, 0.23, 0.06]}><Bubble bref={bub} scale={0.68} /></group>
      <Puffs pref={puff} color="#b08a5e" n={14} /><Puffs pref={drops} color="#bfe8f5" n={16} />
      <Hearts gref={hearts} y={0.17} size={0.09} />
    </group>
    <group ref={stickW} visible={false}><Stick /></group>
    <group ref={crit} visible={false} scale={1.15}>
      <group>{[1, -1].map(s => <group key={s}><mesh position={[s * 0.022, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} material={WING}><circleGeometry args={[0.024, 10]} /></mesh></group>)}</group>
      <group><mesh geometry={GEO.sph} material={cel('#8a6a5a')} scale={[0.018, 0.016, 0.026]} position={[0, 0.02, 0]} /><mesh geometry={GEO.sph} material={chaseInk} scale={[0.018, 0.016, 0.026]} position={[0, 0.02, 0]} />{[1, -1].map(s => <group key={s} position={[0, 0.025, 0]}><mesh position={[s * 0.02, 0, 0]} material={cel('#6a4a3a')} scale={[0.03, 0.004, 0.018]} geometry={GEO.sph} /></group>)}</group>
    </group>
    <DugItems />
    {/* the kibble she puts in his bowl (the bowl is the yard's, by his dog house): shown while it is full */}
    <group ref={bowlR}>
      <group position={[0, 0.05, 0]}>{[...Array(8)].map((_, i) => <mesh key={i} geometry={GEO.sphL} material={cel('#a8683a')} position={[Math.cos(i * 2.4) * 0.03 * (i % 3) / 2, 0.004 * (i % 2), Math.sin(i * 2.4) * 0.03 * (i % 3) / 2]} scale={0.014} />)}</group></group>
  </>
}
const chaseInk = animalOutline('songbird', mkOutline)
const WING = new THREE.MeshToonMaterial({ color: '#ffd36e', side: THREE.DoubleSide })
function Stick() { return <group><mesh geometry={GEO.cyl} material={cel('#a8744c')} scale={[0.009, 0.2, 0.009]} rotation={[0, 0, Math.PI / 2]} /><mesh geometry={GEO.cyl} material={OUT.petProp} scale={[0.009, 0.2, 0.009]} rotation={[0, 0, Math.PI / 2]} /><mesh geometry={GEO.cyl} material={cel('#8a5a3c')} scale={[0.006, 0.05, 0.006]} position={[0.04, 0.015, 0]} rotation={[0, 0, 0.6]} /></group> }
const DUGC = { acorn: '#c98a4a', stone: '#b8b0a4', coin: '#e8b84a', shell: '#f6c8b0', pinecone: '#a8744c', clay: '#b8aca0', shard: '#e8dcc8' }
function DugItems() {
  const refs = useRef([]), _p = useMemo(() => new THREE.Vector3(), [])
  useFrame(() => { for (let i = 0; i < 3; i++) { const g = refs.current[i], it = DOG.dug[i]; if (!g) continue; g.visible = !!it && !it.taken; if (!g.visible) continue
    g.position.copy(surf(it.n, _p)); g.quaternion.setFromUnitVectors(_y.set(0, 1, 0), it.n); const item = g.children[1]; item.position.y = 0.04 + Math.sin(performance.now() / 300) * 0.01; item.rotation.y = performance.now() / 700; item.children[0].material = cel(DUGC[it.item] || '#e8b84a') } })
  return [0, 1, 2].map(i => <group key={i} ref={el => refs.current[i] = el} visible={false}>
    <mesh geometry={GEO.half} material={cel('#8a6248')} scale={[0.07, 0.025, 0.06]} />
    <group><mesh geometry={GEO.sph} scale={[0.024, 0.02, 0.024]} /><mesh geometry={GEO.sph} material={OUT.petProp} scale={[0.024, 0.02, 0.024]} /></group>
    <mesh geometry={GEO.tor} material={SPARK} rotation={[-Math.PI / 2, 0, 0]} scale={[0.06, 0.06, 0.01]} position={[0, 0.01, 0]} />
  </group>)
}
const SPARK = new THREE.MeshBasicMaterial({ color: '#fffbe8', transparent: true, opacity: 0.8, depthWrite: false })
