// Mochi's floor navigation (pure: the room's collision comes in as `free` / `clear`, so tests can use any room).
// The old steering tried a fixed fan of directions every frame and took the first free one; wedged against a pouf or
// in a corner the pick flipped left/right frame to frame while the collision push shoved him back, so he shook in
// place until the activity timed out. Now he:
//   - walks straight when the line is clear, else follows a grid path and keeps it until the goal really moves
//   - turns toward his heading before he walks (a slow creep while turning so his legs keep stepping round)
//   - aims for the nearest free spot when the goal itself is inside furniture
//   - notices when he has not got anywhere for a second, re-plans, and after a few tries gives up (the brain then
//     picks something else to do) instead of trembling against the furniture
import { findCatPath } from './catPath.js'

export const NAV = { body: 0.04, lineR: 0.036, turnRate: 6, walkTurn: 0.6, creep: 0.18, checkEvery: 0.9, minProgress: 0.03, maxFails: 3 }
const ang = (a) => Math.atan2(Math.sin(a), Math.cos(a))

export const newNav = () => ({ tx: NaN, tz: NaN, gx: 0, gz: 0, path: null, t: 0, chkT: 0, chkX: 0, chkZ: 0, fails: 0, done: false })

/** the nearest point to (x, z) a body of radius r can stand on (rings out to ~0.4); the point itself when it is free */
export function snapFree(x, z, free, r = NAV.body + 0.008) {
  if (free(x, z, r)) return { x, z }
  for (let k = 1; k <= 16; k++) { const d = k * 0.025, n = 8 + k * 2
    let best = null, bd = Infinity
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, px = x + Math.sin(a) * d, pz = z + Math.cos(a) * d
      if (free(px, pz, r)) { const e = Math.abs(i / n - 0.5); if (!best || e < bd) { best = { x: px, z: pz }; bd = e } } }
    if (best) return best }
  return { x, z }
}

/**
 * One frame of walking toward (tx, tz). c: { x, z, yaw } (the yaw is turned here; the caller moves him by the result).
 * o: { dt, pace, r (arrival radius), free(x, z, r), clear(x, z, tx, tz, r), loose (up on furniture: no floor checks) }.
 * Returns { arrived } | { giveUp } | { move (0..1 of pace), speed, yaw turned }.
 */
export function navStep(n, c, tx, tz, o) {
  const { dt, pace = 0.2, r = 0.06, free, clear } = o
  n.t += dt
  // a new goal (or one that moved a lot): fresh plan. Small moves (a rolling ball) just re-aim.
  const moved = Math.hypot(tx - n.tx, tz - n.tz)
  if (!(moved < 0.12)) { Object.assign(n, { tx, tz, path: null, t: 0, chkT: 0, chkX: c.x, chkZ: c.z, fails: 0, done: false, limit: 4 + Math.hypot(tx - c.x, tz - c.z) / Math.max(0.1, pace) * 2.5 }); const g = o.loose ? { x: tx, z: tz } : snapFree(tx, tz, free); n.gx = g.x; n.gz = g.z }
  else if (moved > 0.02) { n.tx = tx; n.tz = tz; const g = o.loose ? { x: tx, z: tz } : snapFree(tx, tz, free); n.gx = g.x; n.gz = g.z }
  if (n.done || n.t > n.limit) { n.done = true; return { giveUp: true } }
  const gx = n.gx, gz = n.gz, d = Math.hypot(gx - c.x, gz - c.z)
  if (d < r) { n.chkT = n.t; n.chkX = c.x; n.chkZ = c.z; return { arrived: true } }
  // where to head: straight at the goal when the way is clear, else the next corner of the path
  let wx = gx, wz = gz
  if (!o.loose && !clear(c.x, c.z, gx, gz, NAV.lineR)) {
    if (!n.path) n.path = findCatPath(c.x, c.z, gx, gz, clear)
    const P = n.path
    // drop corners he has reached, and any he can already cut past
    while (P.length && Math.hypot(P.at(-1).x - c.x, P.at(-1).z - c.z) < 0.035) P.pop()
    while (P.length > 1 && clear(c.x, c.z, P.at(-2).x, P.at(-2).z, NAV.lineR)) P.pop()
    if (P.length) { wx = P.at(-1).x; wz = P.at(-1).z }
  } else n.path = null
  // stuck check: no real progress for a while -> re-plan from here; a few failures -> give up
  if (n.t - n.chkT > NAV.checkEvery) {
    if (Math.hypot(c.x - n.chkX, c.z - n.chkZ) < NAV.minProgress) { n.fails++; n.path = null; if (n.fails >= NAV.maxFails) { n.done = true; return { giveUp: true } } }
    else n.fails = Math.max(0, n.fails - 1)
    n.chkT = n.t; n.chkX = c.x; n.chkZ = c.z
  }
  // turn (rate-limited), then walk on when facing roughly the right way; a slow creep while turning hard
  const turn = ang(Math.atan2(wx - c.x, wz - c.z) - c.yaw), lim = NAV.turnRate * dt
  c.yaw += Math.max(-lim, Math.min(lim, turn * Math.min(1, dt * 9)))
  const a = Math.abs(turn), fwd = a < NAV.walkTurn ? 1 : a < 1.4 ? Math.max(NAV.creep, Math.cos(a) * 1.2) : NAV.creep
  // slow into the goal so he never overshoots and turns back
  const brake = Math.min(1, (d - r * 0.5) / 0.12 + 0.35)
  return { move: Math.max(0, Math.min(1, fwd * brake)), speed: pace }
}
