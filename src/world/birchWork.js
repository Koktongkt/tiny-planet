// Chopping the birches: when a tree is ready, what it gives, and the timing its picture, sound and her pose share. Pure rules over the
// save's `taken` record (key -> day), so there are no new save fields. KT, 26 December 2026: bark, logs and sap come only from
// chopping; the tree stays standing with a small notch and rests two days. Guide: docs/birch-grove.md.
export const REST = 2 // days
export const GIFTS = [['birch_log', 1], ['birch_bark', 2], ['birch_sap', 1]]
const key = (i) => `birch-${i}`

/** 0 when tree i can be chopped, otherwise the days it still rests */
export function resting(taken, i, day) { const t = taken[key(i)]; return t === undefined || t > day ? 0 : Math.max(0, t + REST - day) }
/** chop tree i: what falls, or null while it rests */
export function chopBirch(taken, i, day) { if (resting(taken, i, day)) return null; taken[key(i)] = day; return GIFTS }

// ---------- the swing ----------
/** seconds: three hits, then she lowers the hatchet and looks up */
export const CHOP = { hits: [.72, 1.32, 1.92], dur: 3 }
const STUCK = .1, STRIKE = .12, WIND = .16 // the blade stays in the wood, the stroke itself, and how long she holds it back
const ease = (a, b, t) => { const k = Math.min(1, Math.max(0, (t - a) / (b - a))); return k * k * (3 - 2 * k) }
/** t seconds in: { swing: 0 drawn back .. 1 in the wood, back / cut: which stroke's drawn-back and cutting pose it moves between, raise: 0..1 she takes her stance, rest: 0..1 the hatchet is lowered } */
export function swingAt(t, out = {}) {
  const { hits } = CHOP, last = hits[hits.length - 1]
  out.raise = ease(.05, .5, t); out.rest = ease(last + .3, last + .7, t); out.swing = out.back = out.cut = 0
  for (let i = 0; i < hits.length; i++) {
    const hit = hits[i], from = hit - STRIKE
    out.back = i; out.cut = t < from ? Math.max(0, i - 1) : i
    if (t < from) { out.swing = i ? 1 - ease(hits[i - 1] + STUCK, from - WIND, t) : 0; return out }
    if (t < hit) { out.swing = ((t - from) / STRIKE) ** 2; return out }
  }
  out.swing = 1
  return out
}
/** the tree's shiver in radians, t seconds in: a small knock away from her at each hit, soon still */
export function birchLean(t) {
  let lean = 0
  CHOP.hits.forEach((hit, i) => { const u = t - hit; if (u > 0 && u < 1.6) lean += (.011 + .004 * i) * Math.exp(-u * 3.6) * Math.sin(u * 24) * Math.min(1, u * 30) * (1 - ease(1.2, 1.6, u)) })
  return lean
}
