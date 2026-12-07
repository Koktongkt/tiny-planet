// Mochi's voice from KT's recordings: three meows, six soft mews / trills and a purring loop, cut into one small sprite
// by tools/mochisounds.py (src/audio/mochi/mochi.mp3). Cat.jsx asks for a meow or a mew through
// window.__tpAudio.mochi(kind) on the frame her mouth opens; the purr loop runs silently from load and hooks.js turns it
// up and down at 10 Hz from CAT.purr (petted, weaving round her ankles, kneading the quilt) and how near she is.
import { firstAbove } from './pip.js'
export const MOCHI_SPRITE = {
  url: new URL('./mochi/mochi.mp3', import.meta.url).href,
  lead: 0.05, // s of silence before each slice (tools/mochisounds.py)
  meow: { at: 0, slot: 1.1, n: 3, len: 1.0, vol: 0.3 }, // a proper meow: dinner, 'let me up', a hello from across the room
  mew: { at: 3.3, slot: 0.6, n: 6, len: 0.48, vol: 0.3 }, // little mews and trills: greeting, being petted, a bird at the window
  purr: { at: 6.95, len: 2.53, vol: 0.5 }, // the loop's level at purr 1, right beside her
}
/** how loud Mochi is where she stands: she lives indoors (room units: the room is ~3 across), silent when she's out */
export function mochiNear(H, C) {
  if (!H || !C || !H.inside) return 0
  const d = Math.hypot(H.hp.x - C.x, H.hp.z - C.z, (C.y || 0) * 0.5)
  return Math.max(0.25, 1 / (1 + (d / 0.9) ** 2))
}

export function createMochi(ctx, out, url = MOCHI_SPRITE.url) {
  const bufs = { meow: [], mew: [] }, last = {}, live = []
  let ready = false, purr = null
  const load = fetch(url).then(r => { if (!r.ok) throw new Error(`mochi ${r.status}`); return r.arrayBuffer() }).then(d => ctx.decodeAudioData(d)).then((b) => {
    const x = b.getChannelData(0), sr = b.sampleRate
    let shift = 0
    for (const k of ['meow', 'mew']) { const S = MOCHI_SPRITE[k]
      for (let i = 0; i < S.n; i++) {
        const a = Math.round((S.at + i * S.slot) * sr), on = firstAbove(x, a, a + Math.round(0.35 * sr), 0.004); if (on < 0) continue
        if (k === 'meow' && i === 0) shift = on - Math.round(MOCHI_SPRITE.lead * sr) // mp3 encoder delay: the same for the whole file
        const n = Math.min(Math.round(S.len * sr), Math.round((S.at + (i + 1) * S.slot) * sr) - on, x.length - on); if (n <= 0) continue
        const c = ctx.createBuffer(1, n, sr); c.getChannelData(0).set(x.subarray(on, on + n)); bufs[k].push(c) } }
    const P = MOCHI_SPRITE.purr, a = Math.max(0, Math.round(P.at * sr) + shift), n = Math.min(Math.round(P.len * sr), x.length - a)
    const c = ctx.createBuffer(1, n, sr); c.getChannelData(0).set(x.subarray(a, a + n))
    const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = c; s.loop = true; g.gain.value = 0; s.connect(g); g.connect(out); s.start()
    purr = { s, g, level: 0 }
    ready = true
  }).catch(() => {}) // no sprite (offline, old browser): hooks.js keeps the synthesized meow
  /** one meow / mew; o.vol (0..1, distance already applied), o.rate, o.delay; false if not ready */
  function play(kind, o = {}) {
    const S = MOCHI_SPRITE[kind], list = bufs[kind]; if (!ready || !S || !list || !list.length) return false
    const vol = o.vol ?? 1; if (vol <= 0.01) return true
    let i = (Math.random() * list.length) | 0; if (list.length > 1 && i === last[kind]) i = (i + 1 + ((Math.random() * (list.length - 1)) | 0)) % list.length; last[kind] = i
    while (live.length >= 3) { const z = live.shift(); try { z.stop() } catch (e) {} }
    const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = list[i]
    s.playbackRate.value = (o.rate || 1) * (0.97 + Math.random() * 0.06); g.gain.value = S.vol * vol * (0.88 + Math.random() * 0.12)
    s.connect(g); g.connect(out); s.start(Math.max(ctx.currentTime, ctx.currentTime + (o.delay || 0))); live.push(s)
    s.onended = () => { const k = live.indexOf(s); if (k >= 0) live.splice(k, 1); s.disconnect(); g.disconnect() }
    return true
  }
  /** 10 Hz: purr 0..1 (CAT.purr), near 0..1 (mochiNear) */
  function purring(level, near, now = ctx.currentTime) {
    if (!purr) return
    const v = MOCHI_SPRITE.purr.vol * Math.max(0, Math.min(1, level)) * near
    if (Math.abs(v - purr.level) > 0.002) { purr.g.gain.setTargetAtTime(v, now, v > purr.level ? 0.25 : 0.5); purr.level = v }
  }
  return { play, purring, load, get ready() { return ready } }
}
