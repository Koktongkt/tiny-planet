// Clocks shared by the villagers' moments (characters/rig/villagePoses.js) and what is heard with them: `heard` gives the
// contact sound, `felt` the voice (audio/villageLife.js plays both). Times are seconds within the moment.
import { smooth } from './hobby.js'

const { sin, PI } = Math
/** 0..1..0 between a and b, easing in and out over `e` seconds */
export const between = (t, a, b, e = 0.4) => smooth((t - a) / e) * smooth((b - t) / e)
export const loop = (t, n) => t - Math.floor(t / n) * n
const turn = (t, n) => Math.floor(t / n)
/** 0..1..0 once, a quick beat of length n starting at a */
export const beat = (t, a, n) => t > a && t < a + n ? sin(PI * (t - a) / n) : 0

export const WHISK = 0.5, LADLE = 6, SLURP = 4.2, CLICK = 0.62, POUR = 5.4, SNORE = 4.4, CARVE = 1.15, TOSS = 4.6, FLUTTER = 1.3, DEAL = 1.7, PAGE_TURN = 7.5, FLAP = 6.5
export const whisking = t => 1 - between(loop(t, 6.2), 4.7, 6.1, 0.3) // stops now and then to look at it
export const sipping = t => between(loop(t, LADLE), 1.2, 3.3, 0.55) // the ladle is at his mouth
export const eating = t => between(loop(t, SLURP), 1.1, 2.9, 0.4) // the noodles are on their way up
export const pouring = t => between(loop(t, POUR), 0.7, 4.3, 0.5)
export const tossing = t => beat(loop(t, TOSS), 0.9, 0.7)
export const blowing = t => between(t, 1.5, 3, 0.25)
export const dealing = t => { const k = loop(t, DEAL); return smooth(k / 0.45) * smooth((1.25 - k) / 0.45) }
export const turning = t => beat(loop(t, PAGE_TURN), PAGE_TURN - 1, 0.9)
export const growling = t => between(t, 0.5, 3.6, 0.4)

// pose: [sound, first second, last second, every]. A sound starts once in each window.
const windows = {
  tray: [['crackle', 0.6, 0.9, 5]],
  burnt: [['fizz', 0.15, 0.4]],
  taste: [['sip', 1.75, 2, LADLE]],
  slurp: [['slurp', 1.5, 1.8, SLURP]],
  doze: [['snore', 0.9, 1.2, SNORE]],
  crumbs: [['chirp', 1.7, 2, TOSS]],
  bear: [['growl', 0.8, 1.1]],
  vase: [['snip', 1, 1.2, 5]],
  lantern: [['rustle', 0.5, 0.8, 4.6]],
  fan: [['snap', 0.2, 0.45]],
  chain: [['lilt', 1.2, 1.5, 8]],
  puff: [['puff', 1.5, 1.8]],
  laundry: [['flap', 1, 1.3, FLAP]],
  groceries: [['rustle', 1.4, 1.7, 5.6]],
  sort: [['shuffle', 0.15, 0.4, DEAL]],
  read: [['page', PAGE_TURN - 0.9, PAGE_TURN - 0.6, PAGE_TURN]],
  chase: [['flutter', 0.3, 0.6, FLUTTER * 2]],
}
// pose: [voice, first second, last second]
const voiced = {
  tray: ['hello', 2.2, 2.7], burnt: ['surprise', 0.6, 1.1], taste: ['happy', 3.4, 3.9], bowls: ['laugh', 0.7, 1.2], bear: ['laugh', 4.6, 5.1],
  fan: ['laugh', 0.8, 1.3], bouquet: ['happy', 0.4, 0.9], sock: ['curious', 0.9, 1.4], squint: ['curious', 0.9, 1.4], magnify: ['curious', 1.6, 2.1], chase: ['surprise', 0.4, 0.9],
}
export const momentSounds = [...new Set([...Object.values(windows).flat().map(w => w[0]), 'whisk', 'click', 'carve', 'huff'])]

/** The sound a moment makes now: [name, which one], or undefined. */
export function heard({ pose, t, talking }) {
  if (talking) return
  if (pose === 'whisk') return whisking(t) > 0.8 ? ['whisk', turn(t, WHISK)] : undefined
  if (pose === 'knit') return loop(t, CLICK) < 0.2 ? ['click', turn(t, CLICK)] : undefined
  if (pose === 'whittle') { const k = loop(t, CARVE); return k > 0.3 && k < 0.6 ? ['carve', turn(t, CARVE)] : undefined }
  if (pose === 'water') return pouring(t) > 0.6 ? ['pour', turn(t, POUR)] : undefined
  if (pose === 'parcel') return ['huff', turn(t + 4, 5)]
  for (const [name, a, b, every = 1e9] of windows[pose] || []) { const k = loop(t, every); if (k >= a && k < b) return [name, turn(t, every)] }
}
/** The voice that goes with it. villageLife.js still decides whether it is this villager's turn. */
export function felt({ pose, t, talking }) {
  const w = !talking && voiced[pose]
  return w && t >= w[1] && t < w[2] ? w[0] : undefined
}
