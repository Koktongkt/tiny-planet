// Her footsteps from KT's recordings (grass, pavement, house floor). The recordings are continuous walks at someone
// else's pace, so they are never looped under her: tools/footsteps.py cuts six clean single steps per surface into one
// small sprite (one step per 0.5 s slot), and hooks.js plays ONE slice per footfall, timed from her stride phase. So the
// sound follows her cadence at any speed, slow stroll to run.
// Here: fetch + decode the sprite once, cut it into per-step AudioBuffers (finding each slice's first sample, so mp3
// encoder padding can't shift the hit), and play a slice with no immediate repeats, a small pitch / level spread and a
// faint left / right foot difference.
export const STEP_SPRITE = {
  url: new URL('./steps/footsteps.mp3', import.meta.url).href,
  slot: 0.5, // s per slot (tools/footsteps.py SLOT)
  // first slot, count, slice length (s), playback rate (a small girl in soft shoes: the boots on the house floor and the
  // adult on the pavement are lifted a little), level (set so each slice's RMS sits near the old synthesized step it
  // replaces: grass is a bright crunch, so it stays the softest)
  dirt: { rate: 1.04, vol: .33 },
  grass: { first: 0, n: 6, len: 0.22, rate: 1.04, vol: 0.15 },
  stone: { first: 6, n: 6, len: 0.24, rate: 1.1, vol: 0.36 },
  wood: { first: 12, n: 6, len: 0.19, rate: 1.14, vol: 0.42 },
}
/** the first sample louder than `thr` in x[a..b), or -1 */
export function firstAbove(x, a, b, thr) { for (let i = a; i < b; i++) if (x[i] > thr || x[i] < -thr) return i; return -1 }

const extra={sand:.31,gravel:.34,bridge:.33,wet:.21}
export function createSteps(ctx, out, url = STEP_SPRITE.url, contacts) {
  const controller=new AbortController()
  let disposed=false
  const bufs = {}, last = {}, live = []; let ready = false, foot = 1
  const load = fetch(url,{signal:controller.signal}).then(r => { if (!r.ok) throw new Error(`steps ${r.status}`); return r.arrayBuffer() }).then(d => ctx.decodeAudioData(d)).then((b) => {
    if(disposed)return
    const x = b.getChannelData(0), sr = b.sampleRate
    for (const k of ['grass', 'stone', 'wood']) { const S = STEP_SPRITE[k]; bufs[k] = []
      for (let i = 0; i < S.n; i++) {
        const a = Math.round((S.first + i) * STEP_SPRITE.slot * sr), on = firstAbove(x, a, a + Math.round(0.2 * sr), 0.003); if (on < 0) continue
        const n = Math.min(Math.round(S.len * sr), x.length - on), c = ctx.createBuffer(1, n, sr); c.getChannelData(0).set(x.subarray(on, on + n)); bufs[k].push(c) } }
    // Packed earth: a short muffled pavement heel, then a little dry grit
    // from the grass recording. Mix once at decode so each contact still
    // starts exactly one voice and requires no additional fetch or filter.
    bufs.dirt = []
    const alpha = 1 - Math.exp(-2 * Math.PI * 2150 / sr)
    for (let k = 0; k < Math.min(bufs.stone.length, bufs.grass.length); k++) {
      const heel = bufs.stone[k].getChannelData(0), grit = bufs.grass[k].getChannelData(0)
      const step = ctx.createBuffer(1, Math.min(heel.length, grit.length), sr), y = step.getChannelData(0)
      let low = 0
      for (let i = 0; i < y.length; i++) {
        low += alpha * (heel[i] - low)
        const t = i / y.length
        y[i] = (.86 * low + .30 * grit[i] * Math.min(1, t * 9)) * Math.min(1, (1 - t) * 4)
      }
      bufs.dirt.push(step)
    }
    ready = true
  }).catch(() => {}) // Missed footsteps stay quiet.
  /** play one step on `surface` at ctx time `at`; o.vol 0..~1.3 (how hard the step lands), o.rate extra pitch; false if not ready */
  function play(surface, o = {}) {
    // A nearby walker can borrow one idle slot without cancelling a player step.
    if(disposed || (o.neighbour && live.length >= 3))return false
    const clip=extra[surface]&&contacts?.take(surface)
    const S=clip?{rate:1,vol:extra[surface]}:STEP_SPRITE[surface],list=bufs[surface]
    if(!clip&&(!ready||!list?.length))return false
    let i
    if(!clip){
      i=Math.floor(Math.random()*list.length)
      if(list.length>1&&i===last[surface])i=(i+1+Math.floor(Math.random()*(list.length-1)))%list.length
      last[surface]=i
    }
    while (live.length >= 4) { const a = live.shift(); try { a.stop() } catch (e) {} } // at a run two steps overlap at most; never let a burst pile up
    if(surface!=='wet'&&!o.neighbour)foot = -foot
    const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = clip?.buffer || list[i]
    s.playbackRate.value = S.rate * (o.rate || 1) * (0.97 + Math.random() * 0.06) * (foot > 0 ? 1 : 0.985) // the two feet land a hair differently
    g.gain.value = S.vol * (o.vol ?? 1) * (0.88 + Math.random() * 0.12)
    s.connect(g); let tail = g
    if (ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = o.pan ?? 0.06 * foot; g.connect(p); tail = p }
    tail.connect(out)
    s.contactAt=Math.max(ctx.currentTime,o.at??ctx.currentTime)
    if(clip)s.start(s.contactAt,clip.offset,clip.duration)
    else s.start(s.contactAt)
    live.push(s)
    s.onended = () => { const k = live.indexOf(s); if (k >= 0) live.splice(k, 1); s.disconnect(); g.disconnect(); if (tail !== g) tail.disconnect() }
    return true
  }
  function silence(pendingOnly=false){
    for(const source of [...live])if(!pendingOnly||source.contactAt>ctx.currentTime)source.stop()
  }
  return {play,wet:o=>play('wet',o),load,silence,get ready(){return ready},dispose(){
    disposed=true;controller.abort();silence();ready=false
    for(const key in bufs)delete bufs[key]
  }}
}
