// Keep the short interface and reward accents separate from physical contacts.
// Both use the same voice limit, priorities, master mute and layer routing.
import { materials } from './objects.js'
import { priority, victim } from './spatial.js'
import { effectLayer } from './layers.js'
import { partial, tone, noise, norm, tail, mtof } from './dsp.js'
export const SR = 24000
const chime = (x, sr, m, at, a, tau = 0.9) => { const f = mtof(m); partial(x, sr, f, a, tau, { at, att: 0.001 }); partial(x, sr, f * 2, a * 0.1, tau * 0.4, { at }); partial(x, sr, f * 3, a * 0.04, tau * 0.2, { at }); partial(x, sr, f * 4.07, a * 0.14, 0.05, { at }) }
const pluck = (x, sr, m, at, a, tau = 0.6) => { const f = mtof(m); for (let k = 1; k <= 8; k++) partial(x, sr, f * k, a / k ** 1.3, tau / (1 + 0.3 * k), { at, att: 0.002, ph: k }) }
const N = { C5: 72, E5: 76, F5: 77, G5: 79, A5: 81, B5: 83, C6: 84, D6: 86, E6: 88, F6: 89, G6: 91, A6: 93, C7: 96, E7: 100 }
// name: [seconds, level, recipe(x, sr, seed)]
export const DEF = {
  slip: [0.8, 0.26, (x, sr) => { tone(x, sr, mtof(79), mtof(77), 0, 0.22, 0.4, { type: 'tri', dk: 3 }); tone(x, sr, mtof(74), mtof(72) * 0.985, 0.22, 0.5, 0.4, { type: 'tri', dk: 4 }) }],
  ui_pop: [0.18, 0.13, (x, sr) => { tone(x, sr, 470, 760, 0, 0.055, 0.8, { dk: 3 }); partial(x, sr, 760, 0.35, 0.045, { at: 0.02 }) }],
  gift_off: [0.9, 0.16, (x, sr) => { [N.G5, N.C6, N.E6].forEach((m, i) => chime(x, sr, m, i * 0.09, 0.45, 0.5)) }],
  relic: [2.1, 0.36, (x, sr) => { [76, 80, 83, 87, 92].forEach((m, i) => chime(x, sr, m, i * 0.1, 0.45, 1.4)); pluck(x, sr, 52, 0.42, 0.35, 1.2); noise(x, sr, 0.4, 1.4, 0.05, 'hp', 7000, 5000, 0.7, { am: [7, 0.7], att: 0.3, dk: 3 }) }],
  photo_saved: [1.1, 0.26, (x, sr) => { chime(x, sr, N.C6, 0, 0.5, 0.9); chime(x, sr, N.G6, 0.12, 0.45, 0.9) }],
  photo_open: [0.25, 0.2, (x, sr) => { tone(x, sr, 520, 880, 0, 0.08, 0.5, { dk: 3 }); noise(x, sr, 0.09, 0.01, 0.5, 'hp', 3500, 3500, 0.7, { att: 0.0005 }) }],
  ui_open: [0.2, 0.18, (x, sr) => { noise(x, sr, 0, 0.1, 0.45, 'bp', 1700, 2100, 1, { att: 0.02, dk: 3 }); partial(x, sr, 760, 0.6, 0.035, { at: 0.02 }); partial(x, sr, 760 * 2.4, 0.2, 0.02, { at: 0.02 }) }],
  ui_close: [0.16, 0.15, (x, sr) => { partial(x, sr, 560, 0.5, 0.03); partial(x, sr, 560 * 2.4, 0.15, 0.015); noise(x, sr, 0.01, 0.07, 0.3, 'bp', 1300, 1000, 1, { dk: 4 }) }],
  donate: [1.7, 0.36, (x, sr) => { [N.C6, N.E6, N.G6, N.C7].forEach((m, i) => chime(x, sr, m, i * 0.09, 0.45, 1.1)); partial(x, sr, mtof(60), 0.35, 1.2, { at: 0.27 }); partial(x, sr, mtof(67), 0.15, 0.9, { at: 0.27 }) }],
  coin: [0.6, 0.22, (x, sr) => { for (const [m, at] of [[95, 0], [100, 0.07]]) { const f = mtof(m); partial(x, sr, f, 0.6, 0.35, { at, att: 0.0008 }); partial(x, sr, f * 2, 0.18, 0.2, { at }); partial(x, sr, f * 3, 0.08, 0.1, { at }) } }],
  coin_spend: [0.3, 0.18, (x, sr) => { partial(x, sr, mtof(91), 0.5, 0.18, { att: 0.0008 }); partial(x, sr, mtof(91) * 2.4, 0.2, 0.05); noise(x, sr, 0, 0.02, 0.2, 'hp', 6000, 6000, 0.7) }],
  quest: [2.0, 0.4, (x, sr) => { [N.G5, N.C6, N.E6].forEach((m, i) => chime(x, sr, m, i * 0.09, 0.45, 0.6)); for (const m of [N.E6, N.G6, N.C7]) chime(x, sr, m, 0.34, 0.36, 1.4); pluck(x, sr, 48, 0.34, 0.45, 1); pluck(x, sr, 60, 0.34, 0.25, 1); noise(x, sr, 0.34, 1.2, 0.04, 'hp', 7500, 6000, 0.7, { am: [8, 0.7], att: 0.2, dk: 3 }) }],
  tut: [0.6, 0.22, (x, sr) => { chime(x, sr, N.G6, 0, 0.35, 0.4); chime(x, sr, N.C7, 0.07, 0.3, 0.4) }],
  gift: [1.1, 0.3, (x, sr) => { [88, 92, 95].forEach((m, i) => chime(x, sr, m, i * 0.08, 0.4, 0.8)); pluck(x, sr, 64, 0.16, 0.3, 0.8) }],
  spark: [0.6, 0.2, (x, sr) => { chime(x, sr, N.A6, 0, 0.3, 0.35); chime(x, sr, N.E7, 0.06, 0.25, 0.35); chime(x, sr, 97, 0.13, 0.2, 0.35) }],
  sleep: [1.9, 0.26, (x, sr) => { [N.G5, N.E5, N.C5].forEach((m, i) => chime(x, sr, m, i * 0.36, 0.45, 1)) }],
  cook_perfect: [.7, .22, (x, sr) => {
    for (const [i, note] of [N.C5,N.E5,N.G5].entries()) chime(x,sr,note,i*.11,.5,.22)
  }],
}
export const ACT_SFX = {
  ...Object.fromEntries(Object.keys(materials).map(k => [k,k])),
  spark: 'spark', read: 'page', sleep: 'sleep', reel: 'splash',
}
/** pure render (also used by unit tests / previews) */
export function render(name, seed = 1) { const D = DEF[name]; if (!D) return null; const x = new Float32Array(Math.round(D[0] * SR)); D[2](x, SR, seed); return tail(norm(x, 0.85), SR) }

export function createSfx(ctx, out, buses, sample = () => null, enabled = () => true) {
  const cache = new Map(), live = [], MAX = 12
  const limit = 5 * 1024 * 1024
  let bytes = 0, timer, disposed = false
  function get(name, k = 0) {
    const key = name + ':' + k
    if (cache.has(key)) {
      const hit = cache.get(key)
      cache.delete(key)
      cache.set(key, hit)
      return hit
    }
    const x = render(name, k + 1)
    if (!x) return null
    const b = ctx.createBuffer(1, x.length, SR)
    b.getChannelData(0).set(x)
    if (x.byteLength > limit) return b
    while (bytes + x.byteLength > limit) {
      const oldest = cache.keys().next().value
      bytes -= cache.get(oldest).length * 4
      cache.delete(oldest)
    }
    bytes += x.byteLength
    cache.set(key, b)
    return b
  }
  /** play(name, { at: ctx time, delay: s, vol, rate, pan }) -> true if it exists */
  function play(name, o = {}, clip) {
    if (disposed || !enabled()) return false
    const material = materials[name]
    const level = material?.[1] ?? DEF[name]?.[1]
    if (!level) return false
    const override = !!clip
    if (material && !clip) clip = sample(material[0])
    const b = material ? clip?.buffer : get(name)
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
    if (clip) s.start(at, clip.offset, clip.duration)
    else s.start(at)
    live.push({ source: s, priority: priority(name) })
    s.onended = () => { const i = live.findIndex(v => v.source === s); if (i >= 0) live.splice(i, 1); s.disconnect(); g.disconnect(); if (last !== g) last.disconnect() }
    return true
  }
  /** render everything in small idle slices so the first fanfare never costs a frame */
  function warm() { const names = Object.keys(DEF), go = () => { const t = performance.now(); while (names.length && performance.now() - t < 4) { get(names.shift()) } if (names.length) timer = setTimeout(go, 30) }; timer = setTimeout(go, 200) }
  function silence() { for (const voice of live.splice(0)) voice.source.stop() }
  function dispose() {
    disposed = true
    clearTimeout(timer)
    silence()
    cache.clear()
    bytes = 0
  }
  return { play, warm, get, silence, dispose, get cacheBytes() { return bytes } }
}
