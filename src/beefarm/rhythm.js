// The bee farm's timing and loudness, shared by its picture (BeeLife, TreeShake), its sound (src/audio) and her pose. Pure.
import { MathUtils } from 'three'
import { R } from '../world.js'
import { HIVES, NESTS, pt } from './layout.js'

const ss = MathUtils.smoothstep
/** 0..1: how many bees are out. They go in at dusk and in rain. */
export const beesAwake = ({ night = 0, dusk = 0, rain = 0 }) => 1 - Math.max(ss(night + .8 * dusk, .2, .6), Math.min(1, rain))

// ---------- the hum ----------
export const HUM_NEAR = .8, HUM_FAR = 3.5 // world units: full inside, silent beyond
export const beeHomes = [...HIVES.map(h => ({ n: pt(h.x, h.y), k: 1 })), ...NESTS.map(t => ({ n: pt(t.x, t.y), k: .55 }))]
/** 0..1 by her distance to the nearest hive (a nest hums a little over half as loud) */
export function humAt(n) {
  let best = 0
  for (const h of beeHomes) { const d = Math.acos(Math.max(-1, Math.min(1, n.x * h.n.x + n.y * h.n.y + n.z * h.n.z))) * R; best = Math.max(best, h.k * (1 - ss(d, HUM_NEAR, HUM_FAR)) ** 1.5) }
  return best
}

// ---------- shaking a tree ----------
export const SHAKE = { grip: .3, push: .85, dur: 1.9, hz: 2.6, lean: .045 } // seconds, seconds, seconds (hers), beats a second, radians
/** the tree's lean in radians, t seconds after she starts: still while she takes hold, then with her, then settling */
export function treeLean(t) {
  const u = t - SHAKE.grip; if (u <= 0 || u > 3) return 0
  const env = u < SHAKE.push ? Math.min(1, u / .18) : Math.exp(-(u - SHAKE.push) * 3.1) * (1 - ss(u, 2.2, 3))
  return SHAKE.lean * env * Math.sin(u * SHAKE.hz * 2 * Math.PI)
}
