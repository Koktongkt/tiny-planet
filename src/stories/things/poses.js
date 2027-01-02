// What her arms do in a story when the game has no such pose yet (act.js POSES, called by her rig), and the thing between her
// hands meanwhile: a pot of tea, a jar of moss. World.jsx draws HOLD.what where her hands are.
import { ACT, POSES, startAct } from '../../act.js'

const arm = (mix, B, s, x, z, f) => { mix(B['up' + s], 'x', x); mix(B['up' + s], 'z', (s === 'R' ? 1 : -1) * z); mix(B['fo' + s], 'x', f) }
const sst = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
/** what: 'pot' | 'jar' | 'bucket' | 'bottle' | null; who: who is in the bucket; B: her bones, while a pose of ours has them; tip: how far the pot is tipped */
export const HOLD = { what: null, who: null, B: null, tip: 0 }

POSES.storyPour = (B, mix, st) => { // wrist, not arm
  const t = st.actT, up = sst(0, .4, t), tip = sst(.45, .85, t) * (1 - sst(1.75, 2.1, t)); HOLD.B = B; HOLD.tip = tip
  arm(mix, B, 'R', -.5 - .62 * up, -.2, -.62 - .1 * tip); arm(mix, B, 'L', -.5 - .52 * up, -.26, -.72)
  mix(B.chest, 'x', .1); mix(B.head, 'x', .24); st.actMood = 'calm'
}
POSES.storyCarry = (B, mix) => { HOLD.B = B; HOLD.tip = 0; arm(mix, B, 'R', -.72, -.2, -.86); arm(mix, B, 'L', -.72, -.2, -.86); mix(B.head, 'x', .1) }
POSES.storyKnock = (B, mix, st) => { const t = st.actT, tap = Math.abs(Math.sin((t - .3) * Math.PI / .24)) * sst(.28, .34, t) * (1 - sst(.98, 1.04, t)); arm(mix, B, 'R', -1.5, -.05, -.75 + .3 * tap); mix(B.head, 'x', -.06) }
POSES.storyUp = (B, mix) => { mix(B.head, 'x', -.44); mix(B.chest, 'x', -.12); mix(B.root, 'x', -.04) } // looking up at a roof
const both = (B, mix, x, z, f) => { arm(mix, B, 'R', x, z, f); arm(mix, B, 'L', x, z, f) }
POSES.storyAsk = (B, mix, st) => { const t = st.actT, bow = sst(.12, .45, t) * (1 - sst(.95, 1.25, t)); both(B, mix, -.5, -.3, -1.35); mix(B.chest, 'x', .34 * bow); mix(B.head, 'x', .3 * bow); mix(B.root, 'x', .06 * bow) } // please
POSES.storyCall = (B, mix, st) => { const t = st.actT, up = sst(0, .3, t) * (1 - sst(1.15, 1.45, t)); both(B, mix, -1.75 * up, -.42 * up, -1.5 * up); mix(B.head, 'x', -.12 * up); mix(B.chest, 'x', .08 * up) } // hands round her mouth
POSES.storyListen = (B, mix, st) => { const t = st.actT, sway = Math.sin(t * 1.9) * .04; arm(mix, B, 'R', -1.62, .5, -2.05); arm(mix, B, 'L', -.12, -.08, -.2); mix(B.head, 'z', -.2 + sway); mix(B.head, 'y', -.16); mix(B.chest, 'x', .1); st.actMood = 'calm' } // a hand to her ear
POSES.storyHold = (B, mix, st) => { const push = .06 * Math.sin(st.actT * 7); both(B, mix, -2.15 + push, -.12, -.5); mix(B.head, 'x', -.28); mix(B.chest, 'x', -.06); mix(B.root, 'x', -.03) } // both hands up on something, holding it still
const clap = (B, mix, t, slow = 1) => { const k = .5 + .5 * Math.cos(t * 2 * Math.PI / (.52 * slow)); both(B, mix, -1.05, -.2 + .42 * k, -.75); return k }
POSES.storyClap = (B, mix, st) => { const k = clap(B, mix, st.actT); mix(B.chest, 'z', .05 * Math.sin(st.actT * Math.PI / .52)); mix(B.head, 'x', -.04 + .05 * k); st.actMood = 'laugh' }
POSES.storyDance = (B, mix, st) => { // the same steps as Aiko, the other way round
  const t = st.actT, k = t % 5.6, s = Math.sin(t * Math.PI / .52), out = sst(2.5, 2.9, k) * (1 - sst(4, 4.4, k))
  mix(B.root, 'y', -2 * Math.PI * sst(2.7, 4.2, k) - .16 * s * (1 - out)); mix(B.chest, 'z', -.07 * s); mix(B.head, 'z', .08 * s)
  arm(mix, B, 'L', -1.15 + .9 * out, .35 + .8 * out, -.9 + .6 * out); arm(mix, B, 'R', -.45 + .2 * out, .5 + .65 * out, -.7 + .4 * out); st.actMood = 'laugh'
}

/** she takes hold of something and walks with it, until `letGo` */
export function carry(what) { HOLD.what = what; startAct('storyCarry', { dur: 1e6, lock: 0, ease: .35, sound: false }) }
export const carrying = () => ACT.kind === 'storyCarry'
export function letGo() { HOLD.what = null; if (carrying()) { ACT.dur = (performance.now() - ACT.t0) / 1000 + .3; ACT.lock = 0 } }
