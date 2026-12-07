// Pip's voice from KT's recordings: three gentle woofs, seven happy barks and a panting loop, cut into one small sprite
// by tools/pipsounds.py (src/audio/pip/pip.mp3). Dog.jsx asks for a woof or a bark through window.__tpAudio.pip(kind)
// at the frame his mouth opens; the panting loop runs silently from load and hooks.js turns it up and down at 10 Hz from
// DOG.breath (how hard he is breathing) and how far he is from her.
export const PIP_SPRITE = {
  url: new URL('./pip/pip.mp3', import.meta.url).href,
  slot: 0.5, lead: 0.05, // s per slot, lead-in before each slice (tools/pipsounds.py SLOT, 0.05)
  woof: { first: 0, n: 3, len: 0.42, vol: 0.42 }, // soft and low: petting, a polite "hello?"
  bark: { first: 3, n: 7, len: 0.32, vol: 0.3 }, // bright and happy: sheep, the calico, fetch, dinner
  pant: { at: 5.05, len: 3.58, vol: 0.2 }, // the loop's level at breath 1, right beside her
}
/** the first sample louder than `thr` in x[a..b), or -1 */
export function firstAbove(x, a, b, thr) { for (let i = a; i < b; i++) if (x[i] > thr || x[i] < -thr) return i; return -1 }
/** how loud Pip is where she stands: 1 beside her, about half at 2 units, silent past ~7; muffled from indoors / orbit */
export function pipNear(L, D) {
  if (!L || !D || !D.n || !L.n) return 0
  const a = L.n, b = D.n, la = Math.hypot(a.x, a.y, a.z) || 1, lb = Math.hypot(b.x, b.y, b.z) || 1
  const c = Math.max(-1, Math.min(1, (a.x * b.x + a.y * b.y + a.z * b.z) / (la * lb))), d = Math.acos(c) * 10.4 // world.js R (not imported: keeps this chunk light)
  const k = d > 7 ? 0 : 1 / (1 + (d / 2) ** 2) * Math.min(1, (7 - d) / 2)
  return k * (L.mode === 'orbit' ? 0.25 : L.inside ? 0.3 : 1)
}

export function createPip(ctx, out, url = PIP_SPRITE.url) {
  const bufs = { woof: [], bark: [] }, last = {}, live = []
  let ready = false, pant = null
  const load = fetch(url).then(r => { if (!r.ok) throw new Error(`pip ${r.status}`); return r.arrayBuffer() }).then(d => ctx.decodeAudioData(d)).then((b) => {
    const x = b.getChannelData(0), sr = b.sampleRate
    let shift = 0
    for (const k of ['woof', 'bark']) { const S = PIP_SPRITE[k]
      for (let i = 0; i < S.n; i++) {
        const a = Math.round((S.first + i) * PIP_SPRITE.slot * sr), on = firstAbove(x, a, a + Math.round(0.3 * sr), 0.003); if (on < 0) continue
        if (k === 'woof' && i === 0) shift = on - Math.round(PIP_SPRITE.lead * sr) // mp3 encoder delay: the same for the whole file
        const n = Math.min(Math.round(S.len * sr), x.length - on), c = ctx.createBuffer(1, n, sr); c.getChannelData(0).set(x.subarray(on, on + n)); bufs[k].push(c) } }
    const P = PIP_SPRITE.pant, a = Math.max(0, Math.round(P.at * sr) + shift), n = Math.min(Math.round(P.len * sr), x.length - a)
    const c = ctx.createBuffer(1, n, sr); c.getChannelData(0).set(x.subarray(a, a + n))
    const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = c; s.loop = true; g.gain.value = 0; s.connect(g); g.connect(out); s.start()
    pant = { s, g, level: 0 }
    ready = true
  }).catch(() => {}) // no sprite (offline, old browser): hooks.js keeps the synthesized bark
  /** one woof / bark; o.vol (0..1, distance already applied), o.rate, o.at / o.delay; false if not ready */
  function play(kind, o = {}) {
    const S = PIP_SPRITE[kind], list = bufs[kind]; if (!ready || !S || !list || !list.length) return false
    const vol = o.vol ?? 1; if (vol <= 0.01) return true // too far to hear: handled
    let i = (Math.random() * list.length) | 0; if (list.length > 1 && i === last[kind]) i = (i + 1 + ((Math.random() * (list.length - 1)) | 0)) % list.length; last[kind] = i
    while (live.length >= 4) { const z = live.shift(); try { z.stop() } catch (e) {} }
    const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = list[i]
    s.playbackRate.value = (o.rate || 1) * (0.97 + Math.random() * 0.06); g.gain.value = S.vol * vol * (0.88 + Math.random() * 0.12)
    s.connect(g); g.connect(out); s.start(Math.max(ctx.currentTime, o.at ?? ctx.currentTime + (o.delay || 0))); live.push(s)
    s.onended = () => { const k = live.indexOf(s); if (k >= 0) live.splice(k, 1); s.disconnect(); g.disconnect() }
    return true
  }
  /** 10 Hz: breath 0..1 (DOG.breath), near 0..1 (pipNear); quick breaths are a touch faster and brighter */
  function breathe(breath, near, now = ctx.currentTime) {
    if (!pant) return
    const level = PIP_SPRITE.pant.vol * Math.max(0, Math.min(1, breath)) * near
    if (Math.abs(level - pant.level) > 0.002) { pant.g.gain.setTargetAtTime(level, now, level > pant.level ? 0.12 : 0.35); pant.level = level }
    pant.s.playbackRate.setTargetAtTime(1 + 0.1 * Math.max(0, breath - 0.5), now, 0.4)
  }
  return { play, breathe, load, get ready() { return ready } }
}
