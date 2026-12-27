// The apple orchard's daily work: how often a tree can be shaken, what drops, and which bales still have loose hay. Pure rules over the
// save's `taken` record (key -> day), so there are no new save fields. A result is fixed for its day, tree and try: leaving and coming
// back never rerolls it. Guide: docs/orchard.md.
export const TRIES = 2, APPLE_CHANCE = .5, GOLD_CHANCE = .02 // seven big trees: about seven apples a day, a golden one every third or fourth day

const hash = (x) => { x = Math.imul(x ^ 0x9e3779b9, 0x85ebca6b); x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); return (x ^ (x >>> 16)) >>> 0 }
const treeKey = (i, k) => `apple-tree-${i}-${k}`, hayKey = (i) => `hay-${i}`

/** what try k (0..TRIES-1) at tree i drops on this day: 'gold_apple', 'apple' or null */
export function drops(i, k, day) { const u = hash(hash(day * 89 + i * 17 + 11) + k * 7919) / 4294967296; return u < GOLD_CHANCE ? 'gold_apple' : u < GOLD_CHANCE + APPLE_CHANCE ? 'apple' : null }
export function triesLeft(taken, i, day) { let n = 0; for (let k = 0; k < TRIES; k++) if (taken[treeKey(i, k)] !== day) n++; return n }
/** use up one try: { item, left }, or null when the tree rests until tomorrow */
export function shakeApple(taken, i, day) {
  for (let k = 0; k < TRIES; k++) if (taken[treeKey(i, k)] !== day) { taken[treeKey(i, k)] = day; return { item: drops(i, k, day), left: triesLeft(taken, i, day) } }
  return null
}
/** each bale gives one bundle a day */
export const hasHay = (taken, i, day) => taken[hayKey(i)] !== day
export function pullHay(taken, i, day) { if (!hasHay(taken, i, day)) return false; taken[hayKey(i)] = day; return true }

// ---------- hopping up onto a bale and down again ----------
export const HOP = { up: .62, down: .5, arc: .1 } // seconds, seconds, world units over the straight line
const ease = (k) => k * k * (3 - 2 * k)
/** k 0..1 of the way from the ground to a seat `top` high: { along: 0..1 over the ground, high: world units, bend: 0..1 knees drawn up } */
export function hopAt(k, top, out = {}) {
  k = Math.min(1, Math.max(0, k))
  out.along = ease(k); out.high = top * Math.sin(Math.min(1, k * 1.25) * Math.PI / 2) + HOP.arc * Math.sin(Math.PI * k); out.bend = Math.sin(Math.PI * k)
  return out
}
