// The live mixer owns the recordings and the perfect-dish reward. Missed
// contacts stay silent, even if audio is enabled partway through the step.
export function fx(name) {
  return globalThis.window?.__tpAudio?.fx?.(name) ?? false
}

// One stir, press or sizzle has time to finish before the next. Pour only
// when the stream starts. The first sizzle belongs to the fish on the pan.
export function stepFx(step, input, now) {
  const first = step.lastFx == null
  const elapsed = first ? Infinity : now - step.lastFx
  let name
  if (step.kind === 'stir' && (input.space || input.dRevs > 0) && elapsed >= 700) name = 'cook_stir'
  if (step.kind === 'press' && input.tap && elapsed >= 600) name = 'cook_press'
  if (step.kind === 'pour' && first && input.hold) name = 'cook_pour'
  if (step.kind === 'flip' && (first || (step.flipped != null && elapsed >= 1100))) name = 'cook_sizzle'
  if (!name) return
  step.lastFx = now
  fx(name)
}
