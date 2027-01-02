// node --test tests/unit — the place-to-place music switch: fadeOut anchors on the CURRENT gain and eases down in ~1.4 s while the
// incoming song eases in (no near-instant drop, no dip), and the other place's recording is decoded in the background while idle.
import test from 'node:test'; import assert from 'node:assert/strict'
import { createDirector } from '../../src/audio/music/director.js'
import { createMusic, fadeShape } from '../../src/audio/music/player.js'
import { openStream } from '../../src/audio/music/stream.js'

// an AudioContext mock whose AudioParams really evaluate their automation timeline (set / linear ramp / cancel), like the browser's
function mockCtx() {
  const ctx = { currentTime: 0, sampleRate: 48000, gains: [], sources: [], decoded: 0 }
  const param = (v0 = 0) => {
    let ev = [], init = v0
    const at = (T) => { // value at T: the last event <= T, ramping toward the next ramp event (starting from the previous event's time + value)
      let prev = null, next = null
      for (const e of ev) { if (e.t <= T) { if (!prev || e.t >= prev.t) prev = e } else if (!next || e.t < next.t) next = e }
      const pv = prev ? prev.v : init, pt = prev ? prev.t : 0
      if (next && next.ramp) return pv + (next.v - pv) * (T - pt) / (next.t - pt)
      return pv
    }
    const p = { events: ev, at, setValueAtTime(v, t) { ev.push({ t, v }) }, linearRampToValueAtTime(v, t) { ev.push({ t, v, ramp: true }) }, exponentialRampToValueAtTime() {}, setTargetAtTime() {},
      cancelScheduledValues(t) { ev = ev.filter(e => e.t < t); p.events = ev }, cancelAndHoldAtTime() { throw new Error('fadeOut must not use cancelAndHoldAtTime') } }
    Object.defineProperty(p, 'value', { get: () => at(ctx.currentTime), set: (v) => { init = v } })
    p.value = v0; return p
  }
  const node = (x = {}) => ({ connect() {}, disconnect() {}, ...x })
  const src = (x) => { const n = node({ ...x, start(t) { n.t0 = t }, stop(t) { n.t1 = t }, onended: null }); ctx.sources.push(n); return n }
  Object.assign(ctx, {
    createGain: () => { const g = node({ gain: param(1) }); ctx.gains.push(g); return g }, createBiquadFilter: () => node({ frequency: param(), Q: param(), type: '' }), createStereoPanner: () => node({ pan: param() }),
    createConvolver: () => node({ buffer: null }), createPeriodicWave: () => ({}),
    createBuffer: (ch, n, sr) => { const d = [...Array(ch)].map(() => new Float32Array(n)); return { duration: n / sr, length: n, sampleRate: sr, getChannelData: (i) => d[i] } },
    createBufferSource: () => src({ buffer: null, playbackRate: param(1) }), createOscillator: () => src({ frequency: param(), detune: param(), setPeriodicWave() {} }),
    decodeAudioData: async () => { ctx.decoded++; return ctx.createBuffer(2, 480, 48000) },
  })
  return ctx
}
const tick = (n = 3) => new Promise(r => setTimeout(r, n))
async function setup() {
  const ctx = mockCtx(), fetched = []
  const realFetch = globalThis.fetch
  globalThis.fetch = async (url) => { fetched.push(String(url)); return { ok: true, arrayBuffer: async () => new ArrayBuffer(8) } }
  const rec = (name, gainDb) => ({ url: name, gainDb, take: () => null })
  const M = createMusic(ctx, ctx.createGain(), { warmMs: 0, recordings: { outdoor: rec('outdoor.mp3', -7.9), house: rec('house.mp3', -4.9) } })
  const scene = (loc, t) => { ctx.currentTime = t; M.setScene({ loc, period: 'day', season: 'spring', rain: 0, orbit: 0 }, t) }
  return { ctx, M, fetched, scene, done: () => { globalThis.fetch = realFetch; M.dispose() } }
}
const deckGains = (ctx) => ctx.gains.filter(g => g.gain.events[0] && g.gain.events[0].v === 0 && g.gain.events[0].t >= 0 && g.gain.events.length >= 2)

test('fadeShape: eased, equal-power pairs, exact end points, monotonic', () => {
  const o = fadeShape(0.57, 0), i = fadeShape(0, 0.57)
  assert.equal(o.at(-1)[1], 0); assert.equal(i.at(-1)[1], 0.57); assert.equal(o.at(-1)[0], 1)
  for (let k = 1; k < o.length; k++) { assert.ok(o[k][1] <= o[k - 1][1] && i[k][1] >= i[k - 1][1]) }
  for (let k = 0; k < o.length; k++) assert.ok(Math.abs((o[k][1] / 0.57) ** 2 + (i[k][1] / 0.57) ** 2 - 1) < 1e-9, 'out and in roughly equal-power at matching points')
  assert.ok(o[0][1] > 0.57 * 0.95, 'starts gently: the first step barely moves')
})

test('player: a place switch eases the old song out from its CURRENT gain over ~1.4 s while the new one comes in', async () => {
  const { ctx, M, scene, done } = await setup()
  try {
    scene('outdoor', 0); await tick(); scene('outdoor', 0.1); assert.equal(M.deck, 'outdoor')
    const out = deckGains(ctx)[0].gain, v0 = 10 ** (-7.9 / 20)
    ctx.currentTime = 20; assert.ok(Math.abs(out.value - v0) < 1e-6, 'settled at the recording gain')
    scene('house', 20); await tick(); scene('house', 20) // the switch happens on the tick after the song is ready (warm: at once)
    assert.equal(M.deck, 'house'); const inn = deckGains(ctx)[1].gain
    // the outdoor song is NOT yanked down: a tenth of a second in it's still ~full, then eases, and is silent by ~1.4 s
    const a = (t) => out.at(t) / v0
    assert.ok(a(20.0) > 0.99 && a(20.1) > 0.95, `gentle start (${a(20.1).toFixed(3)})`)
    assert.ok(a(20.7) > 0.55 && a(20.7) < 0.85, `halfway-ish at 0.7 s (${a(20.7).toFixed(3)})`)
    assert.ok(a(21.45) < 0.001 && a(21.4) >= 0, 'gone by FADE_OUT')
    for (let t = 20; t < 21.4; t += 0.05) assert.ok(a(t + 0.05) <= a(t) + 1e-9, 'monotonic down')
    // the house song starts almost at once and overlaps; combined power never dips far (equal-power pair)
    const g = (t) => inn.at(t) / (10 ** (-4.9 / 20))
    assert.ok(g(20.05) < 0.02 && g(21.8) > 0.99, 'comes in over ~1.6 s')
    for (let t = 20.2; t <= 21.4; t += 0.1) assert.ok(a(t) ** 2 + g(t) ** 2 > 0.6, `no dip at ${(t - 20).toFixed(1)} s: ${(a(t) ** 2 + g(t) ** 2).toFixed(2)}`)
    const sched = out.events.filter(e => e.t >= 20)
    assert.deepEqual([sched[0].t, sched[0].ramp, +sched[0].v.toFixed(4)], [20, undefined, +v0.toFixed(4)], 'the first event after the switch pins the current gain (not a ramp from the old fade-in end)')
    assert.ok(sched.slice(1).every(e => e.ramp && e.t > 20 && e.t <= 21.4 + 1e-9), 'then only the eased ramp segments, all within FADE_OUT')
  } finally { done() }
})

test('player: fadeOut also anchors mid fade-in (quick door in and out): no jump, continues from where it is', async () => {
  const { ctx, M, scene, done } = await setup()
  try {
    scene('outdoor', 0); await tick(); scene('outdoor', 0.1)
    const out = deckGains(ctx)[0].gain
    ctx.currentTime = 0.9; const mid = out.value; assert.ok(mid > 0.05 && mid < 10 ** (-7.9 / 20), `mid fade-in ${mid}`)
    scene('house', 0.9); await tick(); scene('house', 0.9)
    assert.equal(M.deck, 'house'); assert.ok(Math.abs(out.at(0.9) - mid) < 1e-9 && out.at(1.0) <= mid && out.at(1.0) > mid * 0.9, 'continues from the mid-fade value (no jump up or down), then eases out')
    assert.ok(out.at(2.4) < 1e-6)
  } finally { done() }
})

test('why: a ramp chained to a stale event (the old cancelAndHold pattern) drops almost to zero at once', () => {
  const ctx = mockCtx(), p = ctx.createGain().gain, v0 = 0.57
  p.setValueAtTime(0, 0.1); p.linearRampToValueAtTime(v0, 1.7) // the deck's fade-in, long finished
  p.linearRampToValueAtTime(0, 22.2) // cancelAndHoldAtTime(20) found nothing to hold, then ramp(0, 20 + 2.2): starts from the stale 1.7 s event
  assert.ok(p.at(20.1) < v0 * 0.15, `old behaviour: ${(p.at(20.1) / v0).toFixed(3)} of the level a tenth of a second in`)
})

test('player: the other place\'s recording is decoded in the background while idle, so the switch has no wait', async () => {
  const { ctx, M, fetched, scene, done } = await setup()
  try {
    scene('outdoor', 0); await tick(); scene('outdoor', 0.1); assert.equal(M.deck, 'outdoor')
    assert.deepEqual(fetched, ['outdoor.mp3'], 'only the current place so far')
    scene('outdoor', 0.2); await tick(20)
    assert.deepEqual(fetched, ['outdoor.mp3', 'house.mp3'], 'the house track was fetched + decoded while idle in the garden')
    const decoded = ctx.decoded
    scene('house', 30); assert.equal(M.deck, 'house', 'switched in the same tick: nothing to wait for')
    await tick(20); assert.equal(ctx.decoded, decoded, 'no second decode of the house track'); assert.deepEqual(fetched.filter(u => u === 'house.mp3').length, 1)
    // and the garden track becomes the "other" one to keep warm once she has settled in the house
    ctx.currentTime = 40; M.schedule(40.6) // the faded garden deck is gone
    scene('house', 40); await tick(20); scene('house', 40.1); await tick(20)
    assert.equal(fetched.filter(u => u === 'outdoor.mp3').length, 2, 'outdoor re-warmed for the way back')
  } finally { done() }
})

test('player: switching before the background decode has finished just waits for that decode (no duplicate fetch)', async () => {
  const ctx = mockCtx(), fetched = []; let release
  const realFetch = globalThis.fetch
  globalThis.fetch = async (url) => { fetched.push(String(url)); if (url === 'house.mp3') await new Promise(r => { release = r }); return { ok: true, arrayBuffer: async () => new ArrayBuffer(8) } }
  const M = createMusic(ctx, ctx.createGain(), { warmMs: 0, recordings: { outdoor: { url: 'outdoor.mp3', gainDb: -7.9, take: () => null }, house: { url: 'house.mp3', gainDb: -4.9, take: () => null } } })
  try {
    const sc = (loc, t) => { ctx.currentTime = t; M.setScene({ loc, period: 'day', season: 'spring', rain: 0, orbit: 0 }, t) }
    sc('outdoor', 0); await tick(); sc('outdoor', 0.1); sc('outdoor', 0.2); await tick(20) // house warm-up now in flight
    sc('house', 5); assert.equal(M.deck, 'outdoor', 'still waiting for the decode, old song keeps playing'); release(); await tick(20); sc('house', 5.1)
    assert.equal(M.deck, 'house'); assert.equal(fetched.filter(u => u === 'house.mp3').length, 1)
  } finally { globalThis.fetch = realFetch; M.dispose() }
})

// moods: outside, the song depends on the weather and the time (ambient.js MOODS)
function moodSetup() {
  const ctx = mockCtx(), fetched = [], realFetch = globalThis.fetch
  globalThis.fetch = async (url) => { fetched.push(String(url)); return { ok: true, arrayBuffer: async () => new ArrayBuffer(8) } }
  ctx.decodeAudioData = async () => { ctx.decoded++; return ctx.createBuffer(2, 48000 * 180, 48000) } // a 3-minute song
  const rec = (id) => ({ url: id + '.mp3', gainDb: -6, take: () => null })
  const ids = ['house', 'outdoor', 'sunny', 'misty', 'puddle', 'glade', 'firefly']
  const M = createMusic(ctx, ctx.createGain(), { warmMs: 1e6, recordings: Object.fromEntries(ids.map(i => [i, rec(i)])),
    moods: { outdoor: ['outdoor', 'sunny'], 'outdoor:rain': ['misty', 'puddle'], 'outdoor:night': ['glade', 'firefly'] } })
  const go = async (t, sc) => { ctx.currentTime = t; M.setScene({ loc: 'outdoor', period: 'day', season: 'spring', rain: 0, orbit: 0, ...sc }, t); await tick(); M.setScene({}, t); M.schedule(t + 0.6) }
  return { ctx, M, fetched, go, done: () => { globalThis.fetch = realFetch; M.dispose() } }
}

test('moods: the day song outside, a rain song when it rains, a night song at night, the day songs again after', async () => {
  const { M, go, done } = moodSetup()
  try {
    await go(0); assert.equal(M.deck, 'outdoor', 'the first song outside is still sunlit-valley-stroll')
    await go(10, { rain: 0.8 }); assert.ok(['misty', 'puddle'].includes(M.deck), `rain: ${M.deck}`)
    await go(20, { rain: 0.3 }); assert.ok(['misty', 'puddle'].includes(M.deck), 'the rain song holds while the rain eases (hysteresis)')
    await go(30, { rain: 0.8, period: 'night' }); assert.ok(['misty', 'puddle'].includes(M.deck), 'rain wins over night')
    await go(40, { rain: 0, period: 'night' }); assert.ok(['glade', 'firefly'].includes(M.deck), `night: ${M.deck}`)
    await go(50, { period: 'day' }); assert.equal(M.deck, 'sunny', 'the next day song in turn')
    await go(60, { loc: 'house' }); assert.equal(M.deck, 'house', 'indoors unchanged')
    await go(70); assert.equal(M.deck, 'outdoor', 'and back outside, the day songs take turns')
  } finally { done() }
})

test('moods: a song that plays through hands over to the next in its mood as it ends, not before', async () => {
  const { M, go, done } = moodSetup()
  try {
    await go(0); assert.equal(M.deck, 'outdoor')
    await go(150); assert.equal(M.deck, 'outdoor', 'the next song loads in the last stretch but waits')
    await go(178); assert.equal(M.deck, 'outdoor')
    await go(178.7); assert.equal(M.deck, 'sunny', 'switches as the first ends')
  } finally { done() }
})

test('moods: a rain song that fails to load keeps the current song playing', async () => {
  const { M, go, done } = moodSetup()
  const f = globalThis.fetch; globalThis.fetch = async (url) => { if (/misty|puddle/.test(url)) return { ok: false, status: 404 }; return f(url) }
  try {
    await go(0); await go(10, { rain: 0.9 }); await go(11, { rain: 0.9 })
    assert.equal(M.deck, 'outdoor', 'no silence')
  } finally { done() }
})

test('streaming uses two slots, drops stale loads, pauses on hide and recovers from media failure', async () => {
  const real = globalThis.Audio, media = [], ctx = mockCtx()
  ctx.createMediaElementSource = () => ({ connect() {}, disconnect() {} })
  globalThis.Audio = class {
    constructor() { media.push(this); this.duration = 90; this.currentTime = 0 }
    play() { this.playing = true; return Promise.resolve() }
    pause() { this.playing = false }
    removeAttribute() { this.src = null }
    load() {}
  }
  const M = createMusic(ctx, ctx.createGain(), { streams: true, staged: false,
    recordings: { outdoor: {url:'garden',gainDb:0}, house: {url:'room',gainDb:0} } })
  const advance = (t, loc) => {
    ctx.currentTime = t
    M.setScene({loc}, t)
    M.schedule(t+.3)
    assert.ok(media.filter(m => m.src).length <= 2)
  }
  try {
    advance(0,'house')
    advance(.1,'outdoor')
    assert.equal(media[0].src, null)
    await tick()
    advance(.2,'outdoor')
    assert.equal(M.deck,'outdoor')
    M.pause(true)
    assert.equal(media[1].playing,false)
    M.pause(false)
    assert.equal(media[1].playing,true)
    advance(3,'house')
    await tick()
    advance(3.1,'house')
    assert.equal(M.deck,'house')
    advance(3.2,'outdoor')
    assert.equal(media.length,3)
    advance(5,'house')
    assert.equal(media[1].src,null)
    media[2].onerror()
    advance(5.1,'house')
    assert.equal(M.deck,null,'quiet, never a stand-in')
    assert.equal(M.stats.failed,1)
    assert.equal(ctx.decoded,0)
  } finally {
    M.dispose()
    if (real) globalThis.Audio = real
    else delete globalThis.Audio
  }
  assert.ok(media.every(m => !m.src && !m.playing))
})

test('director recovers immediately when a tick misses the overlap', async () => {
  const ctx = mockCtx(), media = [], real = globalThis.Audio
  ctx.createMediaElementSource = () => ({ connect() {}, disconnect() {} })
  globalThis.Audio = class {
    constructor() { media.push(this) }
    play() { return Promise.resolve() }
    pause() {}
    removeAttribute() { this.src = null }
    load() {}
  }
  const M = createMusic(ctx, ctx.createGain(), { streams:true, director:createDirector(),
    recordings:{ '01':{url:'theme',gainDb:0}, '02':{url:'walk',gainDb:0} } })
  function step(time) {
    ctx.currentTime = time
    M.setScene({loc:'outdoor',phase:0},time)
    M.schedule(time+.3)
  }
  try {
    step(0)
    await tick()
    step(.1)
    assert.equal(M.deck,'01')
    assert.equal(media[0].loop,false)
    media[0].ended = true
    step(42)
    assert.equal(media[0].src,null)
    assert.equal(media.length,2)
    await tick()
    step(42.1)
    assert.equal(M.deck,'02')
  } finally {
    M.dispose()
    if (real) globalThis.Audio = real
    else delete globalThis.Audio
  }
})

test('a song that cannot start leaves quiet, then is asked for again, less often each time', async () => {
  const real = globalThis.Audio, media = [], ctx = mockCtx()
  ctx.createMediaElementSource = () => ({ connect() {}, disconnect() {} })
  let broken = true
  globalThis.Audio = class {
    constructor() { media.push(this); this.duration = 90; this.currentTime = 0 }
    play() { return broken ? Promise.reject(Error('NotAllowedError')) : Promise.resolve() }
    pause() {}
    removeAttribute() { this.src = null }
    load() {}
  }
  const M = createMusic(ctx, ctx.createGain(), { streams:true, director:createDirector(), recordings:{ '01':{url:'theme',gainDb:0} } })
  const step = async t => { ctx.currentTime = t; M.setScene({loc:'outdoor',phase:0},t); M.schedule(t+.3); await tick() }
  try {
    for (let t = 0; t < 29; t += .5) await step(t)
    assert.equal(media.length,2,'once at the start, once ten seconds later')
    assert.equal(M.deck,null)
    assert.equal(ctx.sources.length,0,'nothing is synthesised to fill the gap')
    broken = false
    for (let t = 29; t < 35; t += .5) await step(t)
    assert.equal(media.length,3)
    assert.equal(M.deck,'01')
    media[2].onerror() // it breaks off part way through
    await step(36)
    assert.equal(M.deck,null)
    for (let t = 36.5; t < 48; t += .5) await step(t)
    assert.equal(M.deck,'01')
  } finally {
    M.dispose()
    if (real) globalThis.Audio = real
    else delete globalThis.Audio
  }
})

test('a frozen page does not count as a song that failed to start', t => {
  const timers = new Map()
  let id = 0, failed = 0
  t.mock.method(globalThis, 'setTimeout', f => { timers.set(++id, f); return id })
  t.mock.method(globalThis, 'clearTimeout', n => timers.delete(n))
  // After a freeze every timer that is due runs once.
  const due = () => { const now = [...timers.values()]; timers.clear(); now.forEach(f => f()) }
  const media = { play: () => new Promise(() => {}), pause() {}, removeAttribute() {}, load() {} }
  const stream = openStream(Object.assign(mockCtx(), { createMediaElementSource: () => ({ connect() {}, disconnect() {} }) }), 'song', () => failed++, () => media)
  due()
  assert.equal(failed, 0, 'one long freeze leaves the song its time to start')
  for (let i = 0; i < 11; i++) due()
  assert.equal(failed, 1, 'a song that never starts is given up')
  assert.equal(timers.size, 0)
  stream.close()
})

test('same song overlaps before its quiet tail, even with a slow second stream', async () => {
  const ctx = mockCtx(), media = [], real = globalThis.Audio
  ctx.createMediaElementSource = () => ({ connect() {}, disconnect() {} })
  globalThis.Audio = class {
    constructor() { media.push(this); this.duration = 40; this.currentTime = 0 }
    play() { return new Promise(resolve => { this.ready = resolve }) }
    pause() {}
    removeAttribute() { this.src = null }
    load() {}
  }
  const M = createMusic(ctx, ctx.createGain(), { streams:true, director:createDirector(),
    recordings:{ '18':{url:'train',gainDb:0,tail:2.7} } })
  function step(t) {
    ctx.currentTime = t
    media[0] && (media[0].currentTime = t)
    M.setScene({loc:'train'},t)
    M.schedule()
  }
  try {
    step(0)
    media[0].ready()
    await tick()
    step(.1)
    step(35)
    assert.equal(media.length,1)
    step(35.5)
    step(35.7)
    assert.equal(media.length,2)
    assert.equal(M.stats.decks,1)
    media[1].ready()
    await tick()
    step(35.8)
    assert.equal(M.stats.decks,2)
    const [a,b] = deckGains(ctx)
    for (let t=35.8; t<37.2; t+=.05)
      assert.ok(Math.abs(a.gain.at(t)**2 + b.gain.at(t)**2 - 1) < .005)
    step(37.4)
    assert.equal(M.stats.decks,1)
    assert.equal(media[0].src,null)
    assert.equal(media[1].src,'train')
  } finally {
    M.dispose()
    globalThis.Audio = real
  }
})

test('skip quiet lead-in only on initial play, never on resume', async () => {
  const media = { play() {}, pause() {}, removeAttribute() {}, load() {} }
  const ctx = mockCtx()
  ctx.createMediaElementSource = () => ({ connect() {}, disconnect() {} })
  const stream = openStream(ctx, 'peak', assert.fail, () => media, false, undefined, 1.5)
  try {
    assert.equal(media.currentTime,1.5)
    await tick()
    media.currentTime = 12
    stream.pause(true)
    stream.pause(false)
    assert.equal(media.currentTime,12)
  } finally { stream.close() }
})
