import { petVoice } from './petVoice.js'
// Mochi's voice from KT's recordings: three meows, six soft mews / trills and a purring loop, cut into one small sprite
// by tools/mochisounds.py (src/audio/mochi/mochi.mp3). Cat.jsx asks for a meow or a mew through
// window.__tpAudio.mochi(kind) on the frame her mouth opens; the purr loop starts on demand and hooks.js turns it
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

// The recordings belong to the audio session. Only the decoded buffers are
// shared. Each cat has her own position, recent takes, loop and mouth.
export function createCatVoices(ctx, indoor, market, url = MOCHI_SPRITE.url) {
  const bufs = { meow: [], mew: [], ready: false }
  let purr, harbourTake = 0
  const mochi = catVoice(ctx, indoor, bufs), kinako = catVoice(ctx, market, bufs)
  const controller = new AbortController()
  const load = fetch(url, { signal: controller.signal }).then(async r => {
    if (!r.ok) return
    const data = await r.arrayBuffer()
    if (controller.signal.aborted) return
    const b = await ctx.decodeAudioData(data)
    if (controller.signal.aborted) return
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
    purr = c
    mochi.setLoop(c)
    kinako.setLoop(c)
    bufs.ready = true
  }).catch(() => {}) // Missed calls never queue.
  // Borrow a single take for the harbour cat, without touching either pet's voice.
  function sample(name) {
    if (!bufs.ready) return
    const buffer = name === 'purr' ? purr :
      name === 'meow' && bufs.meow.length ? bufs.meow[harbourTake++ % bufs.meow.length] : null
    if (buffer) return {buffer, offset:0, duration:buffer.duration}
  }
  function dispose() {
    controller.abort()
    mochi.dispose()
    kinako.dispose()
    bufs.ready = false
    purr = null
    bufs.meow.length = bufs.mew.length = 0
  }
  return { mochi, kinako, sample, load, dispose }
}

function catVoice(ctx, out, bufs) {
  const last = {}, voice = petVoice(ctx, out, .25, .5)
  /** one meow / mew; o.vol (0..1, distance already applied), o.rate, o.delay; false if not ready */
  function play(kind, o = {}) {
    const S = MOCHI_SPRITE[kind], list = bufs[kind]; if (!bufs.ready || !S || !list || !list.length) return false
    const vol = o.vol ?? 1; if (vol <= 0.01) return true
    let i = (Math.random() * list.length) | 0
    if (list.length > 1 && i === last[kind]) i = (i + 1 + ((Math.random() * (list.length - 1)) | 0)) % list.length
    const at = Math.max(ctx.currentTime, o.at ?? ctx.currentTime + (o.delay || 0))
    if (voice.say(list[i], S.vol * vol * (.92 + Math.random() * .08), (o.rate || 1) * (.985 + Math.random() * .03), at)) last[kind] = i
    return true
  }
  /** 10 Hz: purr and proximity are both 0..1. */
  function purring(level, near, now = ctx.currentTime) {
    const comfort = Math.max(0, Math.min(1, level))
    voice.update(MOCHI_SPRITE.purr.vol * .56 * comfort * near * near, .96 + .04*comfort, now)
  }
  return { dispose: voice.dispose, silence: voice.silence, setLoop: voice.setLoop, play, purring,
    get active() { return voice.active }, get ready() { return bufs.ready } }
}
