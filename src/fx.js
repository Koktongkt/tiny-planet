import { EffectPass } from 'postprocessing'

// Which post passes run. The composer already multisamples, so the canvas antialias flag stays off
// except ?fx=full, which puts the old touch stack back (bloom + noise + canvas AA) for A/B.
// Touch drops the film-grain pass always. Bloom stays at night only: lamps and windows halo, and
// daylight scenes sit under the luminance threshold so the mip blur pass is pure cost there.
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }

export function nightFromPhase(a) {
  return 1 - ss(-0.35, 0.05, Math.cos(a)) > 0.5
}

export function fxPasses({ touch, fx, night }) {
  const full = !touch || fx === 'full'
  return {
    antialias: !!(touch && fx === 'full'),
    bloom: full || !!night,
    noise: full,
    vignette: true,
    multisampling: touch ? 2 : 4,
  }
}

// The React composer rebuilds EffectPass wrappers when children change
// (e.g. mobile dawn/dusk). removePass doesn't disconnect the old wrapper
// from the surviving grade effects, which keep its shader material alive.
export function retireComposition(composer) {
  if (!composer) return
  const wrappers = composer.passes.filter(pass => pass instanceof EffectPass)
  // Let all layout cleanups run first, regardless of parent/child order.
  return () => queueMicrotask(() => {
    for (const pass of wrappers) {
      if (composer.passes.includes(pass)) continue
      // setEffects disconnects the listener. Fiber owns the actual effects,
      // so a pass must have an empty list before its recursive dispose().
      pass.setEffects([])
      pass.dispose()
    }
  })
}
