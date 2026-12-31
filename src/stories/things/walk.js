// Thirty-one steps in the dark, with the jar in her hands, while Natsu tells the story from her step: a line at a time, as far
// as she has come. If she stops, the story waits for her. It is over at Ume's door. Nothing of it is saved: she can start again.
import { G, toast } from '../../game/store.js'
import { HOME } from '../../home/state.js'
import { R } from '../../world.js'
import { complete, deed, spots } from '../live.js'
import { SITES } from './sites.js'
import { carry, carrying, letGo } from './poses.js'
import { leave, stand } from './scenes.js'
import { line } from '../../talk/chats/pick.js'

const CARE = .36 // how fast she goes with it, against her usual walk
export const WALK = { on: null }
export function setOff(r) {
  if (WALK.on) return
  const P = window.__player, door = SITES.knock.n
  WALK.on = { r, said: 0, next: .6, t: 0, far: P.n.distanceTo(door) * R, cast: stand({ 'big sister': { n: SITES.jar.back, at: door, act: 'wave' } }) }
  spots.jar = SITES.knock; P.careful = CARE; carry('jar')
}
function stop() { const { cast } = WALK.on; WALK.on = null; spots.jar = SITES.jar; window.__player.careful = null; letGo(); leave(cast) }
export function tick(dt) {
  const w = WALK.on; if (!w) return
  const P = window.__player, left = P.n.distanceTo(SITES.knock.n) * R, lines = w.r.step.walk
  if (HOME.inside || HOME.alt || left > w.far + 5 || !deed('jar')) return stop()
  if (!carrying() && !G.ui.panel) carry('jar') // she picked something up on the way, and has her hands free again
  w.t += dt
  if (w.t > 3) for (const npc of w.cast) npc.scene.act = 'look'
  if (w.said < lines.length && w.t > w.next && 1 - left / w.far > (w.said - .4) / lines.length) {
    const { text, feel } = line(lines[w.said++]), s = 1.5 + text.length * .042
    toast(text, null, s * 1000 + 500, 'big sister'); window.__tpAudio?.recall?.('big sister', feel); w.next = w.t + s
  }
  if (w.said === lines.length && w.t > w.next && left < .75) { const { r } = w; stop(); complete(r) }
}
