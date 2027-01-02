// Something small that she follows: Yui's petal from gate to gate, and Mitsuki's floury bee all the way home. It goes ahead as
// far as she has come, and waits for her, so nobody can lose it. A line passes by at each place on the way (`walk`). Nothing of
// it is saved: she can start again. Drawn by Finds.jsx.
import { Vector3 } from 'three'
import { G, toast } from '../../game/store.js'
import { HOME } from '../../home/state.js'
import { R } from '../../world.js'
import { line } from '../../talk/chats/pick.js'
import { complete, deed, spots } from '../live.js'
import { tell } from './body.js'

export const FOLLOW = { on: null }
const LOST = 7 // how far off is as good as gone home, in world units
/** `way`: [{ n, hold?, turns? }], unit vectors with a line of the story at each one that has `say: true`. `free`: it does not wait for
 *  her there. `up`: how high it is. `pace`: units a second. `lead`: how far ahead of her it goes, in world units */
export function follow(r, place, way, { pace = .62, lead = 1.15, icon } = {}) {
  if (FOLLOW.on) return
  const to = way.map((p, i) => i ? p.n.angleTo(way[i - 1].n) * R : 0), pos = way[0].n.clone(), kept = spots[place]
  spots[place] = { ...kept, n: pos, pos: kept.pos.clone() }
  FOLLOW.on = { r, place, way, to, pace, lead, icon, pos, fwd: new Vector3(), up: way[0].up ?? .1, kept, i: 0, u: 0, hold: way[0].hold || 0, said: 0, quiet: .2, t: 0, still: 0 }
  if (way[0].say) speak(FOLLOW.on)
}
function speak(f) {
  const { text, feel, who } = line(f.r.step.walk[f.said++]), key = who && who !== '*' ? who : null
  toast(text, key ? null : 'look', 1900 + text.length * 44, key); if (key) window.__tpAudio?.recall?.(key, feel)
}
export function stop() { const f = FOLLOW.on; if (f) { spots[f.place] = f.kept; FOLLOW.on = null } }
export function tick(dt) {
  const f = FOLLOW.on; if (!f) return
  const P = window.__player, far = P.n.distanceTo(f.pos) * R, { lead } = f
  f.t += dt
  if (HOME.inside || HOME.alt || far > LOST || !deed(f.place)) return stop()
  if (G.ui.panel) return
  if (f.hold > 0) { f.hold -= dt; f.still += dt } else if (far < lead || f.way[f.i + 1].free) {
    f.still = 0
    const next = f.way[f.i + 1], long = f.to[f.i + 1]
    f.u = Math.min(1, f.u + f.pace * (f.way[f.i + 1].free ? 1 : Math.min(1, 1.5 - far / lead)) * dt / long)
    f.fwd.copy(next.n).sub(f.way[f.i].n); f.pos.lerpVectors(f.way[f.i].n, next.n, f.u).normalize(); f.up = (f.way[f.i].up ?? .1) + ((next.up ?? .1) - (f.way[f.i].up ?? .1)) * f.u
    if (f.u >= 1) {
      f.i++; f.u = 0; f.hold = next.hold || 0
      if (next.say) speak(f)
      if (f.i === f.way.length - 1) { const { r } = f; stop(); if (complete(r)) tell(r.step, f.icon || 'look') }
    }
  } else f.still += dt
}
