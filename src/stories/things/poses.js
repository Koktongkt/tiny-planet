// What her arms do in a story when the game has no such pose yet (act.js POSES, called by her rig), and the thing between her
// hands meanwhile: a pot of tea, a jar of moss. World.jsx draws HOLD.what where her hands are.
import { ACT, POSES, startAct } from '../../act.js'

const arm = (mix, B, s, x, z, f) => { mix(B['up' + s], 'x', x); mix(B['up' + s], 'z', (s === 'R' ? 1 : -1) * z); mix(B['fo' + s], 'x', f) }
const sst = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
/** what: 'pot' | 'jar' | null; B: her bones, while a pose of ours has them; tip: how far the pot is tipped */
export const HOLD = { what: null, B: null, tip: 0 }

POSES.storyPour = (B, mix, st) => { // wrist, not arm
  const t = st.actT, up = sst(0, .4, t), tip = sst(.45, .85, t) * (1 - sst(1.75, 2.1, t)); HOLD.B = B; HOLD.tip = tip
  arm(mix, B, 'R', -.5 - .62 * up, -.2, -.62 - .1 * tip); arm(mix, B, 'L', -.5 - .52 * up, -.26, -.72)
  mix(B.chest, 'x', .1); mix(B.head, 'x', .24); st.actMood = 'calm'
}
POSES.storyCarry = (B, mix) => { HOLD.B = B; HOLD.tip = 0; arm(mix, B, 'R', -.72, -.2, -.86); arm(mix, B, 'L', -.72, -.2, -.86); mix(B.head, 'x', .1) }
POSES.storyKnock = (B, mix, st) => { const t = st.actT, tap = Math.abs(Math.sin((t - .3) * Math.PI / .24)) * sst(.28, .34, t) * (1 - sst(.98, 1.04, t)); arm(mix, B, 'R', -1.5, -.05, -.75 + .3 * tap); mix(B.head, 'x', -.06) }
POSES.storyUp = (B, mix) => { mix(B.head, 'x', -.44); mix(B.chest, 'x', -.12); mix(B.root, 'x', -.04) } // looking up at a roof

/** she takes hold of something and walks with it, until `letGo` */
export function carry(what) { HOLD.what = what; startAct('storyCarry', { dur: 1e6, lock: 0, ease: .35, sound: false }) }
export const carrying = () => ACT.kind === 'storyCarry'
export function letGo() { HOLD.what = null; if (carrying()) { ACT.dur = (performance.now() - ACT.t0) / 1000 + .3; ACT.lock = 0 } }
