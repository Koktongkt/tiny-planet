// The paddy year, squeezed into a 4-day round so the whole of it can be seen in one visit. Each terrace is one day
// apart, so on any day one paddy is being puddled and planted, one is growing, one is ripening and one is cut:
//
//   plant    morning: Tetsuo turns the old stubble under and floods the bed; Sachi pulls seedlings in the nursery
//            day:     Sachi transplants them, row by row (taue)
//   grow     the seedlings tiller and grow tall; weeding, water and bund checks
//   ripe     the ears come out, then bow and turn gold; the bed is drained at the spill gate
//   harvest  morning: both cut it with the kama and hang the sheaves on the drying rack (hazakake)
//            day:     Tetsuo threshes them (senba-koki) and packs the grain into straw bales (tawara)
//            evening: Sachi loads the bales on the handcart and pushes them to the village square
//
// Pure (no three.js): everything is a function of the clock phase, plus the farmers' own progress (LIVE), which only
// ever runs ahead of the clock's schedule (so the crop still moves on while they are out of sight and their steps sleep).
export const STAGES = ['plant', 'grow', 'ripe', 'harvest']
export const CYCLE_DAYS = STAGES.length
// paddy k's stage on farm day d is STAGES[(d + OFFSET[k]) % 4]; the four offsets differ, so every stage is out each day
export const OFFSET = [3, 1, 0, 2]
export const SEGMENTS = 10 // each paddy is worked in 10 pieces: 5 rows x 2 halves (row r, half h -> 2r + h)
export const BALES = 4 // tawara from one paddy (and the cart's load)
const TAU = Math.PI * 2

// The farm's day starts at 04:00, before the farmers get up (the game's own day index turns over at 06:00, in the
// middle of their morning). -> { day, u }, u = fraction of the day since 04:00.
export function farmClock(a) {
  const x = (a + Math.PI / 2) / TAU + 2 / 24, day = Math.floor(x)
  return { day, u: x - day }
}
// Period boundaries (talk/state.js periodAt) in farm-day u: morning 04:26, day 09:24, evening 16:46, night 19:27.
export const PERIOD_U = { morning: .018, day: .225, evening: .532, night: .644 }
// When each job is done by, if no farmer is seen doing it.
export const SCHEDULE = { hoe: [.03, .215], plant: [.25, .52], cut: [.03, .215], thresh: [.26, .52], load: [.56, .60] }

export const stageIndex = (k, day) => ((day + OFFSET[k]) % CYCLE_DAYS + CYCLE_DAYS) % CYCLE_DAYS
export const stageOf = (k, day) => STAGES[stageIndex(k, day)]
/** which paddy is at each stage on this day: { plant, grow, ripe, harvest } -> paddy index */
export function paddiesByStage(day) {
  const out = {}
  for (let k = 0; k < OFFSET.length; k++) out[stageOf(k, day)] = k
  return out
}

const clamp = x => Math.min(1, Math.max(0, x))
const smooth = (x, a, b) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }
export const ramp = (u, [a, b]) => clamp((u - a) / (b - a))

// The farmers' own progress today (App.jsx writes it as they work). Reset when the farm day turns over.
// picked: bales taken off the stack; loaded: put on the cart; sold: taken off the cart again (at the square).
export const LIVE = { day: -1, seg: {}, thresh: 0, picked: 0, loaded: 0, sold: 0 }
export function liveFor(day) {
  if (LIVE.day !== day) {
    LIVE.day = day; LIVE.thresh = 0; LIVE.picked = 0; LIVE.loaded = 0; LIVE.sold = 0
    LIVE.seg = {}
  }
  return LIVE
}
const segs = (live, kind, k) => live.seg[kind + k] || (live.seg[kind + k] = new Float32Array(SEGMENTS))
/** a farmer has worked segment s of paddy k this far (0..1) at job kind (hoe | plant | cut) */
export function noteWork(day, kind, k, s, f) {
  const a = segs(liveFor(day), kind, k)
  if (s >= 0 && s < SEGMENTS) a[s] = Math.max(a[s], clamp(f))
}
export function noteThresh(day, f) { const l = liveFor(day); l.thresh = Math.max(l.thresh, clamp(f)) }
/** how far segment s of paddy k is done (0..1): the farmer's own progress or the clock's schedule, whichever is ahead */
export function segDone(kind, k, s, day, u, live = LIVE) {
  const own = live.day === day && live.seg[kind + k] ? live.seg[kind + k][s] : 0
  return Math.max(own, clamp(ramp(u, SCHEDULE[kind]) * SEGMENTS - s))
}
export function doneTotal(kind, k, day, u, live = LIVE) {
  let sum = 0
  for (let s = 0; s < SEGMENTS; s++) sum += segDone(kind, k, s, day, u, live)
  return sum / SEGMENTS
}

/**
 * One planted spot of paddy k (segment s, and f = 0..1 its place in that segment's planting order) at farm time
 * (day, u): { show, stubble, h (0..1 of full height), gold (0..1), ear (ears out 0..1), bow (0..1) }.
 */
export function plantState(k, s, f, day, u, live = LIVE, out = {}) {
  const i = stageIndex(k, day), c = i + u
  out.show = true; out.stubble = false; out.h = .30 + .70 * smooth(c, .5, 2.3)
  out.gold = smooth(c, 1.9, 2.55); out.ear = smooth(c, 1.45, 2.1); out.bow = smooth(c, 2.0, 2.6)
  if (i === 0) { // plant day: last cycle's stubble until it is hoed under, then bare mud until the seedlings go in
    const planted = segDone('plant', k, s, day, u, live) > f
    if (!planted) { out.show = segDone('hoe', k, s, day, u, live) <= f; out.stubble = out.show }
    out.h = .30; out.gold = 0; out.ear = 0; out.bow = 0
  } else if (i === 3 && segDone('cut', k, s, day, u, live) > f) out.stubble = true
  if (out.stubble) { out.h = .22; out.gold = 1; out.ear = 0; out.bow = 0 }
  return out
}

/** what the yard by the hut holds: sheaves on the drying rack (0..1 of it), bales stacked, seedlings left in the nursery */
export function yardState(day, u, live = LIVE) {
  const k = paddiesByStage(day).harvest, p = paddiesByStage(day).plant
  const cut = doneTotal('cut', k, day, u, live)
  const thresh = Math.max(live.day === day ? live.thresh : 0, ramp(u, SCHEDULE.thresh))
  const made = Math.floor(thresh * BALES + 1e-6)
  const picked = u >= SCHEDULE.load[1] ? made : Math.min(made, live.day === day ? live.picked : 0)
  return {
    rack: clamp(cut - thresh), bales: made - picked,
    nursery: 1 - .8 * doneTotal('plant', p, day, u, live), // the seedling bed thins out as they are planted
  }
}
/** bales on Sachi's cart now */
export const cartBales = (day, live = LIVE) => live.day === day ? Math.max(0, Math.min(BALES, live.loaded - live.sold)) : 0
/** a bale moved: 'pick' (stack -> arms), 'load' (arms -> cart), 'unload' (cart -> arms) */
export function noteBale(day, op) {
  const l = liveFor(day)
  if (op === 'pick') l.picked++
  else if (op === 'load') l.loaded++
  else if (op === 'unload') l.sold++
}
