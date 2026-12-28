// Clocks shared by the activity poses (characters/rig/activities.js) and their sounds (audio/villageLife.js), so a
// ball is heard when the foot meets it. Times are seconds within the current pose.
export const KICK = 1.3, KICK_AT = 0.4 // one keepy-uppy, and when his foot meets the ball
export const SWING_AT = 0.52 // the share of the swing at which the net comes down
export const STROKE = 1.15, DIP = 9.2 // a brush stroke; every so often the brush goes back to the palette
export const PAGE = 7.6 // pencil down, a look up at the view, then on
const smooth = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x)
export { smooth }
/** 0..1: how far the brush is towards the palette */
export const dipping = t => { const k = t % DIP; return smooth((k - DIP + 1.9) / 0.45) * smooth((DIP - k) / 0.45) }
/** 0..1: how much he is looking up from the page */
export const lookUp = t => { const k = t % PAGE; return smooth((k - 4.7) / 0.5) * smooth((PAGE - k) / 0.55) }
/** Sota taps the glass now and then: 0..1 per tap */
export const tapping = t => { const k = t % 5.2; return k > 3 && k < 4.05 ? Math.sin(Math.PI * ((k - 3) / 0.35 % 1)) ** 2 : 0 }

/** The sound a pose makes at this moment: [name, which one]. A new number is a new contact. */
export function hobbySound({ pose, t, u, talking }) {
  if (talking) return
  if (pose === 'kick') { const k = (t - KICK_AT) / KICK; if (k >= 0 && k % 1 < 0.2) return ['bounce', Math.floor(k)] }
  if (pose === 'swing' && u > SWING_AT - 0.13 && u < SWING_AT + 0.12) return ['swish', 0]
  if (pose === 'jar') { const k = t % 5.2 - 3; if (k > 0.09 && k < 1.05 && k % 0.35 < 0.22) return ['tap', Math.floor(t / 5.2) * 3 + Math.floor(k / 0.35)] }
  if (pose === 'hide' && t > 0.35 && t < 0.7) return ['shh', 0]
  if (pose === 'sketch' && lookUp(t) < 0.1) return ['write', Math.floor(t / 1.6)]
  if (pose === 'show' && t < 0.5) return ['page', 0]
  if (pose === 'paint') return dipping(t) > 0.85 ? ['dip', Math.floor(t / DIP)] : dipping(t) < 0.05 ? ['brush', Math.floor(t / STROKE)] : undefined
  if (pose === 'step' && t > 1.1 && t < 1.5) return ['hum', 0]
}
