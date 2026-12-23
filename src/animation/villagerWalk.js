import {advanceMotion} from './controller.js'
export const approvedWalk = Object.freeze({ Ren: 'A', Mina: 'B', Sota: 'B', Jiro: 'B', Shizuka: 'B', Ume: 'B' })
// Studio motion profiles. Step length and lift are fractions of hip-to-ankle length.
// Pace is steps per second. A uses the midpoint between neutral and individual.
const neutral = { pace: 2.15, step: .59, lift: .105, support: .55, sink: .022, sway: .033, arm: .4, lean: .04 }
const styles = {
  Aiko: { pace: 2.05, step: 0.54, lift: 0.084, support: 0.56, sink: 0.011, sway: 0.021, arm: 0.24, lean: 0.018 },
  Kenta: { pace: 2.73, step: 0.61, lift: 0.15, support: 0.52, sink: 0.026, sway: 0.05, arm: 0.53, lean: 0.066 },
  Natsu: { pace: 2.44, step: 0.6, lift: 0.12, support: 0.54, sink: 0.016, sway: 0.032, arm: 0.39, lean: 0.036 },
  Momo: { pace: 3.05, step: 0.51, lift: 0.17, support: 0.52, sink: 0.038, sway: 0.063, arm: 0.59, lean: 0.08 },
  Koharu: { pace: 2.63, step: .51, lift: .14, support: .54, sink: .02, sway: .04, arm: .46, lean: .042 },
  Mitsuki: { pace: 2.08, step: .56, lift: .096, support: .57, sink: .02, sway: .03, arm: .33, lean: .03 },
  Yui: { pace: 2.55, step: 0.55, lift: 0.134, support: 0.53, sink: 0.02, sway: 0.038, arm: 0.45, lean: 0.048 },
  Hana: { pace: 2.64, step: 0.56, lift: 0.142, support: 0.52, sink: 0.023, sway: 0.047, arm: 0.5, lean: 0.052 },
  Oharu: { pace: 2, step: 0.54, lift: 0.083, support: 0.57, sink: 0.018, sway: 0.026, arm: 0.27, lean: 0.03 },
  Gonta: { pace: 1.9, step: 0.62, lift: 0.11, support: 0.58, sink: 0.04, sway: 0.052, arm: 0.34, lean: 0.064 },
  Masaru: { pace: 1.96, step: .54, lift: .098, support: .58, sink: .028, sway: .037, arm: .32, lean: .035 },
  Mio: { pace: 2.28, step: .55, lift: .104, support: .55, sink: .019, sway: .032, arm: .35, lean: .03 },
  Nagi: { pace: 1.92, step: .645, lift: .094, support: .58, sink: .024, sway: .036, arm: .30, lean: .042 },
  Tetsuo: { pace: 2.08, step: 0.68, lift: 0.107, support: 0.56, sink: 0.033, sway: 0.039, arm: 0.42, lean: 0.052 },
  Sachi: { pace: 2.14, step: 0.57, lift: 0.096, support: 0.56, sink: 0.018, sway: 0.03, arm: 0.32, lean: 0.033 },
  Genji: { pace: 1.98, step: 0.63, lift: 0.102, support: 0.57, sink: 0.034, sway: 0.044, arm: 0.37, lean: 0.047 },
  Suzu: { pace: 2.47, step: 0.54, lift: 0.12, support: 0.54, sink: 0.019, sway: 0.036, arm: 0.42, lean: 0.038 },
  Kiko: { pace: 2.31, step: 0.55, lift: 0.105, support: 0.54, sink: 0.021, sway: 0.04, arm: 0.39, lean: 0.04 },
  Daikichi: { pace: 1.87, step: 0.6, lift: 0.095, support: 0.59, sink: 0.041, sway: 0.047, arm: 0.36, lean: 0.05 },
  Tanabe: { pace: 2.46, step: 0.7, lift: 0.125, support: 0.52, sink: 0.02, sway: 0.03, arm: 0.48, lean: 0.06 },
  Hoshino: { pace: 2.33, step: 0.51, lift: 0.085, support: 0.55, sink: 0.016, sway: 0.024, arm: 0.28, lean: 0.045 },
  Fuku: { pace: 1.68, step: 0.45, lift: 0.077, support: 0.61, sink: 0.017, sway: 0.03, arm: 0.21, lean: 0.031 },
  Ishi: { pace: 1.59, step: 0.46, lift: 0.071, support: 0.63, sink: 0.019, sway: 0.032, arm: 0.19, lean: 0.042 },
  Ren:     { pace: 2.05, step: .66, lift: .10, support: .54, sink: .017, sway: .021, arm: .32, lean: .035 },
  Mina:    { pace: 2.38, step: .62, lift: .12, support: .53, sink: .014, sway: .032, arm: .39, lean: .045 },
  Sota:    { pace: 2.95, step: .56, lift: .18, support: .51, sink: .033, sway: .058, arm: .65, lean: .075 },
  Jiro:    { pace: 1.83, step: .65, lift: .10, support: .59, sink: .054, sway: .059, arm: .34, lean: .056 },
  Shizuka: { pace: 1.95, step: .49, lift: .073, support: .56, sink: .008, sway: .015, arm: .16, lean: .009 },
  Ume:     { pace: 1.48, step: .41, lift: .067, support: .64, sink: .016, sway: .027, arm: .21, lean: .028 },
}
export function walkProfile(name, strength) {
  if (!Object.hasOwn(styles, name)) throw Error('Unknown gait: ' + name)
  const p = {}
  for (const k of Object.keys(neutral)) p[k] = neutral[k] + strength * (styles[name][k] - neutral[k])
  return p
}
// One complete cycle covers two steps. Hold world Z while in support,
// then ease forward with matching velocity at toe-off and heel strike.
export function contact(out, phase, support, step, lift) {
  const u = phase - Math.floor(phase)
  const f = Math.max(0, (u - support) / (1 - support))
  out.z = step * (support - 2 * u + 2 * f * f * (3 - 2 * f))
  out.y = lift * (4 * f * (1 - f)) ** 2
  return out
}
const tau = 2 * Math.PI
const clamp = x => Math.max(-1, Math.min(1, x))
export function makeWalk(S, profile, scale) {
  const p = profile, a = S.hipY - S.knY, b = S.knY - S.anY
  const A = Math.hypot(a,.003), D = Math.hypot(b,.003), leg = a+b
  const length = leg * p.step, stride = length * scale * 2
  const left = {}, right = {}, tip = {}
  function solve(B, side, target, drop, m) {
    const h = leg - drop - target.y * m, z = target.z * m
    const knee = Math.acos(clamp((h*h + z*z - A*A - D*D)/(2*A*D)))
    const thigh = -Math.atan2(z,h) - Math.atan2(D*Math.sin(knee),A+D*Math.cos(knee))
    const x = thigh + Math.atan2(.003,a), y = knee - Math.atan2(.003,a) - Math.atan2(.003,b)
    B['th'+side].rotation.set(x,0,0)
    B['sh'+side+'n'].rotation.set(y,0,0)
    B['ft'+side].rotation.set(-x-y,0,0)
  }
  return {
    stride, speed: stride * p.pace / 2, pace: p.pace,
    // Walker supplies the final distance after navigation and collision response.
    // A step is at most 50 ms. Larger discontinuities are placement corrections.
    advance(st, distance, dt) {
      advanceMotion(st, distance, dt, this)
    },
    sample(st, travelled, moving) {
      st.phase = tau * travelled / stride + Math.PI/2
      st.move = moving
    },
    pose(B,st,occupied = '') {
      const m = st.move, phase = st.phase/tau - .25, s = Math.sin(st.phase)
      const lift=leg*p.lift*(1+(st.liftBoost??0))
      contact(left,phase,p.support,length,lift)
      contact(right,phase+.5,p.support,length,lift)
      const reach = Math.max(left.z**2,right.z**2) * m*m
      const drop = st.travelLayer ? st.travelLayer.support(left,right,leg,st) : leg - Math.sqrt(leg*leg-reach) + m*leg*p.sink*(.5+.5*Math.cos(2*st.phase-3.6))
      B.root.position.y = -drop
      B.root.rotation.x = 0
      B.hips.rotation.set(0,0,0)
      B.hips.scale.setScalar(1)
      solve(B,'L',left,drop,m)
      solve(B,'R',right,drop,m)
      B.chest.rotation.set(p.lean*m+.009*Math.sin(st.t*2.1)*(1-m),-.085*s*m,p.sway*Math.cos(st.phase-.25)*m)
      B.head.rotation.set(-p.lean*.65*m,.05*s*m+(st.turn||0)*.24,-B.chest.rotation.z*.75)
      const arm = p.arm*Math.sin(st.phase-.32)*m
      if (!occupied.includes('L')) B.upL.rotation.x = arm
      if (!occupied.includes('R')) B.upR.rotation.x = -arm
      // Apply the final hand targets after the gait. Cane is parented to the root.
      contact(tip,phase+.54,.62,length,leg*.085)
      st.tipZ = tip.z*m
      st.tipY = tip.y*m+drop
      st.travelLayer?.finish(B,st,left,right)
    },
  }
}
