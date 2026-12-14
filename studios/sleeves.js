import { sleeveParts } from '../src/art/chibi/sleeveParts.js'
import { spec } from '../src/GhibliPerson.jsx'

// Dimensions are in the rig's local space. Trim follows the same bone as
// the fabric and shares its colour batch. Profile rows run from hem to cap.
const cuts = {
  Ren: { length: 0.8, ease: 1.52, tilt: 0.11, trim: '#c89966' },
  Sota: { length: 0.93, ease: 1.3, tilt: 0.02, trim: '#db781b' },
  Jiro: { length: 0.94, ease: 1.23, tilt: 0, trim: '#d09b62' },
  Mina: { long: true, cuff: '#223558', trim: '#fff1ce' },
  Ume: { long: true, cuff: '#72793e', trim: '#b0a15b' },
}
export function tailored(cfg, name, level) {
  if (!level) return cfg
  if (![1, 2].includes(level)) throw new RangeError('Select 0, 1 or 2')
  if (name === 'Shizuka') return { ...cfg, outfit: { ...cfg.outfit, kimonoTrim: level } }
  const cut = cuts[name]
  return {
    ...cfg,
    body: {
      ...cfg.body,
      thumbDetail: level,
      handStrict: cfg.body.handStrict ?? 1.12,
      ...(name === 'Sota' ? { armStrict: 'surface', armK: [0.014, 0.004] } : {}),
    },
    outfit: {
      ...cfg.outfit,
      separateSleeves: !cut.long,
      ...(name === 'Mina' ? { hemY: spec(cfg.body).bellyY + 0.026 } : {}),
    },
    ext: { ...cfg.ext, fittedSleeve: (S, side) => sleeveParts(S, side, cut, cfg.outfit.top, level) },
  }
}

// Selected against the Phase 1 bodies. Keep trim independent of the fit.
export const approvedTrim = Object.freeze({ Ren: 1, Mina: 2, Sota: 2, Jiro: 1, Shizuka: 1, Ume: 1 })
