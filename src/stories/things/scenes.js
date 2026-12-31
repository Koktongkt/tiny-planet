// A villager who is somewhere for one talk: at their own door at night, or in the guest's place. Their day does not change: the
// walker (App.jsx, `npc.scene`) stands them there until the talk is over, and then they are where they were all along.
import { HOME } from '../../home/state.js'
import { TALK, talkActor } from '../../talk/state.js'
import { begin } from '../live.js'

const wait = ms => new Promise(r => setTimeout(r, ms))
/** the soft brown one that sleep uses (home/index.jsx); the timer ends it if frames stall */
function fade(to, ms) {
  return new Promise(done => {
    const from = HOME.fade, t0 = performance.now(); let over = false
    const end = () => { if (!over) { over = true; HOME.fade = to; done() } }
    const step = () => { if (over) return; const k = (performance.now() - t0) / ms; if (k >= 1) return end(); HOME.fade = from + (to - from) * k * k * (3 - 2 * k); requestAnimationFrame(step) }
    setTimeout(end, ms + 50); step()
  })
}
let on = null // { npc, cast, soft, shot }
const free = cast => cast.forEach((npc, i) => { if (npc.scene === cast.scenes[i]) npc.scene = null }) // unless the next scene has them already
/** who stands where, until `leave`: { key: { n, at, act, bench, pose, pace } } */
export function stand(places) {
  const cast = Object.keys(places).map(talkActor).filter(Boolean)
  cast.scenes = cast.map(npc => npc.scene = places[npc.key])
  return cast
}
export const leave = free
/** the talk of `r` in these places, `after` some seconds, once she has done `before`. `soft`: the screen dims while they sit
 *  down (she takes her own place in it), and again when they get up, unless something follows (`starts`).
 *  `shot()`: where the camera watches it from (App.jsx SHOTS) */
export async function talkAt(r, places, { soft, before, shot, after = 0 } = {}) {
  if (on || HOME.busy) return
  HOME.busy = true
  try {
    await wait(after * 1000)
    if (soft) await fade(1, 380)
    on = { cast: stand(places), npc: talkActor(r.step.with), soft: soft && !r.step.starts, begun: false }
    if (soft) { await wait(260); soft(); await wait(120) }
    if (shot) window.__camShot = on.shot = shot(on.npc)
    if (soft) await fade(0, 480)
    await before?.()
  } finally { HOME.busy = false; HOME.fade = 0 }
  on.begun = true; begin(on.npc, r)
}
/** every frame: once the talk is over they go back to their evening */
export function tick() {
  if (!on?.begun || TALK.open === on.npc || TALK.aside) return
  const { cast, soft, shot } = on; on = null
  if (shot && window.__camShot === shot) window.__camShot = null
  if (!soft) return free(cast)
  fade(1, 380).then(() => { free(cast); return wait(160) }).then(() => fade(0, 480))
}
export const busy = () => !!on
