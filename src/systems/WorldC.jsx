// Stage C 3D side (lazy chunk, mounted by systems/World3D.jsx): proximity prompts for the two train stations, the
// keeper-site dig spots and the museum door, plus photo-mode capture (one frame read right after the composer renders it).
// Studio's art (stations, carriage, museum, rain, seasons) mounts here as its own lazy chunks once it lands.
import * as THREE from 'three'
import React, { useEffect, useReducer, lazy, Suspense, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { R, height, around, DIG_SITE_POS, MUSEUM_DOOR } from '../world.js'
import { ACTIVE_DIG_SITES } from '../world/regions.js'
import { OLD_WORLD } from '../world/flag.js'
import {offerLessons} from './lessonSites.js'
import { G, setPanel, subscribe, emit } from '../game/store.js'

import { SC, PH, RIDE } from './liveC.js'
import { cancelCapture, readCapture } from '../ui/photo/capture.js'
import { HOME } from '../home/state.js'
import { atPlanet } from '../game/prompt/anchors.js'
import { BootMark, bootStage, onBoot, BOOT } from '../boot.js'
const posOf = (n, lift = 0) => n.clone().normalize().multiplyScalar(R + height(n) + lift)
export function layoutStageC(GAME) {
  const ruins = GAME.Zc && GAME.Zc.ruins
  const stations = SC.stations.map(s => { const n = SC.platformN(s.id); return { id: s.id, n, pos: posOf(n) } })
  // reworked planet: one dig spot per keeper site (world/regions.js ACTIVE_DIG_SITES order) and the museum door on its region,
  // facing the path; ?world=old keeps the five stones and the door round the ruins
  const at = (n, i) => ({ ...(i === undefined ? {} : { i }), n, pos: posOf(n) })
  const digs = !OLD_WORLD ? ACTIVE_DIG_SITES.map(({ i }) => at(DIG_SITE_POS(i), i)) : ruins ? [0.3, 1.5, 2.7, 3.9, 5.1].map((b, i) => at(around(ruins, (0.5 + (i % 2) * 0.18) / R, b), i)) : []
  const museum = !OLD_WORLD ? at(MUSEUM_DOOR) : ruins ? at(around(ruins, 1.05 / R, 0.9)) : null
  return { stations, digs, museum }
}
let LC = null, hooked = false
// capture: mounted only while photo mode is on, so the extra frame callback costs nothing otherwise
function Capture() {
  const gl = useThree(s => s.gl)
  useEffect(() => () => cancelCapture(PH), [])
  useFrame(({camera})=>{
    readCapture(PH,gl.domElement)
    const cast=G.ui.fish,s=cast?.reel
    if(s?.state==='caught'&&s.t>=.65&&!cast.photoTried){
      cast.photoTried=true
      SC.previewCatch(cast,gl.domElement,camera)
    }
  },2) // after EffectComposer (priority 1) in the same task, so the drawing buffer still holds the frame
  return null
}
// re-renders only when photo mode toggles
function PhotoCapture() {
  const [, force] = useReducer(x => x + 1, 0)
  useEffect(() => { const active=()=>PH.on||!!G.ui.fish;let was=active();return subscribe(()=>{if(was!==active()){was=active();force()}}) }, [])
  return PH.on || G.ui.fish ? <Capture /> : null
}
// train ride: after Traveller's frame (this lazy subscriber runs later at the same priority), sit her in the carriage
// Studio's seasons + weather look (season tint on the scene's materials, Drift, Rain, Puddles), its own lazy chunk;
// everything reads the __T hooks liveC writes. Drift uses driftAnchor (off in the desktop forest), touch winter is tint-only.
const SeasonLayer = lazy(() => import('../art/season/SeasonLayer.jsx'))
// Wild grass, shrubs and tree crowns keep their painted colours like the cottage's yard.
const SEASON_SURFACES = ['ground', 'flower', 'stem', 'roof', 'cap']
const Shoal = lazy(() => import('../world/Shoal.jsx')) // fish shadows near her, once she owns a rod
const TrainC = lazy(() => import('./TrainC.jsx')) // Studio stations + carriages + ride pose
const MuseumHall = lazy(() => import('./MuseumHall.jsx')) // Studio's museum interior (own layer), after the first visit
function FishShadows() {
  const [rod, setRod] = useState(!!G.s.tools.rod)
  useEffect(() => subscribe(() => setRod(!!G.s.tools.rod)), [])
  return rod ? <Suspense fallback={null}><Shoal /></Suspense> : null
}
const MUM = { m: null, visited: false }
function RidePin() { useFrame(() => { if (RIDE.pin && HOME.playerObj) RIDE.pin(HOME.playerObj) }); return null }
export function StageCWorld({ GAME }) {
  const scene = useThree(s => s.scene), [, force] = useReducer(x => x + 1, 0)
  // Season materials should be classified after the deferred terrain/vegetation mounts.
  const [terrainReady, setTerrainReady] = useState(BOOT.done.criticalIdle)
  useEffect(() => onBoot('criticalIdle', () => setTerrainReady(true)), [])
  const visit = () => import('./museumC.js').then(m => { MUM.m = m; if (!MUM.visited) { MUM.visited = true; force() } setTimeout(() => m.enter(scene), 60) })
  useEffect(() => {
    LC = window.__scLayout = layoutStageC(GAME)
    if (hooked || !GAME.H) return; hooked = true
    GAME.H.near.push((consider, pp, focus) => {
      if (MUM.m && MUM.m.MU.inside) { MUM.m.nearInside(consider, SC); return }
      if (!LC || GAME.H.inside || G.ui.lock) return
      if(!OLD_WORLD&&!GAME.P?.rowing&&!GAME.P?.sailing)offerLessons(G,pp,consider,atPlanet,emit)
      for (const st of LC.stations) { const d = pp.distanceTo(st.pos); if (d < 0.7 && (!SC.service || SC.service.at(st.id))) { const o = SC.stationPrompt(st.id); consider({ kind: 'ext', id: 'station:' + st.id + ':' + (o.ready ? 'ready' : o.name), at: atPlanet(st.pos, 0.7), ...o }, d, 0.7) } }
      for (const dg of LC.digs) {
        const d = pp.distanceTo(dg.pos)
        if ((d >= .3 && focus?.item !== 'dig') || !SC.C.canDig(G.s.dig, dg.i, G.s.day)) continue
        if (focus?.item === 'dig') focus.offer(dg.pos)
        if (d < .3) consider({ kind: 'ext', id: 'dig' + dg.i, at: atPlanet(dg.pos, 0.12), icon: 'shard', verb: 'Dig at', name: !OLD_WORLD && dg.i===5 ? 'the fossil bed' : 'the old stones', act: () => G.gatherAt(SC.C.digFind(G.s.day,dg.i), dg.pos, () => SC.digAt(dg.i)) }, d, 0.3)
      }
      if (LC.museum) { const d = pp.distanceTo(LC.museum.pos); if (d < 0.5) consider({ kind: 'ext', id: 'museum', at: atPlanet(LC.museum.pos, 0.9), icon: 'door', verb: 'Visit', name: 'the ruins museum', act: visit }, d, 0.5) }
    })
  }, [])
  return <><PhotoCapture /><RidePin />{terrainReady && <Suspense fallback={null}><SeasonLayer wet={false} only={SEASON_SURFACES} onReady={() => bootStage('season', 1)} /></Suspense>}<Suspense fallback={null}>{!SC.service && <TrainC riding={RIDE.riding} />}<BootMark name="train" /></Suspense>{!OLD_WORLD && <FishShadows />}{MUM.visited && <Suspense fallback={null}><MuseumHall /></Suspense>}</>
}
export default StageCWorld
