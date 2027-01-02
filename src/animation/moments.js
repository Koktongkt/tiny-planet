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

export const WHISK = 0.5, LADLE = 6, SLURP = 4.2, CLICK = 0.62, POUR = 5.4, SNORE = 4.4, CARVE = 1.15, TOSS = 4.6, FLUTTER = 1.3, DEAL = 1.7, PAGE_TURN = 7.5, FLAP = 6.5, GRIND = 1.2, STEP = 0.6, HOP = 0.62
export const whisking = t => 1 - between(loop(t, 6.2), 4.7, 6.1, 0.3) // stops now and then to look at it
export const sipping = t => between(loop(t, LADLE), 1.2, 3.3, 0.55) // the ladle is at his mouth
export const eating = t => between(loop(t, SLURP), 1.1, 2.9, 0.4) // the noodles are on their way up
export const pouring = t => between(loop(t, POUR), 0.7, 4.3, 0.5)
export const tossing = t => beat(loop(t, TOSS), 0.9, 0.7)
export const blowing = t => between(t, 1.5, 3, 0.25)
export const dealing = t => { const k = loop(t, DEAL); return smooth(k / 0.45) * smooth((1.25 - k) / 0.45) }
export const turning = t => beat(loop(t, PAGE_TURN), PAGE_TURN - 1, 0.9)
export const growling = t => between(t, 0.5, 3.6, 0.4)
export const grinding = t => between(loop(t, 9), 0.2, 7, 0.5) // then she stops to look at it
export const TOWER = { set: 3.6, lean: 6.3, fall: 7.2 } // the last piece goes on, it starts to lean, and down it comes

// the harbour and the lake
export const SIGNAL = 1.5, CLAW = 0.45, SQUEEZE = 2 * PI / 3.4, FLIP = 0.9
// the farm and the mill
export const RUB = 2 * PI / 5, CHOIR = 2 * PI / 3.4, SIFT = 2 * PI / 11
export const rubbing = t => 1 - between(loop(t, 7), 4.9, 6.8) // then he tries the edge
export const singing = t => 1 - between(loop(t, 6), 4.2, 5.8, 0.3) // then they take a bow
export const sifting = t => loop(t, 6) < 4.5
// the bee farm and the general store
export const BEAD = 1 / 2.6, SWAY = PI / 2.4
export const counting = t => 1 - between(loop(t, 6), 4.3, 5.8, 0.35) // then he looks up, sure of it
const waving = t => between(loop(t, 6), 1, 4, 0.3), greeting = t => between(loop(t, 5), 0.6, 3.4, 0.35) // the crab, the lobster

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
  bitter: [['sip', 0.95, 1.2, 7], ['shiver', 2, 2.3, 7]],
  sneeze: [['sniff', 0.5, 0.8], ['choo', 2.15, 2.4]],
  crown: [['rustle', 0.7, 1, 4.5]],
  whistle: [['reed', 0.5, 0.8, 6]],
  yawn: [['yawn', 0.55, 0.85]],
  mask: [['rawr', 1.75, 2, 6]],
  tower: [['clack', TOWER.set, TOWER.set + 0.2], ['clatter', TOWER.fall, TOWER.fall + 0.2]],
  friend: [['nibble', 0.6, 0.9, 5]],
  flask: [['pour', 1, 1.3, 9], ['sip', 4.9, 5.2, 9]],
  gull: [['mew', 0.3, 0.6, 14], ['click', 2.4, 2.6, 7]],
  boot: [['splash', 0.35, 0.6], ['drip', 1.6, 1.9, 4]],
  bigfish: [['slap', 2.75, 2.85, 5], ['slap', 3.15, 3.25, 5], ['slap', 3.5, 3.6, 5]],
  dry: [['creak', 0.8, 1.1, 7]],
  cat: [['meow', 0.4, 0.7, 12], ['purr', 3.4, 3.7, 6]],
  flags: [['flap', 0.05, 0.25, SIGNAL * 2]],
  chart: [['rustle', 0.3, 0.6, 8], ['page', 5.2, 5.5, 8]],
  tangle: [['creak', 0.9, 1.1, 1.9]],
  bottle: [['drip', 0.9, 1.2], ['cork', 3.5, 3.7], ['page', 4.2, 4.5]],
  boat: [['shh', 0.5, 0.8, 2 * PI / 1.6]],
  pail: [['splash', 1.45, 1.7], ['drip', 2.4, 2.7]],
  pirate: [['swish', 1, 1.2, 6], ['swish', 1.8, 2, 6]],
  hooked: [['twang', 0.1, 0.4]],
  flies: [['click', 0.5, 0.7, 8], ['tap', 5.6, 5.8, 8]],
  dragonfly: [['whirr', 0.2, 0.5, 8], ['whirr', 6.1, 6.4, 8]],
  nod: [['snore', 0.9, 1.2, 3.1]],
  flute: [['flute', 0.6, 0.9, 6.4]],
  onigiri: [['munch', 1.7, 1.9, SLURP]],
  frog: [['croak', 0.8, 1, 4]],
  crow: [['wing', 0.9, 1.1], ['wing', 1.5, 1.7], ['caw', 3.4, 3.6, 6]],
  sing: [['song', 0.05, 0.25, 4]],
  weave: [['rustle', 0.9, 1.1, 4]],
  weed: [['rustle', 0.2, 0.4], ['rustle', 1.4, 1.6], ['pop', 2.4, 2.6]],
  ducklings: [['peep', 0.4, 0.6, 2.2]],
  cradle: [['string', 0.4, 0.6, 3.5]],
  hat: [['rustle', 0.9, 1.1, 5]],
  loaf: [['crackle', 0.3, 0.5, SLURP * 4], ['crunch', 1.55, 1.75, SLURP]],
  cloud: [['poof', 1.08, 1.3], ['choo', 2.35, 2.55]],
  strong: [['huff', 0.3, 0.5, 6], ['creak', 2, 2.2, 6]],
  // Suzu listens to the turning mill. Its axle owns the sound even during this pose.
  kite: [['flap', 0.3, 0.5, 2.6]],
  dizzy: [['swish', 0.2, 0.4], ['swish', 1, 1.2], ['swish', 1.8, 2]],
  ghost: [['boo', 1.2, 1.4, 5]],
  smoker: [['bellows', 0.5, 0.75, 5], ['bellows', 1.7, 1.95, 5]],
  honeydrop: [['honey', 1.1, 1.4, 7]],
  nosebee: [['buzz', 0.05, 0.35], ['buzz', 5.6, 5.9]], // in between it sits, and it is very quiet
  beeheart: [['hive', 0.3, 0.6, 2.5]],
  finds: [['rattle', 0.2, 0.45, 6]],
  beesuit: [['bzz', 0.4, 0.7, 4], ['flutter', 2, 2.3, 4]],
  sweets: [['glass', 2, 2.2, 7], ['crunch', 4, 4.2, 7]],
  spintop: [['spin', 0.1, 0.4, 1.85]],
}
// pose: [voice, first second, last second, every]
const voiced = {
  tray: ['hello', 2.2, 2.7], burnt: ['surprise', 0.6, 1.1], taste: ['happy', 3.4, 3.9], bowls: ['laugh', 0.7, 1.2], bear: ['laugh', 4.6, 5.1],
  fan: ['laugh', 0.8, 1.3], bouquet: ['happy', 0.4, 0.9], sock: ['curious', 0.9, 1.4], squint: ['curious', 0.9, 1.4], magnify: ['curious', 1.6, 2.1], chase: ['surprise', 0.4, 0.9],
  sneeze: ['laugh', 4, 4.5], jig: ['laugh', 1.2, 1.7], crown: ['happy', 6.4, 6.9], twirl: ['laugh', 4.6, 5.1], tower: ['surprise', 7.4, 7.9], friend: ['happy', 1.8, 2.3],
  gull: ['happy', 3.4, 3.9], boot: ['surprise', 2.2, 2.7], bigfish: ['laugh', 0.8, 1.3], hawk: ['hello', 0.6, 1.1, 10], octopus: ['surprise', 0.6, 1.1], cat: ['happy', 1.6, 2.1],
  tangle: ['curious', 2.4, 2.9], bottle: ['curious', 1, 1.5], crab: ['happy', 1.4, 1.9], pail: ['laugh', 3.6, 4.1], pirate: ['laugh', 3.4, 3.9], hooked: ['laugh', 4.7, 5.2],
  whopper: ['happy', 0.7, 1.2, 14], slippery: ['surprise', 0.3, 0.8], lobster: ['laugh', 1, 1.5], nod: ['surprise', 9.4, 9.9],
  onigiri: ['happy', 3.2, 3.7, SLURP * 3], frog: ['curious', 5.2, 5.7], crow: ['surprise', 2.2, 2.7], weed: ['surprise', 2.6, 3.1], ducklings: ['happy', 1.6, 2.1], snail: ['curious', 1, 1.5, 11], cradle: ['happy', 5, 5.5], hat: ['laugh', 1.8, 2.3],
  choir: ['laugh', 4.4, 4.9], loaf: ['happy', 3.2, 3.7, SLURP * 3], sieve: ['happy', 4.6, 5.1, 12], cloud: ['laugh', 4.3, 4.8], strong: ['laugh', 3.8, 4.3], listen: ['curious', 4.9, 5.4], kite: ['laugh', 2, 2.5, 13], dizzy: ['laugh', 6.7, 7.2], ghost: ['laugh', 3.6, 4.1],
  honeydrop: ['happy', 4.7, 5.2, 14], nosebee: ['laugh', 6.3, 6.8], beeheart: ['happy', 3.2, 3.7], beedance: ['laugh', 1.2, 1.7], finds: ['happy', 3.9, 4.4, 12], sticky: ['surprise', 0.6, 1.1], beesuit: ['laugh', 3, 3.5],
  soroban: ['happy', 4.7, 5.2, 18], sweets: ['happy', 5.2, 5.7, 14], tins: ['surprise', 0.5, 1], spintop: ['laugh', 3.8, 4.3],
}
export const momentSounds = [...new Set([...Object.values(windows).flat().map(w => w[0]), 'whisk', 'click', 'carve', 'huff', 'grind', 'patter', 'drip', 'snip', 'pop', 'slap', 'whet', 'croak', 'sift', 'bzz', 'sticky', 'bead', 'tins'])]

/** The sound a moment makes now: [name, which one], or undefined. */
export function heard({ pose, t, talking, wet, tune }) {
  if (talking || tune) return // (a whole tune is played by the story it is from: stories/things/coastwork.js)
  if (pose === 'whisk') return whisking(t) > 0.8 ? ['whisk', turn(t, WHISK)] : undefined
  if (pose === 'knit') return loop(t, CLICK) < 0.2 ? ['click', turn(t, CLICK)] : undefined
  if (pose === 'whittle') { const k = loop(t, CARVE); return k > 0.3 && k < 0.6 ? ['carve', turn(t, CARVE)] : undefined }
  if (pose === 'water') return pouring(t) > 0.6 ? ['pour', turn(t, POUR)] : undefined
  if (pose === 'grind') return grinding(t) > 0.7 ? ['grind', turn(t, GRIND)] : undefined
  if (pose === 'jig') return ['patter', turn(t, STEP)]
  if (pose === 'twirl') return t > 0.4 && t < 4 ? ['patter', turn(t, HOP)] : undefined
  if (pose === 'umbrella') return wet ? ['drip', turn(t, 1.7)] : loop(t, 6) > 0.5 && loop(t, 6) < 0.8 ? ['rustle', turn(t, 6)] : undefined
  if (pose === 'crab' || pose === 'lobster') return (pose === 'crab' ? waving : greeting)(t) > 0.6 ? ['snip', turn(t, CLAW * 2)] : undefined
  if (pose === 'octopus') return t > 1.6 && t < 6 && loop(t, SQUEEZE) > 0.5 && loop(t, SQUEEZE) < 0.8 ? ['pop', turn(t, SQUEEZE)] : undefined
  if (pose === 'slippery') return t < 5.4 && loop(t, FLIP) < 0.2 ? ['slap', turn(t, FLIP)] : undefined
  if (pose === 'nod' && t > 9) return
  if (pose === 'sharpen') return rubbing(t) > 0.8 && loop(t, RUB) < 0.2 ? ['whet', turn(t, RUB)] : undefined
  if (pose === 'choir') return singing(t) > 0.7 && loop(t - 0.36, CHOIR / 3) < 0.2 ? ['croak', turn(t - 0.36, CHOIR / 3)] : undefined // one frog after another
  if (pose === 'sieve') return sifting(t) && loop(t, SIFT) < 0.2 ? ['sift', turn(t, SIFT)] : undefined
  if (pose === 'beedance') { const k = loop(t, 6); return k > 4 && k < 4.3 ? ['bzz', turn(t, 6)] : ['patter', turn(t, STEP) + 0.5] }
  if (pose === 'sticky') { const k = loop(t, 5); return k > 0.9 && k < 2.6 ? ['sticky', turn(t, 0.55)] : undefined }
  if (pose === 'soroban') return counting(t) > 0.8 && loop(t, BEAD) < 0.2 ? ['bead', turn(t, BEAD)] : undefined
  if (pose === 'tins') return loop(t, SWAY) < 0.3 ? ['tins', turn(t, SWAY)] : undefined
  if (pose === 'parcel') return ['huff', turn(t + 4, 5)]
  for (const [name, a, b, every = 1e9] of windows[pose] || []) { const k = loop(t, every); if (k >= a && k < b) return [name, turn(t, every)] }
}
/** The voice that goes with it. villageLife.js still decides whether it is this villager's turn. */
export function felt({ pose, t, talking }) {
  const w = !talking && voiced[pose]
  return w && loop(t, w[3] ?? 1e9) >= w[1] && loop(t, w[3] ?? 1e9) < w[2] ? w[0] : undefined
}
