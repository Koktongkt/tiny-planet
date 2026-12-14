// Approved studio transforms, separate from the proposed anatomy adjustments.
// x/y/z scale the body relative to the original build. Head scale is absolute.
export const fits = {
  Ren: { type: 'slender', scale: 1.112, x: 1.1445, y: 0.96198332, z: 1.09, head: 1.2272 },
  Mina: { type: 'youth', scale: 1.294, y: 0.88649515, head: 1.3409 },
  Sota: { type: 'child', scale: 1.002, y: 0.92468509, head: 1.1 },
  Jiro: { type: 'sturdy', scale: 1.293 },
  Shizuka: { type: 'slender', scale: 1, wideSleeves: true },
  Ume: { type: 'elder', scale: 1.141, y: 0.94533986, head: 1.1 },
}

// Full trial targets. Palm width is expressed relative to wrist diameter,
// not foot size. Angle is in radians from vertical. A is halfway to B.
const profiles = {
  slender: { angle: 0.255, palm: 1.23, length: 1.11, chest: 1.075, reach: 1.005 },
  youth: { angle: 0.27, palm: 1.22, length: 1.06, chest: 1.035, reach: 1.025 },
  child: { angle: 0.36, palm: 1.24, length: 1.02, chest: 1, reach: 1.035 },
  sturdy: { angle: 0.45, palm: 1.23, length: 1.04, chest: 1, reach: 1.085 },
  elder: { angle: 0.34, palm: 1.2, length: 1.04, chest: 1, reach: 1.03 },
}
export function studyBody(b, fit, step) {
  if (step === 0) return b
  if (step !== 1 && step !== 2) throw new RangeError('Choose 0, 1 or 2')
  const p = profiles[fit.type],
    mix = (a, z) => a + ((z - a) * step) / 2
  const [upper, elbow, wrist] = b.armR ?? [1, 1, 1]
  const girth = 0.85 + 0.15 * (b.girth ?? 1)
  const radius = upper * 0.017 * girth
  const hand = (radius * 0.72 * p.palm) / (0.013 * (b.foot ?? 1))
  const palm = {
    hand: mix(b.hand ?? 1, hand),
    handL: mix(b.handL ?? 1, p.length),
    handMask: mix(b.handMask ?? b.foot ?? 1, Math.max(b.handMask ?? 1, hand * (b.foot ?? 1) * p.length)),
  }
  // Keep the host's sleeve gather and fan anchor on their original bones.
  if (fit.wideSleeves) return { ...b, ...palm }
  const clearance =
    fit.type === 'sturdy'
      ? {
          armStrict: 'surface',
          handStrict: 1.13,
          armK: [0.014, 0.002],
          handMask: b.handMask ?? b.foot,
          shX: mix(b.shX ?? 1, 1.3),
        }
      : {}
  return {
    ...b,
    ...palm,
    ...clearance,
    chestW: mix(b.chestW ?? 1, (b.chestW ?? 1) * p.chest),
    armA: mix(b.armA, p.angle),
    arm: mix(b.arm, b.arm * p.reach),
    armR: [upper, mix(elbow, (upper * 0.017 * 0.89) / 0.0145), mix(wrist, (upper * 0.017 * 0.72) / 0.0115)],
  }
}

// Approved Phase 1 picks. Zero is the original model, 1 is A, 2 is B.
export const approvedSteps = Object.freeze({ Ren: 1, Mina: 1, Sota: 2, Jiro: 1, Shizuka: 0, Ume: 1 })
export function approvedBody(name, body) {
  return studyBody(body, fits[name], approvedSteps[name])
}

// Chest and belly are independent. Keep vertical landmarks and shoulder width fixed.
export const tailoring = {
  Ren: { chest: 0.028, depth: 0.045, trouser: 0.05, shoe: '#c7a17b', sole: '#bc926d' },
  Mina: { chest: 0.015, depth: 0.035, flare: 0.06, shoe: '#955536', sole: '#311e1a' },
  Sota: { chest: 0.025, depth: -0.035, trouser: 0.035, shoe: '#ffe7ba', sole: '#bc623b' },
  Jiro: { chest: -0.015, depth: -0.035, trouser: 0.038, shoe: '#895538', sole: '#2e201d' },
  Ume: { chest: 0.014, depth: 0.018, flare: 0.035, shoe: '#895635', sole: '#3e261d' },
  Shizuka: { chest: 0, depth: 0, shoe: '#ad5f46', sole: '#bd905a' },
}
export function fitBody(body, name, level) {
  if (level === 0) return body
  if (level !== 1 && level !== 2) throw new RangeError('Choose 0, 1 or 2')
  const p = tailoring[name],
    k = level / 2
  return {
    ...body,
    ...(name === 'Ren' ? { shoeStrict: true } : {}),
    chestW: (body.chestW ?? 1) * (1 + p.chest * k),
    bellyZ: (body.bellyZ ?? 1) * (1 + p.depth * k),
    ...(p.trouser
      ? { legRs: (body.legRs ?? [1, 1, 1]).map((r, i) => r * (1 + p.trouser * k * [0.5, -0.45, -1][i])) }
      : {}),
  }
}

// 1 = A, 2 = B. The other grip remains available as a secondary pose.
export const approvedTailoring = {
  Ren: { cut: 2, grip: 1 },
  Mina: { cut: 2, grip: 1 },
  Sota: { cut: 1, grip: 2 },
  Jiro: { cut: 1, grip: 1 },
  Shizuka: { cut: 1, grip: 2 },
  Ume: { cut: 1, grip: 1 },
}
