// Her gait from how fast she actually moves (pure; shared by the outdoor and indoor controllers, unit-tested).
// The step cycle used to follow distance outdoors (fine at full speed, but a light stick push gave tiny slow-motion steps)
// and time indoors (her feet slid, and kept stepping against furniture). Now both measure her real ground speed v
// (planet units/s, after collisions) and pick a cadence and a stride for it, the way people walk: slower means shorter
// AND fewer steps (cadence ~ v^0.555, stride ~ v^0.445, so cadence x stride stays equal to v and the feet stay planted).
// At her normal walk (0.88/s) this is exactly the approved walk: 7.4 phase rad/s at full stride; at a run (1.51/s) 10/s.
export const WALK_V = 0.88, RUN_V = 1.51, WALK_RATE = 7.4, RUN_RATE = 10
const CAD = 0.555
/** phase rate (rad/s) for ground speed v */
export function stepRate(v) {
  if (!(v > 0)) return 0
  if (v <= WALK_V) return WALK_RATE * Math.pow(v / WALK_V, CAD)
  return Math.min(12, WALK_RATE + (v - WALK_V) * (RUN_RATE - WALK_RATE) / (RUN_V - WALK_V)) // walk -> run, as before
}
/** stride scale 0..1 for ground speed v (1 at her walk and above: the run keeps its approved stride) */
export const strideK = (v) => !(v > 0) ? 0 : Math.min(1, Math.pow(v / WALK_V, 1 - CAD))
/** how much of a run it is (0..1), from speed: the indoor brisk walk (~0.93/s) stays a walk */
export const runK = (v) => Math.min(1, Math.max(0, (v - 1.0) / 0.4))
/** ease the travel speed toward `want`: she sets off a little slower than she stops, so the first step has weight and
 *  the stop settles (UP / DOWN per second; a reversal counts as a stop first) */
export const EASE_UP = 6, EASE_DOWN = 10
export function speedEase(cur, want, dt) {
  const up = Math.abs(want) > Math.abs(cur) && cur * want >= 0
  return cur + (want - cur) * Math.min(1, dt * (up ? EASE_UP : EASE_DOWN))
}
