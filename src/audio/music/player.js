// Music player (lazy chunk, loaded a few seconds after the first gesture). ambient.js calls setScene() + schedule()
// at 10 Hz. It only ever plays the approved recordings: when one cannot start there is quiet, then another try.
//
//   deck (one per song; two while crossfading) ─► tone (lowpass: rain) ─► duck ─► out
import { openStream } from './stream.js'
const XF = 1.6 // crossfade between places: seconds the incoming piece takes to come in (eased)
const FADE_OUT = 1.4 // ...and the outgoing one to go out (eased), overlapping the incoming fade-in
const FADE_STEPS = 14 // linear ramp segments per eased fade (a plain ramp chain works on every browser; no curve events)
const WARM_MS = 4000 // idle time in a place before the other place's recording is decoded in the background
/** an eased fade as ramp segments from `from` to `to`: out = cos (equal power, so the two overlapping pieces keep the loudness), in = sin */
export function fadeShape(from, to, steps = FADE_STEPS) {
  const out = to < from, pts = []
  for (let i = 1; i <= steps; i++) { const x = i / steps, k = out ? 1 - Math.cos(x * Math.PI / 2) : Math.sin(x * Math.PI / 2); pts.push([x, i === steps ? to : from + (to - from) * k]) }
  return pts
}
const easeParam = (p, t, dur, from, to) => { for (const [x, v] of fadeShape(from, to)) p.linearRampToValueAtTime(v, t + dur * x) }
const PLACES = ['outdoor', 'house', 'museum', 'train']
const RETRY = [10, 20, 40, 60] // seconds of quiet after a song fails to start, longer each time

// moods: { [mood]: [recording ids] } - the songs a place can play: 'outdoor' (day), 'outdoor:rain', 'outdoor:night'
// (rain wins over night). A place with no list plays its own recording (recordings[loc]). Entering a mood plays the next
// song in its list, and a song that has played through once hands over to the next one (eased, as at a door).
const ROTATE_LEAD = 40 // seconds before a song ends that the next one in its mood starts loading
export function createMusic(ctx, out, { recordings = {}, moods = {}, streams = false, slots, director = null, warmMs = WARM_MS } = {}) {
  const G = (v = 1) => { const g = ctx.createGain(); g.gain.value = v; return g }
  const F = (type, f, Q = 0.7) => { const x = ctx.createBiquadFilter(); x.type = type; x.frequency.value = f; x.Q.value = Q; return x }
  const tone = F('lowpass', 16000, 0.5), duck = G(1); tone.connect(duck); duck.connect(out)
  const decks = [], stats = { decks: 0, failed: 0 }
  const scene = { loc: 'outdoor', period: 'day', rain: 0, orbit: 0 }
  let requestedLoc = null, requestedId = null, recording = null
  // ---- moods: which song for this place / weather / time ----
  let rainOn = false, curMood = null, want = null, holdUntil = 0
  const ROT = {} // mood -> index of the song it played last
  const listOf = (mood) => moods[mood]?.length ? moods[mood] : [mood.split(':')[0]]
  const peek = (mood) => { const l = listOf(mood); return l[((ROT[mood] ?? (mood.includes(':') ? Math.floor(Math.random() * l.length) - 1 : -1)) + 1) % l.length] }
  const pick = (mood) => { const l = listOf(mood), id = peek(mood); ROT[mood] = l.indexOf(id); return id }
  function moodOf(loc) {
    if (loc !== 'outdoor') return loc
    rainOn = rainOn ? (scene.rain || 0) > 0.2 : (scene.rain || 0) > 0.5 // hysteresis: a passing drizzle doesn't flip the song back and forth
    if (rainOn && moods['outdoor:rain']?.length) return 'outdoor:rain'
    if (scene.period === 'night' && moods['outdoor:night']?.length) return 'outdoor:night'
    return 'outdoor'
  }
  let cur = null, disposed = false, tries = 0, retryAt = 0

  // ---- decks ----
  function deck(id, t, fadeIn, track, eased = false) {
    const g = G(0); g.connect(tone)
    g.gain.setValueAtTime(0, t)
    if (eased) easeParam(g.gain, t, fadeIn, 0, track.gain ?? 1); else g.gain.linearRampToValueAtTime(track.gain ?? 1, t + fadeIn)
    if (track.stream) {
      const eq = recordings[id].eq
      const filter = eq && F('peaking', eq.frequency, eq.Q)
      if (filter) {
        filter.gain.value = eq.gainDb
        filter.connect(g)
      }
      track.stream.connect(filter || g)
      const d = { id, want: id, g, filter, stream: track.stream, end: Infinity }
      decks.push(d)
      return d
    }
    const source = ctx.createBufferSource()
    source.buffer = track.buffer; source.loop = true
    source.connect(g); source.start(t)
    const d = { id, want: id, g, source, end: Infinity, t0: t, dur: track.buffer.duration || Infinity }
    decks.push(d); return d
  }
  function fadeOut(d, t) {
    // anchor at what the gain is right now: cancelAndHoldAtTime leaves the ramp starting from the deck's old fade-in endpoint
    // (long past), so the gain used to fall almost to zero at once. Read the value first, drop everything scheduled, pin it, then ease down.
    const p = d.g.gain, v0 = p.value
    p.cancelScheduledValues(t); p.setValueAtTime(v0, t)
    easeParam(p, t, FADE_OUT, v0, 0); d.end = t + FADE_OUT + 0.05
    d.source?.stop(d.end)
  }
  function disconnect(d) {
    d.stream?.close()
    d.source?.disconnect()
    d.filter?.disconnect()
    d.g.disconnect()
  }

  // Keep only the requested load and the buffers used by the active or fading decks, plus (WARM) the other place's recording,
  // decoded in the background once she has settled, so crossing a door finds it ready and the song switches with no gap.
  const WARM = {} // id -> { controller, promise, buffer, failed }
  let warmTimer = 0
  const fetchDecode = (track, controller) => fetch(track.url, { signal: controller.signal }).then(res => {
    if (!res.ok) throw new Error(`Music request failed (${res.status})`)
    return res.arrayBuffer()
  }).then(data => ctx.decodeAudioData(data))
  function loadRecording(track, id) {
    recording?.stream?.close()
    recording?.controller.abort()
    recording = null
    if (!track) return
    const controller = new AbortController()
    const request = recording = { controller, buffer: null, failed: false, gain: 10 ** (track.gainDb / 20) }
    if (streams) {
      const failed = () => {
        request.failed = true
        if (cur?.stream && cur.stream === request.stream) {
          cur.failed = true
          if (requestedId === id) holdUntil = 0
        }
      }
      try { request.stream = openStream(ctx, track.url, failed, undefined, !director, slots, track.startAt) } catch { failed() }
      return
    }
    const w = WARM[id]
    if (w && !w.failed) { // adopt the background decode (ready now, or still in flight)
      delete WARM[id]
      if (w.buffer) request.buffer = w.buffer
      else w.promise.then(buffer => { if (recording === request) request.buffer = buffer }).catch(() => { if (recording === request) request.failed = true })
      return
    }
    const pre = track.take && track.take() // decoded ahead of time (ambient.js preloadMusic); falls back to a fresh fetch
    ;(pre ? pre.catch(() => fetchDecode(track, controller)) : fetchDecode(track, controller)).then(buffer => {
      if (recording === request) request.buffer = buffer
    }).catch(() => { if (recording === request) request.failed = true })
  }
  // what may be wanted next: the other place's song, and at dusk the first night song (rain and the next song in a mood load when needed)
  const warmable = () => [...new Set([peek(requestedLoc === 'house' ? (moods['outdoor'] || recordings.outdoor ? 'outdoor' : 'house') : 'house'),
    ...(requestedLoc === 'outdoor' && scene.period === 'evening' && moods['outdoor:night']?.length ? [peek('outdoor:night')] : [])])]
    .filter(id => recordings[id] && id !== cur?.id && !WARM[id])
  function warmOther() {
    warmTimer = 0
    if (disposed || !cur?.source) return
    if (decks.length > 1 || (recording && !recording.buffer && !recording.failed)) { warmTimer = setTimeout(warmOther, warmMs); return } // still crossfading / loading: not idle yet
    for (const id of warmable()) {
      const controller = new AbortController(), w = WARM[id] = { controller, buffer: null, failed: false, promise: null }
      w.promise = fetchDecode(recordings[id], controller)
      w.promise.then(buffer => { w.buffer = buffer }, () => { w.failed = true })
    }
  }
  /** where she is + how the world sounds: { loc: outdoor|house|museum|train, period: day|evening|night, season, rain 0..1, orbit 0|1 } */
  function setScene(s, now = ctx.currentTime) {
    Object.assign(scene, s); const loc = PLACES.includes(scene.loc) ? scene.loc : 'outdoor', mood = moodOf(loc)
    if (director) {
      // Advance only once, even if the next stream takes several ticks to start.
      // A repeated cue (e.g. train) also needs a fresh player on the other slot.
      const rotate = cur?.stream && !cur.failed && cur.want === want &&
        (cur.stream.ended || cur.stream.remaining <= (recordings[cur.id].tail ?? 0) + FADE_OUT + .5)
      if (rotate) {
        cur.want = null
        requestedId = null
      }
      want = director.next(scene, now, rotate)
      if (cur?.stream?.ended) {
        disconnect(cur)
        decks.splice(decks.indexOf(cur), 1)
        cur = null
      }
    } else if (mood !== curMood) { curMood = mood; want = pick(mood); holdUntil = 0 }
    const id = want
    const wet = loc === 'outdoor' ? scene.rain || 0 : 0
    tone.frequency.setTargetAtTime(16000 - 12500 * wet, now, .8)
    duck.gain.setTargetAtTime((scene.focus ?? 1)*(1 - .32*wet)*(scene.orbit ? .75 : 1), now, (scene.focus ?? 1) < 1 ? .12 : .5)
    if (cur?.failed) { disconnect(cur); decks.splice(decks.indexOf(cur), 1); cur = null; missed(now) } // it broke off part way
    if (streams && decks.some(d => d !== cur && (d.stream || now < d.end))) return
    if (requestedLoc !== loc || requestedId !== id) {
      if (cur?.want !== id && now < retryAt) return
      requestedLoc = loc; requestedId = id
      loadRecording(cur?.want === id ? null : recordings[id], id)
    }
    if (cur?.want !== id && now >= holdUntil) {
      const track = recording?.buffer || recording?.stream?.ready ? recording : null
      if (!track) {
        if (recording && !recording.failed) return
        if (cur && cur.loc === loc && !director) cur.want = id // a missing mood song: keep what's playing here
        else {
          if (cur && !director) { fadeOut(cur, now); cur = null }
          if (recording) missed(now)
        }
        return
      }
      tries = 0; retryAt = 0
      if (cur) { fadeOut(cur, now); cur = deck(id, streams ? now : now + 0.1, streams ? FADE_OUT : XF, track, true) } // eased crossfade: the old one out over FADE_OUT while the new one comes in
      else cur = deck(id, now + 0.1, 1.6, track) // a recording fades in quickly so the song is there as the house appears
      cur.want = id; cur.loc = loc
      if (track.stream) recording = null // ownership passed to the deck
    }
    if (!streams && !warmTimer && cur?.source && warmable().length) warmTimer = setTimeout(warmOther, warmMs) // idle in a place: get the other recording ready
  }
  // Quiet for a while, then ask for a song again.
  function missed(now) {
    stats.failed++
    retryAt = now + RETRY[Math.min(tries++, RETRY.length - 1)]
    recording?.stream?.close()
    recording = null
    requestedId = null
  }
  function schedule() {
    const now = ctx.currentTime
    // a song that has nearly played through hands over to the next one in its mood (loaded now, switched as it ends)
    if (!director && cur?.stream && !cur.failed && cur.want === want && listOf(curMood).length > 1 && cur.stream.remaining <= FADE_OUT && !recording?.failed) want = pick(curMood)
    if (cur?.source && cur.want === want && listOf(curMood).length > 1 && now > cur.t0 + cur.dur - ROTATE_LEAD) { want = pick(curMood); holdUntil = cur.t0 + cur.dur - FADE_OUT }
    for (let i = decks.length - 1; i >= 0; i--) {
      const d = decks[i]
      if (now > d.end) { decks.splice(i, 1); disconnect(d) }
    }
    stats.decks = decks.length
  }
  function pause(value) {
    recording?.stream?.pause(value)
    for (const d of decks) d.stream?.pause(value)
  }
  function dispose() {
    disposed = true
    clearTimeout(warmTimer)
    for (const id in WARM) WARM[id].controller.abort()
    recording?.stream?.close()
    recording?.controller.abort()
    recording = null
    for (const d of decks) { d.source?.stop(); disconnect(d) }
    decks.length = 0
    duck.disconnect()
  }
  return { setScene, schedule, pause, dispose, stats, scene, get deck() { return cur && cur.id } }
}
