// Keep the short interface and reward accents separate from physical contacts.
// Both use the same voice limit, priorities, master mute and layer routing.
import { materials } from './objects.js'
import { priority, victim } from './spatial.js'
import { effectLayer } from './layers.js'

// Quiet tactile feedback. The scene fade, sleep and photo save need no accent.
export const feedback = {
  slip:['cloth',.065], relic:['display',.13], photo_open:['switch_click',.075],
  ui_open:['paper',.065], ui_close:['cloth',.055], donate:['display',.1],
  coin:['bead',.115], coin_spend:['bead',.085,.9], quest:['paper',.095],
  gift:['cloth',.085], spark:['bead',.06], cook_perfect:['cup',.09],
  story_start:['story_start',.12], story_part:['story_part',.12], story_end:['story_end',.13], // wind chimes, with the quest card
}
export const ACT_SFX = {
  ...Object.fromEntries(Object.keys(materials).map(k => [k,k])),
  spark: 'spark', read: 'page', reel: 'splash',
}

export function createSfx(ctx, out, buses, sample = () => null, enabled = () => true) {
  const live = [], MAX = 12
  let disposed = false
  function play(name, o = {}, clip) {
    if (disposed || !enabled()) return false
    const material = materials[name] || feedback[name]
    if (!material?.[1]) return false
    const level = material[1], override = !!clip
    clip ??= sample(material[0])
    const b = clip?.buffer
    if (!b) return false
    if (live.length >= MAX) {
      const i = victim(live, name)
      if (i < 0) return true // handled silently, no legacy fallback blip
      live.splice(i, 1)[0].source.stop()
    }
    const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; s.playbackRate.value = (o.rate || 1) * (override ? 1 : material?.[2] ?? 1); g.gain.value = (o.vol ?? 1) * level
    let last = g; s.connect(g)
    if (o.pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = o.pan; g.connect(p); last = p }
    last.connect(buses?.[effectLayer(name)] ?? out)
    const at = o.at ?? ctx.currentTime + (o.delay || 0)
    s.start(at, clip.offset, clip.duration)
    live.push({ source: s, priority: priority(name) })
    s.onended = () => { const i = live.findIndex(v => v.source === s); if (i >= 0) live.splice(i, 1); s.disconnect(); g.disconnect(); if (last !== g) last.disconnect() }
    return true
  }
  function silence() { for (const voice of live.splice(0)) voice.source.stop() }
  return {play, silence, dispose() { disposed = true; silence() }}
}
