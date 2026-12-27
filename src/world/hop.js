// Hopping up onto something low and round, and bouncing on it: pure timing and shape. hopSeat.js moves her; the hay bales (OrchardPlay.jsx),
// the mossy logs and the big toadstools (GladePlay.jsx) and the tall stone stacks (HeatherPlay.jsx) use it.
export const HOP = { up: .62, down: .5, arc: .1, stone: .46, rest: .15 } // seconds, seconds, world units over the straight line; from stone to stone: seconds in the air, on each
const ease = (k) => k * k * (3 - 2 * k), unit = (k) => Math.min(1, Math.max(0, k))
/** k 0..1 of the way from the ground to a seat `top` high: { along: 0..1 over the ground, high: world units, bend: 0..1 knees drawn up } */
export function hopAt(k, top, out = {}) {
  k = unit(k)
  out.along = ease(k); out.high = top * Math.sin(Math.min(1, k * 1.25) * Math.PI / 2) + HOP.arc * Math.sin(Math.PI * k); out.bend = Math.sin(Math.PI * k)
  return out
}
// One bounce: she sinks in, then flies up and comes down again. `lifts` is how high each one goes, world units.
export const BOUNCE = { dur: .74, sink: .3, lifts: [.16, .27, .36], squash: .34 } // seconds, the part of it spent on the cap, the cap's height lost when pressed
/** k 0..1 of bounce number i: { press: 0..1 how far the cap is pushed down, lift: world units above the resting seat, bend } */
export function bounceAt(k, i, out = {}) {
  k = unit(k); const f = unit((k - BOUNCE.sink) / (1 - BOUNCE.sink)), lift = BOUNCE.lifts[Math.min(i, BOUNCE.lifts.length - 1)]
  out.press = k < BOUNCE.sink ? Math.sin(Math.PI * k / BOUNCE.sink) * (.55 + .15 * Math.min(i, 3)) : 0
  out.lift = lift * 4 * f * (1 - f); out.bend = Math.sin(Math.PI * f)
  return out
}
