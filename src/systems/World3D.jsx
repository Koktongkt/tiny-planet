// Stage B 3D side (lazy chunk, mounted by GameWorld once the systems are loaded): the garden beds beside Home and the
// village errands notice board, plus their proximity prompts (through HOME.near, like the room / pets do).
// Art is Studio's (src/art/garden, src/ui/errands/NoticeBoard.jsx), loaded as their own lazy chunks.
import * as THREE from 'three'
import React, { Suspense, lazy, useEffect, useMemo, useReducer } from 'react'
import { R, height, place } from '../world.js'
import { handContact } from '../home/contacts.js'
import { startAct } from '../act.js'
import { TOUCH } from '../touch.jsx'
import { G, emit, subscribe, setPanel } from '../game/store.js'
import { gardenBedNs } from '../world/village.js'
import { SLOTS } from '../world/square.js'
import { SB } from './live.js'
import { atPlanet } from '../game/prompt/anchors.js'
import { BootMark } from '../boot.js'
const GardenPlots = lazy(() => import('../art/garden/GardenPlots.jsx')) // (not index.js: an "index-*" chunk name would look like the startup chunk)
const NoticeBoard = lazy(() => import('../ui/errands/NoticeBoard.jsx'))
const StageCWorld = lazy(() => import('./WorldC.jsx')) // Stage C stations, dig spots, museum door, photo capture (lazy)
const StoriesWorld = lazy(() => import('../stories/World.jsx'))
const posOf = (n, lift = 0) => n.clone().normalize().multiplyScalar(R + height(n) + lift)
const _z = new THREE.Vector3(), _x = new THREE.Vector3(), _f = new THREE.Vector3()
// yaw so a frame built like art/garden plotMatrix (forward = world +Z on the tangent plane) faces `fwd`
function yawFor(u, fwd) { _z.set(0, 0, 1); if (Math.abs(u.z) > 0.95) _z.set(1, 0, 0); _z.addScaledVector(u, -_z.dot(u)).normalize(); _x.crossVectors(u, _z); _f.copy(fwd).addScaledVector(u, -fwd.dot(u)).normalize(); return Math.atan2(_f.dot(_x), _f.dot(_z)) }
function spinToward(n, target) { const q0 = place(n, 0, 0).q, z = new THREE.Vector3(0, 0, 1).applyQuaternion(q0), x = new THREE.Vector3(1, 0, 0).applyQuaternion(q0), d = target.clone().sub(n); d.addScaledVector(n, -d.dot(n)); return Math.atan2(d.dot(x), d.dot(z)) }
export function layoutStageB(L) {
  const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(place(L.homeN, 0, 0).q)
  const plots = gardenBedNs(L.homeN, height).map((n, i) => {
    const anchor = posOf(n)
    return { id: 'plot-' + i, n, anchor, pos: anchor.toArray().map(v => +v.toFixed(4)), yaw: +yawFor(n, fwd).toFixed(4) }
  })
  // notice board: its slot on the market square's rim by the main path (world/square.js), facing the well
  const bn = SLOTS.board.n
  return { plots, board: { n: bn, pos: posOf(bn), spin: spinToward(bn, bn.clone().add(SLOTS.board.fwd)) } }
}
let SL = null, hooked = false
export function StageBWorld({ L, GAME }) {
  const [, force] = useReducer(x => x + 1, 0)
  useEffect(() => subscribe(force), [])
  const lay = useMemo(() => {
    SL = window.__sbLayout = layoutStageB(L)
    SB.setPlots(SL.plots.map(({ id, pos, yaw }) => ({ id, pos, yaw }))); emit()
    return SL
  }, [L])
  useEffect(() => {
    window.__sbAct = (kind, p) => {
      const watering = kind === 'water', spark = p ? new THREE.Vector3(...p.pos) : null
      startAct(kind, { dur: watering ? 1.8 : kind === 'feed' ? 1.2 : .85, spark, sparkCol: watering ? 'water' : 'gold', sound: false })
      // The can tips a quarter of the way through its pose. Eating has its own bite contacts.
      if (spark) handContact(watering ? 'water' : 'soil_touch', watering ? 460 : 285, spark)
    }
    if (hooked || !GAME.H) return; hooked = true
    GAME.H.near.push((consider, pp, focus) => {
      if (!SL || GAME.H.inside) return
      if (focus?.item === 'skyseed') focus.offer(SL.board.pos, .58)
      if (focus) for (let i = 0; i < SL.plots.length; i++) {
        const p = G.s.garden.plots[i]
        if (p?.stage !== 'ripe') continue
        const crop = p.cropId === 'herb' ? 'herbs' : p.cropId === 'skyseed' ? 'skyberry' : p.cropId
        if (crop === focus.item) focus.offer(SL.plots[i].anchor)
      }
      for (const pl of SL.plots) { const d = pp.distanceTo(_f.fromArray(pl.pos)); if (d < 0.24) { const o = SB.plotPrompt(pl.id); if (o) consider({ kind: 'ext', id: pl.id + ':' + o.verb + o.icon, at: (out) => atPlanet(out.fromArray(pl.pos), 0.14)(out), chip: !!o.alt, ...o }, d, 0.24) } }
      const d = pp.distanceTo(SL.board.pos); if (d < 0.55) consider({ kind: 'ext', id: 'errands-board', at: atPlanet(SL.board.pos, 0.55), icon: 'board', verb: 'Read', name: 'the errands board', act: () => setPanel('errands') }, d, 0.55)
    })
  }, [])
  const tapPlot = (id) => { const pl = SL.plots.find(p => p.id === id); if (!pl || !GAME.P) return; GAME.P.target = pl.n.clone() } // walk over; E / Action then acts
  const notes = G.s.errands.list.filter(e => !e.done).length
  const q = TOUCH ? 'lo' : 'hi'
  return <Suspense fallback={null}>
    <GardenPlots plots={G.s.garden.plots.slice()} quality={q} onInteract={tapPlot} />
    {window.__scReady && <Suspense fallback={null}><StageCWorld GAME={GAME} /></Suspense>}
    {window.__stories && <Suspense fallback={null}><StoriesWorld /></Suspense>}
    <NoticeBoard n={lay.board.n.toArray()} spin={lay.board.spin} notes={Math.min(4, notes)} quality={q} onInteract={() => { if (GAME.P) GAME.P.target = lay.board.n.clone() }} />
    <BootMark name="worldB" />
  </Suspense>
}
export default StageBWorld
