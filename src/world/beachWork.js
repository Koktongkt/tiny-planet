// The dune beaches' daily picking and the sandcastle: which clumps are still there, where the day's sand dollar washed up, and which castles
// she has built since the last tide. Pure rules over the save's `taken` record (key -> day), so there are no new save fields.
// Guide: docs/sandy-coast.md.
const KEY = { sea_holly: (i) => `coast-holly-${i}`, beach_grass: (i) => `coast-grass-${i}`, sand_dollar: () => 'coast-dollar' }
/** the spot the sand dollar lies on today, 0 to count - 1; never the same one two days running */
export const dollarSpot = (day, count) => (day * 4 + Math.floor(day / count)) % count
/** is this one still there today? (sand dollar: is it at spot i, of `count`?) */
export const ready = (taken, item, i, day, count) => taken[KEY[item](i)] !== day && (item !== 'sand_dollar' || dollarSpot(day, count) === i)
export function pick(taken, item, i, day, count) { if (!ready(taken, item, i, day, count)) return false; taken[KEY[item](i)] = day; return true }

/** does the castle she built today still stand? The night's tide takes it, so every morning there is only a heap of sand again */
export const castleStands = (taken, i, day) => taken[`coast-castle-${i}`] === day
export function buildCastle(taken, i, day) { if (castleStands(taken, i, day)) return false; taken[`coast-castle-${i}`] = day; return true }

// ---------- building it ----------
/** seconds: three pats on the sand, then the flag goes in and she sits back to look */
export const CASTLE = { pats: [.75, 1.4, 2.05], flag: 2.85, dur: 3.9 }
const ease = (a, b, t) => { const k = Math.min(1, Math.max(0, (t - a) / (b - a))); return k * k * (3 - 2 * k) }
/** t seconds in: { lift: 0 hands on the sand .. 1 held up, flag: 0..1 she reaches up with the flag, done: 0..1 she looks at it } */
export function castlePose(t, out = {}) {
  const { pats, flag } = CASTLE, last = pats[pats.length - 1]
  out.lift = t < pats[0] - .12 ? ease(0, .5, t) : 0
  pats.forEach((p, i) => { if (t >= p - .12 && t < (pats[i + 1] ?? p + .5) - .12) out.lift = t < p ? 1 - ((t - p + .12) / .12) ** 2 : i < pats.length - 1 ? ease(p + .1, p + .4, t) : 0 })
  out.flag = ease(last + .2, flag - .2, t) * (1 - ease(flag + .05, flag + .4, t)); out.done = ease(flag + .1, flag + .5, t)
  return out
}
/** how much of the castle stands t seconds in, 0..1: a third with each pat, with a small bounce as the sand settles */
export function castleGrown(t) {
  let h = 0
  for (const p of CASTLE.pats) if (t > p) { const u = t - p; h += (1 - Math.exp(-u * 16) * Math.cos(u * 22)) / 3 }
  return h
}
