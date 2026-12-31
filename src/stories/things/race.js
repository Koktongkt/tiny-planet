// To the lamp and back, along the big pier, against Kenta. He always starts first, so he is always just ahead: he waits when
// she stops, and runs when she runs. Nobody can lose their way in it and there is no clock. Once his story is over she can
// have it again, and now and then she is the one who gets there first. His own day waits meanwhile (`npc.scene`, App.jsx).
import { Vector3 } from 'three'
import { G, toast } from '../../game/store.js'
import { HOME } from '../../home/state.js'
import { TALK, talkActor } from '../../talk/state.js'
import { R } from '../../world.js'
import { east } from '../../world/harbourPlan.js'
import { spots } from '../live.js'

export const START = -.82, TURN = 1.36, LANE = .02 // along the pier and across it, in its own units
const LONG = TURN - START, FAST = 1.9, AHEAD = .34
const along = n => n.dot(east.fwd) * R / n.dot(east.n)
/** a point of the pier, written into `v` */
export const onPier = (v, z, x) => v.copy(east.n).multiplyScalar(R).addScaledVector(east.fwd, z).addScaledVector(east.side, x).normalize()
/** somebody on the big pier, and not still on the way to it */
export const onIt = n => { const z = along(n), x = n.dot(east.side) * R / n.dot(east.n); return z > START - .55 && z < TURN + .5 && x > -.75 && x < 1.5 }
const mark = z => ({ n: onPier(new Vector3(), z, LANE), place: 'Harbour' })
const LAMP = mark(TURN), HOMEWARD = mark(START)
export const RACE = { on: null }

/** `done(she was first)` once both are back. `fair`: he lets the start be a start, for once */
export function race(done, fair = false) {
  const P = window.__player, npc = talkActor('dock boy')
  if (RACE.on || !npc?.n) return false
  const z = Math.max(START, Math.min(TURN - .3, along(npc.n)))
  RACE.on = { npc, done, fair, back: false, u: (z - START) / LONG, side: npc.n.dot(east.side) * R / npc.n.dot(east.n), t: 0, cry: 1.6, kept: spots.race, scene: { n: npc.n.clone(), at: LAMP.n.clone(), pace: 0 } }
  npc.scene = RACE.on.scene; npc.w.talking = false; spots.race = LAMP; P.target = null
  toast('To the lamp! And back!', null, 2600, 'dock boy'); window.__tpAudio?.recall?.('dock boy', 'happy')
  return true
}
function stop() { const { npc, kept } = RACE.on; npc.scene = null; spots.race = kept; RACE.on = null }
const shout = (text, feel) => { toast(text, null, 2200, 'dock boy'); window.__tpAudio?.recall?.('dock boy', feel) }
export function tick(dt) {
  const r = RACE.on; if (!r) return
  const P = window.__player, z = along(P.n), off = Math.abs(P.n.dot(east.side) * R / P.n.dot(east.n) - LANE)
  r.t += dt
  if (HOME.inside || HOME.alt || G.ui.panel || TALK.open || off > 2.4 || z < START - 2.2 || r.t > 120) return stop() // she has other things to do
  if (!r.back && z > TURN - .16) { r.back = true; spots.race = HOMEWARD; shout('And back! And BACK!', 'laugh') }
  const her = r.back ? 1 + Math.max(0, TURN - z) / LONG : Math.max(0, z - START) / LONG
  // never more than a few steps ahead, and on a fair day he is out of breath by the end
  const lead = r.fair && her > 1.35 ? -.05 : AHEAD / LONG, goal = Math.min(2, Math.max(r.u, her + lead)), step = Math.min(goal - r.u, FAST / LONG * dt)
  r.u += Math.max(0, step)
  const back = r.u > 1, zk = back ? TURN - (r.u - 1) * LONG : START + r.u * LONG, moving = step / dt * LONG > .12
  r.side += (LANE + (back ? -.12 : .1) - r.side) * Math.min(1, dt * 3)
  onPier(r.scene.n, zk, r.side); onPier(r.scene.at, moving ? back ? zk - .5 : zk + .5 : z, moving ? r.side : LANE)
  r.scene.pace = moving ? 1.7 : 0; r.scene.act = moving ? undefined : 'wave'
  if (r.t > r.cry && !r.back && z > .75) { r.cry = 1e9; shout('Mind Gonta!', 'surprise') }
  if (r.back && z < START + .2) { const first = r.u < 1.97, { done, npc } = r; stop(); done(first, npc) }
}
