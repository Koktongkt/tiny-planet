// Some mobile browsers grant playback per element. Prime both sides of a
// crossfade during the startup gesture with one silent 8 kHz PCM sample.
// Do not fetch any of the score until the director chooses it.
const silence = 'data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQIAAAAAAA=='
export function musicSlots(ctx, Audio) {
  const slots = []
  function prime() {
    if (!Audio || !ctx.createMediaElementSource) return
    for (let i = 0; i < 2; i++) {
      const slot = slots[i] ??= {media:new Audio()}
      if (slot.armed || slot.used) continue
      const el = slot.media
      slot.armed = true
      el.src = silence
      try {
        Promise.resolve(el.play()).catch(() => { slot.armed = false })
      } catch { slot.armed = false }
    }
  }
  function take() {
    const slot = slots.find(s => !s.used)
    if (!slot) return
    // A MediaElementSourceNode can only be constructed once per element.
    slot.source ??= ctx.createMediaElementSource(slot.media)
    slot.used = true
    return slot
  }
  function dispose() {
    for (const {media,source} of slots) {
      source?.disconnect()
      media.pause()
      media.removeAttribute('src')
      media.load()
    }
    slots.length = 0
  }
  return {prime, take, dispose}
}
