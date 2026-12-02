// Camera-relative movement + camera input (pure, no three.js; shared by the outdoor and indoor controllers).
// Screen directions: x right, y up (away from the camera). Yaw 0 faces +z, as everywhere in the game.
export const ZMIN = 0.55, ZMAX = 3.0, ZOOM0 = 1.96 // zoom scale: the default starts 35% wider than the previous 1.45 (and the old 1.0 before that); ZMAX leaves wheel / pinch headroom beyond it
export const ZOOM_REF = 1.45 // the start the indoor room, the planet view and the photo camera were tuned for; they read the zoom through zoomRef so only the walking views got wider
export const zoomRef = (z) => z * ZOOM_REF / ZOOM0
export const IN_YAW = 0.7 // indoor orbit limit (rad) round the front of the cut-away room
const DEAD = 0.12
const WALK_FULL = 0.9 // stick deflection at which walk speed is full (run still uses PAD.run)
// Run is analog, driven by the stick alone: at the rim (>= RUN_ON) held RUN_HOLD_MS turns it on; it stays on until the stick drops below RUN_OFF.
export const RUN_ON = 0.95, RUN_OFF = 0.8, RUN_HOLD_MS = 300
/** run state after one stick sample: `run` was on, `mag` the smoothed deflection 0..1, `heldMs` how long it has been >= RUN_ON */
export const runNext = (run, mag, heldMs) => run ? mag >= RUN_OFF : mag >= RUN_ON && heldMs >= RUN_HOLD_MS
// The floating stick may only START in the lower-left quadrant (left half AND lower half), clear of the safe areas and the HUD band
// at the top. Everything else (top-left, the whole right side) is camera drag. `safe` = { t, r, b, l } insets in px.
export const STICK_TOP_BAND = 80 // px below the top safe area that never starts a stick (clock, minimap, menu row)
export function stickMayStart(x, y, w, h, safe = { t: 0, r: 0, b: 0, l: 0 }) {
  return x <= w * 0.5 && x >= safe.l + 4 && y >= h * 0.5 && y >= safe.t + STICK_TOP_BAND && y <= h - safe.b - 4
}
/** the floating stick from its fixed origin (where the touch began): dx, dy px of finger travel (screen, y down), R px = full deflection.
 *  The origin never follows the thumb; past R the knob (ux, uy: unit disc, y up like PAD) clamps at the rim and only the angle keeps tracking. */
export function stickVec(dx, dy, R) {
  const d = Math.hypot(dx, dy), cap = d > R ? R / d : 1
  return { ux: dx * cap / R, uy: -dy * cap / R, mag: Math.min(1, d / R) }
}
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a))

/** what the player asks for: keyboard (WASD / arrows) wins over the stick; { x, y, mag } with mag 0..1 */
export function moveIntent(k, pad) {
  const x = (k.d || k.arrowright ? 1 : 0) - (k.a || k.arrowleft ? 1 : 0), y = (k.w || k.arrowup ? 1 : 0) - (k.s || k.arrowdown ? 1 : 0)
  if (x || y) { const l = Math.hypot(x, y); return { x: x / l, y: y / l, mag: 1 } }
  if (pad && pad.active && pad.mag > DEAD) { const l = Math.hypot(pad.x, pad.y) || 1; return { x: pad.x / l, y: pad.y / l, mag: Math.min(1, (pad.mag - DEAD) / (WALK_FULL - DEAD)) } }
  return { x: 0, y: 0, mag: 0 }
}
/** the yaw of a screen direction, given the yaw the camera looks along */
export const screenYaw = (camYaw, x, y) => camYaw - Math.atan2(x, y)
/** ease cur toward want (shortest way); gap = what's left */
export function turnStep(cur, want, dt, rate = 10) { const d = wrap(want - cur), yaw = cur + d * Math.min(1, dt * rate); return { yaw, gap: Math.abs(wrap(want - yaw)) } }
/** walk speed while turning: full when nearly facing, slow while she turns round (no moonwalk) */
export const walkFactor = (gap) => gap < 0.6 ? 1 : gap > 1.6 ? 0.25 : 1 - 0.75 * (gap - 0.6)
/** Normalize wheel notches and high-frequency trackpads; deltaY > 0 zooms out. */
export function zoomStep(z, deltaY, deltaMode = 0) {
  const px = deltaY * (deltaMode === 1 ? 40 : deltaMode === 2 ? 100 : 1)
  return Math.min(ZMAX, Math.max(ZMIN, z * Math.pow(1.1, Math.max(-3, Math.min(3, px / 100)))))
}
// Fast, time-based response for explicit zoom; retain the gentle follow camera otherwise.
export const ZOOM_ACTIVE_MS = 350
export const zoomActive = (stamp, now) => now - stamp < ZOOM_ACTIVE_MS
/** the player is steering the camera right now (a drag on the view, a pinch / wheel, or a pending drag turn). NOT the walking stick: holding it
 *  also sets cam.drag (to stop tap-to-walk), which used to count as camera input and hold the lazy follow off for as long as she walked. */
export const cameraInput = (cam, now) => !!cam.yaw || !!cam.look || zoomActive(cam.zoomAt, now)
export const cameraEase = (dt, followRate, zooming) => 1 - Math.exp(-dt * (zooming ? 14 : followRate))
export const clampInYaw = (y) => Math.max(-IN_YAW, Math.min(IN_YAW, y))

// ---------- lazy follow: when she walks and the player leaves the camera alone, it slowly swings round behind her ----------
export const FOLLOW = { after: 2, ramp: 1, rate: 0.9, maxGap: 2.2 } // s quiet before it starts, s to ease in, 1/s, no follow when she walks toward the camera
export const makeFollow = () => ({ quiet: 0 })
/** the yaw (rad, signed like gap) to turn the camera by this frame. ctx { moving, input, gap: camera heading -> her heading, off } */
export function lazyFollow(st, ctx, dt) {
  if (ctx.input) { st.quiet = 0; return 0 }
  st.quiet += dt
  if (ctx.off || !ctx.moving || st.quiet < FOLLOW.after || Math.abs(ctx.gap) > FOLLOW.maxGap) return 0
  const ease = Math.min(1, (st.quiet - FOLLOW.after) / FOLLOW.ramp)
  return ctx.gap * Math.min(1, dt * FOLLOW.rate) * ease
}
/** the same movement asked for (same keys, or a stick that barely moved): her path stays locked while the camera swings */
export const sameIntent = (a, b) => !!a && !!b && a.mag > 0 && b.mag > 0 && a.x * b.x + a.y * b.y > 0.97
