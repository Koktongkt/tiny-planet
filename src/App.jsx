import {stationLevel} from './world/stationFloor.js'
import {fieldRoute} from './npc/fieldRoute.js'
import {cartTraffic} from './npc/traffic.js'
import {harbourEvents,outside,outsideAction} from './npc/harbourEvents.js'
import {atShop,shopPeriod,shopStep} from './npc/shopRoutine.js'
import {cottageWings} from './world/apothecarySite.js'
import {pendingRemedy} from './world/forestStops.js'
import {northSlot,northernRoute,marketReturn,passedRoadSample} from './npc/northDays.js'
import {forestSlot,forestAction,insectStop} from './npc/forestDays.js'
import { woodland, woodAt, groveTrees, nearWalk, logBlocks, foundationBlocks, settlementBlocks, rootBlocks } from './world/forestLayout.js'
import {fraction,anglerRoute,onLakePier,coastPace,harbourKeys,harbourRoute,harbourStop,availableSeat,quayActivity,stops as quay} from './npc/harbourLife.js'
import {advanceBreeze,coastalWind} from './world/wind.js'
import { setCamFade, FADE } from './world/cameraFade.js'
import { denseTrees, setBackGrove } from './world/forestDensity.js'
import { northWood, northTrees, northLogBlocks, inNorthGround, nearNorthWalk, nearNorthWood, NORTH_CENTRE } from './world/northWood.js'
import {harbourPose} from './animation/harbourWork.js'
import {coastTrees,coastGarden,skerries,east as marketDeck} from './world/harbourPlan.js'
import {coastRocks} from './world/coastRocks.js'
import {coastFinds} from './world/coastFinds.js'
import {shoreRoute,harbourPath,deckLevel,harbourLift,coastPosts,cottages as coastHouses,beacon as coastLight,stalls as coastStalls} from './world/harbourPlan.js'
import {guestBank,restingAtLake} from './world/lakeBank.js'
import {lakeGuest,fieldTrip,approachRange,sisterSpot,stops as lakeStops} from './npc/lakeVisits.js'
import {fragmentBlocks,scholarStop} from './world/lakeField.js'
import {peak,outsideGrove} from './world/peakLayout.js'
import {teaGuestSeat,teaTable,teaSeats,teaWait} from './world/teaHouse.js'
import {TEA,TEA_SIP_DUR,guestStool,guestGone} from './world/teaSeats.js'
import {handoffClock,stallAction} from './npc/fishStall.js'
import {teaHostAction} from './npc/teaHost.js'
import { outsideKeeperRocks, keeperRockiness, summit as KEEPER_SUMMIT } from './world/keeperLayout.js'
import { besideTrail as besideKeeperTrail } from './world/keeperTrail.js'
import {familyStop,familyAction} from './npc/yuiFamily.js'
import {farmRoute} from './npc/farmRoute.js'
import {bankLift as paddyBankLift} from './world/paddyInspections.js'
import {farmClock, noteWork, noteThresh, noteBale, cartBales} from './world/riceCycle.js'
import {crossesHut, hutNormal, hutSeatTop, hutPoint, hutForward, hutSide} from './world/farmHut.js'
import { actors, bodyRadius, BLOCKERS, addBlockers, navRoute, usedBy, pushOut, nearCache, nearList, insideBlocker, clearPaceLine, depth as blockerDepth } from './world/blockers.js'
import { applyTo as applyWeather } from './systems/weather.js'
import { lightAnchor, outdoorSun, sunState } from './world/outdoorLight.js'
import { outdoorFrameComplete } from './home/exitFrame.js'
import { OutdoorScenery } from './world/OutdoorScenery.jsx'
import { reactionLength } from './characters/villagers/natsuActs.js'
import {leaveMarketSeat, MARKET_SEAT_TOP, MARKET_SEATED_ROOT, MARKET_SEATED_FORWARD} from './world/marketSeat.js'
import {museumPoint,museumLift,outsideMuseum,museumBlocks} from './world/museumSite.js'
import * as THREE from 'three'
import { ACT, tickAct, actLocked } from './act.js'
import React, { useMemo, useRef, useEffect, useState, lazy, Suspense } from 'react'
import './ui/hud.css'
import { Canvas, useFrame, useThree, advance, _roots, events } from '@react-three/fiber'
import { Outlines, PerformanceMonitor } from '@react-three/drei'
import { EffectComposer, Vignette, Noise } from '@react-three/postprocessing'
import { BlendFunction } from 'postprocessing'
import { R, K, WS, DENS, FARM_TRAIL, villageBridgeBlend, height, rnd, dir, place, randDir, pathRate, pathDir, streamDir, distToCurve, toonRamp, wind, windify, ZONES, zv, around, LAKE_W, BRIDGES, BL, guideBridge, bridgeLift, onBridge, onBridgeDeck, JUMPS, streamNear, streamHalf, seaDepth, RIVER_HALF, JUMP_HALF, streamDist, underWater } from './world.js'
import { PEOPLE } from './peopleData.js'
const PersonLazy = lazy(() => import('./people.jsx').then(m => ({ default: m.Person })))
import { GhibliPerson, Character } from './GhibliPerson.jsx'
import { VILLAGERS } from './villagers.js'
import { houseGeos, crownGeos, firGeos, foliage } from './scenery.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { MinimapLazy } from './minimap/index.js'
import { NPCS, TALK, periodAt, WEATHER } from './talk/state.js'
// prototype-only characters load on demand (keeps them, and the 214 KB sprite sheet, out of the startup bundle)
const GhibliPersonV1 = lazy(() => import('./GhibliPersonV1.jsx').then(m => ({ default: m.GhibliPersonV1 })))
const SpritePerson = lazy(() => import('./SpritePerson.jsx').then(m => ({ default: m.SpritePerson })))
const SPRITE = q.get('char') === 'sprite'
const NEWCHAR = !q.has('oldchar')
// chibi-her prototype (concept B): her chibi look is a lazy chunk, fetched in parallel with the boot; ?chibi=0 = previous look
const CHIBI = NEWCHAR && !SPRITE && q.get('chibi') !== '0'
const chibiMod = CHIBI ? import('./characters/player/ChibiHer.jsx') : null
const ChibiHer = lazy(() => chibiMod.then(m => ({ default: m.ChibiHer })))
const ChibiIshi = lazy(() => import('./characters/villagers/ChibiIshi.jsx').then(m => ({ default: m.ChibiIshi }))) // Grandpa Ishi (Cozy Chibi, lazy; ?chibi=0 keeps the old grandpa)
// Grandma Fuku in the chibi look (lazy chunk, fetched when her walker mounts); rendered at her scale so she stands as tall as her
const ChibiFuku = lazy(() => import('./characters/villagers/ChibiFuku.jsx').then(m => ({ default: m.ChibiFuku })))
const chibiGrandma = (w) => CHIBI && w.cfg.name === 'grandma'
// Professor Hoshino in the chibi look (lazy chunk); drawn at 1.1 so he stands a head-tuft taller than her (KT)
const ChibiHoshino = lazy(() => import('./characters/villagers/ChibiHoshino.jsx').then(m => ({ default: m.ChibiHoshino })))
const chibiScholar = (w) => CHIBI && w.cfg.name === 'scholar'
const HOSHINO_SCALE = CAST_SCALE.hoshino
// Gonta the fisherman in the chibi look (lazy chunk); drawn at 1.06 so he stands slightly taller than her (KT)
const ChibiGonta = lazy(() => import('./characters/villagers/ChibiGonta.jsx').then(m => ({ default: m.ChibiGonta })))
const chibiFisher = (w) => CHIBI && w.cfg.name === 'fisherman'
const GONTA_SCALE = CAST_SCALE.gonta
// Hana, the flower-picking 'basket girl', in the chibi look (lazy chunk); drawn at 1 so she stands a little shorter than her
const MillFamilyLazy=lazy(()=>import('./characters/villagers/ChibiMillFamily.jsx'))
const YuiLazy=lazy(()=>import('./characters/villagers/ChibiYui.jsx'))
const TetsuoLazy = lazy(() => import('./characters/villagers/ChibiFarmers.jsx').then(m => ({default:m.Tetsuo})))
const SachiLazy = lazy(() => import('./characters/villagers/ChibiFarmers.jsx').then(m => ({default:m.Sachi})))
const PathVillagerLazy = lazy(() => import('./characters/villagers/ChibiPath.jsx'))
const PilotLazy = lazy(() => import('./characters/rig/Pilot.jsx'))
import { migrationRoster } from './art/chibi/batches.js'
// Partial migration comparisons belong in the studios. Old bookmarks must
// never select an earlier animation stack in the game.
const roster = CHIBI && migrationRoster()
const BatchLazy = lazy(() => import('./characters/rig/BatchMember.jsx'))
const pilotNames = CHIBI && {
  'tall teen':'Ren', 'sailor girl':'Mina', 'cap boy':'Sota', angler:'Jiro', 'yukata lady':'Shizuka', 'old lady':'Ume'
}
const pathDrafts = {'tall teen':'ren','old lady':'ume','cap boy':'sota'}
const LakesideLazy = lazy(() => import('./characters/villagers/ChibiLakeside.jsx'))
const OharuLazy = lazy(() => import('./characters/villagers/ChibiOharu.jsx'))
const ShizukaLazy = lazy(() => import('./characters/villagers/ChibiShizuka.jsx'))
const ChibiHana = lazy(() => import('./characters/villagers/ChibiHana.jsx').then(m => ({ default: m.ChibiHana })))
const chibiBasket = (w) => CHIBI && w.cfg.name === 'basket girl'
const ChibiNatsu = lazy(() => import('./characters/villagers/ChibiNatsu.jsx').then(m => ({ default: m.ChibiNatsu })))
const ChibiMomo = lazy(() => import('./characters/villagers/ChibiMomo.jsx').then(m => ({ default: m.ChibiMomo })))
const chibiToddler = (w) => CHIBI && w.cfg.name === 'toddler' // Momo (approved by KT): acorn cap, overalls, his own moves (momoActs.js)
// Kiko the baker: her own lazy chunk; her size (BAKER_SIZE) and tables come with her
const ChibiKikoLazy = lazy(() => import('./characters/villagers/ChibiKiko.jsx'))
const chibiBaker = (w) => CHIBI && chibiLiveName(w.cfg.name) === 'kiko'
// Daikichi the noodle cook in the chibi look (lazy chunk), and his clay stove fixed at his stall (same chunk)
const ChibiDaikichi = lazy(() => import('./characters/villagers/ChibiDaikichi.jsx').then(m => ({ default: m.ChibiDaikichi })))
const CookStove = lazy(() => import('./characters/villagers/ChibiDaikichi.jsx').then(m => ({ default: m.CookStove })))
const chibiCook = (w) => CHIBI && w.cfg.name === 'cook'
// Mr. Tanabe, the postman, in the chibi look (lazy chunk); Gonta's height (CAST_SCALE.tanabe)
const ChibiTanabe = lazy(() => import('./characters/villagers/ChibiTanabe.jsx').then(m => ({ default: m.ChibiTanabe })))
const chibiPostman = (w) => CHIBI && w.cfg.name === 'postman'
const COOK_STOP = q.get('cookStop')
// Browsing positions on the customer side, within a step or two of Momo's stops.
const SISTER_STOPS = {
  baker: slotPoint(SLOTS.kiko, .17, 1.12),
  grandma: slotPoint(SLOTS.fuku, -.16, 1.18),
  cook: slotPoint(SLOTS.daikichi, .12, 1.20),
}
const MOMO_TRIP = q.has('momoTrip') // debug: Momo spends every day period in the square (his sister follows)
const TANABE_BREAK = q.has('tanabeBreak') // debug: the postman goes for his bench break at once, wherever he is
import { CAST_SCALE } from './art/chibi/castScale.js' // how big each villager is drawn (KT)
import { BOOT, bootStage, onBoot, useIdleSlot, nextPaint, BootMark, indoorReadyStages, fastBootOn, prepareNearbyFirst } from './boot.js'
import { TOUCH, PAD, CAM, TouchPad, useTouchCamera, onTap } from './touch.jsx'
import { moveIntent, walkFactor, makeFollow, lazyFollow, sameIntent, cameraEase, zoomRef, zoomActive, cameraInput } from './camInput.js'
import { terrainSupport } from './physics/support.js'
import { brakeSpeed } from './animation/playerPlay.js'
import { footVelocity, JOG, speedEase } from './animation/playerGait.js'
import { bumped } from './animation/bump.js'
import { COMPANY, gather, HER, hurry, personAt, SIGHTS } from './npc/neighbours.js'
import { catchUp, makeWay, occupied, standing } from './npc/makeWay.js'
import { aligned, arrival, easePace, headingGap, makePivot, turnToward } from './animation/pivot.js'
import { advanceMotion, easeMovement, routeSpeed, timedStop, blendAction, paceTurn, releasesOnWalk, personalGreeting } from './animation/controller.js'
import { settleHeight } from './physics/ground.js'
import { ROOM } from './home/state.js'
import { HOME, HomeLayer, HomeOverlay, setupHome } from './home/index.jsx'
import { SproutPin, TAP, PIN_PLANET } from './home/pin.jsx'
import { CAT } from './pets/catState.js'
// Gather & Craft is fetched after the first frame; until then these are inert stubs.
let ropeLift = () => 0, ropePass = () => false, gameBlocksKeys = () => false
const GM = { W: null, U: null }
import { newDay, G, toast, emit as emitMuseum } from "./game/store.js"
import {visitIndex,railVisit,visitRoute} from './npc/railVisits.js'
import {platformLife} from './world/railLife.js'
import { aboard,liveRail,passenger,travelActive,gradeGround, railTerrain, railTour, tourActive, lonAtArc, railStudy, railDraft, railOff, railDir, railPoint, railBehind, railHeight, TRESTLE } from './world/railway.js'
import { Zones, zoneBusy, zoneWet, ZONE_COLLIDERS, CAMPHORS, zoneColour, rockify, rockAt, HARBOUR_HOUSES, HARBOUR_SPINS, MILL_FIELD, Zc, LAKE_DOCK_B, Cull } from './zones.jsx'
import { orbitDetail } from './world/orbitDetail.js'
import { hullMirror, inkFadeEntry, cullCharacterInk } from './hull.js'
import { VEG_OLD } from './world/vegFlag.js'
import { inkRim, INK_K, INK, T, ss, C, CC, toon, glowMats, glow, MAT, VIEW, setViewMode, subscribeView, OCC, occ, RC, planetRef, Instanced, HCL, PU, NOISE_GLSL, paint, Basis, Surface, q } from './common.jsx'
import { dayFromPhase } from './save/schema.js'
import { PRESET, fixed, rot, ROT_A0, DAY_SEC } from './time/clock.js'
import { fxPasses, nightFromPhase } from './fx.js'
import { createWorldPost } from './memory/renderWorld.js'
import { createResidency } from './memory/residency.js'
import { paceFrame, stampActive } from './framePace.js'
import {ButterflyWings,flap,wings} from './ButterflyWings.jsx'
import {lookoutSeatN as playerLookout} from './world/peakLayout.js'
import { butterflyAngle, butterflyFrame, BUTTERFLY_SPAN } from './butterflies.js'
import { VILLAGE, MILLS, HOUSES, SCATTER_HOUSES, LAMPS, SPAWN, B0, bl, HB, onHouse, SPOTS, EXTRA_BUSY, gardenBedNs, CATALOG_HOUSES, houseSpin } from './world/village.js'
import {pierLevel,pierLift} from './world/walkDeck.js'
import {entersWater} from './world/playerWater.js'
import {openPondInGround} from './world/bakeryPondSite.js'
import { SQUARE_C, SQUARE_R, MARKET_LANDSCAPE_R, SLOTS, inSquare, squareEdge, marketObstacles, slotColliders, slotPoint, onSlot, studioSpot, spot as squareSpot } from './world/square.js'
import { OLD_WORLD } from './world/flag.js'
import { useLook } from './world/useLook.js'
import { SHORE_FINE } from './world/shoreSetting.js'
import { memory } from './memory/index.js'

const startupOptions = { touch: TOUCH, inside: HOME.inside, oldWorld: OLD_WORLD, query: q }
function beginWorld() {
  const policy = memory.start(startupOptions)
  if (BOOT.done.villagers) memory.stage('villagers', BOOT.marks.villagers)
  if (q.has('memory')) window.__memorySnapshot = memory.snapshot
  return policy
}
const startup = beginWorld()
if (startup.mobile) prepareNearbyFirst(i => {
  const npc = NPCS.find(c => c.i === i)
  const target = HOME.inside ? HOME.outN : P.n
  if (!npc?.n || !target) return Infinity
  // Give models in camera range first choice on a fast exit.
  const visible = !HOME.inside && npc.obj?.visible
  return (visible ? 0 : 5) + npc.n.distanceToSquared(target)
}, () => {
  // Accelerate only the approach to the door and the models that can hold
  // its iris closed. Distant bakes stay paced even on a slow GPU.
  if (!HOME.busy) return false
  if (!HOME.inside) return HOME.exitFrame?.walkersReady?.() === false
  return HOME.outN && NPCS.some(c => c.pendingModel && c.n && c.n.distanceToSquared(HOME.outN) < (3 / R) ** 2)
})
import { region, REGIONS, OPEN_PLOTS } from './world/regions.js'
import { TREES_OLD } from './world/treeFlag.js'
import { millSite, nearHutTrail } from './world/millLayout.js'
import { inField, inTreeClear, underGrass, meadowAt, MEADOW_C, DESTINATION_BLOCKERS, COUNTRYSIDE, MILL_YARD_BLOCKERS, MILL_BENCH, MILL_BENCH_BOX, KITE_STAKE, MILL as MEADOW_MILL, MILL_R as MEADOW_MILL_R } from './world/meadowLayout.js'
import { thinWorldPlantings } from './world/scatter.js'
import { buildTrees } from './world/treeLayer.js'
import { placeSpots } from './game/spotLayout.js'
import { TreeSet } from './world/TreeSet.jsx'
import { FARM_C, FARM_BLOCKERS, moveGrove, plantClear, inFarm } from './beefarm/layout.js'
import { YARD, CHIMNEY_TOP, yardColliders } from './home/yard.js'
import { crossesMarketFence } from './world/square.js'
import { resolveFence } from './home/fenceWorld.js'
import { PLAYER_RADIUS } from './home/fence.js'
const ForestHomes = lazy(() => import('./world/ForestHomes.jsx'))
const ForestDensityLazy = lazy(() => import('./world/ForestDensity.jsx')) // the forest's dense layers: saplings, canopy fillers, ivy, vines
const HomeExteriorLazy = lazy(() => import('./home/Exterior.jsx')) // her chibi cottage + yard + crop garden (one baked mesh)
import { Sky, Lights, Clouds, Birds, Fireflies } from './world/sky.jsx'
import {marketPartner} from './npc/marketCompany.js'
import { TANABE_STOPS, SHIRTS, tangentAt, buildWalkers, buildNewWalkers, SQ, sqSpot, BENCH, benchSeat, bench2Seat, BENCH2_FRONT, CHAT_A, CHAT_B, SWEEP, A, RATE, STATIC_ACTS, LINEUP, OVEN, STALL, BAKERY_TABLES, COOK, DAIKICHI_SCALE } from './npc/routines.js'
import { tableSpot, TABLE_R, TABLE_HW, TABLE_HD, kneadTableGeo, breadTableGeo } from './world/bakeryTables.js'
import { chibiLiveName } from './art/chibi/drafts.js'
import { walkerPlan, walkerStats } from './npc/sleep.js'

const spin = { a: -0.8 * ROT_A0 + 0.25, v: 0 }
const _v = new THREE.Vector3(), _u = new THREE.Vector3(), _f = new THREE.Vector3(), _s = new THREE.Vector3()
function Clock() {
  useFrame((_, dt) => {
    dt = Math.min(dt, 0.05)
    passenger.current?.advance(dt)
    wind.time.value += dt; advanceBreeze(dt,WEATHER.kind,T.rain||0); T.h += dt * 24 / DAY_SEC
    if (!fixed) rot.a += dt * Math.PI * 2 / DAY_SEC // round6: one in-game day per real hour (?daylen=<sec> to override)
    const p = rot.a, e = Math.cos(p)
    T.phase = p
    if (!GAMEON) applyWeather(T, p)
    if (!fixed) { G.s.clock.a = rot.a; newDay(dayFromPhase(rot.a)) }
    if(!OLD_WORLD){
      const period=periodAt(p)
      harbourEvents.tick(wind.time.value,G.s.day,period,fraction(p,period),p,T.rain>.08||/rain|drizzle|storm/.test(WEATHER.kind),NPCS,HOME.inside?null:P.n,P.sailing)
      if(harbourEvents.event==='gust')coastalWind.value=Math.max(coastalWind.value,.3+harbourEvents.gain*.91)
    }
    const normal = VIEW.mode === 'zone' ? (ZVIEWS[window.harbourView||q.get('z')] || ZVIEWS.lake).look : P.n
    lightAnchor.copy(normal).normalize()
    if (HOME.inside || VIEW.mode === 'orbit' || !planetRef.current) sunState.local = false
    if (HOME.inside) HOME.sun()
    else if (VIEW.mode === 'orbit' || !planetRef.current) T.sun.set(-.48 * e + .9 * Math.sin(p), e, .61 * e).normalize()
    else outdoorSun(T.sun, p, planetRef.current, lightAnchor)
    T.day = ss(-0.15, 0.45, e); T.night = 1 - ss(-0.35, 0.05, e); T.dusk = Math.max(0, 1 - Math.abs(e - 0.05) / 0.4); PU.uDay.value = T.day
    document.documentElement.style.setProperty('--ink', T.night > 0.5 ? '#f3e6c8' : '#5a4636'); for (const m of glowMats.values()) m.color.copy(m.userData.base).multiplyScalar(0.25 + T.night * 5 + T.dusk * 1.6)
    HM.shell.emissive.setRGB(0.07, 0.045, 0.025).multiplyScalar(T.night); SPILL.opacity = (0.3 * T.night + 0.06 * T.dusk) * (VIEW.mode === 'orbit' ? 0.4 : 1); SPILL.visible = SPILL.opacity > 0.004 // night: lamplit walls and window light on the grass
  })
  return null
}

const _wx = new THREE.Vector3(), _wy = new THREE.Vector3(), _wz = new THREE.Vector3(), _wm = new THREE.Matrix4(), _wn = new THREE.Vector3(), _wf = new THREE.Vector3()

// worn footpaths: each village door to the nearest point of the main path, plus the tamped earth of the square.
// Baked into the terrain's vertex colours (no extra geometry); noisy edges so they read as trodden, not drawn.
let WORN = null
function wornAt(v) {
  if (!WORN) { WORN = []; const pts = []; for (let i = 0; i < 600; i++) pts.push(pathDir(i / 600 * Math.PI * 2).normalize())
    HOUSES.forEach((h, i) => { if(woodland && i===10){ WORN.push([onHouse(10,.066,.54),woodAt(1.12,-1.92),.193]); return } if (i > 2 && CATALOG_HOUSES[i]) return; const a = woodland && i===9 ? onHouse(9,-.13,.49) : onHouse(i, 0, 0.42); let best = pts[0]; for (const p of pts) if (p.distanceTo(a) < best.distanceTo(a)) best = p; if (best.angleTo(a) * R < 2.2) WORN.push([a, best]) })
    if (!OLD_WORLD) WORN.push([SLOTS.gate.n, SLOTS.bus.n])
  }
  let w = 0; const nz = 0.75 + 0.25 * Math.sin(v.x * 140 + v.y * 60) * Math.sin(v.z * 120)
  for (const [a, b, width = .075] of WORN) { const ab = _wv.copy(b).sub(a), t = Math.max(0, Math.min(1, _wv2.copy(v).sub(a).dot(ab) / ab.lengthSq())), d = _wv2.copy(a).addScaledVector(ab, t).distanceTo(v) * R; const hw = width * (1 - 0.3 * Math.sin(t * 9)); if (d < hw * 1.8) w = Math.max(w, (1 - d / (hw * 1.8)) * 1.2 * nz) }
  return w
}
const _wv = new THREE.Vector3(), _wv2 = new THREE.Vector3()
// the square's ground: full tamped earth to SQUARE_R, then a ragged fade into the grass (low-frequency wobble so the edge
// reads as worn, not drawn as a circle)
// the tamped earth under the square's tiles: full well inside the rim, giving way to grass in the outer joints and in a few patches
function squareEarth(v) { const sd = v.angleTo(SQUARE_C) * R; if (sd > SQUARE_R + 0.6) return 0
  return Math.max(0, Math.min(1, (squareEdge(v) - 0.05 - sd) / 0.7)) * (1 - Math.max(0, Math.sin(v.x * 61 + v.y * 23) * Math.sin(v.z * 57 - v.x * 31) - 0.25)) }
// look A (2026-11-25 spec): one welded mesh, smooth on grass and faceted on rock, warm greens from her yard, shaded with
// the props' warm ramp (same bytes as RAMP in props/kit.js, copied so kit.js stays out of the startup chunk)
const WARM_RAMP = (() => { const t = new THREE.DataTexture(new Uint8Array([196, 150, 140, 255, 236, 212, 196, 255, 255, 255, 255, 255]), 3, 1, THREE.RGBAFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t })()
function groundPaint(grassColour) {
  const sand = C('#d9bf86'), sqEarth = C('#edd3a0'), marketGrass = C('#acc377'), bank = C('#6aa95a'), worn = C('#c7cf86'), soil = C('#c08552'), wetStone = C('#77736a'), bankSoil = C('#000'), bed = C('#4e7f7a')
  return (v, tmp, h) => {
    grassColour(v, tmp, h)
    const marketDistance = v.angleTo(SQUARE_C) * R
    if (marketDistance < MARKET_LANDSCAPE_R) tmp.lerp(marketGrass, 0.38 * (1 - ss(3.4, MARKET_LANDSCAPE_R, marketDistance)))
    const sn = streamNear(v), gap = sn.d - sn.half
    if (gap < 0.3) { if (gap < 0) tmp.copy(bed); else if (keeperRockiness(v) < .1) tmp.lerp(bank, .28 * (1 - gap / .3)); /* turf to the edge (bankEdge.js) */ else if (gap < 0.07) tmp.lerp(bankSoil.copy(soil).lerp(wetStone, keeperRockiness(v)), 0.85); /* wet stone under Keeper's Peak */ else tmp.lerp(bank, 0.5 * (1 - (gap - 0.07) / 0.23)) }
    { const wd = wornAt(v); if (wd > 0) tmp.lerp(wd > 0.55 ? sand : worn, Math.min(0.75, wd)) }
    { const se = squareEarth(v); if (se > 0) tmp.lerp(sqEarth, 0.88 * se * (0.85 + 0.15 * Math.sin(v.x * 210 + v.z * 170))) } // the market square's tamped earth, under the tiles (world/Square.jsx)
    zoneColour(v, tmp, h)
  }
}
function Ground({ onDown }) { return <group onPointerDown={onDown}>{OLD_WORLD ? <LegacyGround /> : <ShapedGround />}</group> }
function ShapedGround() {
  // look A's builder loads in its own chunk right after startup; then the plain ground draws, and with carved banks on
  // the finer band is built in an idle slot (~0.75 s of work in node) and swapped in, ideally under the title card
  const L = useLook(), idle = useIdleSlot(-2)
  const [orbit, setOrbit] = useState(VIEW.mode === 'orbit')
  useEffect(() => subscribeView(mode => setOrbit(mode === 'orbit')), [])
  const build = (fine) => { const g = L.buildGround({ fine, paint: groundPaint(L.grassColour), isRock: rockAt, rockPaint: rockify }); if(peak.site)peak.site.carvePond(g); if(railTerrain)gradeGround(g,new THREE.Vector3()); const chunks = L.chunkGround(g, fine && !TOUCH && !!pilotNames); g.dispose(); return chunks }
  // The covered touch start already waits for the final ground. Only desktop
  // orbit needs the temporary coarse mesh once fine banks are ready.
  const coarse = useMemo(() => L && !(startup.mobile && SHORE_FINE) ? build(false) : null, [L])
  const fine = useMemo(() => L && SHORE_FINE && idle ? build(true) : null, [L, idle])
  const chunks = orbit && !TOUCH ? coarse : fine || coarse
  useEffect(() => () => coarse?.forEach(g => g.dispose()), [coarse])
  useEffect(() => () => fine?.forEach(g => g.dispose()), [fine])
  useEffect(() => { if (L && (fine || !SHORE_FINE)) { window.__groundReady = true; bootStage('ground', 1) } }, [L, fine])
  const mat = useMemo(() => L && L.bankEdge(openPondInGround(inkRim(paint(new THREE.MeshToonMaterial({ color: '#ffffff', vertexColors: true, gradientMap: WARM_RAMP }), 0.06, true, 1.6)))), [L])
  return <>{chunks?.map((g, i) => <mesh receiveShadow key={i} geometry={g} material={mat} />)}</>
}
function LegacyGround() {
  const geo = useMemo(() => {
    const g = new THREE.IcosahedronGeometry(R, 64); const p = g.attributes.position, v = new THREE.Vector3(), cols = []
    const a = C('#9fd17a'), b = C('#7fbf6a'), c = C('#c8e08a'), sand = C('#d9bf86'), bank = C('#5f9a5e'), worn = C('#c7cf86'), mud = C('#8f7d5c'), bed = C('#4e7f7a'), tmp = new THREE.Color()
    // the icosphere is non-indexed (~6 copies of each point): shade each unique point once
    const seen = new Map()
    for (let i = 0; i < p.count; i++) {
      const key = Math.round(p.getX(i) * 1e4) + ',' + Math.round(p.getY(i) * 1e4) + ',' + Math.round(p.getZ(i) * 1e4), hit = seen.get(key)
      if (hit) { cols.push(hit[0], hit[1], hit[2]); p.setXYZ(i, hit[3], hit[4], hit[5]); continue }
      v.fromBufferAttribute(p, i).normalize(); const hh = height(v)
      const w = Math.sin(v.x * 6 + v.y * 4) * Math.sin(v.z * 5 - v.y * 3)
      tmp.copy(a).lerp(b, w * 0.5 + 0.5).lerp(c, Math.max(0, Math.sin(v.x * 11 + v.z * 9) * Math.sin(v.y * 13)) )
      const sn = streamNear(v), gap = sn.d - sn.half // round6: world units outside the river's edge (<0 = under water)
      if (gap < 0.3) { if (gap < 0) tmp.copy(bed); else if (gap < 0.07) tmp.lerp(mud, 0.85); else tmp.lerp(bank, 0.8 * (1 - (gap - 0.07) / 0.23)) }
      const dp = distToCurve(v, pathDir, 300); if (dp < 0.05 * K) tmp.lerp(sand, 0.8 * (1 - dp / (0.05 * K)))
      if (dp < 0.1 * K && dp >= 0.05 * K) tmp.lerp(worn, 0.35 * (1 - (dp - 0.05 * K) / (0.05 * K)) * (0.6 + 0.4 * Math.sin(v.x * 90 + v.z * 70))) // trampled verge
      { const wd = wornAt(v); if (wd > 0) tmp.lerp(wd > 0.55 ? sand : worn, Math.min(0.75, wd)) }
      zoneColour(v, tmp, hh); cols.push(tmp.r, tmp.g, tmp.b); v.multiplyScalar(R + hh - (gap < 0.04 ? 0.03 + 0.11 * ss(0.04, -0.3, gap) : 0)); p.setXYZ(i, v.x, v.y, v.z); seen.set(key, [tmp.r, tmp.g, tmp.b, v.x, v.y, v.z])
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); g.computeVertexNormals(); { const nr = g.attributes.normal, cl = g.attributes.color, nv = new THREE.Vector3(), pv = new THREE.Vector3(), cc = new THREE.Color(); for (let i = 0; i < p.count; i++) { pv.fromBufferAttribute(p, i).normalize(); nv.fromBufferAttribute(nr, i); cc.fromBufferAttribute(cl, i); rockify(pv, nv, cc); cl.setXYZ(i, cc.r, cc.g, cc.b) } } return g
  }, [])
  // no inverted hull on the terrain (it doubled ~82k tris): ink is drawn in its own shader instead (inkRim)
  return <mesh geometry={geo} material={useMemo(() => inkRim(paint(toon('#ffffff', { vertexColors: true }), 0.09, true, 1.6)), [])} />
}

// ship trim: Path / Stream ribbons (+ their shaders) live in the riverProps lazy chunk now (startup index -~2 KB gz)
const PathLazy = lazy(() => import('./riverProps.jsx').then(m => ({ default: m.Path }))), StreamLazy = lazy(() => import('./riverProps.jsx').then(m => ({ default: m.Stream })))
const BankRocksLazy = lazy(() => import('./world/BankRocks.jsx')), CoastLifeLazy = lazy(() => import('./world/CoastLife.jsx'))
const RiverStonesLazy = lazy(() => import('./riverProps.jsx').then(m => ({ default: m.RiverStones })))

// Keeper's Peak: the rock she stands on and the faces she cannot climb (world/keeperFloor.js, fetched near the peak)
let KF = null, kfLoading = false
const nearKeeper = (n) => !OLD_WORLD && KEEPER_SUMMIT.dot(n) > .76
function loadKeeperFloor() { if (KF || kfLoading || OLD_WORLD) return; kfLoading = true; import('./world/keeperFloor.js').then(m => { m.keeperGrid(); addBlockers('keeperCourt', m.keeperColliders()); KF = m }) }
const floorLift = (n, platform=stationLevel(n)) => platform!==null ? platform-height(n) : pierLift(n) + harbourLift(n) + museumLift(n) + bridgeLift(n) + ropeLift(n) + (KF ? KF.keeperLift(n) : 0)

const DM = { plank: paint(toon('#b07a4f'), 0.18, true, 12), rail: toon('#8a5a3c'), cloth: ['#ffffff', '#f59ab0', '#8fc3e8', '#ffd36e'].map(c => toon(c, { side: THREE.DoubleSide })), rope: toon('#e8dcc0'), red: toon('#d9534f'), soil: paint(toon('#8a6248'), 0.2, true, 14), cabbage: toon('#8fcf6a'), carrot: toon('#ef8a3c'), fence: toon('#f3e6cc'), stone: paint(toon('#c9c0b2'), 0.15, true, 15), moss: toon('#7fae5f'), cat: toon('#f2a65a'), catW: toon('#fff4e6'), dark: toon('#3a2e2a'), sign: toon('#ffd36e'), curtains: ['#f59ab0', '#8fc3e8', '#fff1c9', '#b8e0a8'].map(c => toon(c)), smoke: toon('#f4f1ee', { transparent: true, opacity: 0.85 }), wing: wings }

// ship trim: Bridge + Laundry moved to the riverProps lazy chunk (App-only helpers passed as props)
const BridgeLazy = lazy(() => import('./riverProps.jsx').then(m => ({ default: m.Bridge }))), LaundryLazy = lazy(() => import('./riverProps.jsx').then(m => ({ default: m.Laundry })))

const CatLazy = lazy(() => import('./riverProps.jsx').then(m => ({ default: m.Cat }))) // ship trim: lazy chunk

const MailboxLazy = lazy(() => import('./riverProps.jsx').then(m => ({ default: m.Mailbox }))) // r7-ship: lazy (startup budget)

function VegPatch({ i }) {
  const n = onHouse(i, 0.05, -0.75)
  const { pickets, cabb, carrots } = useMemo(() => {
    const p0 = place(n, 0, houseSpin(i)), pickets = [], cabb = [], carrots = []
    const at = (x, z, lift, s) => { const d = p0.pos.clone().add(new THREE.Vector3(x, 0, z).applyQuaternion(p0.q)).normalize(); return { ...place(d, lift, houseSpin(i)), s } }
    for (let k = 0; k <= 12; k++) { const x = -0.36 + k * 0.06; pickets.push(at(x, -0.24, 0, 1), at(x, 0.24, 0, 1)) }
    for (let k = 1; k < 8; k++) { const z = -0.24 + k * 0.06; pickets.push(at(-0.36, z, 0, 1), at(0.36, z, 0, 1)) }
    for (let r = 0; r < 3; r++) for (let k = 0; k < 5; k++) (r === 1 ? carrots : cabb).push(at(-0.24 + k * 0.12, -0.12 + r * 0.12, r === 1 ? 0.03 : 0.035, 0.8 + rnd() * 0.4))
    return { pickets, cabb, carrots }
  }, [])
  const geos = useMemo(() => { const pk = new THREE.BoxGeometry(0.018, 0.12, 0.012); pk.translate(0, 0.06, 0); const cb = new THREE.IcosahedronGeometry(0.035, 1); cb.scale(1, 0.8, 1); const ct = new THREE.ConeGeometry(0.018, 0.05, 6); ct.translate(0, 0.02, 0); return { pk, cb, ct } }, [])
  return <>
    <Surface n={n} lift={0.0} spin={houseSpin(i)}><mesh position={[0, 0.012, 0]} material={DM.soil}><boxGeometry args={[0.66, 0.03, 0.42]} /></mesh></Surface>
    <Instanced items={pickets} geo={geos.pk} mat={DM.fence} />
    <Instanced items={cabb} geo={geos.cb} mat={DM.cabbage} />
    <Instanced items={carrots} geo={geos.ct} mat={DM.cabbage} />
  </>
}

function Stones() {
  const items = useMemo(() => { const a = []; for (let i = 1; i < 6; i++) for (let k = 0; k < 4; k++) { const d = onHouse(i, (k % 2 ? 0.04 : -0.04), 0.4 + k * 0.13); a.push({ ...place(d, 0.0, rnd() * 3), s: 0.85 + rnd() * 0.3 }) } return a }, [])
  const geo = useMemo(() => { const g = new THREE.CylinderGeometry(0.055, 0.06, 0.025, 9); g.scale(1, 1, 0.8); return g }, [])
  return <Instanced items={items} geo={geo} mat={DM.stone} />
}

const ShrineLazy = lazy(() => import('./riverProps.jsx').then(m => ({ default: m.Shrine }))) // ship trim: lazy chunk

const BusStopLazy = lazy(() => import('./riverProps.jsx').then(m => ({ default: m.BusStop }))) // r7: lazy (startup budget)

const HGEO = new Map()
const houseVariant = (i) => { const k = `${i % 3}|${i % 2}|${i % 4}`; let g = HGEO.get(k); if (!g) HGEO.set(k, g = houseGeos({ w: 0.55 + (i % 3) * 0.1, tall: i % 2 ? 0.55 : 0.45, roof: ['#d9655b', '#5f8fc4', '#e8a24a', '#c97b9a'][i % 4], wall: i % 2 ? '#fbf3e4' : '#f2e2c4', curtain: ['#f59ab0', '#8fc3e8', '#fff1c9', '#b8e0a8'][i % 4], seed: i % 4 })); return g }
const HM = { shell: paint(toon('#ffffff', { vertexColors: true }), 0.1, true, 6), detail: paint(toon('#ffffff', { vertexColors: true }), 0.12, false, 9) }
const HOUSE_LIFT = -0.02
function Moss() { // moss cushions on the tile rows (follow the roof slope) and at the wall foot
  const items = useMemo(() => { const a = []; HOUSES.forEach((hn, i) => { if (i === 0 || (woodland && i===10) || CATALOG_HOUSES[i]) return; const start=a.length, w = 0.55 + (i % 3) * 0.1, tall = i % 2 ? 0.55 : 0.45, half = 0.335, ridge = tall + 0.31, eave = tall - 0.015, ang = Math.atan2(ridge - eave, half), p = place(hn, HOUSE_LIFT, houseSpin(i))
    ;[[-0.3, 0.72, 1], [0.22, 0.86, 1], [0.05, 0.62, -1], [-0.18, 0.9, -1]].forEach(([x, u, sd], k) => { if ((i + k) % 3 === 2) return; const pos = p.pos.clone().add(new THREE.Vector3(x * w, ridge - (ridge - eave) * u + 0.03 + k * 0.002, sd * half * u).applyQuaternion(p.q)); a.push({ pos, q: p.q.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(sd * ang, 0, 0))).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, rnd() * 6, 0))), s: 0.6 + rnd() * 0.5, c: C('#7fae5f').lerp(CC('#a8c86a'), rnd()) }) })
    // The catalog roof carries moss. Preserve the shared random sequence.
    if(woodland && i===9)a.length=start
  }); return a }, [])
  const geo = useMemo(() => { const g = new THREE.IcosahedronGeometry(0.06, 1); g.scale(1, 0.3, 0.8); return g }, [])
  return <Instanced items={items} geo={geo} mat={useMemo(() => toon('#ffffff'), [])} />
}
const CHIMNEYS = HOUSES.map((hn, i) => { if (CATALOG_HOUSES[i] || (woodland && i===9) || (!OLD_WORLD && (i===7||i===8))) return null /* the square's cottages smoke in world/Square.jsx */; const p = place(hn, HOUSE_LIFT, houseSpin(i)), c = i === 0 ? new THREE.Vector3(...CHIMNEY_TOP) : woodland && i===10 ? new THREE.Vector3(-.424,.92,-.173) : houseVariant(i).chimney; return { top: p.pos.clone().add(c.clone().applyQuaternion(p.q)), up: p.n } }).filter(Boolean)
// Rough try-out (?fishing=hands): over her shoulder, with her and the float always both in frame.
// yaw: degrees round from straight behind her, negative is the side of the hand that winds. up: how steeply we look down.
// The first view with clear ground, and nothing between it and the float, is used.
const HANDCAM = { yaws: [-54, -42, -66, -30, 48, 36, 62, -16, 20], ups: [.5, .68, .88, 1.1, 1.3], min: 1.75, max: 4.1, wide: .74, tall: .6, aim: .5 }
if (typeof window !== 'undefined') window.__handCam = HANDCAM
const HZ = { k: 0, cast: null, yaw: 0, up: .5, dist: 0, float: new THREE.Vector3(), at: new THREE.Vector3(), mid: new THREE.Vector3(), look: null }
const _hz = new THREE.Vector3(), _hr = new THREE.Vector3(), _hu = new THREE.Vector3(), _hp = new THREE.Vector3(), handProbe = new THREE.Vector3()
const handDir = (out, yaw, up) => out.crossVectors(P.wUp, P.wFwd).multiplyScalar(-Math.sin(yaw)).addScaledVector(P.wFwd, -Math.cos(yaw)).multiplyScalar(Math.cos(up)).addScaledVector(P.wUp, Math.sin(up))
// how far back along _hz the camera must be for a point beside HZ.mid to stay inside the frame
function handReach(camera, point, pad) {
  const tall = Math.tan(camera.fov * Math.PI / 360), wide = tall * camera.aspect
  _hp.copy(point).sub(HZ.mid)
  return _hp.dot(_hz) + Math.max((Math.abs(_hp.dot(_hr)) + pad) / (wide * HANDCAM.wide), (Math.abs(_hp.dot(_hu)) + pad) / (tall * HANDCAM.tall))
}
function handFrame(camera, yaw, up) {
  handDir(_hz, yaw, up); _hr.crossVectors(P.wUp, _hz).normalize(); _hu.crossVectors(_hz, _hr)
  HZ.mid.copy(P.wPos).addScaledVector(P.wUp, .2).lerp(HZ.float, HANDCAM.aim)
  const her = Math.max(handReach(camera, handProbe.copy(P.wPos).addScaledVector(P.wUp, .42), .1), handReach(camera, P.wPos, .06))
  return THREE.MathUtils.clamp(Math.max(her, handReach(camera, HZ.float, .22)), HANDCAM.min, HANDCAM.max)
}
// Solid scenery near this cast, gathered once when it starts. Water, ink hulls, glows and she herself never count.
const HRAY = new THREE.Raycaster(), HBALL = new THREE.Sphere()
function handScenery(world) {
  const near = [...OCC]
  world.parent.traverseVisible(o => {
    if (!o.isMesh || o.isSkinnedMesh || !o.geometry?.attributes.position) return
    const m = Array.isArray(o.material) ? o.material[0] : o.material
    if (!m || m.transparent || m.side === THREE.BackSide || m.isShaderMaterial || m.depthWrite === false) return
    if (o.isInstancedMesh) { if (!o.boundingSphere) o.computeBoundingSphere(); HBALL.copy(o.boundingSphere) }
    else { if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); HBALL.copy(o.geometry.boundingSphere) }
    HBALL.applyMatrix4(o.matrixWorld)
    if (HBALL.radius < .08) return // the float, pebbles, petals
    if (HBALL.radius > R * .8 || HBALL.center.distanceTo(HZ.mid) > HBALL.radius + HANDCAM.max) return
    if (HBALL.center.distanceTo(P.wPos) < .55 && HBALL.radius < .5) return // her, her rod and her pet
    near.push(o)
  })
  return near
}
function handHidden(world, near, from, eye) {
  for (let t = .05; t <= 1; t += .08) { world.worldToLocal(handProbe.copy(from).lerp(eye, t)); if (handProbe.length() - R - height(handProbe.normalize()) < .02) return true }
  _hp.copy(eye).sub(from); HRAY.far = _hp.length() + .1; HRAY.near = 0; HRAY.camera = null; HRAY.set(from, _hp.normalize())
  return HRAY.intersectObjects(near, false).length > 0
}
// One view is tried per frame while she gets ready, best kept so far, so a cluttered shore never stalls the game.
function handLook(world, camera) {
  const L = HZ.look, count = HANDCAM.yaws.length
  if (!L || L.i >= HANDCAM.ups.length * count) return
  if (!L.near) { HZ.mid.copy(HZ.float); L.near = handScenery(world); return }
  const yaw = HANDCAM.yaws[L.i % count] * Math.PI / 180, up = HANDCAM.ups[Math.floor(L.i / count)], near = L.near
  const dist = handFrame(camera, yaw, up); L.eye.copy(HZ.mid).addScaledVector(_hz, dist); L.i++
  // The fish matters most, then the water she draws it through, then she herself.
  let bad = handHidden(world, near, L.from.copy(HZ.float).addScaledVector(P.wUp, .05), L.eye) ? 4 : 0
  if (bad < L.best) bad += handHidden(world, near, L.from.copy(HZ.float).lerp(P.wPos, .35).addScaledVector(P.wUp, .08), L.eye) ? 2 : 0
  if (bad < L.best) bad += handHidden(world, near, L.from.copy(P.wPos).addScaledVector(P.wUp, .3), L.eye) ? 1 : 0
  if (bad < L.best) { L.best = bad; HZ.yaw = yaw; HZ.up = up }
  if (!bad) L.i = 1e9
  HANDCAM.found = { yaw: Math.round(HZ.yaw * 57.3), up: HZ.up, bad: L.best, near: near.length, tries: L.i }
}
const FZ = { k: 0, side: 1 }, FZ_ACTS = { water: 0.7, net: 0.6 } // tool-camera blend (see the follow camera)
// meadow camera shots (world/MeadowLife.jsx and the mill bench set window.__camShot to one of these, null to let go):
// the camera eases from the follow view to a point `back` behind her (negative: in front) and `up` above her, looking
// at a point `ahead` of her and `lookUp` above her ('w' is the camera heading, swung behind her by __camBehind)
const SHOTS = { root:{back:-1.42,side:.58,up:.68,ahead:0,lookUp:.38,fov:42}, sail: {back:2.75,up:2.37,ahead:.8,lookUp:.08,fov:43}, lookout: { back: 1.85, side: .56, up: 1.1, ahead: 1.8, lookUp: .04 }, bench: { back: -1.1, side: 1.25, up: 0.42, ahead: 0, lookUp: 0.24 }, kite: { back: 3.6, up: 1.0, ahead: 1.5, lookUp: 1.15, fov: 48 }, lie: { back: -0.9, up: 1.8, side: 0.35, ahead: 0, lookUp: 0.05 }, sky: { back: 0.4, up: 0.38, side: 0, ahead: 3, lookUp: 0.55 } } // (fov 30: framed to keep her and the kite / the sky in shot)
const SKY = { tilt:0, rest:{}, k: 0, shot: SHOTS.bench, hold: 0, fov0: 0 } // fov: a wider lens for that shot (the kite and her both in view)
const SmokeLazy = lazy(() => import('./riverProps.jsx').then(m => ({ default: m.Smoke }))) // r7-ship: lazy (startup budget)

function Butterflies() {
  if (typeof window !== 'undefined' && !window.__bfly) window.__bfly = { updates: 0, resting: true, resumed: false }
  const bs = useMemo(() => Array.from({ length: 16 }, (_, i) => ({ base: (i < 10 ? VILLAGE.clone().add(randDir().multiplyScalar(0.35)) : randDir()).normalize(), ph: rnd() * 6, ax: randDir(), m: DM.wing[i % 4] })), [])
  const refs = useRef([]), root = useRef(), awake = useRef(false)
  useFrame(() => {
    const step = butterflyFrame(T.night, awake.current)
    const g0 = root.current
    if (!step.update) {
      if (awake.current) { awake.current = false; if (g0) g0.visible = false }
      if (window.__bfly) window.__bfly.resting = true
      return
    }
    const waking = !awake.current
    awake.current = true
    if (g0) g0.visible = true
    const t = wind.time.value
    const stat = window.__bfly || (window.__bfly = { updates: 0, resting: false })
    stat.updates++; stat.resting = false; stat.resumed = waking; stat.list = refs.current // her life layer looks at / dodges these
    bs.forEach((b, i) => { const g = refs.current[i]; if (!g) return; const a = butterflyAngle(t, b.ph); const n = _wn.copy(b.base).applyAxisAngle(b.ax, Math.sin(a) * 0.08).applyAxisAngle(b.base, a * 0.6).normalize(); const n2 = _wf.copy(b.base).applyAxisAngle(b.ax, Math.sin(a + 0.02) * 0.08).applyAxisAngle(b.base, (a + 0.02) * 0.6).normalize(); const f = n2.sub(n).normalize(); g.position.copy(n).multiplyScalar(R + height(n) + 0.22 + Math.sin(t * 2 + i) * 0.06); g.quaternion.setFromRotationMatrix(_wm.makeBasis(_wx.crossVectors(n, f), n, f)); flap(g,t,i) })
  })
  return <group ref={root} visible={false}>{bs.map((b, i) => <group key={i} ref={el => refs.current[i] = el} scale={BUTTERFLY_SPAN / .092}><ButterflyWings material={b.m}/></group>)}</group>
}

function Seeds() {
  const { geo, mat } = useMemo(() => {
    const N = 160, p = [], s = []; for (let i = 0; i < N; i++) { p.push(...randDir().toArray()); s.push(rnd()) }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.setAttribute('seed', new THREE.Float32BufferAttribute(s, 1))
    const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: wind.time, uD: { value: 1 } },
      vertexShader: `attribute float seed; uniform float uTime; varying float vA; void main(){ float u = fract(uTime*.03 + seed); vec3 p = normalize(position + vec3(sin(uTime*.2+seed*9.),0.,cos(uTime*.17+seed*7.))*.15*u) * (${R.toFixed(1)} + .1 + u*1.6); p += vec3(sin(uTime*1.3+seed*20.), cos(uTime*1.1+seed*13.), 0.)*.03; vA = smoothstep(0.,.1,u)*smoothstep(1.,.7,u); vec4 mv = modelViewMatrix*vec4(p,1.); gl_PointSize = 40./-mv.z; gl_Position = projectionMatrix*mv; }`,
      fragmentShader: `uniform float uD; varying float vA; void main(){ vec2 q = gl_PointCoord-.5; float d = length(q); float a = smoothstep(.5,.15,d)*.5 + smoothstep(.12,.0,d)*.6; float rays = .5+.5*cos(atan(q.y,q.x)*8.); a *= mix(.6,1.,rays); gl_FragColor = vec4(vec3(1.,.99,.94), a*vA*uD); }` })
    return { geo, mat }
  }, [])
  useFrame(() => { mat.uniforms.uD.value = 0.9 * (1 - T.night) })
  return <points geometry={geo} material={mat} />
}

function Wildflowers() {
  const { heads, stems } = useMemo(() => {
    const heads = [], stems = [], fc = ['#fff4f0', '#ffd36e', '#f59ab0', '#c9b3ff', '#ff9a7a', '#a8d8ff'].map(C)
    for (let i = 0; i < 2000 * DENS * (TOUCH ? 0.35 : 0.7); i++) { const n = randDir(); if (busy(n) || onBridge(n) || zoneWet(n)) continue; const s = 0.7 + rnd() * 0.6, p = place(n, 0, rnd() * 6); stems.push({ ...p, s }); heads.push({ ...place(n, 0.075 * s), s, c: fc[Math.floor(rnd() * 6)] }) }
    return { heads: heads.filter(keepWildPlant), stems: stems.filter(keepWildPlant) }
  }, [])
  const geos = useMemo(() => { const st = new THREE.CylinderGeometry(0.004, 0.005, 0.075, 3); st.translate(0, 0.0375, 0); const hd = new THREE.IcosahedronGeometry(0.022, 0); hd.scale(1, 0.6, 1); return { st, hd } }, [])
  const mats = useMemo(() => ({ st: windify(toon('#6aa65a'), 9), hd: toon('#ffffff') }), [])
  return VEG_OLD ? <><Instanced items={stems} geo={geos.st} mat={mats.st} /><Instanced items={heads} geo={geos.hd} mat={mats.hd} /></> : null // old wildflowers (layout kept, see Vegetation)
}

function Details() {
  return <>
    {<Suspense fallback={null}>{BRIDGES.map((b, i) => <BridgeLazy key={i} b={b} Basis={Basis} DM={DM} />)}</Suspense>}
    <Suspense fallback={null}><LaundryLazy Basis={Basis} DM={DM} SPOTS={SPOTS} /><CatLazy Basis={Basis} DM={DM} SPOTS={SPOTS} /><ShrineLazy Basis={Basis} DM={DM} SPOTS={SPOTS} /></Suspense><Suspense fallback={null}><BusStopLazy DM={DM} SPOTS={SPOTS} /></Suspense><Moss /><Suspense fallback={null}><SmokeLazy DM={DM} CHIMNEYS={CHIMNEYS} /></Suspense><Butterflies /><Seeds /><Wildflowers /><Stones />
    <Suspense fallback={null}>{[0, 1, 3, 4].map(i => <MailboxLazy key={i} i={i} DM={DM} onHouse={onHouse} spin={houseSpin(i)} at={i === 0 ? YARD.mailbox : CATALOG_HOUSES[i] ? [-0.66, 0.5] : null} />)}</Suspense>
    <VegPatch i={4} /><VegPatch i={5} />
  </>
}

const busy = (n) => onSlot(n, 0.2) || EXTRA_BUSY.some(e => e.distanceTo(n) < 0.1 * K) || SPOTS.view1.distanceTo(n) < 0.2 * K || SPOTS.view2.distanceTo(n) < 0.16 * K || SCATTER_HOUSES.some(h => h.distanceTo(n) < 0.12 * K) || MILLS.some(m => m.distanceTo(n) < 0.12 * K) || zoneBusy(n) || distToCurve(n, pathDir, 140) < 0.05 * K || streamDist(n) < 0.06 * K

const tc = ['#5fae63', '#7cc26a', '#4f9a5e', '#9ccf6a'].map(C)
const TREES = [], FIRS = []
for (let i = 0; i < 700 * DENS; i++) { const n = randDir(); const cl = Math.sin(n.x * 4 + 1) * Math.sin(n.z * 3 - n.y * 2); if (cl < 0.1 || busy(n)) continue; const fir = rnd() < 0.4; (fir ? FIRS : TREES).push({ ...place(n, -0.02, rnd() * 6), s: 0.45 + rnd() * 0.35, c: tc[i % 4].clone().multiplyScalar(0.9 + rnd() * 0.2) }) }
for (const A of [TREES, FIRS]) for (let i = A.length - 1; i >= 0; i--) if (A[i].n.angleTo(HOUSES[0]) * R < 2.6) A.splice(i, 1) // her fenced yard stays clear
const HOME_RS = R + height(HOUSES[0]) // the ground's radius at Home (it sits on a hill): yard sizes in world units -> angles
const HOME_YARD_R = 2.4 // covers the fence oval and leaves room for plants' outer leaves
const outsideHomeYard = (n) => n.angleTo(HOUSES[0]) * HOME_RS > HOME_YARD_R
const marketLandscapeDot = Math.cos(MARKET_LANDSCAPE_R / R)
// The market has its own studio plantings. Filter after scattering to preserve the seed outside it.
const outsideMarket = (n) => OLD_WORLD || n.dot(SQUARE_C) < marketLandscapeDot
const keepWildPlant = ({ n }) => outsideMarket(n)
// today's colliders (old trees): the gathering spots are laid out against these, so they never move (World.jsx layout)
const MARKET_OBSTACLES = OLD_WORLD ? {scenery: [], fixtures: []} : marketObstacles()
const MARKET_NAV = [...MARKET_OBSTACLES.fixtures, ...MARKET_OBSTACLES.scenery,
  { n: COOK.stove, fwd: COOK.fwd, side: new THREE.Vector3().crossVectors(COOK.stove, COOK.fwd), hw: .10, hd: .10 }]
const MARKET_SCENERY_COLLIDERS = MARKET_OBSTACLES.scenery.flatMap(o => {
  const count = Math.max(1, Math.ceil(o.hw / .09))
  return Array.from({length: count}, (_, i) => ({n: o.n.clone().addScaledVector(o.side, ((2*i+1)/count-1)*o.hw/R).normalize(), r: Math.max(.10, o.hd)/R}))
})
// a villager's way from one spot to the next, round every blocker near the line (world/blockers.js). The blockers the
// goal itself stands in (a bench seat, a stool, the dock) are the ones being used: walked into, not round.
function routeVillager(from, to, skip = usedBy(to, { who: 'villager' }), returning=false) {
  const coastPath=shoreRoute(from,to); if(coastPath)return coastPath
  const route = (a, b) => navRoute(a, b, { skip, who: 'villager' })
  const walk=northernRoute(from,to,route) || (returning&&marketReturn(from,to,route))
  if(walk)return walk
  return peak.site && (nearKeeper(from) || nearKeeper(to)) ? peak.site.descentRoute(from, to, route) : route(from, to)
}
const OLD_COLLIDERS = [...SCATTER_HOUSES.map((n, i) => ({ n, r: i === 0 ? YARD.houseR / HOME_RS : CATALOG_HOUSES[i] ? 0.52 / R : 0.085 * K })), ...yardColliders().slice(1).map(([x, z, r]) => ({ n: onHouse(0, x, z), r: r / HOME_RS })), ...MILLS.map(n => ({ n, r: 0.065 * K })), ...[...TREES, ...FIRS].map(t => ({ n: t.n, r: (0.03 + 0.02 * t.s) * K })), ...ZONE_COLLIDERS, ...MARKET_SCENERY_COLLIDERS, ...(OLD_WORLD ? [] : slotColliders())]
const spotBlocked = (n) => OLD_COLLIDERS.some(c => n.angleTo(c.n) < c.r + 0.012) || streamDist(n) < 0.07 * K || distToCurve(n, pathDir, 140) < 0.035 * K || SCATTER_HOUSES.some(h => h.angleTo(n) < 0.14 * K)
// The meadow (world/meadowLayout.js): no trees stand in the heart of the tall-grass field (the groves further out stay,
// as islands the grass flows round), and no small plants grow under the grass. Both are filtered after placement, so nothing else on the planet moves.
const inMeadowField = (n, pad = 0) => !OLD_WORLD && inField(n, pad)
const inMeadowHeart = (n) => !OLD_WORLD && (inTreeClear(n) || (!outsideGrove(n)))
const outsideMeadowGrass = (n) => OLD_WORLD || (!underGrass(n) && outsideGrove(n))
// the house-style trees, placed by region with their own seed (world/treeLayer.js), kept off every gathering spot (laid
// out here exactly as World.jsx will: same blocked test, her spawn as the showcase direction)
const WILD = TREES_OLD ? null : (() => {
  const spots = placeSpots(Zc, VILLAGE, (n) => spotBlocked(n) || seaDepth(n) > 0, SPAWN)
  const peak = REGIONS.find(g => g.id === 'peak'), zc = (id) => { const z = region(id); return new THREE.Vector3(z.x, z.y, z.z).normalize() }
  const trees = buildTrees({ seed: 20261130, R, around, targetCount: TREES.length + FIRS.length,
    regions: REGIONS.map(g => ({ id: g.id, c: zc(g.id), r: g.r })),
    ok: (n) => !busy(n) && !onBridge(n) && !SCATTER_HOUSES.some(h => h.angleTo(n) < 0.9 / R) /* crowns clear of roofs */, avoid: spots.map(sp => sp.n), avoidR: 0.6 / R, camphors: CAMPHORS.map(c => c.n),
    keepOut: [{ c: HOUSES[0], r: 2.6 / R }, { c: zc('peak'), r: peak.r * 0.3 }, { c: SQUARE_C, r: (SQUARE_R + 0.6) / R }, ...Object.values(SLOTS).filter(s => s.kind !== 'prop').map(s => ({ c: s.n, r: (s.r + 0.45) / R })), { c: SLOTS.bus.n, r: 0.75 / R }, // the market square, its stalls and houses, and the walk in from the path to its gate
      ...OPEN_PLOTS.map(o => ({ c: dir(o.lat, o.lon), r: o.r }))] })
  if (!OLD_WORLD) {
    // Transplant part of the puffy-tree grove beside the bakery into three gaps in the cottage row.
    const grove = studioSpot(-5.05, -.89)
    const cottageGaps = [[-2.68, -2.14], [-.15, -2.86], [-.18, -3.27], [2.60, -2.39], [2.78, -2.76]]
    const saplings = trees.wild.filter(t => t.id === 'treePuffy' && t.role === 'grove' && t.n.angleTo(grove) < 1.08 / R)
      .sort((a, b) => a.n.distanceToSquared(grove) - b.n.distanceToSquared(grove))
    saplings.slice(0, cottageGaps.length).forEach((tree, i) => tree.n.copy(studioSpot(...cottageGaps[i])))
  }
  const wild = thinWorldPlantings(trees.wild, t => t.role !== 'village' && t.n.angleTo(SQUARE_C) * R >= MARKET_LANDSCAPE_R + .8)
  // Keep a view across the working paddies and a clear walk up the mill spur.
  const farmEntrance = dir(.523,.656), millYard = millSite
  const landing = FARM_TRAIL.at(-1)
  const ridgeHut = around(zc('terraces'),Math.atan(ZONES.terraces.r*Math.hypot(landing.x,landing.y)),Math.atan2(landing.y,landing.x))
  const outsideFarm = ({n}) => OLD_WORLD || (n.angleTo(farmEntrance)*R > 1.08 && n.angleTo(millYard)*R > .72 && n.angleTo(ridgeHut)*R > 1.22 && !nearHutTrail(n, .42)) // .42: a crown's reach clear of the hut trail
  for (const tree of wild) { // trees on the carved approach to Keeper's Peak step aside onto the hillside
    const moved = besideKeeperTrail(tree.n, .6)
    if (moved !== tree.n && !busy(moved) && !underWater(moved)) tree.n.copy(moved)
  }
  const yardTreesClear = !OLD_WORLD ? coastGarden.filter(o => o.id === 'harbour-drying-rack' || o.id.startsWith('quay-')) : []
  const farmTrees = wild.filter(tree => !yardTreesClear.some(rack => tree.n.angleTo(rack.n)*R < rack.hw + .32) && !(!OLD_WORLD && tree.n.y < Math.sin(-.643) && tree.n.angleTo(Zc.harbour)<.502) && outsideMuseum(tree.n) && outsideFarm(tree) && outsideKeeperRocks(tree.n))
  for (const tree of farmTrees) {
    if (!villageBridgeBlend(tree.n) || distToCurve(tree.n, pathDir, 600) * R > .68) continue
    const bridge = BRIDGES[0]
    const side = Math.sign(tree.n.dot(bridge.side)) || 1
    const moved = tree.n.clone().addScaledVector(bridge.side, side * .72 / R).normalize()
    if (outsideMarket(moved) && !busy(moved) && !underWater(moved)) tree.n.copy(moved)
  }
  // Nothing solid on a walk line (docs/blocking-framework.md): trees step off the villagers' path loop, to just past
  // the widest walker's line (their offsets reach 0.05 either side of it), keeping to the side they stood on.
  const LOOP = Array.from({ length: 1440 }, (_, k) => pathDir(k / 1440 * Math.PI * 2).normalize())
  for (const tree of farmTrees) {
    const coast = !OLD_WORLD && tree.n.y < -.36 && tree.n.x>.69
    const need = coast ? .54 : (0.03 + 0.02 * tree.s) * K * R + 0.05 + 0.08
    let near = LOOP[0]; for (const p of LOOP) if (p.distanceToSquared(tree.n) < near.distanceToSquared(tree.n)) near = p
    if (near.angleTo(tree.n) * R >= need) continue
    const away = tree.n.clone().sub(near).projectOnPlane(near); if (away.lengthSq() < 1e-12) continue
    for (const side of [1, -1]) {
      const moved = near.clone().addScaledVector(away.normalize(), side * need / R).normalize()
      if (outsideMarket(moved) && !busy(moved) && !underWater(moved) && !onBridge(moved) && (!coast || distToCurve(moved,pathDir,1440)*R>.46)) { tree.n.copy(moved); break }
    }
  }
  for (let i = farmTrees.length - 1; i >= 0; i--) if (inMeadowHeart(farmTrees[i].n)) farmTrees.splice(i, 1) // after placement: nothing else moves
  // Keep seed placements for gathering and world generation. Only replace
  // the rendered woodland after those passes, alongside its live blockers.
  const grove = woodland ? groveTrees(spots,HOUSES) : []
  if (woodland) {
    const cottages = HOUSES.slice(9,11)
    for (let i=farmTrees.length-1;i>=0;i--) {
      const n=farmTrees[i].n
      if (n.angleTo(Zc.giant)*R<2.18 || cottages.some(h=>h.angleTo(n)*R<1)
        || nearWalk(n,.52) || grove.some(t=>t.n.distanceToSquared(n)<(.72/R)**2)
        || inNorthGround(n,1.05) || nearNorthWalk(n,.6)) farmTrees.splice(i,1) // the north wood is camphor only
    }
  }
  const kept = new Set(farmTrees)
  const byId = Object.fromEntries(Object.entries(trees.byId).map(([id, group]) => [id, group.filter(t => kept.has(t))]))
  if (woodland) {
    farmTrees.push(...grove)
    byId.treeCamphor = grove
  }
  // Add the lake groups after seeded placement. They share the wild tree trunk blockers.
  if (!OLD_WORLD) {
    const shore = [[1.34,.398,.66],[1.49,.379,.51],[1.65,.44,.83],[2.3,.39,.69],[2.48,.414,.8],[2.68,.366,.67],[2.88,.395,.89],[3.12,.38,.81],[3.28,.39,.55],[3.98,.349,.57],[4.15,.368,.99],[4.98,.404,.9],[5.09,.375,.49],[5.25,.35,.68]]
    const saplings = shore.map(([b,d,s]) => ({ n: around(Zc.lake,d,b), s }))
    saplings.push({n:museumPoint(-2.64,-.33),s:.51})
    for (const {n,s} of saplings) {
      if (fragmentBlocks.some(b=>b.n.angleTo(n)<b.r+.33/R) || !outsideMuseum(n) || underWater(n) || onBridge(n) || distToCurve(n,pathDir,600)*R < .43 ||
          spots.some(p=>p.n.angleTo(n)*R<.52) || farmTrees.some(t=>t.n.angleTo(n)*R<.54)) continue
      const tree = { id:'treePuffy', n, s, spin:s*31 }
      farmTrees.push(tree)
      byId.treePuffy.push(tree)
    }
  }
  if(!OLD_WORLD) for(const tree of coastTrees){farmTrees.push(tree);byId[tree.id].push(tree)}
  if (railDraft) {
    if(railTerrain && woodland)setBackGrove(grove,farmTrees,spots,railOff,railPoint)
    // Keep unresolved conflicts outside the development preview.
    for(const list of [farmTrees,...Object.values(byId)]) {
      for(let i=list.length-1;i>=0;i--) if(Math.abs(railOff(list[i].n))*R<(railTerrain ? .56 : .46)) list.splice(i,1)
    }
  }
  return { wild: farmTrees, byId, forestSpots: woodland ? spots : [], fernAnchors: trees.wild.filter(tree => outsideMuseum(tree.n) && outsideFarm(tree) && outsideKeeperRocks(tree.n) && !inMeadowHeart(tree.n)),
    // the meadow grass: room round the island groves' trunks (gathering spots stay tucked in the tall grass; KT: clearings looked too bare)
    meadowOpen: OLD_WORLD ? null : [...farmTrees.filter(t => inMeadowField(t.n, 0.06)).map(t => ({ n: t.n, r: (0.03 + 0.02 * t.s) * K * R + 0.12, mown: 0.4 }))] }
})()
// The bee farm (src/beefarm): the trees round the lone meadow tree step back behind the honey cottage. After every seeded
// layer is placed, and the ferns keep the old spots as anchors (filtered below), so nothing else on the planet moves.
const OLD_GROVE = (() => { if (!WILD) return []; WILD.fernAnchors = WILD.fernAnchors.map(t => ({ ...t, n: t.n.clone() })); return moveGrove(WILD.wild) })()
const outsideBeeFarm = (n) => plantClear(n) && !OLD_GROVE.some(g => g.angleTo(n) < .5 / R)
// Every solid thing outdoors, in the one blocker list (world/blockers.js, rules: docs/blocking-framework.md). The player,
// the villagers and the animals all collide with it. Circles stop everyone; the market's boxes are the villagers' and
// pets' exact outlines of what the player already meets as circles.
if (woodland) {
  addBlockers('keeperFooting',foundationBlocks)
  addBlockers('keeperSettlement',settlementBlocks)
  addBlockers('camphorLog',logBlocks)
  addBlockers('camphorRoot',rootBlocks)
}
if(woodland)addBlockers('apothecary',cottageWings)
addBlockers('house', HOUSES.map((n, i) => woodland && i===9
  ? {n,fwd:onHouse(9,0,1),hw:.46,hd:.415}
  : ({ n, r: woodland && i===10 ? .49/R : i === 0 ? YARD.houseR / HOME_RS : CATALOG_HOUSES[i] ? 0.52 / R : 0.085 * K })))
addBlockers('homeYard', yardColliders(false).slice(1).map(([x, z, r]) => ({ n: onHouse(0, x, z), r: r / HOME_RS })))
// the meadow's one windmill (the old mill sites, MILLS and MILL_FIELD, stay as placement data only: they still steer
// the scatter filters, so the shared rnd() sequence is unchanged, but nothing stands there now)
addBlockers('windmill', OLD_WORLD ? MILLS.map(n => ({ n, r: 0.065 * K })) : [{ n: MEADOW_MILL, r: MEADOW_MILL_R / R, what: 'meadowMill' }])
export async function loadPeak(){
  if(OLD_WORLD)return
  peak.site=await import('./KeeperLookout.jsx')
  addBlockers("lookout",peak.site.lookoutBlocks)
}
if (!OLD_WORLD) addBlockers('meadow', [{ n: MILL_BENCH.n, fwd: MILL_BENCH.fwd, ...MILL_BENCH_BOX, what: 'millBench', usable:true }, { n: KITE_STAKE, r: 0.07 / R, what: 'kiteStake' }, ...MILL_YARD_BLOCKERS, ...COUNTRYSIDE, ...DESTINATION_BLOCKERS]) // the mill bench (she sits on it: World.jsx seats) and the kite's stake
addBlockers('beeFarm', FARM_BLOCKERS)
addBlockers('tree', (TREES_OLD ? [...TREES, ...FIRS] : WILD.wild).map(t => ({ n: t.n, r: t.id === 'treeCamphor' ? .16*t.s/R : (0.03 + 0.02 * t.s) * K, what: t.id })))
// The forest's second tree layer (forestDensity.js, own seed, after the grove): saplings between the big trees and an
// edge ring just past the painted oval. Solid like the grove; the edge ring draws in the grove's own tree set.
const DENSE_TREES = woodland ? denseTrees(WILD.byId.treeCamphor, WILD.forestSpots).filter(t=>!railDraft || Math.abs(railOff(t.n))*R>(railTerrain ? .56 : .46)) : []
addBlockers('tree', DENSE_TREES.map(t => ({ n: t.n, r: .16 * t.s / R, what: 'treeCamphor' })))
// The north wood (world/northWood.js, own seeds, after both forest layers): camphors and saplings up the north lawn
// and over the two flanks, and its two fallen logs. Solid like the grove; the big trees draw in the grove's tree set.
const NORTH_CTX = northWood ? { spots: WILD.forestSpots, solid: BLOCKERS.filter(b => b.kind !== 'tree') } : null
const NORTH_TREES = northWood ? northTrees([...WILD.wild, ...DENSE_TREES], NORTH_CTX) : []
addBlockers('tree', NORTH_TREES.map(t => ({ n: t.n, r: .16 * t.s / R, what: 'treeCamphor' })))
addBlockers('camphorLog', northLogBlocks)
const NORTH_BIG = NORTH_TREES.filter(t => t.role === 'edge')
const NORTH_CULL = northWood ? [NORTH_CENTRE] : undefined
const EDGE_TREES = [...DENSE_TREES, ...NORTH_TREES].filter(t => t.role === 'edge'), SAPLINGS = [...DENSE_TREES, ...NORTH_TREES].filter(t => t.role === 'sapling')
const NORTH = northWood ? { trees: NORTH_TREES, anchors: [...NORTH_TREES, ...DENSE_TREES, ...WILD.wild], ctx: NORTH_CTX } : null
if(!OLD_WORLD) addBlockers('coast',[...coastGarden.map(({id,...b})=>({...b,what:id})),...[...skerries,...coastRocks].map(({n,r})=>({n,r})),...coastFinds,...coastPosts,...coastHouses,...coastStalls,{n:coastLight.n,r:.402/R}])
addBlockers('zone', ZONE_COLLIDERS.filter(c => (OLD_WORLD || !MILL_FIELD.includes(c.n)) && !(woodland && CAMPHORS.some(t=>t.n===c.n))).map(c => ({ ...c, usable: c.n === Zc.lake || c.n === Zc.harbour /* the dock and the quays stand over them */, what: c.n === Zc.lake ? 'lake' : c.n === Zc.harbour ? 'harbour' : c.n === Zc.cliff ? 'cliff' : c.n === Zc.giant ? 'giantTree' : c.n === millSite ? 'mill' : HARBOUR_HOUSES.includes(c.n) ? 'harbourHouse' : MILL_FIELD.includes(c.n) ? 'millField' : CAMPHORS.some(k => k.n === c.n) ? 'camphor' : 'ruinColumn' })))
if (!OLD_WORLD) addBlockers('lakeFragment',fragmentBlocks)
if (!OLD_WORLD) addBlockers('museum', museumBlocks.map(c => ({ ...c, what:'museum' })))
addBlockers('marketScenery', MARKET_SCENERY_COLLIDERS)
if (!OLD_WORLD) addBlockers('marketStall', [...slotColliders(), { n: COOK.stove, r: .12/R, what: 'cookStove' }])
if (NEWCHAR) addBlockers('bakeryTable', BAKERY_TABLES.flatMap(t => [-1, 0, 1].map(k => ({ n: t.n.clone().addScaledVector(t.side, k * TABLE_HW * 0.55 / R).normalize(), r: TABLE_R })))) // three circles along each table: the ends too
const NPC_ONLY = { who: ['villager', 'pet'] }
if (!OLD_WORLD) {
  addBlockers('marketBox', MARKET_NAV, NPC_ONLY)
  addBlockers('farmHut', [{ n: hutNormal, fwd: hutForward, side: hutSide, hw: .53, hd: .29 }], { ...NPC_ONLY, usable: true }) // the deck, with its seats (the player has crossesHut)
}
if (NEWCHAR) addBlockers('bakeryBox', BAKERY_TABLES.map(t => ({ n: t.n, fwd: t.fwd, side: t.side, hw: TABLE_HW, hd: TABLE_HD })), NPC_ONLY)
const COLLIDERS = BLOCKERS // the player's list is the blocker list (she skips the boxes: her own fence and hut tests cover those)
const _setupHome = () => setupHome({ colliders: COLLIDERS, P, homeN: HOUSES[0], doorN: onHouse(0, 0, YARD.doorZ), outN: onHouse(0, 0, YARD.outZ) })
function Vegetation() {
  const { grass, flowers } = useMemo(() => {
    const grass = [], flowers = [], g1 = C('#86c46c'), g2 = C('#b9de86'), fc = ['#fff4f0', '#ffd36e', '#f59ab0', '#c9b3ff'].map(C)
    const _t = new THREE.Vector3()
    for (let i = 0; i < 750 * DENS * (TOUCH ? 0.52 : 0.62); i++) { // lawn (patches a bit bigger + sparser than DENS: grass is the biggest triangle cost) patches: soft dome tufts with flower clumps
      const c = randDir(); if (busy(c)) continue
      const k = 6 + Math.floor(rnd() * 14), sp = (0.03 + rnd() * 0.05) * K, col = g1.clone().lerp(g2, rnd())
      for (let j = 0; j < k; j++) { const n = c.clone().add(_t.set(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).multiplyScalar(sp * 2)).normalize(); if (streamDist(n) < 0.05 * K || distToCurve(n, pathDir, 90) < 0.045 * K || zoneWet(n)) continue; grass.push({ ...place(n, -0.01, rnd() * 6), s: (0.7 + rnd() * 0.8) * (TOUCH ? 1.22 : 1.12), c: col.clone().multiplyScalar(0.92 + rnd() * 0.16) }) }
      if (rnd() < 0.45) { const fcol = fc[i % 4]; for (let j = 0; j < 4 + rnd() * 6; j++) { const n = c.clone().add(_t.set(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).multiplyScalar(sp)).normalize(); if (underWater(n)) continue; flowers.push({ ...place(n, 0.045), s: 0.6 + rnd() * 0.5, c: fcol }) } }
    }
    // stage-b: no lawn tufts / flowers under the garden beds (hidden there anyway; filtered after generation so the seeded layout elsewhere is unchanged)
    const beds = gardenBedNs(HOUSES[0], height), clear = ({ n }) => outsideHomeYard(n) && outsideMarket(n) && !beds.some(b => b.angleTo(n) < 0.2 / R) && !nearNorthWalk(n, .22)
    return { grass: grass.filter(clear), flowers: flowers.filter(clear) }
  }, [])
  const geos = useMemo(() => {
    const tuft = new THREE.SphereGeometry(0.07, 9, 5, 0, Math.PI * 2, 0, Math.PI / 2); tuft.scale(1, 0.75, 1)
    const p = tuft.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x); const w = 1 + 0.18 * Math.sin(a * 5); p.setX(i, x * w); p.setZ(i, z * w); p.setY(i, p.getY(i) * (1 + 0.25 * Math.sin(a * 5))) } tuft.computeVertexNormals()
    const cg = crownGeos(), fg = firGeos(), crown = cg.hi, crownLo = cg.lo, crownLo2 = cg.lo2, fir = fg.hi, firLo = fg.lo
    const trunk = new THREE.CylinderGeometry(0.05, 0.1, 0.62, 7); trunk.translate(0, 0.3, 0); { const p = trunk.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < 0.05) { p.setX(i, p.getX(i) * 1.25); p.setZ(i, p.getZ(i) * 1.25) } trunk.computeVertexNormals() } // root flare
    const fl = new THREE.IcosahedronGeometry(0.035, 1)
    // far LOD (whole clusters swap, see HorizonCull): same silhouette, fewer facets
    const tuftLo = new THREE.SphereGeometry(0.07, 10, TOUCH ? 2 : 3, /* phones: one ring fewer on far tufts */ 0, Math.PI * 2, 0, Math.PI / 2); tuftLo.scale(1.08, 0.9, 1.08) // same lobes, smooth normals, a touch fuller so ridges stay full
    { const q2 = tuftLo.attributes.position; for (let i = 0; i < q2.count; i++) { const x = q2.getX(i), z = q2.getZ(i), a = Math.atan2(z, x); const w = 1 + 0.18 * Math.sin(a * 5); q2.setX(i, x * w); q2.setZ(i, z * w); q2.setY(i, q2.getY(i) * (1 + 0.25 * Math.sin(a * 5))) } tuftLo.computeVertexNormals() }
    const flLo = new THREE.IcosahedronGeometry(0.039, 0)
    const tuftLo2 = new THREE.SphereGeometry(0.075, 6, 2, 0, Math.PI * 2, 0, Math.PI / 2); tuftLo2.scale(1.1, 0.95, 1.1) // orbit / very far: a soft dome
    return { tuft, crown, trunk, fir, fl, tuftLo, tuftLo2, flLo, crownLo, crownLo2, firLo }
  }, [])
  const mats = useMemo(() => ({ grass: windify(toon('#ffffff'), 6), crown: foliage(toon('#ffffff', { vertexColors: true }), 0.08, 0.4), fir: foliage(toon('#ffffff', { vertexColors: true, side: THREE.DoubleSide }), 0.06, 0.3), trunk: MAT.wood, fl: toon('#ffffff') }), [])
  const trunkItems = [...TREES, ...FIRS].map(t => ({ ...t, c: null }))
  return <>
    {/* mobile tier: one LOD step coarser everywhere (budget 350k tris in walk views) */}
    {/* the old lawn tufts + flower clumps: their layout still runs (keeps the shared rnd stream), drawn only with ?veg=old */}
    {VEG_OLD && <Instanced items={grass} geo={TOUCH ? geos.tuftLo : geos.tuft} lo={TOUCH ? geos.tuftLo2 : geos.tuftLo} lo2={geos.tuftLo2} mat={mats.grass} />}
    {VEG_OLD && <Instanced items={flowers} geo={geos.fl} lo={geos.flLo} mat={mats.fl} />}
    {TREES_OLD && <Instanced items={trunkItems} geo={geos.trunk} mat={mats.trunk} />}
    {TREES_OLD && <Instanced items={TREES} geo={TOUCH ? geos.crownLo : geos.crown} lo={TOUCH ? geos.crownLo2 : geos.crownLo} lo2={geos.crownLo2} mat={mats.crown} isOcc />}
    {TREES_OLD && <Instanced items={FIRS} geo={geos.fir} lo={geos.firLo} mat={mats.fir} isOcc />}
    {!TREES_OLD && <WildTrees />}
    <EdgeVeg />
    {!VEG_OLD && <VegLayer />}
  </>
}

// the house-style trees (art/trees) at their regional spots: one clustered set per kind, close tier with an ink hull
const TREE_SETS = []
for (const [id, trees] of Object.entries(WILD?.byId ?? {})) {
  const village = [], wild = []
  for (const tree of trees) {
    const items = !OLD_WORLD && tree.n.angleTo(SQUARE_C) * R < MARKET_LANDSCAPE_R + .8 ? village : wild
    items.push({ ...place(tree.n, -.02, tree.spin), s: tree.s })
  }
  if (id === 'treeCamphor') for (const tree of EDGE_TREES) wild.push({ ...place(tree.n, -.02, tree.spin), s: tree.s })
  if (wild.length) TREE_SETS.push({ id, items: wild, village: false })
  if (village.length) TREE_SETS.push({ id, items: village, village: true })
}
function WildTrees() { return <>{TREE_SETS.map(set => <TreeSet key={set.id + set.village} grove={woodland && set.id==='treeCamphor'} {...set} />)}</> }

// timber-and-plaster houses: one outlined shell (walls, gables, tile rows, chimney, porch roof), one detail mesh
// (timber frame, gutters, shutters, flower boxes, door, porch posts, step) and one glass mesh — 3 meshes + 1 hull
// per house instead of ~20. Geometry is shared between houses with the same size/colour variant.
// layered vegetation at the edges (instanced, clustered + LOD): ferns at tree feet, shrubs hugging house walls and
// path verges, tall grass along the path and stream banks, mossy rocks scattered and on the banks
const _ev = new THREE.Vector3()
const vergeOK = (n) => !zoneWet(n) && !nearHutTrail(n, 0.24) && !onBridge(n) && !HOUSES.some(h => h.distanceTo(n) < 0.075 * K) && !MILLS.some(m => m.distanceTo(n) < 0.07 * K) && distToCurve(n, pathDir, 140) > 0.028 * K && streamDist(n) > 0.045 * K && !zoneBusy(n) && !EXTRA_BUSY.some(e => e.distanceTo(n) < 0.05 * K) && !inSquare(n, -0.05) && !onSlot(n, 0.15)
const EdgeVegLazy = lazy(() => import('./edgeveg.jsx'))
function EdgeVeg() { const ok = useIdleSlot(-1, 'edgeveg'); return ok ? <Suspense fallback={null}><EdgeVegLazy W={{ TREES, FIRS, HOUSES, onHouse, vergeOK, outsideHomeYard, outsideMarket, busy, DENS, TOUCH, catalog: CATALOG_HOUSES }} /><BootMark name="edgeveg" /></Suspense> : null }
// the house-style vegetation layer (world/VegLayer.jsx): every wild plant, placed with its own seed
const ForestFloor = lazy(()=>import('./world/ForestFloor.jsx'))
const VegLayerLazy = lazy(() => import('./world/VegLayer.jsx'))
const vegClear = (() => { const beds = gardenBedNs(HOUSES[0], height); return (n) => !zoneWet(n) && !nearHutTrail(n, 0.2) /* the farm's hut trail */ && !onBridge(n) && !underWater(n) && streamDist(n) >= 0.05 * K && distToCurve(n, pathDir, 90) >= 0.045 * K
  && outsideHomeYard(n) && !beds.some(b => b.angleTo(n) < 0.2 / R) && !inSquare(n, -0.05) /* grass creeps back in over the square's fade band */ && !onSlot(n, 0.12) /* nothing through the stalls' floors */ })()
const vegSolid = (n) => HOUSES.some(h => h.distanceTo(n) < 0.085 * K) || MILLS.some(m => m.distanceTo(n) < 0.07 * K) || zoneBusy(n) || EXTRA_BUSY.some(e => e.distanceTo(n) < 0.05 * K) // inside a house, mill or zone prop
function VegLayer() { const ok = useIdleSlot(-1, 'veg'); return ok ? <Suspense fallback={null}><VegLayerLazy W={{ grove: WILD?.byId.treeCamphor, forestSpots: WILD?.forestSpots, north: NORTH, TREES: TREES_OLD ? TREES : WILD.fernAnchors, FIRS: TREES_OLD ? FIRS : [], HOUSES, onHouse, vergeOK, outsideHomeYard, outsideMarket, outsideMeadowGrass, outsideBeeFarm, busy, clear: vegClear, solid: vegSolid, DENS, TOUCH, catalog: CATALOG_HOUSES }} /><BootMark name="veg" /></Suspense> : null }
// warm window light spilling onto the grass around each cottage at night: one additive decal per house, no real light
const SPILL = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 18, 64, 64, 64)
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.5, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128)
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace
  return new THREE.MeshBasicMaterial({ map: t, color: '#ffb35c', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2 }) })()
const SPILL_GEO = new THREE.PlaneGeometry(1.5, 1.5).rotateX(-Math.PI / 2)
function House({ n, i, spin = houseSpin(i) }) {
  const hg = houseVariant(i)
  return <Surface n={n} lift={HOUSE_LIFT} spin={spin}>
    {woodland && i===10 && <Suspense fallback={null}><ForestHomes /></Suspense>}
    {woodland && (i===9 || i===10) ? null /* 9: Square.jsx; 10: the apothecary dithers for the camera instead of blocking it (cameraFade.js) */ : <>
    <mesh geometry={hg.shell} material={HM.shell} ref={occ}><Outlines thickness={0.02} color={INK} /></mesh>
    <mesh geometry={hg.detail} material={HM.detail} />
    <mesh geometry={hg.glass} material={MAT.win} /></>}
    <mesh geometry={SPILL_GEO} material={SPILL} position={[0, 0.05, 0]} renderOrder={1} />
  </Surface>
}
// Home: the chibi cottage + yard (lazy art); an invisible drum keeps the follow camera out of the walls, and the
// night window light still spills on the grass
const HOME_OCC_GEO = mergeGeometries([new THREE.CylinderGeometry(0.7, 0.7, 0.8, 16).translate(0, 0.4, 0), new THREE.ConeGeometry(0.84, 0.72, 16).translate(0, 1.11, 0)]) // the cottage as seen (1.26 x 1.16 prop at HOME_S 1.25): bulging walls (her collider is 0.7) + the overhanging roof
function HomeHouse({ n }) {
  return <Surface n={n} lift={HOUSE_LIFT} spin={0}>
    <mesh geometry={HOME_OCC_GEO} ref={occ} visible={false} />
    <mesh geometry={SPILL_GEO} material={SPILL} position={[0, 0.05, 0]} renderOrder={1} />
    <Suspense fallback={null}><group userData={{ memoryRegion: 'home' }}><HomeExteriorLazy homeN={n} onHouse={onHouse} lift={HOUSE_LIFT} /></group></Suspense>
  </Surface>
}
function Lamp({ n, i = 0 }) {
  const lan = useRef(); useFrame(() => { const t = wind.time.value; lan.current.rotation.z = Math.sin(t * 1.6 + i) * 0.18 + Math.sin(t * 3.7 + i) * 0.05; lan.current.rotation.x = Math.sin(t * 1.1 + i * 2) * 0.1 })
  return <Surface n={n} spin={i}><mesh position={[0, 0.25, 0]} material={MAT.wood}><cylinderGeometry args={[0.015, 0.02, 0.5, 5]} /><Outlines thickness={0.005} color={INK} /></mesh>
    <mesh position={[0.06, 0.49, 0]} material={MAT.wood}><boxGeometry args={[0.13, 0.015, 0.015]} /></mesh>
    <group ref={lan} position={[0.115, 0.485, 0]}><mesh position={[0, -0.03, 0]} material={MAT.wood}><boxGeometry args={[0.004, 0.06, 0.004]} /></mesh>
      <mesh position={[0, -0.075, 0]} material={MAT.lamp}><cylinderGeometry args={[0.028, 0.03, 0.055, 6]} /></mesh>
      <mesh position={[0, -0.042, 0]} material={MAT.wood}><coneGeometry args={[0.04, 0.025, 6]} /></mesh></group>
  </Surface>
}
// stage-b trim: the four sails (+ their ink) and the four spars are one merged mesh each: 12 -> 3 draw calls per mill, same shapes
let BLADES = null
const bladeGeos = () => BLADES || (BLADES = (() => { const s = [], w = [], r = new THREE.Matrix4(); for (let k = 0; k < 4; k++) { r.makeRotationZ(k * Math.PI / 2); s.push(new THREE.BoxGeometry(0.13, 0.6, 0.015).translate(0, 0.38, 0).applyMatrix4(r)); w.push(new THREE.BoxGeometry(0.025, 0.72, 0.02).translate(0, 0.38, -0.01).applyMatrix4(r)) } return { sail: mergeGeometries(s), spar: mergeGeometries(w) } })())
function Windmill({ n, i }) {
  const blades = useRef(); useFrame((_, dt) => { blades.current.rotation.z += dt * (0.8 + i * 0.3) })
  return <Surface n={n} lift={-0.05} spin={-0.4 + i}>
    <mesh position={[0, 0.55, 0]} material={MAT.white}><cylinderGeometry args={[0.16, 0.26, 1.1, 8]} /><Outlines thickness={0.025} color={INK} /></mesh>
    <mesh position={[0, 1.22, 0]} material={MAT.roofs[i % 4]}><coneGeometry args={[0.22, 0.32, 8]} /><Outlines thickness={0.02} color={INK} /></mesh>
    <mesh position={[0, 0.6, 0.235]} material={MAT.win}><planeGeometry args={[0.08, 0.1]} /></mesh>
    <group ref={blades} position={[0, 1.0, 0.26]}>
      <mesh geometry={bladeGeos().sail} material={MAT.sail}><Outlines thickness={0.015} color={INK} /></mesh><mesh geometry={bladeGeos().spar} material={MAT.wood} />
      <mesh material={MAT.wood}><sphereGeometry args={[0.05, 8, 6]} /></mesh>
    </group>
  </Surface>
}

// the meadow's tall grass and windmill (world/MeadowField.jsx): a lazy chunk
const FootprintsLazy = lazy(() => import('./world/Footprints.jsx'))
const MeadowGrassLazy = lazy(() => import('./world/MeadowField.jsx'))
const MeadowLifeLazy = lazy(() => import('./world/MeadowLife.jsx')) // the meadow's things to do (kite, hollows, critters, fireflies, the mill bench)
const MeadowMillLazy = lazy(() => import('./world/MeadowField.jsx').then(m => ({ default: m.MeadowMill })))
const WALKERS = buildWalkers()
const NEW_WALKERS = buildNewWalkers({ chibiCook: CHIBI, pilotDock: !!pilotNames })
const PACE_TRIMS = [] // (reported by __planAudit: a trimmed line is a routine that was drawn through something)
// pacers keep to the clear stretch of their line (docs/blocking-framework.md: no walk line through a blocker)
for (const w of [...WALKERS, ...NEW_WALKERS]) if (w.mode === 'pace' && w.tan) {
  const used = usedBy(w.n, { who: 'villager' }) // a line whose centre stands in a usable blocker uses it (the quay over the bay)
  const c = clearPaceLine(w.n, w.tan, w.range, { who: 'villager', list: BLOCKERS.filter(b => !used.has(b)) })
  if (c.range < w.range - 1e-6) { PACE_TRIMS.push({ villager: w.key || w.cfg.name, from: +w.range.toFixed(2), to: +c.range.toFixed(2), moved: +(c.n.angleTo(w.n) * R).toFixed(2) }); w.n = c.n; w.range = c.range }
}
if (q.has('marketCheck')) window.__marketCheck = () => {
  const checks = []
  const obstacles = [...MARKET_NAV, ...BAKERY_TABLES.map(t => ({...t, hw:TABLE_HW, hd:TABLE_HD}))]
  const obstructed = n => obstacles.some(o => {
    const delta = n.clone().sub(o.n).multiplyScalar(R)
    return Math.abs(delta.dot(o.side)) < o.hw+.024 && Math.abs(delta.dot(o.fwd)) < o.hd+.024
  })
  for (const w of NEW_WALKERS.filter(w => w.cfg.zone === 'square' || ['cook','basket girl'].includes(w.cfg.name))) {
    const plans = Object.values(w.plan).map(plan => [plan].flat())
    const pairs = plans.flatMap((plan,i) => plan.map((p,j) => [p, plan[(j+1)%plan.length]])
      .concat(plan.map(p => [p,plans[(i+1)%plans.length][0]])))
    for (const [a,b] of pairs) {
      const points = [a.n,...routeVillager(a.n,b.n)]
      const blocked = points.slice(1).some((end,i) => Array.from({length:101},(_,j) => j/100).some(t =>
        obstructed(points[i].clone().lerp(end,t).normalize())))
      checks.push({villager:w.cfg.name,from:a.act,to:b.act,blocked})
    }
  }
  return checks
}
// A tea break (npc/routines.js teaBreak, teaSeat): go to whichever stool is free (world/teaSeats.js), or wait by the
// table if the player and another guest have both.
const TEA_STOPS = new WeakMap()
function teaStop(key, pl, cur) {
  if (!pl?.teaSeat) return pl
  let v = TEA_STOPS.get(pl)
  if (!v) { v = [...teaSeats.map(s => ({ ...pl, n: s.n, bench: s.bench })), { ...pl, n: teaWait, act: 'look', stage: 'look', bench: null, snap: false }]; TEA_STOPS.set(pl, v) }
  const i = guestStool(key, false)
  if (i >= 0 && cur && cur.angleTo(v[i].n) * R < .02) guestStool(key, true)
  return v[i < 0 ? 2 : i]
}
const _pourAt = new THREE.Vector3()
// ?footprints (debug): record every villager's footsteps and audit them against the blocker list (world/blockers.js).
// window.__footprintAudit() -> { hits: one row per (villager, blocker) they went INTO, uses: the blockers their spots
// stand in on purpose (seats, the dock) }. tools/footprint-audit.mjs runs it over a few in-game days.
const FOOT = q.has('footprints') ? new Map() : null
function footStep(npc, n, act, per, skip) {
  let f = FOOT.get(npc.key); if (!f) FOOT.set(npc.key, f = [])
  const last = f[f.length - 1]
  const ids = skip?.size ? [...skip].map(b => b.id).join(',') : ''
  if (!last || last.n.angleTo(n) * R > 0.03 || last.act !== act || last.ids !== ids) f.push({ n: n.clone(), act, stage: npc.stage, per, mode: npc.w.mode, ids, skip: new Set(ids.split(',')) })
}
// a step that had to be pushed out of a blocker: the routine walks a line through something (the push hides it in game)
const PUSHES = new Map()
function footPush(npc, b, d, act, per) {
  const id = npc.key + '|' + b.id, r = PUSHES.get(id)
  if (!r) PUSHES.set(id, { villager: npc.key, blocker: b.id, what: b.what, depth: +d.toFixed(3), steps: 1, act, stage: npc.stage, mode: npc.w.mode, per, at: npc.n?.toArray().map(v => +v.toFixed(4)) })
  else { r.steps++; if (d > r.depth) Object.assign(r, { depth: +d.toFixed(3), act, stage: npc.stage, per }) }
}
if (FOOT) Promise.all([import('./debug/footprints.js'),NEW_WALKERS.find(w=>w.loadMill)?.loadMill()]).then(([m]) => m.installFootprintAudit({ FOOT, PUSHES, PACE_TRIMS, NEW_WALKERS, routeVillager, teaSeats })) // __footprintAudit, __planAudit, __footprints
const NPC_SPEED = Math.max(1, +q.get('npcSpeed') || 1) // debug: villagers live this many times faster (to watch a long round)
const _c0 = new THREE.Vector3(), _tw = new THREE.Vector3()
const _wqYui=new THREE.Quaternion()
const BREAK_SEAT = OLD_WORLD ? null : bench2Seat(0)
const _sideways = new THREE.Vector3(), _base = new THREE.Vector3()
// Ease a walker's speed along a route: turn first, round corners gently, slow into the last mark.
const _way = new THREE.Vector3()
function setPace(L, npc, goal, hold, left, speed, dt) {
  const cadence = npc.st.pilot?.pace, H = L.heading
  let want = hold ? 0 : arrival(left, speed, cadence) * hurry(cadence)
  if (want && H) { _way.copy(goal).addScaledVector(L.cur, -L.cur.dot(goal)); want *= aligned(headingGap(H.facing, _way, L.cur)) }
  return easePace(L, want, dt, cadence)
}
// Path and pace walkers move on a clock. L.wayGap is how far off that line they face.
function clockPace(L, npc, speed, dt) {
  speed *= hurry(npc.st.pilot?.pace)
  return easePace(L, L.heading ? speed * aligned(L.wayGap || 0) : speed, dt, npc.st.pilot?.pace)
}
function Walker({ w, i }) {
  const coastal=!OLD_WORLD && harbourKeys.has(w.key)
  const member = w.vendor || (roster && roster.get(w.key || w.cfg.name))
  const pilot = pilotNames && pilotNames[w.cfg.name]
  useEffect(()=>{w.loadMill?.()},[w])
  const modelMark = `villager-${i}`
  const modelReady = useIdleSlot(i, modelMark), ref = useRef(), st = useMemo(() => ({ contextual:true, cullBody: !!pilotNames, phase: w.key==='genji'?0:rnd()*6, move: 0, t: 0, wave: w.wave, look: w.look || 0, act: null, actW: 0, talkSeed: i * 1.3 }), [])
  const camera = useThree(s => s.camera)
  const L = useMemo(() => ({ clk: 0, pc: 0, cur: null, curF: new THREE.Vector3(), face: new THREE.Vector3() }), [])
  const npc = useMemo(() => { const c = { i, key: w.key || w.cfg.name, w, obj: null, st, ready: false, h: member ? member[2] : pilot ? ({Ren:.589,Mina:.530,Sota:.448,Jiro:.568,Shizuka:.623,Ume:.483})[pilot] : w.key==='genji'?.58:w.loadMill?.45:chibiBaker(w) ? 0.446 /* her head top in the game */ : chibiScholar(w) ? 0.425 * HOSHINO_SCALE /* his head top at scale 1 (studio cast: 0.98x hers) */ : chibiCook(w) ? 0.55 : 0.4 * (w.cfg.body?.H ?? 1) * (chibiGrandma(w) ? 1.2 : 1) }; NPCS.push(c); return c }, [])
  useEffect(() => () => { actors.remove(npc); const k = NPCS.indexOf(npc); if (k >= 0) NPCS.splice(k, 1) }, [])
  useFrame((_, rawDt) => {
    if(w.loadMill&&!w.mill)return
    // The routine can advance before its visual model mounts. Player-facing
    // interaction still requires a committed model.
    const ready = modelReady || (startup.mobile && BOOT.done.ready)
    npc.pendingModel = startup.mobile && !BOOT.done[modelMark]
    // touch: past SLEEP_DIST, skip this whole step and replay the gap on wake (see npc/sleep.js)
    const frameDt = Math.min(rawDt, 0.05)
    let dist = 0
    const g0 = ref.current
    if (L.placed && g0 && planetRef.current) { _f.copy(g0.position).applyMatrix4(planetRef.current.matrixWorld); dist = camera.position.distanceTo(_f) }
    const plan = walkerPlan({ touch: TOUCH, talking: !!w.talking, dist, acc: L.acc || 0, dt: frameDt * NPC_SPEED, placed: !!L.placed })
    L.acc = plan.acc
    if (!plan.steps.length) { walkerStats.skips++; if (g0 && dist > 7) g0.visible = false; return }
    for (const dt of plan.steps) { walkerStats.steps++
    const full = plan.full
    const t = wind.time.value; st.t = t; npc.obj = ref.current; npc.ready = ready
    const per = periodAt(rot.a), talking = !!w.talking
    npc.visitHost=null
    npc.farmOpen=false
    let bankLift = 0
    const previousClock = L.clk, previousPace = L.pc
    st.runK = 0
    let dockStop=null
    let bench = null
    let n, fwd, mv = 1, act = null, goalN = null // goalN: the spot they are walking to (its blockers are theirs to use)
    if (TANABE_BREAK && chibiPostman(w) && !L.dbg) { L.dbg = 1; window.__tanabeL = L; let bd = 9, ba = 0; for (let k = 0; k < 720; k++) { const a = k / 720 * Math.PI * 2, d = pathDir(a).angleTo(BREAK_SEAT); if (d < bd) { bd = d; ba = a } } L.clk = (ba - w.t0 - 0.25 * Math.sign(w.sp)) / w.sp } // debug: start his round just short of the square
    // Pause locomotion for greetings, including the postman's bow.
    // Pip (pets/Dog.jsx) has trotted over to say hello: Ishi and Fuku stop and turn to him for the visit
    const PD = window.__dog, dogHold = !!(PD && PD.visitKey === npc.key && PD.state === 'visitGreet' && PD.n)
    const play=npc.playCue
    const playing=play && t<play.until && !talking && !play.other.w.talking && npc.n && play.other.n && npc.n.distanceToSquared(play.other.n)<(.60/R)**2
    // A succession of passing villagers at the market gate must not keep
    // extending a visitor's wave for the entire walk to the forest.
    const incoming=npc.greetAt && t-npc.greetAt<1.4
    if(!L.forestOuting)L.forestWave=null
    else if(incoming&&(L.forestWave==null||npc.greetAt-L.forestWave>=8))L.forestWave=npc.greetAt
    const replyWave=incoming&&(!L.forestOuting||t-L.forestWave<1.4)
    const greetHold = (playing || L.greetT > 0 || L.gT > 0 || replyWave || dogHold)
    const brother = CHIBI && w.follow ? NPCS.find(o => o.key === w.follow) : null
    const nearby = brother?.ready && brother.n && npc.n && npc.n.distanceToSquared(brother.n) < (1.55 / R) ** 2
    const event = nearby && brother.st.siblingEvent
    if (event && event !== L.siblingSeen) {
      L.siblingSeen = event
      if (t - event.at < .35 && !talking && !greetHold && (event.kind !== 'hop' || Math.random() < .65)) L.reaction = event
    }
    if (L.reaction && (!nearby || talking || greetHold || t - L.reaction.at >= reactionLength[L.reaction.kind] || brother.st.move > .3)) L.reaction = null
    st.sisterAct = L.reaction?.kind
    if (L.reaction) st.sisterTime = t - L.reaction.at
    const invited = !OLD_WORLD && lakeStops[npc.key] && lakeGuest(G.s.day,per,T.rain>.08 || /rain|drizzle|storm/.test(WEATHER.kind))===npc.key
    const wetForest=T.rain>.08 || /rain|drizzle|storm/.test(WEATHER.kind)
    const forest=woodland && (w.forestRound || w.follow==='toddler') && (forestSlot(npc.key,G.s.day,per,rot.a,wetForest,
      npc.key==='old lady' && pendingRemedy(G.s.taken)) || northSlot(npc.key,G.s.day,per,rot.a,wetForest))
    const insects=forest?.stage==='watchInsects'
    let forestStage=null
    st.forestHidden=false
    st.lakeActivity=null
    const trip=window.meadowLife?.company.move(npc,dt,routeVillager,talking||greetHold)
    if(trip){
      L.pace=0
      n=_wn.copy(trip.n);fwd=_wf.copy(trip.fwd);act=trip.act;mv=trip.moving?1:0
    }else if (w.mode === 'path' && L.brk) { // Mr. Tanabe's break: off his round to the square's second bench, sit a while, then back to where he left it
      if(L.brk.lake && !(L.brk.visit!==lakeStops[npc.key] && L.brk.visit?.stage==='watchInsects' ? L.brk.visit===forest : invited) && L.brk.ph!=='back'){
        L.brk.ph='back'
        L.route=null
      }
      const B_ = L.brk; let goal = B_.seat; goalN = B_.ph === 'back' ? null : B_.seat
      if (B_.ph !== 'stop') { if (!L.route) L.route = routeVillager(L.cur, B_.ph === 'back' ? B_.from : B_.seat); while (L.route.length > 1 && L.cur.angleTo(L.route[0]) * R < 0.02) L.route.shift(); goal = L.route[0] }
      const d = L.cur.angleTo(goal) * R
      const coast = B_.ph !== 'stop' && d > .012 ? setPace(L, npc, goal, talking || greetHold, L.route?.length === 1 ? d - .012 : 9, routeSpeed(st, .3), dt) : L.pace = 0
      if (B_.ph !== 'stop' && (talking || greetHold) && !coast) mv = 0 // stopped on the way (a chat, a bow): wait where he is
      else if (B_.ph !== 'stop' && d > 0.012) { const dv = _tw.copy(goal).addScaledVector(L.cur, -L.cur.dot(goal)).normalize(); L.cur.addScaledVector(dv, Math.min(d, routeSpeed(st, .3) * coast * dt) / R).normalize(); L.curF.lerp(dv, Math.min(1, dt * 6)); mv = d > 0.12 ? 1 : 0.5 }
      else if (B_.ph === 'go') { B_.ph = 'stop'; L.cur.copy(B_.seat); L.route = null }
      else if (B_.ph === 'stop') { mv = 0; if(B_.lake && !talking && !greetHold)st.lakeActivity=B_.visit.stage; act = B_.visit && B_.visit!==guestBank ? 'look' : 'sit'; bench = B_.visit===guestBank ? guestBank.n : B_.visit ? null : SLOTS.bench2.n; npc.visitHost=B_.visit?.host; if (!talking) B_.left -= dt; L.face.copy(B_.visit?.at ?? BENCH2_FRONT).sub(L.cur); L.curF.lerp(L.face.addScaledVector(L.cur, -L.face.dot(L.cur)).normalize(), Math.min(1, dt * 3)); if (B_.left <= 0) { B_.ph = 'back'; L.route = null } }
      else L.brk = null // back on his round: the path step takes over next frame
      if (talking) mv = 0
      n = _wn.copy(L.cur); fwd = _wf.copy(L.curF); st.rate = 1
    } else if (w.mode === 'path') {
      const pz = w.pause, inPause = pz && SIGHTS.rain < .25 && ((t + i * 7.1) % pz.every) < pz.len
      const spd = clockPace(L, npc, talking || inPause || greetHold ? 0 : (w.speeds?.[per] ?? 1), dt); L.clk += dt * spd * (L.pilotRate ?? 1); if (st.pathPause) act=st.pathPause(inPause,pz?.act); else if (inPause) act = pz.act; if (spd > 0) act = null
      const a = w.t0 + L.clk * w.sp; n = pathDir(a).normalize(); const n2 = pathDir(a + 0.01 * Math.sign(w.sp)).normalize()
      // Match the chosen speed to the current path tangent, including bends.
      if (!st.pilot) L.pilotRate = pathRate(a)
      else L.pilotRate = st.pilot.speed * .01 / Math.max(.00001, n2.distanceTo(n)*R*Math.abs(w.sp))
      fwd = n2.sub(n).normalize(); L.wayGap = L.heading ? headingGap(L.heading.facing, fwd, n) : 0; n.addScaledVector(_wx.crossVectors(n, fwd), w.off / R).normalize()
      mv = spd > 0 ? Math.min(1, 0.55 + 0.45 * spd) : 0; st.rate = spd
      // Like the postman, freeze the loop clock and walk back to the exact departure point.
      if((invited || insects) && ready && !talking && !greetHold && !inPause && L.lakeDay!==G.s.day){
        // Only divert the scheduled lake visitor. Reserve the other side for Pip.
        const join=!insects && restingAtLake(P) && actors.available(guestBank.n,bodyRadius.villager,npc)
        const visit=insects ? forest : join ? guestBank : lakeStops[npc.key]
        if(n.angleTo(insects ? visit.n : lakeStops[npc.key].n)*R<(insects ? 9 : approachRange[npc.key])){
          L.lakeDay=G.s.day
          L.brk={ph:'go',lake:true,visit,seat:visit.n,left:visit.dur,from:n.clone()}
          L.cur=n.clone();L.curF.copy(fwd);L.route=null
        }
      }
      // the postman now and then (every few laps, mornings and days, not in the rain) takes a short break on the square's
      // second bench when his round passes near it; the round's clock waits for him
      if (BREAK_SEAT && chibiPostman(w) && !talking && ready) { L.brkCD = (L.brkCD ?? (TANABE_BREAK ? 1 : 140 + i * 9)) - dt
        if (L.brkCD <= 0 && (TANABE_BREAK || ((per === 'morning' || per === 'day') && !/rain|drizzle|storm/.test(WEATHER.kind) && n.angleTo(BREAK_SEAT) * R < 3.6))) {
          const visit=TANABE_BREAK ? null : TANABE_STOPS[(L.stopNumber ?? 0)%TANABE_STOPS.length]
          L.stopNumber=(L.stopNumber ?? 0)+1
          L.brkCD = 220 + Math.random() * 140; L.brk = { ph: 'go', visit, seat: visit?.n ?? BREAK_SEAT, left: visit?.dur ?? (22 + Math.random() * 8), from: n.clone() }; L.cur = n.clone(); L.curF.copy(fwd); L.route = null } }
    } else if (w.mode === 'pace' && w.follow && !OLD_WORLD && (woodland || L.fol || NPCS.find(o => o.key === w.follow)?.trip)) {
      // Natsu goes with Momo on his trips to the square: she walks his way (round the stalls and fences, npc/route.js),
      // stops a few steps short of him and watches him; when he heads home she walks back to her spot and paces again
      const lead = NPCS.find(o => o.key === w.follow)
      if (!L.fol) { L.fol = true; L.cur = (npc.n || w.n).clone().normalize(); L.curF.copy(w.tan); L.route = null; L.rTo = null }
      const going = !!lead?.trip && !!lead.n, home = _tw.copy(w.n).addScaledVector(w.tan, Math.sin(L.pc + i) * w.range / R).normalize()
      if(woodland && lead?.st.forestHidden && L.cur.angleTo(w.n)*R<.04 && !talking)st.forestHidden=true
      const browseSpot = forest?.n || going && brother && lead.st.move < .2 && (lead.stage==='fossilVisit' && lead.n.angleTo(lakeStops.toddler.n)*R<.05 ? sisterSpot : SISTER_STOPS[lead.visitHost])
      const target = browseSpot || (going ? lead.n : woodland ? w.n : home)
      if (browseSpot !== L.lastBrowseSpot || !L.rTo || L.rTo.angleTo(target) * R > 0.25) { L.lastBrowseSpot = browseSpot; L.rTo = target.clone(); L.route = routeVillager(L.cur, L.rTo) }
      while (L.route.length > 1 && L.cur.angleTo(L.route[0]) * R < 0.02) L.route.shift()
      const goal = L.route[0], left = L.cur.angleTo(target) * R, stopAt = going && !browseSpot ? 0.34 : 0.012, d = L.cur.angleTo(goal) * R
      L.toGo = left - stopAt
      const followSpeed = routeSpeed(st, .27, going && left > .65 ? 'brisk' : 'walk')
      const coast = left > stopAt && d > .004 ? setPace(L, npc, goal, talking || greetHold, left - stopAt, followSpeed, dt) : L.pace = 0
      if (left > stopAt && d > 0.004 && (coast || !talking && !greetHold)) { const dv = _wx.copy(goal).addScaledVector(L.cur, -L.cur.dot(goal)).normalize(); L.cur.addScaledVector(dv, Math.min(d, followSpeed * coast * dt) / R).normalize(); L.curF.lerp(dv, Math.min(1, dt * 6)) }
      else if (going) { act = 'look'
        if(forest && !talking && !greetHold && !L.reaction){
          forestStage=forestAction(npc,NPCS,forest.stage)
          st.sisterAct=forestStage==='dust'?'dust':forestStage==='flowers' || forestStage==='family' ? forestStage : forestStage==='carving'?'discover':'think'
          st.sisterTime=(st.forestTime||0)%7
        } else if(!talking && !greetHold && !L.reaction && lead.st.forestAct){
          const elapsed=lead.st.forestTime
          if(lead.st.forestAct==='reach' && elapsed<1.65){st.sisterAct='help';st.sisterTime=elapsed}
          if(['story','copy','apprentice','nap'].includes(lead.st.forestAct)){st.sisterAct='think';st.sisterTime=elapsed%10}
        }
        const host = !talking && !greetHold && !L.reaction && lead.visitHost
        if (host !== L.browseHost) { L.browseHost = host; L.browseStart = t }
        const browseTime = (t - (L.browseStart ?? t)) % 6
        const stall = host && browseTime < 2.1 && NPCS.find(o => o.key === host && o.ready && o.n)
        if (stall) {
          st.sisterAct = host === 'baker' ? 'bread' : host === 'grandma' ? 'seedlings' : 'noodles'
          st.sisterTime = browseTime
        }
        L.face.copy(forest?.at || (stall ? stall.n : lead.n)).sub(L.cur); L.face.addScaledVector(L.cur, -L.face.dot(L.cur)); if (L.face.lengthSq() > 1e-12) L.curF.lerp(L.face.normalize(), Math.min(1, dt * 3)) } // keeping an eye on him
      else if(woodland)mv=0
      else L.fol = false // home: back to pacing next frame
      n = _wn.copy(L.cur); fwd = _wf.copy(L.curF)
    } else if (w.mode === 'pace') {
      goalN = w.n // its blockers (the quay's bay) are theirs to use
      const wk = w.work, working = !!wk && wk.periods.includes(per) && ((t + i * 3.3) % (wk.on + wk.off)) < wk.on
      // Give Natsu an occasional quiet daytime pause on her giant-tree round.
      if (brother && working && per === 'day' && !talking && !greetHold && !L.reaction) {
        const elapsed = (t + i * 3.3) % (wk.on + wk.off)
        const pause = Math.floor((t + i * 3.3) / (wk.on + wk.off))
        if (pause % 3 === 1 && elapsed < 4.8) {
          st.sisterAct = 'think'
          st.sisterTime = elapsed
        }
      }
      const spd = clockPace(L, npc, talking || greetHold || working || L.reaction ? 0 : (w.speeds?.[per] ?? (per === 'night' ? 0.55 : per === 'evening' ? 0.8 : 1)), dt)
      L.pc += dt * (st.pilot ? st.pilot.speed / w.range : w.w) * spd; const ph = L.pc + i, s_ = Math.sin(ph), c = Math.cos(ph)
      n = _wn.copy(w.n).addScaledVector(w.tan, s_ * w.range / R).normalize(); fwd = _wf.copy(w.tan)
      if (st.batch) fwd.applyAxisAngle(n, paceTurn(c))
      else fwd.multiplyScalar(c >= 0 ? 1 : -1)
      L.wayGap = L.heading ? headingGap(L.heading.facing, fwd, n) : 0
      mv = spd > 0 ? ss(0.12, 0.35, Math.abs(c)) : 0
      if (working) act = wk.act; else if (w.carry && mv > 0.2) act = 'carry'
    } else if (w.mode === 'anchor') { // walk to this period's spot, then do the activity there
      const visiting = w.marketVisit && forest?.stage!=='shelter' && (!(w.farm || w.singleTeaBreak) || L.tripDay!==G.s.day) && !OLD_WORLD && per === 'day' && (MOMO_TRIP && w.key === 'toddler' || G.s.day % (w.visitEvery ?? 3) === (w.visitOn ?? 0))
      npc.trip = !!visiting || (w.resident && npc.key==='toddler' && per!=='night')
      const repairDue=w.repairRound && per==='day' && G.s.day%4===2 && L.repairDay!==G.s.day
      const farmDay = w.farmDay ? farmClock(rot.a).day : 0
      const deliveryEvening=w.fishRoute && per==='evening' && G.s.day%3===1
      if(coastal){
        // The save rolls over at sunrise, partway through the morning.
        const visitDay=per==='morning' && !fixed?dayFromPhase(rot.a+.42):G.s.day
        dockStop=availableSeat(harbourStop(w.key,per,visitDay,rot.a,Math.max(T.rain||0,WEATHER.kind==='storm'?1:WEATHER.kind==='drizzle'?.4:0)),P)
        if(w.vendor&&dockStop&&!dockStop.indoors&&harbourEvents.visit?.key===w.key)dockStop=outside[w.key]
        if(w.key==='fisherman'&&P.harbour){
          const f=fraction(rot.a,per)
          const eligible=per==='day'&&f>=.43&&f<.5&&visitDay%2===0&&G.s.lastSeaTrip!==visitDay&&
            (T.rain||0)<.08&&!/drizzle|storm|rain/.test(WEATHER.kind)&&(.61-f)*DAY_SEC*(Math.PI*2+1.25-5.6)/(2*Math.PI)>114
          if(eligible||P.harbour.fishing)dockStop=quay.depart
        }
        if(talking || greetHold)dockStop=L.outing??null
        L.outing=dockStop
        if(dockStop?.exchange && st.exchangeDone===G.s.day+'-'+per)
          dockStop=w.key==='fisherman'?quay.sort:quay.counter
      }
      // Optional bee garden detours use this walker's real route and pause the daily itinerary.
      if(npc.key==='grandma'||npc.key==='farm wife'||npc.key==='toddler'){
        npc.farmOpen=!!L.cur&&ready&&!OLD_WORLD&&per==='day'&&!visiting&&!forest&&!invited&&
          !wetForest&&!L.lakeStay&&!dogHold&&!talking&&
          (!greetHold||(playing&&play===st.koharuGame))&&!st.cart&&!st.holdBale&&
          !st.teaGuest&&!st.basket&&!npc.keeperCue&&!npc.familyCue&&
          !(w.farm&&NPCS.some(p=>p.childStop?.escort&&p.childStop.parent===npc))
      }
      const garden=npc.farmOpen&&npc.farmInvite
      const pe = garden || dockStop || (coastal && w.key==='fishwife' && per==='morning' ? w.plan.day : null) || (deliveryEvening && w.eveningDelivery ? w.eveningDelivery : !deliveryEvening && per==='evening' && w.quietEvening ? w.quietEvening : repairDue ? w.repairRound : visiting ? w.marketVisit : forest || (w.farmDay ? w.farmDay(farmDay, per) : w.plan[per])); let pl = pe
      if(peak.site)pl=peak.site.courtStop(w.key,per,G.s.day,pl,st)
      if(w.familyChild)pl=familyStop(L.family??={},NPCS,per,G.s.day,t)
      if (w.farmDay) st.basket = false // the back basket is only worn for the cut (farmDays withBasket)
      const fishSequence=!dockStop && w.fishRoute && (per==='morning' || (per==='evening' && (w.quietEvening || deliveryEvening)))
      if(w.fishRoute && !fishSequence)L.farmPlan=null
      if (((w.resident && !visiting) || fishSequence || w.farm || (w.teaVisit && visiting)) && Array.isArray(pe)) {
        if (pe!==L.farmPlan) { L.farmPlan=pe; L.stop=0; L.dwell=0 }
        const stopAt = k => w.teaVisit ? teaStop(npc.key, pe[k], L.cur) : pe[k]
        pl=stopAt(L.stop)
        if (L.cur && L.cur.angleTo(pl.n)*R<.02 && !talking && !greetHold && !(npc.familyCue && t-npc.familyCue.at<.3)) L.dwell+=dt
        if (w.farmDay) { // the rice year: the work they do moves the crop on, the bales and the cart
          const f = Math.min(1, L.dwell / pl.dur), wk = pl.work
          if (wk && L.dwell > 0) { if (wk.kind === 'thresh') noteThresh(farmDay, wk.from + (wk.to - wk.from) * f); else if (['hoe', 'plant', 'cut'].includes(wk.kind)) noteWork(farmDay, wk.kind, wk.k, wk.s, f) }
          if (L.dwell <= 0) L.baleFor = null
          if (pl.bale && L.dwell >= pl.baleAt && L.baleFor !== pl) { L.baleFor = pl
            if (pl.bale !== 'give') noteBale(farmDay, pl.bale)
            L.holding = pl.bale === 'pick' || pl.bale === 'unload' }
          if (L.dwell > 0 && !pl.bale && !pl.carry) L.holding = false
          // the cart: taken at a 'push' stop, pushed on to a 'leave' (let go there) or a 'home' stop (parked in the yard)
          if (pl.cart) { if (L.dwell > 0) L.cart = pl.cart === 'leave' ? 'left' : pl.cart === 'home' ? null : 'push'
            else if (pl.cart !== 'push' && L.cart) L.cart = 'push' }
          st.holdBale = !!L.holding; st.cart = L.cart || null; st.cartBales = cartBales(farmDay)
          st.basket = pl.basket ? (L.dwell >= pl.basketAt) === (pl.basket === 'on') : !!pl.wear }
        if ((pl.exchange && st.exchangeDone===G.s.day+'-'+per) || L.dwell>=pl.dur) {
          if((w.farm || w.singleTeaBreak) && visiting && L.stop===pe.length-1)L.tripDay=G.s.day
          if(repairDue && pl.act==='repairScarecrow')L.repairDay=G.s.day
          L.stop=fishSequence ? Math.min(L.stop+1,pe.length-1) : (L.stop+1)%pe.length; L.dwell=0; pl=stopAt(L.stop)
        }
       } else if(w.mill){
        pl=w.mill.stop(w.mill,st,L.cur,per,G.s.day,dt,talking||greetHold,/rain|drizzle|storm/.test(WEATHER.kind),P.marketSeat?.bench===MILL_BENCH.n,NPCS)
      } else if (Array.isArray(pe) && (st.pilot || (startup.mobile && (member || pilot)))) {
        const previous = L.itinerary === pe && pe[L.slot]
        const arrived = previous && !talking && !greetHold && !L.lakeStay &&
          L.cur && L.cur.angleTo(previous.n)*R < (previous.drift || .02)
        pl = timedStop(L, pe, t + i * 5.3, arrived, dt)
      } else if (Array.isArray(pe)) { const tot = pe.reduce((s, x) => s + (x.dur || 20), 0); let u = (t + i * 5.3) % tot; for (const x of pe) { u -= (x.dur || 20); if (u < 0) { pl = x; break } } }
      if(npc.key==='toddler' || npc.key==='grandpa'){
        const stop=fieldTrip(L,npc.key,G.s.day,invited && !visiting && ready && !pl.teaSeat && !pl.bench,
          talking || greetHold,dt)
        if(stop){
          pl=stop
          if(npc.key==='toddler')npc.trip=true
          if(L.lakeStay>0 && !talking && !greetHold)st.lakeActivity=stop.stage
        }
      }
      if(w.farm)npc.farmStop=pl
      const child=npc.key==='farm wife' && NPCS.find(p=>p.w.familyChild && p.ready && p.childStop?.escort && p.childStop.parent===npc)
      const waitForChild=child && npc.n && child.n && npc.n.distanceToSquared(child.n)>(.55/R)**2
      if(w.familyChild)npc.childStop=pl
      if(w.fishRoute){
        st.fetching=!!pl.exchange || (dockStop===quay.unload)
        st.quayHands=!!dockStop && !pl.exchange && !pl.harbour && dockStop!==quay.offer
         st.actor=ref.current
        if(pl.stage==='fishCounter' && st.counterAnchor!==pl){
          const forward=pl.at.clone().projectOnPlane(pl.n).normalize()
          st.counterRotation=new THREE.Quaternion().setFromRotationMatrix(
            new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(pl.n,forward),pl.n,forward))
          st.counterAnchor=pl
          st.counterPoint=pl.n.clone().lerp(pl.at,.24).normalize()
          st.counterPoint.multiplyScalar(R+height(pl.n)+harbourLift(pl.n)+.205)
        }
      }
      if(liveRail && (w.key==='fishwife'||w.key==='scholar') && !pl.partner && !pl.exchange && !pl.host){
        const wet=T.rain>.08||/rain|drizzle|storm/.test(WEATHER.kind)
        const day=per==='morning'&&!fixed?dayFromPhase(rot.a+.42):G.s.day
        const index=visitIndex(w.key,pl.stage,per,day,fraction(rot.a,per),wet)
        if(index>=0 && (!talking&&!greetHold || L.railStop))pl=railVisit(index)
      }
      if(w.key==='scholar')pl=scholarStop(pl,G.s.day,!npc.inMuseum&&(talking||greetHold||st.gift||w.event||npc.trip))
      if (w.teaVisit && !pl.teaSeat) guestGone(npc.key)
      if (COOK_STOP && chibiCook(w)) pl = [pe].flat().find(x => x.stage === COOK_STOP) || pl // debug: ?cookStop=cook|tout|stroll holds that stop
      if (!L.cur) { L.cur = (visiting && w.homeRow ? w.homeRow : pl.n).clone().normalize(); L.curF.copy(pl.at).sub(L.cur) }
      if (L.cur.angleTo(pl.n)*R<.055) npc.visitHost=pl.host
      if(w.key==='scholar')st.study = pl.study
      npc.stage = pl.stage || pl.act
      goalN = pl.n
      let goal = pl.n
      if (NEWCHAR) { // round the baker's tables: waypoints worked out once per new spot (npc/route.js)
        if (L.rTo !== pl.n) {
          const returning=L.forestOuting&&!forest
          L.forestOuting=(forest===pl && (npc.key==='grandpa'||npc.key==='basket girl')) || (returning&&L.cur.angleTo(pl.n)*R>6)
          const previousVisit=L.railStop
          L.railStop=pl.stage==='railVisit'?pl:null
          L.rTo = pl.n
          L.commuting=coastal && (L.railStop!=null || w.fishRoute && L.cur.distanceToSquared(pl.n)>(9/R)**2)
          if (w.farm) { // a chore in a paddy is reached (and left) along its lane, from the bund at the lane's end
            const exit = L.wade && L.cur.angleTo(L.wade.n) * R < .05 ? L.wade.entry : null
            const yardHop = pl.yard && !exit && L.cur.angleTo(hutNormal) * R < 1.3 // across the hut's yard: straight there
            L.route = yardHop ? routeVillager(L.cur, pl.n) : [...(exit ? [exit] : []), ...farmRoute(exit ?? L.cur, pl.entry ?? pl.n, routeVillager), ...(pl.entry ? [pl.n] : [])]
            L.wade = pl.entry ? pl : null
          } else if(coastal && (dockStop || L.wasCoast || w.fishRoute)){
            const skip=new Set([...usedBy(L.cur,{who:'villager'}),...usedBy(pl.n,{who:'villager'})])
            L.route=visitRoute(L.cur,pl,previousVisit,(x,y)=>(w.dock?anglerRoute:harbourRoute)(x,y,(a,b)=>navRoute(a,b,{who:'villager',skip})))
            L.wasCoast=!!dockStop || (L.wasCoast && L.cur.distanceToSquared(pl.n)>(1/R)**2)
          } else if(!OLD_WORLD && npc.key==='scholar')L.route=visitRoute(L.cur,pl,previousVisit,(x,y)=>fieldRoute(x,y,routeVillager))
          else if(returning)L.route=routeVillager(L.cur,pl.n,undefined,true)
          else if(w.mill)L.route=w.mill.route(L.cur,pl.n,routeVillager)
          else L.route = w.familyChild && !(pl.escort && L.cur.distanceToSquared(pl.n)<(1.2/R)**2) ? farmRoute(L.cur,pl.n,routeVillager) : routeVillager(L.cur, pl.n) }
        while (L.route.length > 1 && (L.cur.angleTo(L.route[0]) * R < 0.02 || passedRoadSample(L.cur,L.route))) L.route.shift()
        goal = L.route[0] }
      // drift (sweeping, pottering): sway about the spot once there; the walk to it still goes round things
      if (pl.drift && (!NEWCHAR || (L.route.length === 1 && L.cur.angleTo(pl.n) * R < pl.drift + 0.3))) goal = _tw.copy(pl.n).addScaledVector(tangentAt(pl.n, 0), Math.sin(t * 0.25 + i) * pl.drift / R).normalize()
      if(w.farm || w.familyChild)bankLift=paddyBankLift(L.cur) // up onto the bunds, down into the water of a paddy bed
      const d = L.cur.angleTo(goal) * R, sweeping = pl.drift && d < 0.25
      const mark = pl.snap ? .003 : .012 // snap spots are met exactly, so walk nearly all the way
      if (d > mark && st.batch && st.act === 'sit' && st.actW > .08) {
        // Stand before departing. The route and the previous seat height stay valid.
        mv = L.pace = 0
      } else if (d > mark && (L.pace > 0 || !talking && !greetHold && !waitForChild)) {
        const run = w.mill && pl.act === 'run' && !st.millCarry
        const mode = run ? 'run' : w.familyChild && pl.escort ? 'brisk' : 'walk'
        const speed = sweeping ? .1 : routeSpeed(st, run ? .49 : w.familyChild ? .35 : .28, mode)
        st.runK = run ? 1 : 0
        const travel = coastPace(speed,L.commuting)
        const pace = sweeping ? 1 : setPace(L, npc, goal, talking || greetHold || waitForChild, !L.route || L.route.length === 1 ? d - mark : 9, travel, dt)
        const step = Math.min(d, travel * pace * dt) / R
        const dv = _tw.copy(goal).addScaledVector(L.cur, -L.cur.dot(goal)).normalize()
        L.cur.addScaledVector(dv, step).normalize()
        if (!sweeping) L.curF.lerp(dv, Math.min(1, dt * 6))
        mv = sweeping ? .4 : d > .12 ? 1 : .5
        if (sweeping) act = pl.act
      }
      else { mv = L.pace = 0; if (pl.drift || L.cur.angleTo(pl.n) * R <= 0.02) { act = pl.act; bench = pl.bench; if (pl.snap && !talking) L.cur.copy(pl.n) } } // snap: stand exactly on the spot (Daikichi at his stove)
      if((w.resident || forest) && act && !talking && !greetHold && !visiting && !st.lakeActivity){
        forestStage=forestAction(npc,NPCS,pl.stage)
        st.forestHidden=pl.stage==='inside'
        if(st.forestHidden)npc.trip=false
      }
      if (mv === 0 || sweeping) { L.face.copy(pl.at).sub(L.cur); L.curF.lerp(L.face.addScaledVector(L.cur, -L.face.dot(L.cur)).normalize(), Math.min(1, dt * 3)) }
      n = _wn.copy(L.cur); fwd = _wf.copy(L.curF); st.tool = pl.tool; st.sitTalk = pl.sitTalk; st.look = pl.sitTalk || 0; if (pl.seed !== undefined) st.talkSeed = pl.seed
    } else { n = _wn.copy(w.n).normalize(); fwd = _wf.copy(w.fwd); mv = 0 }
    if (L.reaction && brother.n && !L.fol) {
      act = 'look'
      L.face.copy(brother.n).projectOnPlane(n)
      if (L.face.lengthSq() > 1e-12) {
        if (!L.sisterFacing) L.sisterFacing = fwd.clone()
        fwd.copy(L.sisterFacing.lerp(L.face.normalize(), Math.min(1, dt * 5)))
      }
    } else L.sisterFacing = null
    // greet each other in passing: two villagers walking within ~0.4 units wave once (cooldown), cheap O(22) scan at ~2 Hz
    if (!talking && ready) { L.gT = (L.gT || 0) - dt; L.gCD = (L.gCD || 0) - dt
      if (full && L.gT <= 0 && L.gCD <= 0 && st.move > 0.3 && (L.scan = (L.scan || 0) - dt) <= 0) { L.scan = 0.5; for (const o of NPCS) { if (st.cart==='push' || o.st.cart==='push' || o === npc || !o.ready || !o.n || npc.childStop?.parent===o || o.childStop?.parent===npc) continue; if (o.n.angleTo(n) * R < 0.42 && (o.st.move > 0.3 || o.stage)) { L.gT = 1.6; L.gCD = 22 + (i % 5) * 3; o.greetAt = t; L.greeted = o; o.greeter = npc; break } } }
      const passing = (replyWave && !act) || L.gT > 0
      if (passing && chibiPostman(w)) { if (!L.bowed && act !== 'sit') { L.bowed = true; st.greetN = (st.greetN || 0) + 1 } if (act !== 'sit') act = 'look'; mv = 0 } // he bows (tanabeActs) rather than waves
      else if (passing && !w.mill && !st.quayCrate && !(coastal && st.fetching) && act !== 'sit' && !(w.farm && (st.cart === 'push' || st.holdBale))) { act = 'wave'; mv = 0 } // hands full (the cart, a bale): no wave
      if (!passing) L.bowed = false }
    let frozen=false
    if(npc.n && (talking || greetHold || act==='wave') && !(L.pace>0)){
      frozen=true
      // A wave can start after computing this frame's proposed route position.
      // Freeze its clock too, so the first step back cannot jump ahead.
      if (st.batch) { L.clk = previousClock; L.pc = previousPace }
      n=_wn.copy(npc.n)
      if(L.cur)L.cur.copy(n)
      mv=0
    }
    if(!OLD_WORLD && npc.n && crossesMarketFence(npc.n,n)){
      n=_wn.copy(npc.n)
      if(L.cur)L.cur.copy(n)
      mv=0
    }
    // never inside anything solid (world/blockers.js, docs/blocking-framework.md): routes go round blockers, and this
    // pushes every step back out to the rim, the same rule that stops her. The goal's own blockers (a seat) are used.
    // (and the ones they are stepping out of when they set off: a seat they got up from stays theirs until they're off it)
    if (goalN !== L.skipN) { L.skipN = goalN; L.skip = new Set([...(goalN ? usedBy(goalN, { who: 'villager' }) : []), ...(npc.n ? usedBy(npc.n, { who: 'villager' }) : [])]); L.leaving = npc.n ? usedBy(npc.n, { who: 'villager' }) : null; if (goalN) for (const b of usedBy(goalN, { who: 'villager' })) L.leaving?.delete(b) }
    if (L.leaving?.size) for (const b of L.leaving) if (blockerDepth(b, n) <= 0) { L.leaving.delete(b); L.skip.delete(b) }
    const nearB = nearList(L.near ||= nearCache(), n)
    if (FOOT) { const b = insideBlocker(n, { list: nearB, skip: L.skip, who: 'villager' }); if (b) footPush(npc, b, blockerDepth(b, n), act, per) }
    if (pushOut(n, { list: nearB, skip: L.skip, who: 'villager' }) && !trip && L.cur && (w.mode === 'anchor' || L.brk || L.fol)) L.cur.copy(n)
    if (KF && npc.n && nearKeeper(n) && w.mode === 'anchor' && n.distanceToSquared(npc.n) < (.2 / R) ** 2) {
      const foot = KF.keeperLift(npc.n)
      if (KF.keeperBlocked(npc.n, n, foot)) {
        n.copy(KF.keeperSlide(npc.n, n, foot) || npc.n)
        if (L.cur) L.cur.copy(n)
      }
    }
    const validStep=p=>!insideBlocker(p,{list:nearB,skip:L.skip,who:'villager'}) &&
      !(npc.n && (entersWater(npc.n,p)||crossesMarketFence(npc.n,p))) &&
      !(KF && npc.n && nearKeeper(p) && KF.keeperBlocked(npc.n,p,KF.keeperLift(npc.n)))
    // Path and pace walkers compute an absolute position from their clock.
    // Hold that clock while yielding, then walk back to the interrupted leg.
    const timed=!L.brk && !L.fol && (w.mode==='path'||w.mode==='pace')
    if(timed && L.rejoin && npc.n && !trip){
      const gap=n.distanceTo(npc.n)*R
      if(gap>.02 && gap<1.5){
        n.lerp(npc.n,1-Math.min(1,.33*dt/gap)).normalize()
        L.clk=previousClock;L.pc=previousPace
      }else L.rejoin=false
    }
    if(ready && npc.n && mv && !trip && !talking && !greetHold && (timed||L.cur) &&
        cartTraffic(npc,n,L.heading?.facing??fwd,NPCS,validStep,dt)){
      if(timed){L.rejoin=true;L.clk=previousClock;L.pc=previousPace}
      else L.cur.copy(n)
      if(n.distanceToSquared(npc.n)<1e-12)mv=0
    }
    // Drift over for whoever is coming, a few seconds before they meet (npc/makeWay.js).
    npc.companion = npc.childStop?.escort ? npc.childStop.parent : null
    const toGo = L.fol ? L.toGo : timed || !goalN || !npc.n ? 9 : npc.n.angleTo(goalN) * R
    // Two people stuck shoulder to shoulder in a narrow place: one waits, and the other walks round them.
    const rubbing = actors.touched(npc)
    L.rub = rubbing?.st && rubbing.st.move > .2 && st.move > .2 ? (L.rub || 0) + dt : 0
    if (L.rub > .7 && rubbing.i > i) { L.yield = 2; L.rub = 0 }
    L.yield = Math.max(0, (L.yield || 0) - dt)
    if (L.yield && npc.n && !trip && L.cur && !timed) { n.copy(npc.n); L.cur.copy(n); L.lat = 0; mv = 0 }
    else if (frozen) L.lat = 0
    else if (ready && npc.n && !trip && !L.rejoin && st.cart !== 'push' && !L.wade) {
      const pace = routeSpeed(st, .28), moving = L.pace > 0
      const want = moving ? makeWay(npc, npc.n, fwd, pace * L.pace, COMPANY, validStep, toGo) : 0
      // Someone standing on this leg: walk round them, by the same router that goes round the stalls.
      L.detour = Math.max(0, (L.detour || 0) - dt)
      if (!timed && npc.wayTo && !L.detour && L.route?.length && !(npc.wayTo.velocity?.lengthSq() > .0009)) {
        L.detour = 1.2
        while (L.route.length > 1 && occupied(npc, L.route[0], COMPANY)) L.route.shift()
        const extra = standing(npc, npc.n, L.route[0], COMPANY)
        if (extra.length) L.route.splice(0, 1, ...navRoute(npc.n, L.route[0], { who: 'villager', skip: L.skip, extra }))
        while (L.route.length > 1 && occupied(npc, L.route[0], COMPANY)) L.route.shift()
      }
      if (moving && npc.wayBrake < 1) {
        n.lerpVectors(npc.n, n, npc.wayBrake).normalize()
        if (timed) { L.clk = previousClock + (L.clk - previousClock) * npc.wayBrake; L.pc = previousPace + (L.pc - previousPace) * npc.wayBrake }
        else L.cur?.copy(n)
      }
      L.lat = (L.lat || 0) + (want - (L.lat || 0)) * (1 - Math.exp(-7 * dt))
      _sideways.crossVectors(n, fwd).normalize()
      if (timed) {
        L.aside = (L.aside || 0) + L.lat * dt
        if (!npc.wayTo && moving) L.aside -= Math.sign(L.aside) * Math.min(Math.abs(L.aside), pace * .3 * dt)
        _base.copy(n)
        n.addScaledVector(_sideways, L.aside / R).normalize()
        if (!validStep(n)) { L.aside *= .8; n.copy(_base) }
      } else if (Math.abs(L.lat) > .002 && moving) {
        _base.copy(n)
        n.addScaledVector(_sideways, L.lat * dt / R).normalize()
        if (validStep(n)) L.cur?.copy(n)
        else n.copy(_base)
      }
      if ((timed || L.brk) && catchUp(n, npc.n, pace, dt)) { L.clk = previousClock; L.pc = previousPace }
      if (timed || L.brk) pushOut(n, { list: nearB, skip: L.skip, who: 'villager' })
      if (L.brk) L.cur.copy(n)
      if (moving) fwd.addScaledVector(_sideways, .8 * L.lat / pace)
    } else L.lat = L.aside = 0
    if(st.forestHidden || st.millHidden || st.quayHidden || !ready)actors.remove(npc)
    else if(actors.place(npc,n,npc.h<.46?bodyRadius.child:bodyRadius.villager,
        validStep)){
      if(!trip && L.cur && (w.mode==='anchor'||L.brk||L.fol))L.cur.copy(n)
      if(npc.n && npc.n.distanceToSquared(n)<1e-12)mv=0
    }
    if (FOOT) footStep(npc, n, act, per, L.skip)
    const travelled = npc.n ? npc.n.distanceTo(n)*R : 0
    npc.velocity = (npc.velocity || new THREE.Vector3()).copy(n).sub(npc.n || n).multiplyScalar(travelled < .15 ? R / dt : 0)
    npc.n = (npc.n || new THREE.Vector3()).copy(n); if (w.mode !== 'anchor') npc.stage = act || (mv > 0.2 ? 'walk' : 'idle')
    let greetStarted = false
    // Hoshino, Hana and Daikichi: when she comes near they sometimes stop, turn to her and greet her (hoshinoActs / hanaActs 'greet', daikichiActs 'welcome')
    // Mr. Tanabe touches his cap and bows (tanabeActs 'bow'), but not while he sits on his break
    if (((w.farm && act !== 'sit' && !st.cart && !st.holdBale) || (chibiScholar(w) && act !== 'sit') || chibiBasket(w) || chibiToddler(w) || chibiCook(w) || (chibiPostman(w) && act !== 'sit')) && !talking && P.n && ready) { const close = P.n.angleTo(n) * R < 0.6 && !(window.__home && window.__home.inside) && !(window.__museum && window.__museum.inside)
      L.gH = (L.gH ?? 4) - dt; if (close && !L.herIn && L.gH <= 0) { L.gH = 30; if (Math.random() < 0.65) { greetStarted = true; L.greetT = chibiPostman(w) ? 3.4 : 2.9 } } L.herIn = close
      if (L.greetT > 0) { L.greetT -= dt; mv = 0; act = w.farm ? (w.key==='farmer'?'hatTip':'farmWave') : 'look'; L.face.copy(P.n).sub(n); L.face.addScaledVector(n, -L.face.dot(n)); if (L.face.lengthSq() > 1e-12) { L.face.normalize(); L.curF.lerp(L.face, Math.min(1, dt * 5)); fwd.copy(L.curF) } } }
    if (!dogHold) L.dogF = 0; else if (!L.dogF) { L.dogF = 1; L.curF.copy(fwd) } // path walkers keep no heading of their own: turn from where they were facing
    if (dogHold && !talking && act !== 'sit') { mv = 0; L.face.copy(PD.n).sub(n); L.face.addScaledVector(n, -L.face.dot(n)); if (L.face.lengthSq() > 1e-12) { L.face.normalize(); L.curF.lerp(L.face, Math.min(1, dt * 4)); fwd.copy(L.curF) } }
    if (talking && P.n && act !== 'sit') { mv = 0; if (act !== 'sit') act = 'chat'; L.face.copy(P.n).sub(n); L.face.addScaledVector(n, -L.face.dot(n)); if (L.face.lengthSq() > 1e-12) { L.face.normalize(); L.curF.lerp(L.face, Math.min(1, dt * 5)); fwd.copy(L.curF) } }
    // Only chat after arrival. Seated breaks, hands-on work and player dialogue take priority.
    let socialBusy=false
    npc.availableForChat=ready && !OLD_WORLD && !talking && !greetHold && !(L.greetT>0) &&
      travelled<.0001 && n.dot(SQ)>Math.cos(4/R) && ['look','chat','sell','tout','greet'].includes(act)
    if(!talking && !greetHold && act==='look' && (npc.stage==='compareCarving'||npc.stage==='inscription') && t%24<8){
      const partner=NPCS.find(o=>o.stage===(npc.stage==='compareCarving'?'inscription':'compareCarving'))
      if(partner?.ready && partner.n && partner.st.move<.12 && !partner.w.talking && n.angleTo(partner.n)*R<.9){
        socialBusy=true
        fwd.copy(partner.n).projectOnPlane(n).normalize()
        if(Math.floor(t/2)%2===Number(npc.key==='grandpa'))act='chat'
      }
    }
    if((forestStage==='compare' || forestStage==='fieldNotes') && t%21<7){
      const other=NPCS.find(o=>o.key===(npc.key==='scholar'?'old lady':'scholar'))
      if(other?.ready && !other.w.talking && other.n && other.st.move<.12 && n.angleTo(other.n)*R<.6){
        socialBusy=true
        fwd.copy(other.n).projectOnPlane(n).normalize()
        if(Math.floor(t/2)%2===Number(npc.key==='scholar'))act='chat'
      }
    }
    if(npc.availableForChat && t%22<9){
      const partner=marketPartner(npc,NPCS,(.62/R)**2)
      if(partner){
        socialBusy=true
        fwd.copy(partner.n).projectOnPlane(n).normalize()
        act=(Math.floor(t/2)%2===Number(npc.key<partner.key))?'chat':'look'
        if(npc.key==='postman' && L.lastMarketBow!==Math.floor(t/22)){
          L.lastMarketBow=Math.floor(t/22)
          st.greetN=(st.greetN||0)+1
        }
      }
    }
    if(w.fishRoute){
      const arrived=goalN && n.distanceToSquared(goalN)<(.025/R)**2 && travelled<.0001
      st.atCounter=arrived && npc.stage==='fishCounter'
      st.fishAction=null
      npc.atExchange=arrived && npc.stage==='catchExchange' && !talking
      if(npc.atExchange){
        const giving=npc.key==='fisherman'
        const other=NPCS.find(o=>o.key===(giving?'fishwife':'fisherman'))
        const giver=giving?npc:other, token=G.s.day+'-'+per
        const present=!!(other?.atExchange && other.n && other.n.distanceToSquared(n)<(.34/R)**2)
        if(giver){
          const session=giver.exchangeSession??={}
          const elapsed=handoffClock(session,token,present,t*NPC_SPEED)
          if(present){
            st.fishAction=giving?'fishGive':'fishReceive'; st.fishTime=elapsed
            st.fishPartner=other
            fwd.copy(other.n).projectOnPlane(n).normalize()
          }
          if(session.done)st.exchangeDone=token
        }
      }else if(st.atCounter){
        const customer=marketPartner(npc,NPCS,(.68/R)**2)
        const player=P.n && !HOME.inside && !HOME.alt && P.n.distanceToSquared(n)<(.62/R)**2
        const visitor=talking?'player':customer?.key || (player?'player':npc.beeGuest?'beeGuest':null)
        const state=L.fishCounter??={}
        const previous=state.act
        st.fishAction=stallAction(state,dt,visitor)
        st.fishTime=state.time
        if(st.fishAction==='fishStraighten'){
          if(previous!==st.fishAction){
            state.startAlignment=st.fishProgress??0
            state.endAlignment=state.startAlignment<.5?1:0
          }
          st.fishProgress=THREE.MathUtils.lerp(state.startAlignment,state.endAlignment,
            THREE.MathUtils.smoothstep(state.time,.9,2.2))
        }
        if(customer && !talking)fwd.copy(customer.n).projectOnPlane(n).normalize()
      }else L.fishCounter=null
    }
    if(w.familyChild){
      const cue=familyAction(npc,npc.childStop,L.family,NPCS,t,dt,talking||travelled>=.0001||greetHold)
      if(cue && travelled<.0001){
        act=cue.act;st.familyTime=cue.time;st.familyPalm=null
        fwd.copy(L.curF.lerp(L.face.copy(npc.childStop.childFace).projectOnPlane(n).normalize(),Math.min(1,dt*6)))
      }
      if(act==='sit'){
        const both=NPCS.filter(p=>p.w.farm && p.st.act==='sit').length===2
        if(both && !st.bothResting)st.scootAt=t
        st.bothResting=both
      }else st.bothResting=false
    }
    if(w.farm){
      npc.farmHeading=(npc.farmHeading??new THREE.Vector3()).copy(fwd)
      const cue=npc.familyCue
      if(cue && cue.work===npc.farmStop && t-cue.at<.3 && !talking && travelled<.0001 && ['pullSeedlings','repairScarecrow'].includes(act)){
        act=cue.kind==='yuiSeed'?'offerSeedling':'takeStraw'
        st.familyTime=cue.time
        const target=cue.to
        fwd.copy(L.curF.lerp(L.face.copy(target).projectOnPlane(n).normalize(),Math.min(1,dt*6)))
      }
    }
    if(playing){
      st.playStart=play.start
      act=play.child==='toddler'?'play':play.child==='big sister'?'wave':(npc.key==='yui'?'yuiTwirl':'play')
      fwd.copy(play.other.n).projectOnPlane(n).normalize()
    }
    if(w.key==='grandpa'){
      st.courtRest=!!bench && bench===peak.site?.courtSeat.n
      if(ready && !talking && !greetHold && (act==='remember'||st.courtRest))st.courtTime+=dt
    }
    st.teaGuest = act==='sit' && bench===teaGuestSeat.bench
    if(!st.teaGuest)st.teaServed=false
    if(coastal){
      if(!dockStop && travelled<.0001 && goalN && n.distanceToSquared(goalN)<(.025/R)**2)L.wasCoast=false
      const arrived=!!dockStop && travelled<.0001 && n.distanceToSquared(dockStop.n)<(.021/R)**2
      const active=arrived && !talking && !greetHold && !socialBusy && act===dockStop.act
      if(w.key==='dock boy'){
        if(arrived && dockStop===quay.fetch)L.hasCrate=true
        if((dockStop!==quay.fetch && dockStop!==quay.deliver) || (arrived && dockStop===quay.deliver))L.hasCrate=false
        st.quayCrate=L.hasCrate && dockStop===quay.deliver && !talking && !greetHold
      }
      st.quayPose=harbourPose
      quayActivity(npc,dockStop,NPCS,t,active)
      if(w.vendor&&dockStop)st.shopClosed=!!dockStop.indoors
      if(w.vendor&&active&&dockStop===outside[w.key]&&harbourEvents.visit?.key===w.key){
        L.shop=null
        const passing=(!HOME.inside&&P.n&&P.n.distanceToSquared(n)<(1.28/R)**2)||
          NPCS.some(o=>o!==npc&&o.ready&&o.n&&o.st.move>.12&&o.n.distanceToSquared(n)<(1.24/R)**2)
        st.shop=outsideAction(harbourEvents.visit,t,passing)
      }else if(w.vendor && active && dockStop===w.plan.day){
        const visitor=NPCS.find(o=>o!==npc && o.ready && o.quayReady && !o.w.vendor &&
          !o.w.talking && o.st.move<.12 && o.quayReady.at===dockStop.at)
        const player=!HOME.inside && atShop(dockStop,w.key==='mio'?quay.supply:quay.seafood,P.n,1.16/R)
        const guest=player?'player':visitor?.key??null
        const peer=NPCS.find(o=>o!==npc && o.w.vendor && o.quayReady===o.w.plan.day)
        const weather=(T.rain>.08||WEATHER.kind==='drizzle')?'rain':WEATHER.kind==='breezy'?'gust':null
        st.shop=shopStep(L.shop??={},w.key,t,shopPeriod(w.key,per,fraction(rot.a,per)),G.s.day,
          guest,weather,peer&&!peer.st.shop?.guest,st.quayTime-(st.shooAt??-100))
        st.shopGreeting=guest?t-st.shop.arrival:100
        const {event,age}=harbourEvents
        if(!guest&&event==='sunset'&&age<25)st.shop={action:'sunset',u:age/25}
        if(!guest&&event==='gull'&&w.key==='mio'&&st.quayTime-st.shooAt>1.9&&st.quayTime-st.shooAt<5.9)st.shop={action:'watch',u:(st.quayTime-st.shooAt-1.9)/4}
      }else if(w.vendor){
        st.shop=L.shop=null
        st.shopGreeting=100
      }
      if(w.vendor&&st.shop&&!st.shop.guest){
        const {event,age}=harbourEvents
        if(event==='gust')st.shop={action:'gust',u:age/6}
        if(event==='fish'&&age>.54&&age<3.85)st.shop={action:'listen',u:(age-.54)/3.31}
        if(event==='crab'&&w.key==='nagi'&&age>2&&age<8)st.shop={action:'crab',u:(age-2)/6}
      }
      npc.quayBench=arrived?dockStop.bench:null
      if(active&&dockStop===quay.depart&&P.harbour&&!P.harbour.fishing&&G.s.lastSeaTrip!==G.s.day){
        P.harbour.sendGonta()
        G.s.lastSeaTrip=G.s.day
      }
      st.quayHidden=(arrived && dockStop.indoors && !talking)||(w.key==='fisherman'&&!!P.harbour?.fishing)
      st.quayWind=WEATHER.kind==='breezy'
      st.seaGust=w.key==='sailor girl'?coastalWind.value:
        w.vendor&&harbourEvents.event==='gust'&&!st.quayHidden?harbourEvents.gain:0
      if(active && dockStop.stage==='train' && st.quayJob)fwd.copy(dockStop.at).projectOnPlane(n).normalize()
      if(st.quayJob==='lunch')act='eat'
    }
    if(w.teaHost && travelled<.0001){
      const customer=NPCS.find(o=>o.st?.teaGuest)
      const near=P.n && P.n.angleTo(n)*R < .65 && !HOME.inside && !HOME.alt
      const seated=TEA.player>=0
      const host=L.teaHost || (L.teaHost={})
      // the player asked for tea (F at a stool): she pours it, then the player drinks (PST.teaSip below)
      const ask=TEA.order?.stage==='asked'; if(ask){TEA.order.stage='pouring';TEA.order.after=host.pours||0}
      act=teaHostAction(host,dt,near,!!customer,seated,talking,ask)
      st.teaTime=host.elapsed
      if(customer && act==='teaPour' && host.elapsed>=3)customer.st.teaServed=true
      const forPlayer=seated && TEA.order?.stage==='pouring' && (host.pours||0)>TEA.order.after // a pour begun after the ask, not one already under way
      if(forPlayer && act==='teaPour' && host.elapsed>=3.4){TEA.order=null;TEA.sip={t:0}}
      const target=act==='teaPour' ? (forPlayer ? _pourAt.copy(teaTable).lerp(teaSeats[TEA.player].n,.45) : teaTable) : near ? P.n : customer?.n
      if(target)fwd.copy(L.curF.lerp(L.face.copy(target).projectOnPlane(n).normalize(),Math.min(1,dt*6)))
    }
    fwd.addScaledVector(n, -fwd.dot(n)).normalize()
    if(w.mill && travelled>.0001 && st.millCarry)act='millWalk'
    else if (travelled>.0001 && w.farm && st.cart === 'push') act = 'pushCart' // leaning into the handcart (the grips take the hands)
    else if (travelled>.0001 && act!=='sweep') {
      act = null
      if (!st.batch || !releasesOnWalk(st.act)) { st.act = null; st.actW = 0 }
    }
    if (act && STATIC_ACTS.has(act) && !(w.mode === 'anchor' && act === 'sweep')) mv = 0
    if(w.farm) st.farmTime = act && act===st.act ? (st.farmTime||0)+dt : 0
    if(forest===insectStop && st.lakeActivity==='watchInsects' && act==='look')forestStage=forestAction(npc,NPCS,'showInsect')
    else if(insects&&st.lakeActivity==='watchInsects'&&act==='look')forestStage='watchInsects'
    if(!act || talking || greetHold || act==='wave')forestStage=null
    if(forestStage&&st.woodCue&&!mv&&!dogHold){
      const cue=st.woodCue
      if(cue.target&&act!=='sit')fwd.copy(L.curF.lerp(L.face.copy(cue.target).projectOnPlane(n).normalize(),Math.min(1,dt*5)))
      if(cue.name==='copycat'&&cue.u>.28){st.sisterAct='discover';st.sisterTime=(cue.u-.28)*5}
    }
    st.forestTime=forestStage && st.forestAct===forestStage ? st.forestTime+dt : 0
    st.forestAct=forestStage
    if(forestStage==='mix' && st.forestTime>6 && pendingRemedy(G.s.taken))G.s.taken['ume-mixed']=G.s.taken['ume-bench']
    const keeper=npc.keeperCue
    if(keeper&&!socialBusy&&!talking&&!greetHold&&travelled<.0001&&
       (npc.availableForChat||act==='teaIdle')){
      socialBusy=true
      fwd.copy(L.curF.lerp(L.face.copy(keeper.n).projectOnPlane(n).normalize(),Math.min(1,dt*5)))
      act=w.teaHost?'teaWelcome':keeper.t<2.5?'chat':keeper.kind==='curiosity'?'play':'look'
    }
    const guest=npc.beeGuest
    if(guest&&npc.availableForChat&&!socialBusy&&!keeper&&!TALK.open){
      socialBusy=true
      fwd.copy(L.curF.lerp(L.face.copy(guest.n).projectOnPlane(n).normalize(),Math.min(1,dt*5)))
      act=guest.t<1.85?'look':'chat'
    }
    st.railNod=0
    if(npc.stage==='railVisit' && L.railStop && passenger.current?.live && !socialBusy &&
      !talking && !greetHold && act==='look' && travelled<.0001 && n.distanceToSquared(L.railStop.n)<(.025/R)**2){
      const cue=platformLife(railTour,passenger.current.time,L.railStop.index,T.night,L.railCue??={})
      if(cue.wave>.25)act='wave'
      st.railNod=cue.nod
      socialBusy=!!(cue.wave||cue.nod)
    }
    // What they may notice (animation/notice.js, lazy): her, Pip at a run, and whoever they are waving to.
    st.sights = SIGHTS; st.tall = npc.h; st.stage = npc.stage
    const friend = L.gT > 0 ? L.greeted : replyWave ? npc.greeter : null
    st.friend = friend?.n && friend.n.distanceToSquared(n) < (1 / R) ** 2 ? friend.n : null
    // The route and the routines above choose where to face. Turn there on foot.
    const cadence = st.pilot?.pace, H = L.heading ??= { facing: fwd.clone(), pivot: makePivot() }
    const jumped = !L.placed || !npc.ready || travelled > .15 || st.forestHidden || st.millHidden || st.quayHidden
    if (jumped) { H.facing.copy(fwd); H.spin = H.gap = 0 }
    const turned = jumped ? 0 : turnToward(H, fwd, n, dt, cadence)
    fwd.copy(H.facing)
    st.pivot = H.pivot; st.turnGap = H.gap; npc.facing = H.facing
    H.pivot.step(dt, turned, H.gap, H.spin, travelled < .0001 && !jumped && act !== 'sit' && st.act !== 'sit')
    // Finish most of a turn before sitting down or picking up new work.
    if (act && act !== st.act && Math.abs(H.gap) > .7) act = null
    if (st.batch) blendAction(st, act, dt)
    else {
      if (act) st.act = act
      st.actW += ((act ? 1 : 0) - st.actW) * Math.min(1, dt * 3.5)
      if (!act && st.actW < .02) st.act = null
    }
    if (st.pilot) {
      st.pilot.advance(st, travelled, dt)
    } else {
      mv=Math.min(1,travelled/(Math.max(.001,dt)*.28))
      st.move += (mv - st.move) * Math.min(1, dt * 6); st.phase += dt * (NEWCHAR ? (chibiScholar(w) ? 9.4 /* ChibiHoshino walk.rate: brisk short steps */ : chibiToddler(w) ? 12 /* ChibiMomo walk.rate: quick toddler steps */ : chibiBasket(w) ? 11 /* ChibiHana walk.rate */ : chibiCook(w) ? 7.1 /* ChibiDaikichi walk.rate */ : chibiPostman(w) ? 10 /* ChibiTanabe walk.rate */ : w.cfg.walk?.rate ?? RATE[w.cfg.age] ?? 8) : w.cfg.kid ? 11 : w.cfg.elder ? 6.5 : 8.5) * st.move * (w.mode === 'path' ? Math.max(0.7, Math.min(1.15, st.rate ?? 1)) : 1)
    }
    if (st.batch) personalGreeting(st, L.greetT > 0 && !talking && (!act || act === 'look'), greetStarted)
    else if (greetStarted) st.greetN = (st.greetN || 0) + 1
    const lakePier=w.dock && (!coastal || onLakePier(n))
    const platform=stationLevel(n)
    st.motionDriver?.step(st,dt,n,fwd,full,!!(platform!==null||lakePier||bench||(deckLevel(n)!==null)||bankLift||bridgeLift(n)||nearKeeper(n)),talking,socialBusy,WEATHER.kind)
    if(st.stepIdle){
      const near=!HOME.inside && !HOME.alt && P.n && n.distanceToSquared(P.n)<(.95/R)**2
      st.stepIdle(dt,!ready || !full || !!st.quayJob || talking || socialBusy || greetHold || L.greetT>0 || travelled>.0001,near || (w.teaHost && L.teaHost?.guestSeated),npc.stage,per==='day'||per==='morning')
    }
    const g = ref.current; g.quaternion.setFromRotationMatrix(_wm.makeBasis(_wx.crossVectors(n, fwd), n, fwd))
    if(w.farm || w.familyChild)L.bankLift=THREE.MathUtils.damp(L.bankLift||0,bankLift,10,dt)
    if (!KF && nearKeeper(n)) loadKeeperFloor()
    // The centre of the sand ribbon is raised .014 above terrain. Bridge
    // steps replace that surface instead of stacking on top of it.
    const trail = (pilot || member) && w.mode === 'path' && !OLD_WORLD ? .011 : 0
    g.position.copy(n).multiplyScalar(platform!==null ? R+platform+.005 : lakePier ? R + LAKE_W + 0.135 : R + height(n) + 0.005 + Math.max(trail,bridgeLift(n),harbourLift(n)) + (KF ? KF.keeperLift(n) : 0) + (act==='remember' ? .035 : L.bankLift||0))
    if (w.deck && lakePier) {
      const up = w.deck.up
      _wx.crossVectors(up, fwd).normalize()
      g.quaternion.setFromRotationMatrix(_wm.makeBasis(_wx, up, _wy.crossVectors(_wx, up)))
      g.position.copy(n).multiplyScalar(w.deck.radius / n.dot(up))
    }
    if(w.familyChild && npc.childStop?.waterPoint && act==='yuiRipple'){
      const point=st.ripplePoint??=new THREE.Vector3()
      point.copy(npc.childStop.waterPoint).sub(g.position).applyQuaternion(_wqYui.copy(g.quaternion).invert())
    }
    if(bench && bench===peak.site?.guestSeat)g.position.lerp(_tw.copy(bench).multiplyScalar(R+height(bench)+.005),st.actW)
    st.meadowPose = bench===guestBank.n ? guestBank.pose : null
    st.seatSurface = bench && act === 'sit'
      ? (R + height(bench) + (bench===guestBank.n ? .008 : st.courtRest ? peak.site.courtSeat.top : bench===hutNormal ? hutSeatTop : st.teaGuest ? teaGuestSeat.top : MARKET_SEAT_TOP)) / n.dot(bench) - g.position.length()
      : st.batch && st.act === 'sit' ? st.seatSurface : null
    if (planetRef.current) { // cull by distance (close views) and by horizon (anything on the planet's far side)
      _f.copy(g.position).applyMatrix4(planetRef.current.matrixWorld); _c0.setFromMatrixPosition(planetRef.current.matrixWorld)
      const up = _wy.copy(_f).sub(_c0).normalize(), toCam = _wz.copy(camera.position).sub(_f).normalize()
      g.visible = up.dot(toCam) > (TOUCH && VIEW.mode === 'orbit' ? 0.5 : -0.05) && (VIEW.mode === 'orbit' || /* mobile orbit: skip the few-px villagers along the limb */ camera.position.distanceTo(_f) < (TOUCH ? 7 : 10) /* polish-ship: tighter villager range to fit village budget */) } else g.visible = true
    if(npc.key==='scholar'){
      const inside=!!(npc.stage==='museumDesk'&&goalN&&(npc.inMuseum||n.distanceToSquared(goalN)<(.052/R)**2))
      if(inside!==!!npc.inMuseum){
        npc.inMuseum=inside
        // Hide the departing model before React unmounts the hall subtree.
        if(npc.hallModel)npc.hallModel.visible=inside
        emitMuseum()
      }
    }
    if(npc.inMuseum || st.millHidden || st.forestHidden || st.quayHidden){g.visible=false;npc.ready=false;actors.remove(npc)}
    }
    L.placed = true
  })
  const model = modelReady && (w.vendor ? <Seller st={st} fish={w.key==='mio'} touch={TOUCH}/> : CHIBI && q.has('pathDrafts') && pathDrafts[w.cfg.name] ? <PathVillagerLazy id={pathDrafts[w.cfg.name]} equipped st={st} res={TOUCH?40:56} scale={w.cfg.name==='tall teen'?.97:.9}/> : CHIBI && q.has('lakesideDrafts') && ['angler','mother'].includes(w.cfg.name) ? <LakesideLazy angler={w.cfg.name==='angler'} equipped st={st} res={TOUCH?40:52} scale={.96}/> : w.loadMill ? <MillFamilyLazy child={w.key==='miller girl'} st={st} res={TOUCH?44:60}/> : w.familyChild ? <YuiLazy st={st} res={TOUCH?40:52}/> : CHIBI && w.farm ? (w.key === 'farmer' ? <TetsuoLazy st={st} scale={1.05} res={TOUCH?40:52}/> : <SachiLazy st={st} scale={1.10} res={TOUCH?40:52}/>) : CHIBI && w.cfg.name === 'fishwife' ? <OharuLazy st={st} scale={1.002} res={TOUCH ? 40 : 52}/> : CHIBI && w.cfg.name === 'yukata lady' ? <ShizukaLazy st={st} scale={CAST_SCALE.shizuka} res={TOUCH ? 40 : 52} /> : chibiGrandma(w) ? <ChibiFuku st={st} scale={CAST_SCALE.fuku} res={TOUCH ? 40 : 52} /> : chibiFisher(w) ? <ChibiGonta st={st} scale={GONTA_SCALE} res={TOUCH ? 36 : 44} /> : chibiPostman(w) ? <ChibiTanabe st={st} scale={CAST_SCALE.tanabe} res={TOUCH ? 36 : 44} /> : chibiBaker(w) ? <ChibiKikoLazy st={st} scale={0.8} res={TOUCH ? 36 : 44} /* x BAKER_SIZE inside: a little taller than her, shorter than Gonta (KT) */ /> : chibiBasket(w) ? <ChibiHana st={st} scale={CAST_SCALE.hana} res={TOUCH ? 36 : 44} /> : CHIBI && w.cfg.name === 'big sister' ? <ChibiNatsu st={st} scale={CAST_SCALE.natsu} res={TOUCH ? 36 : 44} /> : chibiToddler(w) ? <ChibiMomo st={st} scale={CAST_SCALE.momo} res={TOUCH ? 36 : 44} /> : chibiCook(w) ? <ChibiDaikichi st={st} scale={DAIKICHI_SCALE} res={TOUCH ? 36 : 44} /> : chibiScholar(w) ? <ChibiHoshino st={st} scale={HOSHINO_SCALE} res={TOUCH ? 40 : 52} /> : CHIBI && npc.key === 'grandpa' ? <ChibiIshi st={st} res={TOUCH ? 36 : 44} scale={CAST_SCALE.ishi} /> : NEWCHAR ? <Character cfg={w.cfg} st={st} res={TOUCH ? 36 : 44} /* ship trim (was 40/48) */ scale={0.8} /> : <PersonLazy cfg={w.cfg} st={st} seed={i} />)
  return <group ref={ref} userData={{ memoryActor: true }}>{modelReady && <Suspense fallback={null}>{pilot ? <PilotLazy name={pilot} st={st} touch={TOUCH}/> : member ? <BatchLazy member={member} st={st} touch={TOUCH}>{model}</BatchLazy> : model}{CHIBI && w.farm && w.key !== "farmer" && <CartRigLazy st={st}/>} {coastal && !w.vendor && !w.dock && <HarbourTools st={st} kid={w.key==='dock boy'}/>}<BootMark name={modelMark} /></Suspense>}</group>
}
const Seller=lazy(()=>import('./characters/villagers/HarbourSellers.jsx'))
const HarbourTools=lazy(()=>import('./characters/villagers/HarbourTools.jsx'))
const CartRigLazy = lazy(() => import('./world/CartRig.jsx'))
const MarketBench = lazy(() => import('./world/MarketBench.jsx'))
function Bench() {
  return <Suspense fallback={null}>{[[BENCH.n, BENCH.fwd], [SLOTS.bench2.n, SLOTS.bench2.fwd]].map(([n, fwd], i) =>
    <Basis key={i} n={n} fwd={fwd}><MarketBench /></Basis>)}</Suspense>
}
// the baker's two tables in the square (kneading by the oven, bread for sale at the stall), on the square side of her spots
const CoolingRack = lazy(() => import('./world/CoolingRack.jsx'))
const BAKERY = BAKERY_TABLES.map((t, i) => ({ ...t, geo: [kneadTableGeo, breadTableGeo][i] }))
function BakeryTables() {
  const mat = useMemo(() => paint(toon('#ffffff', { vertexColors: true }), 0.15, false, 9), [])
  const geos = useMemo(() => BAKERY.map(b => b.geo(!OLD_WORLD)), [])
  return BAKERY.map((b, i) => <Basis key={i} n={b.n} fwd={b.fwd}><mesh geometry={geos[i]} material={mat}><Outlines thickness={0.006} color={INK} /></mesh>{!OLD_WORLD && i===1 && <Suspense fallback={null}><CoolingRack material={mat}/></Suspense>}</Basis>)
}
// ?view=lineup: every villager in a row (dev view), lazy chunk
const LineupLazy = lazy(() => import('./debug/Lineup.jsx'))

// ---------- traveller ----------
const P = { n: SPAWN.clone(), fwd: new THREE.Vector3(), h: 0, vy: 0, target: null, move: 0, phase: 0, wUp: new THREE.Vector3(), face: new THREE.Vector3(), wFwd: new THREE.Vector3(), wPos: new THREE.Vector3() }
{ const t = new THREE.Vector3(0, 1, 0); P.fwd.copy(t.sub(P.n.clone().multiplyScalar(P.n.dot(t)))).normalize().negate() }
const KEYS = {}
window.__keys = KEYS
if (VIEW.mode === 'detail') { P.n.copy(bl(B0, 0.08, 0)); P.fwd.copy(B0.tan) }
if (VIEW.mode === 'zone' && q.get('z') === 'square-arrival') {
  P.n.copy(squareSpot(1.30, SLOTS.gate.b + 0.15))
  P.fwd.copy(SQ).addScaledVector(P.n, -SQ.dot(P.n)).normalize()
}
window.__player = P
_setupHome()
TALK.onOpen = () => { for (const k in KEYS) KEYS[k] = false; P.target = null } // she stops while talking
function Keys() {
  useEffect(() => {
    const d = e => { const k = e.key.toLowerCase(); if (gameBlocksKeys()) { if (k === ' ') e.preventDefault(); return } KEYS[k] = true; if (k === ' ' && Math.abs(P.h - floorLift(P.n)) < 0.003) P.vy = 1.9; if (k === 'v') { if (HOME.inside || HOME.alt) toast('Step outside to see the whole planet', 'leaf'); else setViewMode(VIEW.mode === 'follow' ? 'orbit' : 'follow') } if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault() }
    const u = e => { KEYS[e.key.toLowerCase()] = false }
    addEventListener('keydown', d); addEventListener('keyup', u); return () => { removeEventListener('keydown', d); removeEventListener('keyup', u) }
  }, [])
  return null
}
const _prevN = new THREE.Vector3()
const _cv = new THREE.Vector3()
const NOWATER = q.has('nowater') // debug: walk through water like before
// the orbit camera's heading: a tangent direction on the sphere that the camera looks along. It is carried along as she
// walks (re-projected onto her tangent plane), turned only by the player's drag (CAM.yaw), and never swings back behind her.
export const CAMH = { fwd: new THREE.Vector3(), right: new THREE.Vector3(), w: new THREE.Vector3() }
const _dir = new THREE.Vector3(), _cx = new THREE.Vector3(), _strafe = new THREE.Vector3(), FOL = makeFollow()
const signedAngle = (a, b, n) => Math.atan2(_cx.crossVectors(a, b).dot(n), a.dot(b)) // from a to b, about n
const tangent = (v) => { v.addScaledVector(P.n, -v.dot(P.n)); if (v.lengthSq() < 1e-6) v.copy(P.fwd); return v.normalize() }
function stepCamHeading(dt) {
  if (CAMH.fwd.lengthSq() < 0.5) CAMH.fwd.copy(P.fwd)
  tangent(CAMH.fwd)
  const input = cameraInput(CAM, performance.now())
  if (CAM.yaw) { CAMH.fwd.applyAxisAngle(P.n, -CAM.yaw); CAM.yaw = 0 }
  // lazy follow: she's walking and the camera has been left alone ~2 s: it eases round behind her (not when she walks toward it).
  // `input` is a finger / mouse steering the camera (CAM.look), never the walking stick: holding the stick used to count as camera input and held the follow off on phones
  const off = window.__game?.G?.s?.settings?.camFollow === false || VIEW.mode !== 'follow'
  const turn = lazyFollow(FOL, { moving: P.move > 0.3, input, gap: signedAngle(CAMH.fwd, P.fwd, P.n), off }, dt)
  if(P.sailing&&!input){
    const gap=signedAngle(CAMH.fwd,P.fwd,P.n)
    CAMH.fwd.applyAxisAngle(P.n,Math.sign(gap)*Math.min(1.1*dt,Math.abs(gap)*(1-Math.exp(-3.1*dt))))
  }else if (turn) CAMH.fwd.applyAxisAngle(P.n, turn)
  if (window.__camShot === 'kite') CAMH.fwd.lerp(P.fwd, Math.min(1, dt * 1.2)).projectOnPlane(P.n).normalize() // flying the kite: the camera keeps looking out past her at it (she always faces it)
  CAMH.right.crossVectors(CAMH.fwd, P.n).normalize()
}
// while the same keys stay held her path is locked to the world, so the following camera can swing round without
// bending it into a circle; a new direction (or letting go) takes the camera's current frame again
const MV = { intent: null, fwd: new THREE.Vector3(), right: new THREE.Vector3() }
// leaving the house: the camera lands in front of her, looking at her face (the door behind her)
HOME.camFront = () => { CAMH.fwd.copy(P.fwd).negate() }
// the camera swings round behind her, looking the way she faces (the meadow's bench, kite and hollows)
if (typeof window !== 'undefined') { window.__camBehind = () => { CAMH.fwd.copy(P.fwd) } }
// She walked into someone: both sway, she loses some speed (animation/bump.js). A brush or a slow nudge is nothing.
const _push = new THREE.Vector3(), _across = new THREE.Vector3()
function bumpInto(who, dt) {
  P.bumpRest = Math.max(0, (P.bumpRest || 0) - dt)
  const fresh = who !== P.met
  P.met = who
  if (!fresh || !who?.st || !who.facing || P.bumpRest) return
  _push.copy(who.n).sub(P.n).projectOnPlane(P.n).normalize()
  const speed = (P.footSpeed || 0) * _push.dot(P.fwd)
  if (speed < .45) return
  const force = Math.min(1, (speed - .35) / .85)
  bumped(who.st, _push.dot(_across.crossVectors(who.n, who.facing)), _push.dot(who.facing), force)
  bumped(PST, -_push.dot(_across.crossVectors(P.n, P.face)), -_push.dot(P.face), force * .7)
  P.footSpeed = 0; P.rebound = .3 + .35 * force; P.bumpRest = 1.5 // half a step back, about 3 to 6 cm of ground
}
function stepPlayer(dt) {
  if (HOME.exitFrame || P.sailing || P.rowing || P.marketSeat || !P.gs) P.footSpeed=0
  if (HOME.exitFrame) return
  stepCamHeading(dt)
  // camera-relative movement: WASD / arrows / the stick are screen directions; she turns toward the way she walks
  const mi = moveIntent(KEYS, PAD)
  if(P.sailing){
    const locked=G.ui.fish||gameBlocksKeys()||actLocked()||VIEW.mode!=='follow'
    const throttle=PAD.active?PAD.y:mi.y,steer=PAD.active?PAD.x:mi.x
    P.harbour.step(P,dt,locked||Math.abs(throttle)<.1?0:throttle,locked||Math.abs(steer)<.09?0:steer)
    actors.remove(P)
    return
  }
  if(mi.mag||P.target)P.cancelCloud?.()
  if (P.marketSeat) {
    if (P.n.angleTo(P.marketSeat.n)*R > .08) P.marketSeat=null
    else if (mi.mag || P.target) leaveMarketSeat(P)
    else { actors.place(P,P.n,bodyRadius.player); P.move=0; P.vy=0; P.h=0; P.gs=0; P.v=0; return }
  }
  let f = 0, turn = 0
  const KM = window.__kiteMove // world/MeadowLife.jsx while the kite is up: { face (toward the kite, planet-local), speed }
  if (mi.mag > 0) { if (sameIntent(MV.intent, mi)) tangent(MV.fwd); else { MV.intent = { ...mi }; MV.fwd.copy(CAMH.fwd) } MV.right.crossVectors(MV.fwd, P.n).normalize()
    _dir.copy(MV.fwd).multiplyScalar(mi.y).addScaledVector(MV.right, mi.x).normalize()
    if (KM) { _strafe.copy(_dir); f = mi.mag * KM.speed } else { // flying the kite: she steps any way the keys say and keeps facing the kite
    const gap = Math.atan2(_cx.crossVectors(P.fwd, _dir).dot(P.n), P.fwd.dot(_dir)) // signed angle her facing -> the wanted way
    const reverse = P.moveTrolley && Math.abs(gap)>Math.PI*.65
    turn = reverse ? gap-Math.sign(gap)*Math.PI : gap
    f = (reverse ? -1 : 1)*mi.mag*walkFactor(Math.abs(turn)) } } else MV.intent = null
  const run = !P.moveTrolley && (KEYS.shift || (PAD.active && PAD.run))
  let go = f
  if (gameBlocksKeys() && G.ui.panel) go = 0
  if (actLocked() || G.ui.fish) { go = 0; turn = 0; P.target = null } // polish: she stands still during an action
  if (f || turn) P.target = null
  if (turn && !P.rowing) P.fwd.applyAxisAngle(P.n, turn * Math.min(1, dt * 10)) // ease toward the wanted way (camera-relative)
  if (KM) P.fwd.lerp(_cx.copy(KM.face).projectOnPlane(P.n).normalize(), Math.min(1, dt * 6)).normalize()
  if (P.rowing) {
    actors.remove(P)
    if (!gameBlocksKeys() && !actLocked() && !G.ui.fish) P.rowing.step(dt, mi.mag ? _dir : null,mi.mag||1)
    return
  }
  if (P.target) {
    const tg = P.target.clone().addScaledVector(P.n, -P.n.dot(P.target))
    if (P.n.angleTo(P.target) < (P.target === P.fieldStand ? .032/R : .015) || tg.lengthSq() < 1e-8) P.target = null
    else {
      tg.normalize()
      go = P.moveTrolley && tg.dot(P.fwd)<Math.cos(Math.PI*.65) ? -1 : 1
      P.fwd.lerp(tg.multiplyScalar(go),Math.min(1,dt*8)).normalize()
    }
  }
  const onFoot = CHIBI && !KM && !P.moveTrolley && !window.__bike?.RIDE?.mounted && footLimit
  const locked = !go && (actLocked() || (gameBlocksKeys() && G.ui.panel))
  P.playIntent=Math.abs(go)
  const speed = P.moveTrolley ? .68 : run ? 1.51 : .88
  if (onFoot) {
    const brake=PST.life?.play
    P.footSpeed = locked ? 0 : !go && brake?.id==='skid' && P.footSpeed>0 ? brakeSpeed(brake,dt) : footVelocity(P.footSpeed || 0,go,run,dt,footLimit)
    P.gs = P.footSpeed / (run ? footLimit : .88)
  } else {
    P.footSpeed = 0
    P.gs = locked ? 0 : speedEase(P.gs || 0,go,dt)
    easeMovement(P,go ? Math.max(.35,Math.min(1,Math.abs(go))) : 0,dt)
  }
  _prevN.copy(P.n)
  const mul = window.__moveMul ? window.__moveMul() : (P.spd || 1) // Stage E: energy, swift and the bicycle (walking itself stays free)
  P.n.addScaledVector(KM ? _strafe.projectOnPlane(P.n).normalize() : P.fwd, (onFoot ? P.footSpeed : P.gs * speed) * mul / R * dt).normalize()
  if (P.rebound) { // before the collisions, so a step back is checked like any other
    if (onFoot) { P.footSpeed = 0; P.n.addScaledVector(P.fwd, -P.rebound / R * dt).normalize() }
    P.rebound *= Math.exp(-10 * dt); if (P.rebound < .06 || !onFoot) P.rebound = 0
  }
  const pass = ropePass(P.n)
  for (const c of COLLIDERS) { if ((c.what==="lake" && pierLevel(P.n)!==null) || (c.what==="harbour" && deckLevel(P.n)!==null) || c.r === undefined || (pass && c.n === Zc.cliff)) continue; const a = P.n.angleTo(c.n); if (a < c.r) { const d = P.n.clone().addScaledVector(c.n, -P.n.dot(c.n)).normalize(); P.n.copy(c.n).multiplyScalar(Math.cos(c.r)).addScaledVector(d, Math.sin(c.r)).normalize() } }
  if (!OLD_WORLD && (crossesHut(_prevN,P.n,PLAYER_RADIUS) || crossesMarketFence(_prevN,P.n))) { P.n.copy(_prevN); P.target=null }
  if (resolveFence(_prevN, P.n, HOME.gatePassable, PLAYER_RADIUS) && P.target) P.target = null
  if(!OLD_WORLD && COLLIDERS.some(o=>(o.kind==="coast" || o.kind==="lookout") && o.hw!==undefined && blockerDepth(o,P.n,.03)>0)) P.n.copy(_prevN)
  guideBridge(P.n)
  if (!NOWATER && entersWater(_prevN,P.n)) { P.n.copy(_prevN); P.target=null; P.move=0; P.gs=0 }
  if (!KF && !OLD_WORLD && KEEPER_SUMMIT.dot(P.n) > .6) loadKeeperFloor() // fetch and bake on the way up, before it is needed
  if (nearKeeper(P.n)) { // the peak's rock faces: slide along them; only the carved steps climb to the shrine
    if (!KF) { loadKeeperFloor(); if (KEEPER_SUMMIT.dot(P.n) > KEEPER_SUMMIT.dot(_prevN)) P.n.copy(_prevN) }
    else if (KF.keeperBlocked(_prevN, P.n, P.h)) { const s = KF.keeperSlide(_prevN, P.n, P.h); if (s) P.n.copy(s); else { P.n.copy(_prevN); P.target = null } }
  }
  actors.place(P,P.n,bodyRadius.player,p=>
    !insideBlocker(p,{who:'player'}) && (NOWATER||!entersWater(_prevN,p)) &&
    (OLD_WORLD||(!crossesHut(_prevN,p,PLAYER_RADIUS)&&!crossesMarketFence(_prevN,p))) &&
    !resolveFence(_prevN,p,HOME.gatePassable,PLAYER_RADIUS) &&
    !(KF&&nearKeeper(p)&&KF.keeperBlocked(_prevN,p,P.h)),!!P.target)
  if (onFoot) bumpInto(personAt(actors.touched(P)), dt)
  P.moveTrolley?.(P,_prevN)
  P.fwd.addScaledVector(P.n, -P.fwd.dot(P.n)).normalize()
  if(!OLD_WORLD && (onBridgeDeck(_prevN)||onBridgeDeck(P.n)||deckLevel(_prevN)!==null||deckLevel(P.n)!==null||pierLevel(_prevN)!==null||pierLevel(P.n)!==null)) P.h+=height(_prevN)-height(P.n)
  const platform=stationLevel(P.n)
  if(platform!==null || stationLevel(_prevN)!==null){
    // Follow descending treads immediately while grounded. Preserve jumping.
    if(P.vy===0)P.h=floorLift(P.n,platform)
    else P.h+=height(_prevN)-height(P.n)
  }
  settleHeight(P, floorLift(P.n,platform), dt)
  // step cycle from her real ground speed after collisions (gait.js): pushing into a wall or fence, she stops stepping;
  // a slow push gives shorter, fewer steps. On the bicycle the pedals keep following distance, as before.
  const dist = _prevN.distanceTo(P.n) * R, sg = P.gs < 0 || (KM && _strafe.dot(P.fwd) < -0.3) ? -1 : 1 // backing away from the kite: steps run backwards
  P.grade = PST.grade
  advanceMotion(P, dist, dt, null, sg, window.__bike?.RIDE?.mounted, run, onFoot)
  if (onFoot) {
    if (dist<1e-7) P.footSpeed=0
    easeMovement(P, dist>1e-7 ? Math.min(1,dist/Math.max(.0001,dt*.55)) : 0, dt)
  }
}
const PM = { tunic: toon('#5f8fc4'), skin: toon('#f8d9bf'), hat: toon('#e9c46a'), band: toon('#d9655b'), cape: toon('#d9655b', { side: THREE.DoubleSide }), boot: toon('#6b4a3a'), eye: toon('#2e2420'), cheek: toon('#f4a3a0'), bag: toon('#b98a5a') }
const footLimit = JOG
const sampleN=new THREE.Vector3(), footSide=new THREE.Vector3()
const footGround=terrainSupport((z,x)=>{
  if (!z && !x) return footGround.base
  sampleN.copy(P.n).addScaledVector(P.face,z/R).addScaledVector(footSide,x/R).normalize()
  return height(sampleN)+floorLift(sampleN)
},{x:.89,y:.89,z:.89})
const probe=new THREE.Vector3()
function safePlay(){
  if(inFarm(P.n)||nearKeeper(P.n)||onBridgeDeck(P.n)||P.h>.015||P.vy||P.target)return false
  const h=height(P.n)+P.h
  for(const offset of [0,.13,-.13]){
    probe.copy(P.n).addScaledVector(P.fwd,.26/R).addScaledVector(footSide,offset/R).normalize()
    if(insideBlocker(probe,{who:'player'})||entersWater(P.n,probe)||onBridgeDeck(probe)||
       Math.abs(height(probe)+floorLift(probe)-h)>.044)return false
  }
  return true
}
function idleSite(){
  const n=P.n
  if(OLD_WORLD||P.target||P.vy||onBridgeDeck(n)||ropeLift(n)>.005||onSlot(n,.16)||nearHutTrail(n,.19))return 'blocked'
  if(n.distanceTo(playerLookout)*R<1.18)return 'ridge'
  if(n.distanceTo(coastLight.n)*R<1.55)return 'beacon'
  if(n.distanceTo(KEEPER_SUMMIT)*R<1.45)return 'peak'
  if(inSquare(n))return 'square'
  if(deckLevel(n)!==null||n.angleTo(Zc.harbour)<.235)return 'quay'
  if(pierLevel(n)!==null||Math.abs(n.angleTo(Zc.lake)-ZONES.lake.r)<.065)return 'ducks'
  if(n.angleTo(Zc.forest)<ZONES.forest.r)return 'canopy'
  if(!inFarm(n)&&inMeadowField(n)&&underGrass(n)&&distToCurve(n,pathDir,140)>.036*K&&!busy(n))return 'grass'
  return null
}
const socialRight=new THREE.Vector3()
function socialCue(L,T){
  if(OLD_WORLD||HOME.inside||P.target||P.vy||PST.uneven||PST.bridge||onSlot(P.n,.12))return null
  socialRight.crossVectors(P.n,P.face).normalize()
  let closest=.95,friend=null
  for(const npc of NPCS){
    if(!npc.ready||!npc.n||npc.st.talking||!npc.obj?.visible)continue
    const d=npc.n.distanceTo(P.n)*R
    if(d<closest&&(npc.st.act==='wave'||(npc.st.move>.3&&d<.53&&npc.n.dot(P.face)>0))){
      closest=d;friend=npc
    }
  }
  if(friend){
    L.socialSide=friend.n.dot(socialRight)<0?-1:1
    L.socialPartner=friend
    if(friend.st.act==='wave')return 'reply'
    if(safePlay())return 'yieldStep'
  }
  const dog=window.__dog
  if(!dog?.n||dog.visitKey&&dog.state==='visitGreet'||dog.n.distanceTo(P.n)*R>.95)return null
  const distance=dog.n.distanceTo(P.n)*R
  L.socialSide=dog.n.dot(socialRight)<0?-1:1
  L.socialPartner=dog
  if(dog.state==='lie'||dog.state==='sitWait'||dog.state==='sit'){
    if(distance<.58&&L.idle>4&&T.rain<.05&&(T.wet||0)<.3&&idleSite()==='grass'&&safePlay())return 'sitPip'
    return 'curious'
  }
  if(!['potter','follow','greet','pant'].includes(dog.state))return null
  if(dog.speed>1.2&&Math.abs(dog.f.dot(socialRight))>.55)return 'dashPast'
  if(dog.n.dot(P.face)<0&&dog.speed>.17)return 'catchUp'
  if(distance<.42&&dog.speed<.3)return dog.state==='potter'?'curious':'helloPip'
  return null
}
function partnerGone(id){
  const other=PST.life?.socialPartner
  if(!other?.n||other.ready===false||other.n.distanceTo(P.n)*R>(id==='dashPast'?2.1:1.22))return true
  return id==='sitPip'&&(other.speed>.18||other.n.distanceTo(P.n)*R>.67)
}
const PST = { socialCue,partnerGone,idleSite,playful:true,safePlay,phase: 0, move: 0, t: 0, turn: 0, dist: 0 }
const _pp = new THREE.Vector3()
const _pf = new THREE.Vector3()
// r7: the body faces where she actually moves (velocity), not the control heading P.fwd: S walks her toward the camera
// instead of moonwalking; turning in place (A/D, stick) still turns her. Smooth turn: ~10/s angular blend on the tangent plane.
const _fv = new THREE.Vector3(), _fp = new THREE.Vector3(), _fq = new THREE.Vector3()
if(!OLD_WORLD && q.has('footprints')) window.__harbourCheck=()=>{
 const start=P.n.clone(),face=P.fwd.clone(),saved={h:P.h,vy:P.vy,gs:P.gs,footSpeed:P.footSpeed},checks=[]
 for(const path of [harbourPath,harbourPath.slice().reverse()]){
  const a=path[0], b=path.at(-1),route=[a,...routeVillager(a,b)]
  let blocked=0,wet=0,pushes=0,steps=0,worst=0
  P.n.copy(a); P.h=floorLift(a); P.vy=0; P.gs=0
  for(const [i,end] of route.entries()){
   if(!i)continue
   const prev=route[i-1],N=Math.ceil(prev.angleTo(end)*R/.01)
   for(let j=1;j<=N;j++){
    const at=prev.clone().lerp(end,j/N).normalize()
    if(pushOut(at,{who:'villager'}))pushes++
   }
   for(let j=0;j<200&&P.n.angleTo(end)*R>.014;j++){
    const old=P.n.clone(),y=P.h+height(P.n)
    P.fwd.copy(end).projectOnPlane(P.n).normalize(); CAMH.fwd.copy(P.fwd)
    KEYS.w=true;MV.intent=null;stepPlayer(1/60);steps++
    if(entersWater(old,P.n))wet++
    worst=Math.max(worst,Math.abs(P.h+height(P.n)-y))
   }
   if(P.n.angleTo(end)*R>.02){blocked=i;break}
  }
  checks.push({steps,blocked,wet,pushes,worst,remaining:P.n.angleTo(b)*R})
 }
 KEYS.w=false;MV.intent=null;P.n.copy(start);P.fwd.copy(face);Object.assign(P,saved)
 return checks
}

function faceStep(dt) {
  if (P.face.lengthSq() < 0.5) P.face.copy(P.fwd)
  _fv.copy(P.n).sub(_fp); const moved = _fp.lengthSq() > 0 && _fv.length() > 0.02 * dt / R; _fp.copy(P.n)
  const tgt = window.__kiteMove || P.rebound ? P.fwd : moved ? _fv.addScaledVector(P.n, -_fv.dot(P.n)).normalize() : P.move < 0.05 ? P.fwd : null
  P.face.addScaledVector(P.n, -P.face.dot(P.n)).normalize()
  if (tgt) { const a = Math.atan2(_fq.copy(P.face).cross(tgt).dot(P.n), P.face.dot(tgt)); P.face.applyAxisAngle(P.n, a * Math.min(1, dt * 10)) }
}
// r7: same rule indoors — the room code moves hp.x/z along hp.yaw (S = backwards); the body yaw follows the actual motion
const FI = { yaw: null, x: 0, z: 0 }, _Y = new THREE.Vector3(0, 1, 0)
function faceInside(dt, obj) { const hp = HOME.hp; if (!hp) return
  if (FI.yaw === null) { FI.yaw = hp.yaw; FI.x = hp.x; FI.z = hp.z }
  const dx = hp.x - FI.x, dz = hp.z - FI.z; FI.x = hp.x; FI.z = hp.z
  const ps = HOME.pose; if ((ps && ps.k > 0.001) || Math.hypot(dx, dz) > 0.15) { FI.yaw = ps && ps.k > 0.001 ? ps.yaw : hp.yaw; return } // merge: activity poses own the body (bed/tub/chair); teleports (placeAt) resync
  const moved = Math.hypot(dx, dz) > 0.02 * dt, want = moved ? Math.atan2(dx, dz) : P.move < 0.05 ? hp.yaw : null
  if (want !== null) { let d = want - FI.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); FI.yaw += d * Math.min(1, dt * 10) }
  HOME.faceYaw = FI.yaw; obj.quaternion.setFromAxisAngle(_Y, FI.yaw) }
function Traveller() {
  useEffect(()=>()=>{actors.remove(P)},[])
  const ref = useRef(), [bake, setBake] = useState(BOOT.bakePlayer); useEffect(() => onBoot('bakePlayer', () => setBake(true)), [])
  const [gw, setGw] = useState(!!GM.W); useEffect(() => onBoot('game', () => setGw(true)), []) // gw: re-render once the game chunk is in, so the lantern and bike mount even if it lands after her bake
  function updateTraveller(_, dt) {
    SIGHTS.her = HOME.inside || HOME.alt || P.sailing || aboard() ? null : P.n
    SIGHTS.rain = T.rain || 0
    PST.outAt = SIGHTS.her; PST.outFace = P.face
    HER.n = SIGHTS.her; HER.velocity.copy(P.fwd).multiplyScalar(P.footSpeed || 0)
    gather(NPCS)
    SIGHTS.pip = window.__dog?.n && window.__dog.speed > .9 ? window.__dog.n : null
    dt = Math.min(dt, 0.05); HOME.playerObj = ref.current
    if(HOME.inside||HOME.alt){ actors.remove(P); P.footSpeed=0 }
    if (HOME.inside) { HOME.stepInside(dt, KEYS, P, ref.current, footLimit); faceInside(dt, ref.current) } // inside her house
    else if (HOME.alt) HOME.alt(dt, KEYS, P, ref.current) // Stage C museum interior (lazy) moves her
    else if(passenger.current?.place(P,ref.current)){actors.remove(P)}
    else { stepPlayer(dt)
    faceStep(dt); if(P.moveTrolley || P.rowing || P.sailing) P.face.copy(P.fwd)
    const side = _wx.crossVectors(P.n, P.face)
    ref.current.quaternion.setFromRotationMatrix(_wm.makeBasis(side, P.n, P.face))
    const rootHeight = P.marketSeat ? MARKET_SEATED_ROOT + ((P.marketSeat.top ?? MARKET_SEAT_TOP)-MARKET_SEAT_TOP) : .005 + P.h
    ref.current.position.copy(P.n).multiplyScalar(R + height(P.n) + rootHeight)
    if (P.marketSeat) ref.current.position.addScaledVector(P.fwd, MARKET_SEATED_FORWARD)
    }
    PST.seatSurface = P.marketSeat && !HOME.inside && !HOME.alt
      ? (R + height(P.marketSeat.bench) + (P.marketSeat.top ?? MARKET_SEAT_TOP) - ref.current.position.dot(P.marketSeat.bench)) / P.n.dot(P.marketSeat.bench)
      : null
    if (HOME.inside && HOME.pose?.seatTop != null) {
      PST.seatSurface = (HOME.pose.seatTop - HOME.pose.y) * ROOM.S
    }
    const ride = window.__scRide
    if (ride?.riding && !passenger.current) PST.seatSurface = ride.seatTop - ride.seat
    PST.air = HOME.inside || HOME.alt ? 0 : Math.max(0, P.h - floorLift(P.n)) // lets her contact shadow stay on the ground mid-jump
    PST.furniture = HOME.inside ? HOME.pose : null
    if(P.sailing&&P.harbour.seated){PST.air=0;PST.seatSurface=.045}
    if(P.rowing){ PST.air=0; PST.seatSurface=.045 }
    PST.cartGrips=(G.ui.fish ? null : P.rowing?.grips) ?? (P.moveTrolley ? P.cartGrips : null)
    PST.wingVisit=P.wingVisit
    PST.wingHand=P.wingHand??=new THREE.Vector3()
    PST.wingFrame=planetRef.current
    PST.rootRest=P.marketSeat?.forest==='root'
    PST.meadowPose=P.marketSeat?.pose
    tickAct(PST,dt)
    PST.quayPose = ACT.stow?.pose
    if (P.moveTrolley && !HOME.inside && !HOME.alt) { PST.act='pushCart'; PST.ownAct=true; PST.actW=1 }
    if ((P.marketSeat || P.rowing || (P.sailing&&P.harbour.seated)) && !HOME.inside && !HOME.alt) { PST.act='sit'; PST.ownAct=true; PST.actW=1 }
    // at the tea house: a cup poured by Shizuka, drunk sitting (art/chibi/acts.js 'sit' with st.teaSip)
    // game time (dt), not the wall clock, so a slow frame never skips the sip
    if (TEA.sip) TEA.sip.t += dt
    if (TEA.sip && (!P.marketSeat || TEA.sip.t > TEA_SIP_DUR)) TEA.sip = null
    if (TEA.order && (TEA.order.age = (TEA.order.age || 0) + dt) > 15) TEA.order = null // she never got to it (walking, a long chat)
    PST.teaSip = TEA.sip ? TEA.sip.t : null
    PST.phase = P.phase; PST.move = P.move; PST.t = wind.time.value
    PST.stepK = HOME.alt ? undefined : P.stepK; PST.runK = HOME.alt ? undefined : P.runK // gait.js: stride from her real speed (the museum keeps the old walk)
    const free = footLimit && !HOME.alt && !P.marketSeat && !P.rowing && !P.sailing &&
      !P.moveTrolley && !window.__kiteMove && !window.__bike?.RIDE?.mounted
    PST.blockPlay=!free||HOME.inside||gameBlocksKeys()||actLocked()
    PST.intent=free ? P.playIntent||0 : 0
    if(PST.blockPlay){
      PST.bridge=PST.uneven=PST.openGrass=PST.gust=PST.pipBehind=false
    }else{
      PST.bridge=onBridgeDeck(P.n)||ropeLift(P.n)>.005
      PST.uneven=nearKeeper(P.n)
      PST.openGrass=inMeadowField(P.n)&&!inFarm(P.n)
      PST.fine=T.rain<.3 && T.night<.5
      PST.surface=T.rain>.1?'wet':PST.openGrass?'grass':'dirt'
      PST.gust=WEATHER.kind==='breezy'
      const dog=window.__dog?.n
      PST.pipBehind=!!(dog && dog.dot(P.n)>.96 && dog.dot(P.face)<0)
      PST.lookSide=PST.pipBehind&&dog.dot(footSide)<0?-1:1
    }
    PST.footFrame = free ? ref.current : null
    PST.stepLength = P.stepLength
    PST.groundSpeed = P.v
    PST.travelSpeed=P.footSpeed
    PST.footGround = free && !HOME.inside ? footGround : null
    if (PST.footGround && P.stepK>.01) {
      footGround.base=height(P.n)+P.h
      footSide.crossVectors(P.n,P.face)
    }
    PST.carryYarn = HOME.inside && CAT.ball.held
    if (_pp.lengthSq() > 0) PST.dist += Math.min(_pp.distanceTo(ref.current.position), 0.2); _pp.copy(ref.current.position)
    // turn rate (lean into turns, head-led turns). Inside, her body yaw is FI.yaw (P.fwd never moves in there, so this used
    // to read 0 indoors); a jump of more than 1 rad in a frame is a placement (bed, chair, door), not a turn.
    if (HOME.inside) { let a = FI.yaw == null || PST.yaw0 == null ? 0 : FI.yaw - PST.yaw0; a = Math.atan2(Math.sin(a), Math.cos(a)); if (Math.abs(a) > 1) a = 0; PST.yaw0 = FI.yaw; PST.turn += (a / Math.max(dt, 1e-3) - PST.turn) * Math.min(1, dt * 10) }
    else { PST.yaw0 = null; if (_pf.lengthSq() > 0) { const a = Math.atan2(_wy.copy(_pf).cross(P.face).dot(P.n), _pf.dot(P.face)); PST.turn += (a / Math.max(dt, 1e-3) - PST.turn) * Math.min(1, dt * 10) } }
    _pf.copy(P.face)
  }
  // While handling the trolley, place the player and axle before the arm rig samples the grips.
  const handledEarly=useRef(false)
  useFrame((state,dt)=>{
    handledEarly.current=!!P.moveTrolley
    if(handledEarly.current) updateTraveller(state,dt)
  },-2)
  useFrame((state,dt)=>{ if(!handledEarly.current) updateTraveller(state,dt) })
  if (typeof window !== 'undefined') window.__heroG = ref // __heights() measures her too
  return <group ref={ref}>{bake && <Suspense fallback={null}>{SPRITE ? <SpritePerson st={PST} /> : CHIBI ? <ChibiHer st={PST} /> : NEWCHAR ? <GhibliPerson st={PST} /> : <PersonLazy cfg={PEOPLE[0]} st={PST} />}<BootMark name="baked" /></Suspense>}{gw && <GM.W.PlayerLantern />}{gw && <GM.W.PlayerBike st={PST} />}</group>
}
// ?view=zone&z=<key> camera targets (dev / screenshots: shoot.mjs, the README). ?world=old keeps the frozen layout's set.
const OLD_VIEWS = (() => { const HB_LOOK = around(Zc.harbour, 0.29, 2.3); return {
  'square': { cam: around(VILLAGE, 1.3 / R, 0.4), ch: 0.6, look: VILLAGE, lh: 0.2 },
  'harbour-people': { cam: around(HB_LOOK, 1.7 / R, 0.2), ch: 0.75, look: HB_LOOK, lh: 0.2 },
  'lake-waterfall': { cam: around(Zc.lake, 0.42, 3.9), ch: 2.4, look: Zc.lake.clone().lerp(Zc.cliff, 0.55), lh: 0.2 },
  'terraces-train': { cam: dir(-1.2, 2.75), ch: 2.0, look: Zc.terraces.clone().lerp(dir(-0.95, 2.7), 0.45), lh: 0.2 },
  'harbour-ruins': { cam: dir(-0.1, 3.7), ch: 3.4, look: Zc.harbour.clone().lerp(Zc.ruins, 0.45), lh: 0.0 },
  'forest-giant': { cam: around(Zc.giant, 0.78, 4.6), ch: 3.6, look: Zc.giant, lh: 2.0 },
  'meadow-mills': { cam: Zc.meadow.clone().lerp(Zc.mills, 0.15), ch: 2.4, look: Zc.mills, lh: 0.5 },
} })()
// the reworked layout: each view frames its region from the registry (bearings: around()'s, 0 east / pi/2 north)
const NEW_VIEWS = () => { const rg = (id) => zv(region(id)), HB_LOOK = around(rg('harbour'), 0.27, 1.75), TR_C = TRESTLE && railDir(TRESTLE.lonC), POOL = zv(region('cliff')).lerp(rg('terraces'), 0.45), HR_CAM = dir(-0.62, 1.45)
  return {
    cartside:{cam:marketDeck.at(-1.145,2.79),ch:1.175,look:marketDeck.at(-.765,2.326),lh:.185},
    channel:{cam:marketDeck.at(3.408,-2.342),ch:.606,look:marketDeck.at(1.998,-1.37),lh:.516},
    goods:{cam:marketDeck.at(-1.126,1.742),ch:2.46,look:marketDeck.at(-1.18,2.824),lh:.135},
    keeperWalk:{cam:dir(-.933,1.17),ch:4.76,look:dir(-.739,1.175),lh:.11},
    quayWalk:{cam:dir(-.795,2.04),ch:5.17,look:dir(-.695,2.044),lh:.15},
    inlet:{cam:dir(-.81,1.61),ch:3.57,look:dir(-.611,1.60),lh:.155},
    westJoint:{cam:dir(-.798,1.477),ch:1.62,look:dir(-.666,1.398),lh:.152},
    eastJoint:{cam:dir(-.837,1.704),ch:1.93,look:dir(-.697,1.823),lh:.18},
    railShore:{cam:dir(-.729,1.688),ch:1.49,look:dir(-.564,1.642),lh:.054},
    timber:{cam:marketDeck.at(1.756,-1.67),ch:1.915,look:marketDeck.at(.477,.068),lh:.16},
    approach:{cam:marketDeck.at(-2.117,-.921),ch:1.69,look:marketDeck.at(-1.193,.41),lh:.135},
    braces:{cam:marketDeck.at(.446,-1.35),ch:.491,look:marketDeck.at(.36,-.52),lh:.23},
    cutter:{cam:marketDeck.at(1.88,-2.27),ch:.845,look:marketDeck.at(.9,-.888),lh:.665},
    launch:{cam:marketDeck.at(-.816,-2.21),ch:.782,look:marketDeck.at(-.225,-.888),lh:.602},
    fleet:{cam:marketDeck.at(1.38,-3.54),ch:1.83,look:marketDeck.at(.366,-.58),lh:.47},
    creels:{cam:marketDeck.at(-1.152,3.947),ch:.887,look:marketDeck.at(-1.59,3.51),lh:.149},
    porter:{cam:marketDeck.at(-1.236,2.92),ch:.565,look:marketDeck.at(-.765,2.326),lh:.182},
    pots:{cam:marketDeck.at(-1.473,2.71),ch:.677,look:marketDeck.at(-1.59,3.51),lh:.155},
    handcart:{cam:marketDeck.at(-1.01,1.53),ch:1.41,look:marketDeck.at(-.765,2.326),lh:.161},
    baskets:{cam:marketDeck.at(1.872,-.385),ch:.656,look:marketDeck.at(1.46,.4),lh:.365},
    netyard:{cam:dir(-.749,1.735),ch:1.94,look:dir(-.645,1.934),lh:.16},
    marketYard:{cam:dir(-.948,1.77),ch:4.7,look:dir(-.746,2.015),lh:.13},
    drying:{cam:dir(-.736,.828),ch:1.64,look:dir(-.625,1.018),lh:.19},
    freight:{cam:dir(-.732,1.966),ch:1.67,look:dir(-.646,2.16),lh:.20},
    dockside:{cam:marketDeck.at(.41,-2.045),ch:1.46,look:marketDeck.at(.00,.93),lh:.375},
    marketFront:{cam:marketDeck.at(.39,-1.51),ch:1.58,look:marketDeck.at(.03,.92),lh:.38},
    loadingBay:{cam:marketDeck.at(.066,.836),ch:.958,look:coastHouses[2].n,lh:.476},
    fisher:{cam:dir(-.787,1.487),ch:1.18,look:coastHouses[0].n,lh:.44},
    keeperHome:{cam:dir(-.933,1.109),ch:1.23,look:coastHouses[1].n,lh:.44},
    tackle:{cam:dir(-.788,1.704),ch:1.35,look:coastStalls[0].n,lh:.37},
    cargo:{cam:marketDeck.at(.055,.24),ch:1.38,look:coastHouses[2].n,lh:.51},
    tidal:{cam:dir(-1.118,1.226),ch:1.81,look:dir(-.948,1.176),lh:-.131},
    catch:{cam:dir(-.978,1.81),ch:1.73,look:dir(-.858,2.006),lh:.36},
    headland:{cam:dir(-1.155,1.286),ch:3.68,look:dir(-.787,1.155),lh:.55},
    coastwide:{cam:dir(-.996,1.53),ch:11.96,look:dir(-.755,1.537),lh:.35},
    bank:{cam:dir(-.985,2.115),ch:2.56,look:dir(-.801,2.041),lh:.19},
    slip:{cam:dir(-.916,1.435),ch:2.2,look:dir(-.721,1.339),lh:.17},
    context:{cam:dir(-.62,1.24),ch:17.9,look:dir(-.495,1.233),lh:.24},
    wharf:{cam:dir(-1.007,1.585),ch:2.83,look:dir(-.801,1.926),lh:.27},
    span:{cam:dir(-.874,1.613),ch:2.67,look:dir(-.621,1.592),lh:.63},
    beacon:{cam:dir(-1.045,1.594),ch:2.41,look:dir(-.833,1.227),lh:.993},
    port:{cam:dir(-1.136,1.806),ch:3.03,look:dir(-.81,2.015),lh:.41},
    review:{cam:dir(-1.36,1.657),ch:7.05,look:dir(-.745,1.646),lh:.72},
    plan:{cam:dir(-.857,1.641),ch:10.64,look:dir(-.737,1.641),lh:.36},
    bay:{cam:dir(-1.265,1.6),ch:5.13,look:dir(-.71,1.6),lh:.63},
    top:{cam:dir(-.826,1.6),ch:7.7,look:dir(-.717,1.6),lh:.3},
    walk:{cam:dir(-.941,1.53),ch:2.32,look:dir(-.738,1.89),lh:.38},
    outlook:{cam:dir(-.66,1.16),ch:1.42,look:dir(-.871,1.438),lh:.62},
    'square': { cam: squareSpot(6.6, SLOTS.gate.b), ch: 4.4, look: squareSpot(0.8, 4.05), lh: 0.2 }, // the market from high over the path by its lantern gate
    'kiko-counter': { cam: slotPoint(SLOTS.kiko, -1.18, 1.35), ch: 1.18, look: slotPoint(SLOTS.kiko, -.15, .025), lh: .23 },
    'daikichi-cart': { cam: slotPoint(SLOTS.daikichi, -.98, 1.56), ch: .96, look: slotPoint(SLOTS.daikichi, -.17, .04), lh: .27 },
    'square-review': { cam: squareSpot(6.1, SLOTS.gate.b + 0.12), ch: 8.2, look: squareSpot(0.55, SLOTS.gate.b + Math.PI), lh: 0.0 },
    'village-impression': { cam:squareSpot(4.45,SLOTS.gate.b+.025), ch:8.55, look:squareSpot(.53,SLOTS.gate.b+Math.PI), lh:.18 },
    'market-gate-review': { cam:squareSpot(4.65,SLOTS.gate.b), ch:2.65, look:slotPoint(SLOTS.gate,0,.12), lh:.16 },
    'bakery-pond-review': {cam:studioSpot(-2.02,3.47), ch:3.95, look:studioSpot(-2.60,1.47), lh:.04},
    'market-tea-review': { cam:slotPoint(SLOTS.tea,-1.65,2.65), ch:1.65, look:SLOTS.tea.n, lh:.20 },
    'pavement-study': { cam: squareSpot(3.7, SLOTS.gate.b + .27), ch: 2.85, look: squareSpot(1.67, SLOTS.gate.b), lh: .02 },
    'sky-review': { cam: squareSpot(4.05, SLOTS.gate.b), ch: 2.05, look: squareSpot(1.5, SLOTS.gate.b + Math.PI), lh: 2.1 },
    'square-arrival': { cam: squareSpot(2.03, SLOTS.gate.b), ch: 1.43, look: squareSpot(1.47, SLOTS.gate.b + Math.PI), lh: 0.48 },
    'square-top': { cam: around(VILLAGE, 0.6 / R, 1.6), ch: +(q.get('ch') || 7.5), look: VILLAGE, lh: 0.0 }, // straight down on the market square (layout check)
    'harbour-people': { cam: around(HB_LOOK, 1.7 / R, 0.2), ch: 0.75, look: HB_LOOK, lh: 0.2 }, // the bay's north shore (pier walkers)
    'lake-waterfall': { cam: around(rg('lake'), 0.36, 4.4), ch: 3.2, look: rg('lake').lerp(rg('cliff'), 0.62), lh: 0.4 }, // up the river from below the lake to the falls
    'farm-arrival': { cam:pathDir(BRIDGES[0].t-.026), ch:2.26, look:dir(.563,.56), lh:.13 },
    'cliff-pool': {cam:dir(.658,.554),ch:1.42,look:dir(.869,.49),lh:.54},
    'mill-downstream': {cam:dir(.565,.470),ch:1.29,look:dir(.371,.451),lh:.03},
    'bridge-upstream': {cam:BRIDGES[0].c.clone().addScaledVector(BRIDGES[0].side,-.32/R).normalize(),ch:1.23,look:dir(.521,.468),lh:.15},
    'mill-wheel': { cam:dir(.408,.431), ch:1.62, look:dir(.508,.497), lh:.12 },
    'farm-hut': { cam:around(rg('terraces'), Math.atan(.18*Math.hypot(.975,.35)), Math.atan2(.35,.975)), ch:.77, look:around(rg('terraces'),Math.atan(.18*Math.hypot(.84,1.16)),Math.atan2(1.16,.84)), lh:.34 },
    'farm-rice': { cam:dir(.434,.803), ch:4.55, look:dir(.69,.756), lh:.08 },
    'farm-overview': { cam:dir(.38,.295), ch:4.8, look:dir(.602,.64), lh:.12 },
    'terraces-train': { cam: around(rg('terraces'), 0.36, -1.0), ch: 2.8, look: rg('terraces').lerp(POOL, 0.5), lh: 0.5 }, // (key kept for shoot.mjs / the README) the terraces stepping down under the waterfall, where the water mill will go
    ...(TR_C ? { 'train-trestle': { cam: around(TR_C, 2.6 / R, -1.2), ch: 1.4, look: TR_C, lh: 0.2 } } : {}), // the train on the river trestle (park it there with &trainAt=1.5)
    'harbour-ruins': { cam: HR_CAM, ch: 11, look: rg('harbour').lerp(rg('ruins'), 0.42), lh: 0.0 }, // from high over the bay's north shore: the harbour and trestle below, the river up to the lake and its drowned ruins
    'forest-giant': { cam: around(rg('giant'), 0.78, 4.6), ch: 3.6, look: rg('giant'), lh: 2.0 },
    'meadow-mills': { cam: rg('meadow').lerp(rg('mills'), 0.15), ch: 2.4, look: rg('mills'), lh: 0.5 },
    'meadow-field': { cam: meadowAt(+(q.get('md') ?? 0.55), +(q.get('mb') ?? Math.PI + 0.35)), ch: +(q.get('mh') ?? 9), look: meadowAt(+(q.get('ld') ?? 0.12), +(q.get('lb') ?? 0.3)), lh: +(q.get('lh') ?? 0) }, // the tall-grass field from the sea side, up toward the mill (md/mb/mh, ld/lb: camera and target bearings)
    'peak-step-above': {cam:dir(.97,.17), ch:5.0, look:dir(1.207,.16), lh:.08},
    'keeper-hillside': {cam:dir(.60,-.19), ch:9.6, look:dir(.98,.17), lh:.08},
    'keeper-lower': {cam:dir(.58,.02), ch:4.8, look:dir(.98,.17), lh:.15},
    'keeper-arch': {cam:dir(.72,.06), ch:3.4, look:dir(1.0,.13), lh:.9}, // the arch over the stairs, where it meets the shelf
    'keeper-join': {cam:dir(.9244,.2060), ch:2.2, look:dir(1.0497,.1348), lh:.9},
    'keeper-climb': {cam:dir(.8161,.1405), ch:1.7, look:dir(1.0188,.0965), lh:.5}, // up the stairs toward the arch, as she climbs
    'keeper-verge': {cam:dir(.76,-.06), ch:2.0, look:dir(.88,.10), lh:.3}, // the stair edging into the grass, from the west
    'peak-step-orbit': {cam:dir(.46,.68), ch:8.4, look:dir(.872,.55), lh:.02},
    'peak-step-study': { cam: dir(.8924,-.03327), ch:3.05, look:dir(1.225,.144), lh:.17 },
    'peak-step-walk': { cam: dir(.95392,.11227), ch:1.85, look:dir(1.208,.1271), lh:.25 },
    peak: { cam: dir(1.09636,.13769), ch: 2.59, look: dir(1.36204,-.02963), lh: .245 }, // the court from the waterfall
    'lake-terraces': {cam:around(BRIDGES[0].c,.185,.70),ch:1.68,look:BRIDGES[0].c,lh:.12},
    'lake-stone': {cam:rg('ruins').clone().lerp(rg('lake'),1.43).normalize(),ch:1.69,look:rg('ruins'),lh:.95},
    'lake-outlet': {cam:around(BRIDGES[1].c,.21,2.73),ch:1.25,look:BRIDGES[1].c,lh:.14},
    'wide': {cam:dir(-.49,.70),ch:20.1,look:dir(-.32,.70),lh:.15},
    'pier': {cam:around(rg('lake'),ZONES.lake.r+.132,LAKE_DOCK_B-.14),ch:1.89,look:rg('lake'),lh:.63},
    'row': {cam:around(rg('lake'),.233,-.62),ch:1.27,look:rg('ruins'),lh:1.08},
    'hall': {cam:dir(.04,1.043),ch:3.7,look:rg('lake'),lh:.42},
    'lake-landing': {cam:around(rg('lake'),.52,-.69),ch:3.85,look:rg('lake'),lh:.42},
    'lake-boat': {cam:around(rg('lake'),.46,-.44),ch:1.8,look:around(rg('lake'),.19,-.22),lh:.5},
    'lake-gravel': {cam:around(rg('lake'),.324,-.52),ch:1.36,look:around(rg('lake'),.247,-.35),lh:.36},
    'lake-relics': {cam:around(rg('lake'),.14,-.55),ch:1.6,look:rg('ruins'),lh:.74},
    'lake-hall': !OLD_WORLD && {cam:museumPoint(.18,2.04),ch:1.67,look:museumPoint(0,-.17),lh:.452},
    'lake-side': !OLD_WORLD && {cam:museumPoint(-1.32,1.95),ch:1.32,look:museumPoint(0,-.23),lh:.51},
    'lake-fragment': {cam:around(rg('lake'),.47,3.31),ch:1.69,look:fragmentBlocks[1].n,lh:.14},
    'lake-survey': !OLD_WORLD && {cam:museumPoint(1.15,1.09),ch:1.43,look:museumPoint(2.05,-.39),lh:.5},
    'lake-dig': !OLD_WORLD && {cam:museumPoint(2,.64),ch:1.63,look:museumPoint(2,-.508),lh:.43},
    'lake-field': !OLD_WORLD && {cam:museumPoint(.84,3.07),ch:2.49,look:museumPoint(.84,-.31),lh:.49},
    'lake-rear': !OLD_WORLD && {cam:museumPoint(.53,-3.34),ch:1.49,look:museumPoint(0,-.91),lh:.283},
    'lake-yard': !OLD_WORLD && {cam:museumPoint(2.38,-2.66),ch:2.47,look:museumPoint(.04,-.56),lh:.33},
    'lake-whole': {cam:around(rg('lake'),.515,-.82),ch:8.5,look:rg('lake').lerp(rg('museum'),.105).normalize(),lh:.22},
    'lake-canopy': {cam:around(rg('lake'),.075,2.17),ch:13.45,look:rg('lake').lerp(rg('museum'),.083).normalize(),lh:.12},
    'lake-approach': {cam:around(rg('lake'),.711,.32),ch:4.85,look:rg('lake').lerp(rg('museum'),.41).normalize(),lh:.48},
    'lake-grove': {cam:around(rg('lake'),.64,1.54),ch:6.38,look:rg('lake').lerp(rg('museum'),.10).normalize(),lh:.3},
    'lake-wing': !OLD_WORLD && {cam:museumPoint(-2.68,.89),ch:1.42,look:museumPoint(-.22,-.525),lh:.393},
    'lake-museum': { cam: around(rg('lake'), 0.2, 3.6), ch: 2.4, look: rg('museum'), lh: 0.3 }, // across the lake to the museum shore
  } }
const ZVIEWS = {
 get lookout(){return peak.site?.reviewCam()},
  "sand-bridge": {cam:bl(B0,2.35,.12), ch:1.48, look:bl(B0,-.18,0), lh:.04},
  "sand-meadow": {cam:pathDir(4.88), ch:1.48, look:pathDir(5.045), lh:.08},
  "river-road-homes": {cam:bl(B0,2.85,-.25), ch:3.20, look:bl(B0,-.95,-.30), lh:.16},
  "river-deck-detail": {cam:bl(B0,-1.48,.35), ch:1.68, look:bl(B0,.12,0), lh:.09},
  "river-out": {cam:dir(.314,.348), ch:1.05, look:BRIDGES[0].c, lh:.16},
  "river-back": {cam:dir(.365,.595), ch:1.14, look:dir(.316,.355), lh:.25},
  ...(OLD_WORLD ? OLD_VIEWS : NEW_VIEWS()),
  home: { cam: onHouse(0, 0.6, 3.1), ch: 1.5, look: onHouse(0, -0.25, 0.2), lh: 0.55 }, // her cottage + yard
  'home-garden': { cam: onHouse(0, 0.3, 3.0), ch: 2.0, look: onHouse(0, -1.25, 0.6), lh: 0.1 },
  'home-yard': { cam: onHouse(0, -0.3, 4.2), ch: 3.4, look: onHouse(0, -0.3, 0.3), lh: 0 }, // the whole fenced yard from above
  // debug: a camera that keeps a villager in shot (&npc=<key>, &wd = distance, &wa = angle round them from behind, &wh = height)
  watch: { ch: +(q.get('wh') ?? .55), lh: .12,
    get look() { const o = NPCS.find(c => c.key === q.get('npc') && c.n); return o ? o.n : SQ },
    get cam() { const o = NPCS.find(c => c.key === q.get('npc') && c.n); if (!o?.obj) return SQ.clone().addScaledVector(tangentAt(SQ, 0), 1 / R).normalize()
      const back = new THREE.Vector3(0, 0, -1).applyQuaternion(o.obj.quaternion).applyAxisAngle(o.n, +(q.get('wa') || 0)).projectOnPlane(o.n).normalize()
      return o.n.clone().addScaledVector(back, +(q.get('wd') || 1.1) / R).normalize() } },
  farmyard: { cam: hutPoint(+(q.get('cx') ?? -.2), +(q.get('cz') ?? 1.5)), ch: +(q.get('ch') ?? .7), look: hutPoint(+(q.get('lx') ?? -.6), +(q.get('lz') ?? .1)), lh: +(q.get('lh') ?? .1) }, // the paddy hut's yard (cx/cz/lx/lz: hutPoint coords)
}
// ?view=detail: the first bridge and its set pieces (along / side from the bridge centre, as world/village.js bl())
const DETAIL = OLD_WORLD ? { look: [-0.3, 0.45], cam: [-2.3, 1.7] } : { look: [-0.6, -0.5], cam: [1.4, -2.4] }
const CAMD = q.has('camd') ? +q.get('camd') : 1
const gate = SLOTS.gate
const entranceView = (distance, ch) => ({...ZVIEWS.square, cam:squareSpot(distance,gate.b), ch})
const raisedEntrance = entranceView(5.9,6.5)
const highEntrance = entranceView(4.65,8.6)
const gateRight = new THREE.Vector3().crossVectors(gate.n, gate.fwd).normalize()
const _fz = new THREE.Vector3()
function Rig() {
  const entry = useRef({ previous: null, armed: false, remaining: 0 })
  const camera = useThree(s => s.camera)
  const goal = useMemo(() => new THREE.Vector3(), []), look = useMemo(() => new THREE.Vector3(), [])
  useFrame((_, dt) => {
    dt = Math.min(dt, 0.05)
    const g = planetRef.current; if (!g) return
    // planet view opens on her side of the planet: turn her to the front while the camera pulls out, unless the player drags first
    const E = entry.current, walking = VIEW.mode === 'follow'
    if (E.walked && VIEW.mode === 'orbit') E.face = 1.6
    E.walked = walking
    if (walking || window.__drag) E.face = 0
    if (E.face > 0) { E.face -= dt; const gap = -Math.atan2(P.n.x, P.n.z) - spin.a; spin.a += Math.atan2(Math.sin(gap), Math.cos(gap)) * (1 - Math.exp(-dt * 3.5)) }
    else if (VIEW.mode === 'orbit') { if (!window.__drag) { spin.v *= 0.95; if (!fixed) spin.a -= dt * 0.04 } spin.a += spin.v * dt } else spin.v = 0
    // Walk the whole planet only when it turns (orbit view). Otherwise refresh just its own matrix; the
    // renderer updates the moving children before drawing.
    if (g.rotation.y !== spin.a) { g.rotation.y = spin.a; g.updateMatrixWorld() } else g.updateWorldMatrix(true, false)
    P.wPos.copy(P.n).multiplyScalar(R + height(P.n) + P.h).applyMatrix4(g.matrixWorld)
    P.wUp.copy(P.n).transformDirection(g.matrixWorld); P.wFwd.copy(P.fwd).transformDirection(g.matrixWorld); CAMH.w.copy(CAMH.fwd.lengthSq() > 0.5 ? CAMH.fwd : P.fwd).transformDirection(g.matrixWorld)
    setCamFade(_fz.copy(P.wPos).addScaledVector(P.wUp, FADE.focusUp), (VIEW.mode === 'follow' || VIEW.mode === 'hero') && !HOME.inside) // trees between the camera and her dither out (they no longer push the camera up)
    const trainCamera=passenger.current?.live && passenger.current.mode!=='platform'
    if (trainCamera || (railStudy && window.railSurvey)) {
      if(!trainCamera && tourActive){
        window.railSurvey[0]=lonAtArc(railTour.position(wind.time.value))
      }
      const [lon,back,offset,lift,target,side,aim,fov]=passenger.current?.camera()??window.railSurvey
      const at=railBehind(lon,back), to=railBehind(lon,target)
      const n=railPoint(at,offset), m=railPoint(to,side)
      camera.up.copy(n).transformDirection(g.matrixWorld)
      camera.position.copy(n).multiplyScalar(R+railHeight(at)+lift).applyMatrix4(g.matrixWorld)
      camera.lookAt(m.multiplyScalar(R+railHeight(to)+aim).applyMatrix4(g.matrixWorld))
      if(trainCamera)entry.current.trainFov??=camera.fov
      camera.fov=fov
      camera.updateProjectionMatrix()
      camera.updateMatrixWorld()
      return
    }
    if(entry.current.trainFov!=null){
      camera.fov=entry.current.trainFov
      entry.current.trainFov=null
      camera.updateProjectionMatrix()
    }
    if (HOME.camera(camera, g, dt)) { entry.current.previous = null; entry.current.remaining = 0; entry.current.armed = false; return } // interior camera while she's inside
    const blend = HOME.exitFrame ? 1 : (window.__snap || VIEW.mode === 'detail') ? 1 - Math.exp(-dt * 60) : cameraEase(dt, 2.2, zoomActive(CAM.zoomAt, performance.now())) // responsive zoom, gentle follow
    if (!OLD_WORLD && VIEW.mode === 'follow') {
      const state = entry.current
      const depth = P.n.dot(gate.fwd) * R // positive on the approach
      const near = P.n.dot(gate.n) > Math.cos(2.4 / R)
      const lane = Math.abs(P.n.dot(gateRight)) * R
      if (!near || depth > .85) state.armed = true
      if (state.armed && near && lane < .49 && state.previous > .42 && depth <= .42) {
        state.remaining = 2.4
        state.armed = false
      }
      state.previous = depth
      if (!near || lane > .73 || depth < -.55 || depth > .7) state.remaining = 0
      if (state.remaining > 0) {
        state.remaining -= dt
        const view = G.s.settings?.highMarketView ? highEntrance : raisedEntrance, ease = 1 - Math.exp(-dt * 3.8)
        goal.copy(view.cam).multiplyScalar(R + height(view.cam) + view.ch).applyMatrix4(g.matrixWorld)
        camera.position.lerp(goal, ease)
        camera.up.lerp(_u.copy(view.cam).transformDirection(g.matrixWorld), ease).normalize()
        look.lerp(_v.copy(view.look).multiplyScalar(R + height(view.look) + view.lh).applyMatrix4(g.matrixWorld), ease)
        camera.lookAt(look)
        return
      }
    }
    if (VIEW.mode === 'follow') {
      const cz = CAMD * CAM.zoom; goal.copy(P.wPos).addScaledVector(P.wUp, 1.05 * cz * (1 + CAM.pitch)).addScaledVector(CAMH.w, -2.1 * cz * (1 - 0.35 * CAM.pitch)) // orbit camera: behind the camera heading, not her facing
      const hands = !!window.__game?.G?.ui?.fish?.hands; HZ.k += ((hands ? 1 : 0) - HZ.k) * Math.min(1, dt * 2.4); if (HZ.k < .001) HZ.k = 0
      const fzT = window.__game?.G?.ui?.fish && !hands ? 1 : FZ_ACTS[window.__act?.kind] || 0 // fishing / watering: swing round to her side (her, the tool and the water in view)
      FZ.k += (fzT - FZ.k) * Math.min(1, dt * (fzT && fzT < 1 ? 3 : 1.6))
      if (FZ.k > 0.001) { _s.crossVectors(P.wUp, CAMH.w); goal.addScaledVector(_s, FZ.side * 1.8 * cz * FZ.k).addScaledVector(CAMH.w, 1.6 * cz * FZ.k).addScaledVector(P.wUp, -0.25 * cz * FZ.k) }
      if (hands) {
        const f = window.__game.G.ui.fish, at = HZ.at.copy(f.target.n).multiplyScalar(f.target.surface ?? f.target.pos.length()).applyMatrix4(g.matrixWorld)
        if (f.floatAt) at.lerp(f.floatAt, .6) // it leans after the fish on a run
        if (HZ.cast !== f.t0) { HZ.cast = f.t0; HZ.float.copy(at); HZ.yaw = HANDCAM.yaws[0] * Math.PI / 180; HZ.up = HANDCAM.ups[0]; HZ.look = { i: 0, best: 9, near: null, eye: new THREE.Vector3(), from: new THREE.Vector3() }; HZ.dist = handFrame(camera, HZ.yaw, HZ.up) }
        if (HANDCAM.found) { const s = _hp.copy(HZ.float).project(camera), r = v => Math.round(v * 100) / 100; HANDCAM.found.float = [r(s.x), r(s.y)]; _hp.copy(P.wPos).addScaledVector(P.wUp, .2).project(camera); HANDCAM.found.her = [r(_hp.x), r(_hp.y)]; HANDCAM.found.dist = [r(HZ.dist), r(camera.position.distanceTo(HZ.mid)), r(HZ.k)] }
        handLook(g, camera); f.viewSide = Math.sign(HZ.yaw); f.viewYaw = HZ.yaw
        HZ.float.lerp(at, Math.min(1, dt * 2)); HZ.dist += (handFrame(camera, HZ.yaw, HZ.up) - HZ.dist) * Math.min(1, dt * 1.5)
      }
      if (HZ.k) goal.lerp(_v.copy(HZ.mid).addScaledVector(handDir(_hz, HZ.yaw, HZ.up), HZ.dist), HZ.k)
      if (goal.length() < R + 0.6) goal.setLength(R + 0.6)
      if ((window.__camShot === 'bench'||window.__camShot==='root'||window.__camShot==='lookout') && !P.marketSeat) window.__camShot = null // she got up from the mill bench
      const shotOn = P.sailing ? SHOTS.sail : window.__camShot === 'bench' && P.marketSeat?.n === peak.site?.lookoutSeat?.n ? SHOTS.lookout : SHOTS[window.__camShot]; if (shotOn) SKY.shot = shotOn
      if (shotOn === SHOTS.lie || shotOn === SHOTS.sky) {
        // Ease the tilt from the reclining pose into the evening sky.
        SKY.tilt = shotOn === SHOTS.lie ? 0 : Math.min(1, SKY.tilt + dt * .54)
        const u = ss(0,1,SKY.tilt)
        for(const key in SHOTS.sky) SKY.rest[key]=SHOTS.lie[key]+(SHOTS.sky[key]-SHOTS.lie[key])*u
        SKY.rest.lookUp += u * (.57*T.night + .18*T.dusk)
        SKY.shot=SKY.rest
      }
      SKY.k += ((shotOn ? 1 : 0) - SKY.k) * Math.min(1, dt * 1.1)
      if (SKY.k < 0.001) SKY.fov0 = camera.fov
      { const fw = SKY.shot.fov ? SKY.fov0 + (SKY.shot.fov - SKY.fov0) * SKY.k * SKY.k * (3 - 2 * SKY.k) : SKY.fov0; if (SKY.fov0 && Math.abs(camera.fov - fw) > 0.01) { camera.fov = fw; camera.updateProjectionMatrix() } }
      SKY.hold = window.__camShot === 'lie' && SKY.k > 0.9 ? SKY.hold + dt : 0; if (SKY.hold > 1.4) window.__camShot = 'sky' // settled in the hollow: tip up to the sky
      if (SKY.k > 0.001) { const e = SKY.k * SKY.k * (3 - 2 * SKY.k); _s.copy(P.wPos).addScaledVector(P.wUp, SKY.shot.up).addScaledVector(CAMH.w, -SKY.shot.back).addScaledVector(_cv.crossVectors(P.wUp, CAMH.w), SKY.shot.side || 0)
        g.worldToLocal(_s); const gh = R + height(_cv.copy(_s).normalize()) + 0.3; if (_s.length() < gh) _s.setLength(gh); _s.applyMatrix4(g.matrixWorld) // never into a slope
        goal.lerp(_s, e) }
      _v.copy(P.wPos).addScaledVector(P.wUp, 0.3); _u.copy(goal).sub(_v); const dist = _u.length(); RC.set(_v, _u.normalize()); RC.far = dist
      let hit = HZ.k > .3 && HZ.look?.best === 0 ? null : RC.intersectObjects(OCC, false)[0] // the fishing view already chose a clear line
      if (hit) for (const t of [0.3, 0.55, 0.8]) { _cv.copy(_u).lerp(P.wUp, t).normalize(); RC.set(_v, _cv); RC.far = dist // a house in the way: first try looking down at her from higher up, over the roof
        if (!RC.intersectObjects(OCC, false).length) { _cv.copy(_u).lerp(P.wUp, Math.min(0.9, t + 0.18)).normalize(); goal.copy(_v).addScaledVector(_cv, dist); hit = null; break } } // a little higher than just clear: the blocker is a simple shape
      if (hit) { const d = hit.distance - 0.12, minD = 0.9 * cz // still blocked (the free orbit swings round houses often)
        if (d >= minD) goal.copy(_v).addScaledVector(_u, d).addScaledVector(P.wUp, 0.15 * (1 - hit.distance / dist)) // room before the wall: stop in front of it
        else goal.copy(_v).addScaledVector(P.wUp, minD).addScaledVector(_u, Math.max(0.08, d)) } // she's right by the wall: tip up over her head and look down (never through the wall, never a head-filling close-up)
      camera.position.lerp(goal, blend); camera.up.lerp(P.wUp, blend).normalize()
      look.lerp(_v.copy(P.wPos).addScaledVector(P.wUp, 0.32 - 0.12 * FZ.k + .48 * ss(.22, .5, -CAM.pitch)).addScaledVector(CAMH.w, 0.2 + 0.15 * FZ.k).lerp(HZ.mid, HZ.k), blend); if (SKY.k > 0.001) { const e = SKY.k * SKY.k * (3 - 2 * SKY.k); look.lerp(_cv.copy(P.wPos).addScaledVector(P.wUp, SKY.shot.lookUp).addScaledVector(CAMH.w, SKY.shot.ahead), e) } camera.lookAt(look) // polish: gentler look-ahead
    } else if (VIEW.mode === 'hero') {
      _s.crossVectors(P.wUp, P.wFwd)
      goal.copy(P.wPos).addScaledVector(P.wFwd, 0.95).addScaledVector(_s, 0.45).addScaledVector(P.wUp, 0.42)
      camera.position.lerp(goal, 1); camera.up.copy(P.wUp); look.copy(P.wPos).addScaledVector(P.wUp, 0.24); camera.lookAt(look)
    } else if (VIEW.mode === 'zone' || VIEW.mode === 'lineup') {
      const zv_ = VIEW.mode === 'lineup' ? { cam: LINEUP.clone().addScaledVector(tangentAt(LINEUP, 0), 2.3 / R).normalize(), ch: 1.1, look: LINEUP.clone().addScaledVector(tangentAt(LINEUP, 0), -0.4 / R).normalize(), lh: 0.25 } : ZVIEWS[window.harbourView||q.get('z')] || ZVIEWS.lake
      window.frameCounter++; const camL = zv_.cam.clone().normalize().multiplyScalar(R + Math.max(height(zv_.cam), -0.1) + zv_.ch), lookL = zv_.look.clone().normalize().multiplyScalar(R + height(zv_.look) + zv_.lh)
      camera.position.copy(camL.applyMatrix4(g.matrixWorld)); camera.up.copy(zv_.cam.clone().normalize().transformDirection(g.matrixWorld)); look.copy(lookL.applyMatrix4(g.matrixWorld)); camera.lookAt(look)
    } else if (VIEW.mode === 'detail') {
      const c = B0.c.clone(); const lookL = bl(B0, DETAIL.look[0], DETAIL.look[1]).multiplyScalar(R + 0.15), camL = bl(B0, DETAIL.cam[0], DETAIL.cam[1]).multiplyScalar(R + 1.25)
      goal.copy(camL).applyMatrix4(g.matrixWorld); camera.position.lerp(goal, blend); camera.up.lerp(_u.copy(c).transformDirection(g.matrixWorld), blend).normalize(); look.lerp(lookL.applyMatrix4(g.matrixWorld), blend); camera.lookAt(look)
    } else {
      camera.position.lerp(goal.set(0, 5.8 * WS, 30 * WS).multiplyScalar(zoomRef(CAM.zoom)), blend); camera.up.lerp(_u.set(0, 1, 0), blend).normalize(); look.lerp(_v.set(0, 1, 0), blend); camera.lookAt(look)
    }
  })
  return null
}

const GAMEON = VIEW.mode === 'follow' && !q.has('nogame')
function loadGame() {
  return Promise.all([import('./game/World.jsx'), import('./game/UI.jsx'), q.get('at') ? import('./debugSpots.js') : null]).then(([W, U, spots]) => {
    ropeLift = W.ropeLift; ropePass = W.ropePass; gameBlocksKeys = U.gameBlocksKeys
    W.GAME.P = P; W.GAME.H = HOME; HOME.GAME = W.GAME
    W.layout(Zc, VILLAGE, HOUSES[0], spotBlocked) // today's colliders: the gathering spots never move with the trees
    if (q.has('at')) W.teleport(P, q.get('at'))
    if (spots) spots.debugSpots({ q, NPCS, P, squareSpot, SLOTS, SQ, CAMH, BREAK_SEAT, BENCH2_FRONT, around, R, CHAT_B, CHAT_A, COOK, SPOTS, BAKERY_TABLES, OVEN, STALL, spotBlocked, OLD_COLLIDERS, HOUSES, distToCurve, pathDir, sqSpot, THREE, tableSpot, NEW_WALKERS, hutPoint })
    GM.W = W; GM.U = U; bootStage('game', 1)
  })
}
if (GAMEON) onBoot('frame', () => setTimeout(loadGame, 0))
// villager chat (profiles, lines, dialogue UI) is fetched after the first frame: keeps it out of the startup chunk
const TK = { m: null }
if (VIEW.mode === 'follow') onBoot('frame', () => setTimeout(() => import('./talk/Talk.jsx').then(m => { TK.m = m; bootStage('talk', 1) }), 0))
function TalkSlot({ ui }) { const [, f] = useState(0); useEffect(() => onBoot('talk', () => f(1)), []); if (!TK.m) return null; return ui ? <TK.m.TalkOverlay /> : <TK.m.Talk P={P} /> }
function GameSlot({ ui }) { const [, f] = useState(0); useEffect(() => onBoot('game', () => f(1)), []); const C = ui ? GM.U?.GameUI : GM.W?.GameWorld; return C ? <C /> : null }
window.__player = P
// far zones (lake, harbour, cliff, terraces, ruins…) mount in the first idle slot after the first frame
function DeferredZones() { return useIdleSlot(-1) ? <Zones /> : null }
// look A shore kit (the sea coast's grass lip, ink waterlines): new world only, after the first frame
const ShoreKitLazy = lazy(() => import('./world/ShoreKit.jsx'))
// the market square (world/Square.jsx, lazy: the village-house kit stays out of the startup chunk): its catalog cottages,
// the paving and, under ?dev=square, the footprints of the slots still waiting for their assets
const SquareLazy = lazy(() => import('./world/Square.jsx'))
function DeferredShore() { return useIdleSlot(-1, 'shore') ? <Suspense fallback={null}><ShoreKitLazy /><BootMark name="shore" /></Suspense> : null }
// The world mounts in a few slices (one per task) so the loader keeps animating while React builds ~3k objects.
// Same tree, same order: later slices just appear a few frames later, all before shaders compile and the first frame.
const SLICES = 4
function useSlices() {
  const [k, setK] = useState(1)
  useEffect(() => { if (k >= SLICES) { bootStage('mounted', 1); return } let dead = false; nextPaint().then(() => { if (!dead) { bootStage('world', k / SLICES * 0.9); setK(k + 1) } }); return () => { dead = true } }, [k])
  return k
}
// the sprout tap marker outdoors (src/home/pin.jsx): on the ground where a tap is sending her, while P.target is still
// that tap (a tap on a forage spot or plot walks her too, but the thing itself is the marker there)
const outGoal = () => { const P = window.__player, n = TAP.out; if (!n || HOME.inside || !P || P.target !== n) return null; if (outGoal.n !== n) { outGoal.n = n; outGoal.v = { p: n.clone().multiplyScalar(R + height(n)), up: n } } return outGoal.v }
const OutdoorPin = () => <SproutPin read={outGoal} size={PIN_PLANET} />
// the bee farm between her house and the meadow (docs/bee-farm.md): a lazy chunk with its own culling
const BeeFarm = lazy(() => import('./beefarm/BeeFarm.jsx'))
function Planet() {
  const k = useSlices()
  const onDown = (e) => {
    const canWalk = () => VIEW.mode === 'follow' && !TALK.open && !HOME.inside && !HOME.alt
    if (!canWalk()) return
    e.stopPropagation()
    const ground = planetRef.current.worldToLocal(e.point.clone()).normalize()
    onTap(e.nativeEvent || e, () => {
      if (canWalk()) { P.target = ground; TAP.out = ground }
    })
  }
  return <group rotation={[0.35, 0, 0]}><group ref={el => planetRef.current = el}>
    <OutdoorPin />{peak.site && <group userData={{ memoryRegion: 'mountain' }}><peak.site.default/></group>}
    <Ground onDown={onDown} /><Suspense fallback={null}><PathLazy /><StreamLazy /></Suspense>{k >= 2 && <Vegetation />}
    <OutdoorScenery>{k >= 2 && HOUSES.map((n, i) => i === 0 ? <HomeHouse key={i} n={n} /> : CATALOG_HOUSES[i] || (!OLD_WORLD && (i===7||i===8)) ? null : <House key={i} n={n} i={i} />)}
    {k >= 2 && !OLD_WORLD && <Suspense fallback={null}><group userData={{ memoryRegion: 'village' }}><SquareLazy DM={DM} /></group></Suspense>}
    {k >= 2 && OLD_WORLD && MILLS.map((n, i) => <Windmill key={i} n={n} i={i} />)}{k >= 2 && !OLD_WORLD && <Cull area="meadow" n={MEADOW_MILL} d={16}><Suspense fallback={null}><MeadowMillLazy player={P} home={HOME} /></Suspense></Cull>}
    {k >= 2 && LAMPS.map((n, i) => <Lamp key={i} n={n} i={i} />)}
    </OutdoorScenery>
    {k >= 3 && !q.has('novill') && (NEWCHAR ? NEW_WALKERS : WALKERS).map((w, i) => <Walker key={i} w={w} i={i} />)}
    {k >= 3 && NEWCHAR && <Bench />}{k >= 3 && NEWCHAR && <BakeryTables />}
    {k >= 3 && CHIBI && <Suspense fallback={null}><Basis n={COOK.stove} fwd={COOK.fwd} lift={0.005}><group scale={DAIKICHI_SCALE}><CookStove get={() => NPCS.find(c => c.w.cfg.name === 'cook')?.st.life} /></group></Basis></Suspense>}
    {VIEW.mode === 'lineup' && <Suspense fallback={null}><LineupLazy /></Suspense>}
    {k >= 3 && !OLD_WORLD && <Cull area="meadow" n={FARM_C} d={13}><OutdoorScenery><Suspense fallback={null}><BeeFarm /></Suspense></OutdoorScenery></Cull>}
    <OutdoorScenery><DeferredZones />
    {woodland && k>=3 && <Cull area="forest" n={Zc.forest} also={NORTH_CULL} d={17}><Suspense fallback={null}>
      <ForestFloor player={P} grove={WILD.byId.treeCamphor} spots={WILD.forestSpots} north={NORTH}/>
    </Suspense></Cull>}{woodland && k>=3 && <Cull area="forest" n={Zc.forest} also={NORTH_CULL} d={17}><Suspense fallback={null}>
      <ForestDensityLazy big={[...WILD.byId.treeCamphor, ...EDGE_TREES]} saplings={SAPLINGS} north={NORTH_BIG}/>
    </Suspense></Cull>}{!OLD_WORLD && <DeferredShore />}
    {OLD_WORLD && k >= 3 && HARBOUR_HOUSES.map((n, i) => <Cull key={'hh' + i} n={n} d={16}><House n={n} i={i + 3} spin={HARBOUR_SPINS[i]} /></Cull>)}
    {k >= 3 && OLD_WORLD && MILL_FIELD.map((n, i) => <Windmill key={'mf' + i} n={n} i={i + 2} />)}
    </OutdoorScenery>
    {k >= 3 && !OLD_WORLD && <Cull area="meadow" n={MEADOW_C} d={16}><Suspense fallback={null}><MeadowGrassLazy P={P} home={HOME} open={WILD?.meadowOpen || []} /><MeadowLifeLazy P={P} /></Suspense></Cull>}
    {k >= 4 && !OLD_WORLD && <Suspense fallback={null}><FootprintsLazy P={P} st={PST} home={HOME} /></Suspense>}
    <Traveller /><HomeLayer />{k >= 4 && <Details />}
    {k >= 4 && <Fireflies />}{k >= 4 && <Suspense fallback={null}><RiverStonesLazy colliders={COLLIDERS} houses={HOUSES} touch={TOUCH} /></Suspense>}
    {k >= 4 && !OLD_WORLD && <Suspense fallback={null}><OutdoorScenery><BankRocksLazy /><CoastLifeLazy /></OutdoorScenery></Suspense>}
    {k >= 4 && GAMEON && <GameSlot />}
  </group></group>
}

function Stats() {
  const gl = useThree(s => s.gl), scene = useThree(s => s.scene), camera = useThree(s => s.camera)
  useEffect(() => {
    const autoReset = gl.info.autoReset
    gl.info.autoReset = false
    window.__scene = scene
    window.__camera = camera
    return () => {
      gl.info.autoReset = autoReset
      if (window.__scene === scene) delete window.__scene
      if (window.__camera === camera) delete window.__camera
    }
  }, [gl, scene, camera])
  useFrame(() => { window.__calls = gl.info.render.calls; window.__tris = gl.info.render.triangles; gl.info.reset() }, -100)
  return null
}
// Horizon culling: meshes well past the planet's horizon (as seen from the camera) leave camera layer 0.
// Uses layers, not .visible, so it never fights components that toggle visibility themselves.
const LOD_D = +(q.get('lodd') || (TOUCH ? 5 : 7)) // distant plant clusters can switch to simpler geometry once the detail is too small to resolve
const LOD_D2 = +(q.get('lodd2') || (TOUCH ? 17 : 28)) // third tier: a few px, only the silhouette lump matters
import { behindGlobe } from './world/planetOcclusion.js'
import {plantFilter} from './world/forestVisibility.js'
function PlantVisibility(){
  const plants=useMemo(plantFilter,[]),active=useRef(false)
  useFrame(({camera})=>{
    const grove=woodland&&VIEW.mode==='follow'&&(P.n.distanceToSquared(Zc.forest)<.33||nearNorthWood(P.n))
    // The rail verge shares broad grass and shrub batches with the rest of
    // the landscape. Cull their hidden instances after the ride camera moves.
    const trackside=liveRail&&VIEW.mode==='follow'
    if(!grove&&!trackside&&!active.current)return
    active.current=grove||trackside
    let parent=null
    for(const batch of HCL){
      if(!batch.foliage||batch.orbit||!batch.mesh.parent)continue
      const filter=grove||(trackside&&!batch.mesh.castShadow)
      if(filter){
        if(!batch.mesh.layers.mask&&!batch.lo?.layers.mask&&!batch.lo2?.layers.mask)continue
        if(parent!==batch.mesh.parent){
          parent=batch.mesh.parent
          parent.updateWorldMatrix(true,false)
          plants.begin(camera,parent.matrixWorld)
        }
      }
      plants.filter(batch,R-1,!filter)
    }
  })
  return null
}
function HorizonCull() {
  const inkEntries = useMemo(() => new WeakMap(), [])
  const detail = useMemo(orbitDetail, [])
  const last = useRef({})
  useEffect(() => {
    const unregister = memory.onTrim(detail, (phase, now) =>
      phase === 'expired' ? detail.trim(now, TOUCH ? 12000 : 60000) : 0)
    return () => {
      unregister()
      detail.restore()
      detail.trim(performance.now(), 0)
    }
  }, [detail])
  const occluded = useMemo(() => new WeakSet(), [])
  const camera = useThree(s => s.camera), gl = useThree(s => s.gl), n = useRef(0), list = useRef(null), hulls = useRef(null), _w = useMemo(() => new THREE.Vector3(), []), _p = useMemo(() => new THREE.Vector3(), []), _o = useMemo(() => new THREE.Vector3(), []), _tc = useMemo(() => new THREE.Vector3(), []), _m = useMemo(() => new THREE.Matrix3(), [])
  useFrame(() => {
    // Rig runs after this pass. Refresh once its outdoor snap has landed.
    const exit = HOME.exitFrame
    const refresh = exit && !exit.culled && camera.layers.mask === 1
    const fieldSnap=import.meta.env.DEV && window.__fieldRefresh>0
    if(fieldSnap)window.__fieldRefresh--
    const orbit = VIEW.mode === 'orbit'
    const switched = last.current.orbit !== orbit
    if (switched && !orbit) detail.restore()
    const pl = planetRef.current; if (!pl || (n.current++ % 4 && !refresh && !switched && !fieldSnap)) return
    // Revisit lazy scenery and new villagers promptly even on slow renderers.
    const stages = Object.keys(BOOT.done).length
    const rebuild = switched || last.current.stages !== stages || n.current % 240 === 1
    last.current.orbit = orbit
    last.current.stages = stages
    if (!list.current || rebuild) { list.current = []; pl.traverse(o => { if ((o.isMesh || o.isPoints) && !o.isInstancedMesh && !o.isSkinnedMesh && o.geometry && o !== pl) list.current.push(o) }) }
    _o.setFromMatrixPosition(pl.matrixWorld); const camD = camera.position.distanceTo(_o)
    const lim = -Math.min(0.42, 4.5 / camD) // looser when close
    _tc.copy(camera.position).sub(_o).normalize()
    const inGrove = woodland && VIEW.mode === 'follow' && P.n.distanceToSquared(Zc.forest) < .33
    // Both device tiers can reject meshes completely hidden behind the planet.
    const tight = !OLD_WORLD && (orbit || (!!roster && VIEW.mode === 'follow'))
    const core = R - 1 // below the sea bed, with slack for the four-frame culling interval
    const orbitPropRadiusPx = TOUCH ? 1 : 2
    const subK = VIEW.mode === 'orbit' ? gl.domElement.clientHeight / (2 * orbitPropRadiusPx * Math.tan(camera.fov * Math.PI / 360)) : 0
    for (const o of list.current) {
      _p.setFromMatrixPosition(o.matrixWorld); const r = _p.distanceTo(_o)
      if (occluded.delete(o)) o.layers.enable(0)
      if (tight && o.isMesh && !o.morphTargetInfluences) {
        const geom = o.geometry
        if (!geom.boundingSphere) geom.computeBoundingSphere()
        const sphere = geom.boundingSphere
        const v = _w.copy(sphere.center).applyMatrix4(o.matrixWorld).sub(_o)
        if (behindGlobe(v, sphere.radius * o.matrixWorld.getMaxScaleOnAxis() + .18, _tc, camD, core)) {
          if (o.layers.isEnabled(0)) occluded.add(o)
          o.layers.disable(0)
          continue
        }
      }
      if (orbit) detail.reduce(o)
      if (r < R * 0.6) continue // skip big/central stuff (planet, sky)
      let sub = false
      if (subK) { const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); sub = g.boundingSphere.radius * o.matrixWorld.getMaxScaleOnAxis() * subK < camera.position.distanceTo(_p) } // skip tiny details in the orbit view
      const hide = sub || _p.sub(_o).divideScalar(r).dot(_tc) < lim
      if (hide) o.layers.disable(0); else o.layers.enable(0)
    }
    // clustered instance batches: hide only when the whole cluster (centre + angular radius) is past the same horizon
    // Cluster radii already account for objects protruding above R.
    const limA = tight && camD > core ? Math.min(Math.acos(lim), Math.acos(core/camD) + Math.acos(core/R)) : Math.acos(lim)
    for (const h of HCL) {
      const par = h.mesh.parent; if (!par) continue
      _p.copy(h.c).applyMatrix3(_m.setFromMatrix4(par.matrixWorld)).normalize()
      const hide = Math.acos(Math.max(-1, Math.min(1, _p.dot(_tc)))) - h.rad > limA
      if (h.orbit) { if (hide || VIEW.mode !== 'orbit') h.mesh.layers.disable(0); else h.mesh.layers.enable(0); continue }
      if (VIEW.mode === 'orbit') { h.mesh.layers.disable(0); h.lo && h.lo.layers.disable(0); h.lo2 && h.lo2.layers.disable(0); hullMirror(h); continue }
      // LOD: cluster whose nearest edge is farther than LOD_D from the camera draws its low-poly twin
      // The horizon allowance includes canopy height above the globe. It is not
      // the physical extent of the batch. Use its measured sphere for forest LOD.
      const sphere = inGrove && h.mesh.boundingSphere
      const dd = inGrove && h.nearest != null ? h.nearest : sphere ? _w.copy(sphere.center).applyMatrix4(h.mesh.matrixWorld).distanceTo(camera.position)
        - sphere.radius * h.mesh.matrixWorld.getMaxScaleOnAxis() : h.lo ? _w.copy(_p).multiplyScalar(R).add(_o).distanceTo(camera.position) - h.rad * R : 0
      // Small ground plants share a broad cluster. Pick its tier by the closest
      // visible plant, rather than a sphere that also encloses the opposite slope.
      const nearLimit = inGrove && h.foliage && !h.mesh.castShadow ? LOD_D * .78 : LOD_D
      const far = !!h.lo && (VIEW.mode === 'orbit' || dd > nearLimit), far2 = far && !!h.lo2 && (VIEW.mode === 'orbit' || dd > LOD_D2)
      if (hide || far) h.mesh.layers.disable(0); else h.mesh.layers.enable(0)
      if (h.lo) { if (hide || !far || far2) h.lo.layers.disable(0); else h.lo.layers.enable(0) }
      if (h.lo2) { if (hide || !far2) h.lo2.layers.disable(0); else h.lo2.layers.enable(0) }
      hullMirror(h)
    }
    // ink hulls: thin out by projected line width (material.visible, so object.visible/layers owned by other code are untouched) and drop once under ~0.5px (fade, not pop)
    if (!hulls.current || rebuild) {
      hulls.current = []
      pl.parent.parent.traverse(o => {
        const entry = inkFadeEntry(o)
        if (!entry) return
        // Rebuilding while faded must not become the new full line weight.
        const prior = inkEntries.get(o)
        if (!entry.shared && prior?.cur === entry.base) entry.base = prior.base
        inkEntries.set(o, entry)
        hulls.current.push(entry)
      })
    }
    const pxK = gl.domElement.height / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2)); INK_K.value = pxK
    for (const h of hulls.current) { if (h.shared) { cullCharacterInk(h, h.base * pxK / Math.max(0.01, _w.setFromMatrixPosition(h.p.matrixWorld).distanceTo(camera.position))); continue }
      const u = h.o.material.uniforms.thickness
      if (u.value > 1e-6 && Math.abs(u.value - h.base) > 1e-6 && u.value !== h.cur) h.base = u.value // React re-applied the prop
      const px = h.base * pxK / Math.max(0.01, _w.setFromMatrixPosition(h.p.matrixWorld).distanceTo(camera.position))
      const f = TOUCH ? ss(0.6, 1.1, px) : ss(0.3, 0.75, px); h.o.material.visible = f > 0; u.value = h.cur = h.base * (0.6 + 0.4 * f) } // full weight down to ~0.75px, as before
    if (refresh) exit.culled = true
  })
  return null
}
function TouchCam() { const gl = useThree(s => s.gl); useTouchCamera(gl.domElement); return null }
function Drag() {
  const gl = useThree(s => s.gl)
  useEffect(() => { let lx = 0, lt = 0; const el = gl.domElement
    const dn = e => { if (VIEW.mode !== 'orbit') return; window.__drag = true; lx = e.clientX; lt = performance.now(); spin.v = 0 }
    const mv = e => { if (!window.__drag) return; const dx = e.clientX - lx, now = performance.now(); spin.a += dx * 0.006; spin.v = dx * 0.006 / Math.max((now - lt) / 1000, 0.008); lx = e.clientX; lt = now }
    const up = () => { window.__drag = false }
    el.addEventListener('pointerdown', dn); addEventListener('pointermove', mv); addEventListener('pointerup', up); return () => { el.removeEventListener('pointerdown', dn); removeEventListener('pointermove', mv); removeEventListener('pointerup', up) } }, [])
  return null
}

// ---------- character studio (?view=charstudio) ----------
// ?view=charstudio: the character turntable is a dev tool, fetched on demand (src/debug/Studio.jsx)
const StudioScene = lazy(() => import('./debug/Studio.jsx'))

// The game and garden have separate R3F roots. Suspend only the game after
// its first frame and all readiness gates. TouchPace also observes internal.active.
function useTitlePause() {
  const get = useThree(s => s.get)
  useEffect(() => {
    let paused = false
    function pause() {
      const { internal } = get()
      if (!internal.active || paused) return
      internal.active = false
      paused = true
    }
    function resume() {
      if (!paused) return
      paused = false
      const { internal, clock, invalidate } = get()
      if (TOUCH) clock.elapsedTime = performance.now() / 1000
      else clock.oldTime = performance.now()
      internal.active = true
      invalidate()
    }
    addEventListener('tp:title-live', pause)
    addEventListener('tp:title-exit', resume)
    addEventListener('tp:revealed', resume)
    return () => {
      removeEventListener('tp:title-live', pause)
      removeEventListener('tp:title-exit', resume)
      removeEventListener('tp:revealed', resume)
      resume()
    }
  }, [get])
}

// Runs once the scene graph is committed: bake the traveller, precompile every shader in batches
// (so the loader can show real progress), then start the render loop.
function Boot({ onLive, player = true }) {
  useTitlePause()
  const gl = useThree(s => s.gl), scene = useThree(s => s.scene), camera = useThree(s => s.camera), live = useRef(false)
  useEffect(() => { let dead = false; (async () => {
    if (player) { await new Promise(r => onBoot('mounted', r)); if (dead) return }
    bootStage('world', 1); await nextPaint()
    if (player) { bootStage('bakePlayer', 1); await new Promise(r => onBoot('baked', r)); if (HOME.inside) await Promise.all(['activities', 'cat'].map(name => new Promise(r => onBoot(name, r)))) }
    if (dead) return
    bootStage('bake', 1); await nextPaint()
    // one representative object per distinct program (material + skinning/instancing/vertex colours)
    const seen = new Set(), reps = []
    scene.traverse(o => { if (!(o.isMesh || o.isPoints || o.isLine) || !o.material) return; for (const m of [].concat(o.material)) { const k = m.uuid + (o.isSkinnedMesh ? 's' : '') + (o.isInstancedMesh ? 'i' : '') + (o.geometry?.attributes.color ? 'c' : ''); if (!seen.has(k)) { seen.add(k); reps.push(o) } } })
    // Compile against the composer's input buffer (the target RenderPass really draws into) so the program
    // variants match the first frame, then "first-use" every object with sliced warm renders on a private layer (31):
    // the blocking link/uniform queries + buffer uploads happen in small tasks instead of one long first frame.
    const comp = COMPOSER.current, rt = comp ? comp.inputBuffer : null
    const lights = []; scene.traverse(o => { if (o.isLight) lights.push(o) })
    const warmCam = camera.clone(); warmCam.layers.set(31)
    // 1) with KHR_parallel_shader_compile, queue every program at once (compiles in parallel, never blocks here);
    //    without it, programs compile inside the sliced warm-up renders below, so the cost is spread over many tasks
    const parallel = gl.extensions.has('KHR_parallel_shader_compile')
    const compileOn = (list, async) => { const prev = gl.getRenderTarget(); gl.setRenderTarget(rt); try { const proxy = { traverse: f => list.forEach(f), traverseVisible: () => {} }; return async ? gl.compileAsync(proxy, camera, scene) : gl.compile(proxy, camera, scene) } finally { gl.setRenderTarget(prev) } }
    if (parallel) {
      // Limit simultaneous driver work while the interactive garden is live.
      for (let i = 0; i < reps.length && !dead; i += startup.compileBatch) {
        try { await compileOn(reps.slice(i, i + startup.compileBatch), true) } catch { /* Warm pass below retries. */ }
      }
    }
    // Upload geometry into a small offscreen buffer with the same texture
    // format. Avoid clearing and resolving the full viewport for every batch.
    const scratch = new THREE.WebGLRenderTarget(4, 4, {
      type: rt?.texture.type, format: rt?.texture.format, colorSpace: rt?.texture.colorSpace,
      samples: rt?.samples || 0
    })
    const warm = (batch) => {
      const prev = gl.getRenderTarget(), saved = batch.map(o => [o, o.frustumCulled, o.isInstancedMesh ? o.count : -1])
      try {
        lights.forEach(l => l.layers.enable(31)); saved.forEach(([o]) => { o.layers.enable(31); o.frustumCulled = false; if (o.isInstancedMesh) o.count = Math.min(o.count, 1) }) // real (tiny-target) draw: program link, uniforms, buffer upload and the driver's first-draw work
        gl.setRenderTarget(scratch); gl.render(scene, warmCam)
      } catch (err) {} finally {
        gl.setRenderTarget(prev); lights.forEach(l => l.layers.disable(31)); saved.forEach(([o, fc, c]) => { o.layers.disable(31); o.frustumCulled = fc; if (c >= 0) o.count = c })
      }
    }
    const all = []; scene.traverse(o => { if ((o.isMesh || o.isPoints || o.isLine) && o.material) all.push(o) })
    // A traversal per small group is expensive. Yield between groups without
    // waiting for a GPU paint of a buffer that will never appear on screen.
    const sliceMs = window.__loader?.interactive ? (TOUCH ? 8 : 12) : 30
    const batchSize = TOUCH ? (parallel ? 28 : 16) : (parallel ? 40 : 24)
    try {
      for (let i = 0; i < all.length && !dead;) {
        const t0 = performance.now()
        do {
          warm(all.slice(i, i + batchSize))
          i = Math.min(all.length, i + batchSize)
        } while (i < all.length && performance.now() - t0 < sliceMs)
        bootStage('shaders', i / all.length)
        await new Promise(resolve => setTimeout(resolve, 0))
      }
    } finally { scratch.dispose() }
    window.__programs = reps.length
    // effect passes (bloom/noise/vignette) compile on their first composer render: do that off-screen-behind-the-loader now
    if (COMPOSER.current && !dead) { try { COMPOSER.current.render(0, false) } catch (err) {} await nextPaint() }
    bootStage('shaders', 1)
    if (q.get('bootpause') === 'shaders') return // screenshot aid: hold the real loader state before the first frame
    live.current = true; onLive()
  })(); return () => { dead = true } }, [])
  const first = useRef(false)
  useFrame(() => {
    // Priority 100 runs after the compositor. A React commit alone does not
    // ensure that late room objects have joined the indoor camera layer.
    if (BOOT.done.roomTagged && !BOOT.done.roomFrame && HOME.inside &&
        camera.layers.mask === (1 << 5) && gl.info.render.calls) bootStage('roomFrame')
    if (!live.current || first.current) return
    first.current = true
    requestAnimationFrame(async () => {
      const startingInside = player && HOME.inside
      bootStage('frame', 1)
      // Finish queued geometry and lazy game setup behind the opaque title. Each
      // villager slot now waits for its actual lazy subtree to commit.
      if (startingInside) {
        const stages = indoorReadyStages({ fastboot: startup.mobile || fastBootOn(location.search), oldWorld: OLD_WORLD, vegOld: VEG_OLD, gameOn: GAMEON })
        await Promise.all(stages.map(name => new Promise(r => onBoot(name, r))))
        if (startup.mobile) {
          bootStage('roomCommitted')
          await new Promise(r => onBoot('roomFrame', r))
        }
      }
      await nextPaint(); await nextPaint()
      bootStage('ready', 1)
    })
  }, 100)
  return null
}
const COMPOSER = { current: null }
// battery / thermal: stop the render loop while the tab is hidden; adaptive resolution when frames struggle
// (between 1x and the usual cap; ?q=fixed keeps the cap for screenshot comparisons)
const DPR_MAX = TOUCH ? 1.25 : 1.5, ADAPT = q.get('q') !== 'fixed'
// Composer multisamples, so the drawing-buffer antialias is a second AA pass. Touch also drops
// noise, and bloom except at night (lamps). ?fx=full is the old touch stack.
const FX = fxPasses({ touch: TOUCH, fx: q.get('fx'), night: nightFromPhase(rot.a) })
const marketView = ZVIEWS[q.get('z')]?.look
function WorldFx() {
  const gl = useThree(s => s.gl), scene = useThree(s => s.scene), camera = useThree(s => s.camera)
  const size = useThree(s => s.size)
  React.useLayoutEffect(() => {
    const post = createWorldPost(gl, scene, camera, FX)
    COMPOSER.current = post
    return () => {
      if (COMPOSER.current === post) COMPOSER.current = null
      post.dispose()
    }
  }, [gl, scene, camera])
  useEffect(() => { COMPOSER.current?.resize() }, [size])
  useFrame((_, dt) => COMPOSER.current?.render(dt), 1)
  // Priority 2 follows EffectComposer (1) on desktop and touch.
  useFrame(({ gl, camera }) => {
    const exit = HOME.exitFrame
    if (!exit || HOME.inside || camera.layers.mask !== 1 || !COMPOSER.current ||
        (!OLD_WORLD && !BOOT.done.ground) || !gl.info.render.calls) return
    if (!outdoorFrameComplete(exit, gl.getContext())) return
    HOME.exitFrame = null
    exit.resolve()
  }, 2)
  const grade = useRef({ k: 0 })
  useFrame((_, dt) => {
    // indoors: a warm storybook grade (a little more colour and contrast, no film grain, a softer vignette), eased in and out at the door
    const g = grade.current; g.k += ((HOME.inside ? 1 : 0) - g.k) * Math.min(1, dt * 4)
    // Use the phone's clean grade in the market, with a soft transition on the way in.
    const viewed = VIEW.mode === 'zone' ? marketView : VIEW.mode === 'follow' && !HOME.inside ? P.n : null
    const market = !TOUCH && !OLD_WORLD && viewed
      ? 1 - ss(MARKET_LANDSCAPE_R, MARKET_LANDSCAPE_R + 1, viewed.angleTo(SQUARE_C) * R)
      : 0
    COMPOSER.current?.grade(g.k, market, T.night > 0.5)
  })
  return null
}

// Run after the walker, camera and region visibility callbacks and before
// the compositor. Only managed geometry is considered, never the game state.
function WorldMemory() {
  const manager = useRef(), scene = useThree(s => s.scene)
  const input = useMemo(() => ({}), [])
  useEffect(() => {
    const runtime = createResidency(scene, memory, TOUCH)
    manager.current = runtime
    const visible = () => runtime.visibility(document.hidden, performance.now())
    document.addEventListener('visibilitychange', visible)
    if (q.has('memory')) window.__residencySnapshot = runtime.snapshot
    return () => {
      document.removeEventListener('visibilitychange', visible)
      if (window.__residencySnapshot === runtime.snapshot) delete window.__residencySnapshot
      manager.current = null
      runtime.dispose()
    }
  }, [scene])
  useFrame(({ camera }, dt) => {
    if (!BOOT.done.villagers || !BOOT.done.ready || !planetRef.current) return
    const ride = window.__scRide
    input.camera = camera
    input.planet = planetRef.current
    input.position = (HOME.inside && HOME.outN) || P.n
    input.heading = P.face
    input.speed = HOME.inside ? 0 : P.move
    input.target = HOME.inside ? null : P.target
    input.trainTo = ride?.riding ? ride.to : null
    input.sailing = P.sailing
    input.overview = VIEW.mode !== 'follow'
    input.lock = HOME.busy || HOME.iris || HOME.exitFrame || window.__sc?.PH?.on
    manager.current?.update(performance.now(), dt, input)
  }, .5)
  useFrame(() => manager.current?.afterFrame(), 1.5)
  return null
}
function useHidden() { const [h, setH] = useState(typeof document !== 'undefined' && document.hidden); useEffect(() => { const f = () => setH(document.hidden); document.addEventListener('visibilitychange', f); return () => document.removeEventListener('visibilitychange', f) }, []); return h }
// Touch only. The canvas stays on frameloop "never" (switching it resets the three clock) and this
// loop calls advance() in clock-seconds. Idle drops to 30 fps; a key, the stick, a drag or her
// own movement returns to every frame on the next tick. Cooking and a hidden tab already pause
// the world by clearing internal.active / __tpWorldLoop, and advance() would ignore that, so we do too.
function worldPaused() {
  if (document.hidden || window.__tpWorldLoop === 'demand') return true
  let any = false
  for (const root of _roots.values()) {
    any = true
    const s = root.store && root.store.getState()
    if (s && s.internal && s.internal.active === false) return true
  }
  return !any
}
function signals() {
  const pad = window.__pad, cam = window.__cam, keys = window.__keys || {}, P = window.__player
  const held = !!(pad && pad.active) || !!(cam && (cam.drag || zoomActive(cam.zoomAt, performance.now()))) || !!(keys.w || keys.a || keys.s || keys.d || keys.arrowup || keys.arrowdown || keys.arrowleft || keys.arrowright || keys[' '])
  const moving = !!(P && (P.move > 0.08 || P.target || Math.abs(P.vy) > 0.05))
  return { held, moving }
}
function TouchPace() {
  useEffect(() => {
    const pace = window.__pace = { idle: false, renders: 0, skips: 0, busyMs: 0 }
    let raf, lastRender = null, lastActive = performance.now()
    const tick = (ts) => {
      raf = requestAnimationFrame(tick)
      const now = ts
      lastActive = stampActive(now, lastActive, signals())
      const d = paceFrame({ touch: true, now, lastActive, lastRender, paused: worldPaused(), booted: !!(window.__loadMarks && window.__loadMarks.frame) })
      pace.idle = d.idle
      if (!d.render) { pace.skips++; return }
      const t0 = performance.now()
      // frameloop "never" reads this timestamp as clock seconds, not the rAF millisecond value
      advance(now / 1000)
      pace.busyMs += performance.now() - t0
      pace.renders++
      lastRender = now
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [])
  return null
}
// Wheel only adjusts CAM.zoom through the native canvas listener. R3F's default
// wheel handler unnecessarily raycasts the interactive planet on every scroll event.
const worldEvents = (store) => {
  const manager = events(store)
  delete manager.handlers.onWheel
  const compute = manager.compute
  manager.compute = (event, state, previous) => {
    // The room uses layer 5. Don't intersect invisible outdoor geometry on a tap.
    state.raycaster.layers.mask = state.camera.layers.mask
    compute(event, state, previous)
  }
  return manager
}
const TravelHUD=travelActive?lazy(()=>import('./art/train/TravelHUD.jsx')):null
export default function App() {
  // Only the game root owns world assets. Doors and backgrounding keep them.
  React.useLayoutEffect(() => {
    if (!memory.active) beginWorld()
    return () => {
      OCC.length = 0
      for (const m of glowMats.values()) m.dispose()
      memory.disposeWorld()
      if (window.__memorySnapshot === memory.snapshot) delete window.__memorySnapshot
    }
  }, [])
  const [live, setLive] = useState(false), hidden = useHidden()
  const [dpr, setDpr] = useState(Math.min(DPR_MAX, typeof devicePixelRatio !== 'undefined' ? devicePixelRatio : 1))
  if (VIEW.mode === 'charstudio') return <>
    <Canvas frameloop={live ? 'always' : 'never'} dpr={TOUCH ? [1, 1.25] : [1, 1.5]} camera={{ fov: 30, near: 0.01 }} gl={{ antialias: false }} style={{ position: 'fixed', inset: 0 }}>
      <Suspense fallback={null}><StudioScene Boot={Boot} onLive={() => setLive(true)} /></Suspense>
      <EffectComposer multisampling={4}><Noise opacity={0.08} blendFunction={BlendFunction.SOFT_LIGHT} /><Vignette offset={0.35} darkness={0.35} /></EffectComposer>
    </Canvas>
    <div style={{ position: 'fixed', left: 28, top: 22, fontFamily: 'Fredoka, sans-serif', color: '#5a4636', fontSize: 22 }}>Character studio{q.has('compare') ? (SPRITE ? ' · 3D (left) vs 2.5D sprite (right)' : (NEWCHAR ? ' · previous 3D prototype (left) vs new (right)' : ' · old (left) vs new (right)')) : ''}</div>
  </>
  return <>
    <Canvas shadows events={worldEvents} frameloop={TOUCH ? 'never' : (live && !hidden ? 'always' : 'never')} dpr={dpr} camera={{ position: [0, 5.8 * WS, 30 * WS], fov: 36, far: 400 }} gl={{ antialias: FX.antialias }} onCreated={({ camera, gl }) => { camera.lookAt(0, 1, 0); gl.debug.checkShaderErrors = !!import.meta.env.DEV }} style={{ position: 'fixed', inset: 0, cursor: 'pointer' }}>
      {ADAPT && live && <PerformanceMonitor factor={1} flipflops={3} onChange={({ factor }) => setDpr(Math.min(devicePixelRatio || 1, Math.round((1 + (DPR_MAX - 1) * factor) * 20) / 20))} />}
      <Boot onLive={() => setLive(true)} /><Clock /><TalkSlot /><Stats /><HorizonCull /><Drag /><Rig /><PlantVisibility /><Keys /><TouchCam /><Sky /><Lights /><Planet /><Clouds /><Birds />
      {!OLD_WORLD && <WorldMemory />}
      <WorldFx />
    </Canvas>
    <div className="tp-title">
      <div className="tp-name">Tiny Planet</div>
    </div>
    {GAMEON && <GameSlot ui />}
    {TOUCH && <TouchPace />}
    <TouchPad />
    {live && <Suspense fallback={null}><MinimapLazy /></Suspense>}{/* r7: minimap (src/minimap, lazy) */}
    <TalkSlot ui />
    <HomeOverlay />
    {live && TravelHUD && <Suspense fallback={null}><TravelHUD /></Suspense>}
  </>
}
