// Tiny Planet audio runtime (lazy chunk; loaded by arm.js on the first user gesture): ambience (engine.js), the
// score (music/player.js, its own chunk, a few seconds later) and the activity SFX (sfx.js + hooks.js).
// Contract (roadmap/stage-b-contract.md): startAudio({ getListener, getZones }) -> { setVolume, setMusic, setSfx, mute, dispose, sfx }
// Extra: getAudioSettings() -> { volume, music, sfx, muted } (for <SettingsPanel value>), onAudioSettings(fn) -> unsubscribe.
import { directional, spatial, focus } from './spatial.js'
import { R } from '../world.js'
import { marketAmbience } from './market.js'
import { beeHum } from './bees.js'
import { buildGraph } from './engine.js'
import { zonesAt, defaultListener } from './zones.js'
import { createSfx } from './sfx.js'
import { activityBank } from './activities.js'
import { hookGame } from './hooks.js'
import { createSteps } from './steps.js'
import { createPip, pipNear } from './pip.js'
import { createMochi, mochiNear } from './mochi.js'
import { DEFAULT_SEASON } from '../systems/seasonMode.js'

const KEY = 'tp-audio', MUSIC_DELAY = 3000, TICK_MS = 100
const MUSIC_LEVEL = 1.4, AMB_LEVEL = 0.9, SFX_LEVEL = 1.8 // the score sits under the ambience; SFX a touch forward
let SET = { volume: 0.8, music: 0.7, sfx: 0.8, muted: false }
try { SET = { ...SET, ...JSON.parse(localStorage.getItem(KEY) || '{}') } } catch (e) {}
const subs = new Set()
const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(SET)) } catch (e) {} for (const f of subs) f({ ...SET }) }
export const getAudioSettings = () => ({ ...SET })
export const onAudioSettings = (f) => { subs.add(f); return () => subs.delete(f) }
const c01 = (v) => Math.max(0, Math.min(1, +v || 0))

/** listener -> the score's scene: where she is (loc), time of day, season, rain */
export function sceneFor(L, Z) {
  const n = Z.night ?? L.night ?? 0, T = typeof window !== 'undefined' && window.__T
  return { loc: L.loc || (L.inside ? 'house' : 'outdoor'), period: n > 0.6 ? 'night' : n > 0.15 ? 'evening' : 'day', season: L.season || (T && T.season) || DEFAULT_SEASON, rain: Z.rain || 0, orbit: L.mode === 'orbit' ? 1 : 0 }
}

// Recordings per place. The first one is fetched + decoded during the title's iris (preloadMusic), so the song can
// start as soon as the house is revealed instead of seconds later.
const TRACKS = {
  // Match each recording's integrated loudness to the score it replaces.
  house: { url: new URL('./music/tracks/sunlit-hearthside-tales.mp3', import.meta.url).href, gainDb: -4.9 },
  outdoor: { url: new URL('./music/tracks/sunlit-valley-stroll.mp3', import.meta.url).href, gainDb: -7.9 },
  // the other outdoor songs, each matched to the same loudness as sunlit-valley-stroll (-22.8 LUFS after its gain)
  sunny: { url: new URL('./music/tracks/sunny-hollow-trail.mp3', import.meta.url).href, gainDb: -7.1 },
  misty: { url: new URL('./music/tracks/misty-hollow-stroll.mp3', import.meta.url).href, gainDb: -9.0 },
  puddle: { url: new URL('./music/tracks/puddlepath-serenade.mp3', import.meta.url).href, gainDb: -5.2 },
  glade: { url: new URL('./music/tracks/luminous-glade.mp3', import.meta.url).href, gainDb: -5.6 },
  firefly: { url: new URL('./music/tracks/firefly-hollow.mp3', import.meta.url).href, gainDb: -5.2 },
}
// which songs play outside: day (and evening) on dry days, any time it rains, and at night (music/player.js moods)
const MOODS = { outdoor: ['outdoor', 'sunny'], 'outdoor:rain': ['misty', 'puddle'], 'outdoor:night': ['glade', 'firefly'] }
let PRE = null
// Warm only code. The media element owns the compressed stream after reveal.
export function preloadMusic() {
  if (!PRE && SET.music > 0) PRE = import('./music/player.js')
}
let API = null
export function startAudio(opts = {}) {
  if (API) return API
  const t0 = performance.now()
  let ctx = opts.ctx
  if (!ctx) try { ctx = new (window.AudioContext || window.webkitAudioContext)() } catch (e) { return (API = { setVolume() {}, setMusic() {}, setSfx() {}, mute() {}, dispose() {}, sfx() { return false } }) }
  const E = buildGraph(ctx, undefined, true), getL = opts.getListener || defaultListener, getZ = opts.getZones || zonesAt
  const dog = directional(ctx, E.buses.animals), cat = directional(ctx, E.buses.animals)
  const crowd = directional(ctx, E.amb)
  const position = (source, range, L = getL()) => L.inside ? { gain: 0, pan: 0 } : spatial(L.n, source, L.right, R, range)
  const market = marketAmbience(ctx, crowd.input), bees = beeHum(ctx, E.wildlife)
  const S = createSfx(ctx, E.sfx, E.buses); S.steps = createSteps(ctx, E.buses.footsteps); S.pip = createPip(ctx, dog.input); S.mochi = createMochi(ctx, cat.input); const H = hookGame(S) // S.steps: her recorded footsteps (a small sprite, fetched now)
  const D = window.__audio = { ctx, E, S, H, ticks: 0, tickMs: 0, tickMax: 0, buildMs: 0, mix: null, music: null, scene: null }
  // act.js blip(kind) asks play() first; anything else can call __tpAudio.sfx(name, { delay, vol, rate, pan })
  // pip(kind): Pip's recorded 'woof' (gentle) or 'bark' (happy), at his distance from her (synthesized bark until the sprite loads)
  const pip = (kind, o = {}) => { const near = pipNear(getL(), window.__dog), vol = (o.vol ?? 1) * near; if (vol <= 0.01) return true
    return S.pip.play(kind, { ...o, vol }) || S.play('bark', { ...o, vol: vol * (kind === 'woof' ? 0.7 : 1) }) }
  // mochi(kind): Mochi's recorded 'meow' or 'mew' at her distance from her (synthesized meow until the sprite loads)
  const mochi = (kind, o = {}) => { const vol = (o.vol ?? 1) * mochiNear(window.__home, window.__cat); if (vol <= 0.01) return true
    return S.mochi.play(kind, { ...o, vol }) || S.play('meow', { ...o, vol: vol * (kind === 'mew' ? 0.6 : 1), rate: kind === 'mew' ? 1.25 : 1 }) }
  const bank=activityBank(ctx,E.sfx,()=>!SET.muted&&SET.volume>0&&SET.sfx>0&&!document.hidden)
  function fx(name, o) {
    if (!o?.source) return S.play(name, o)
    const { gain, pan } = position(o.source, o.range)
    return gain > 0 && S.play(name, { ...o, pan, vol: gain * (o.vol ?? 1) })
  }
  window.__tpAudio = { position, activity:bank.play, applyLayers: E.applyLayers, wildlife: E.wildlife, ctx, sfx: E.sfx, play: (kind) => H.act(kind), fx, pip, mochi, roofChirp: E.roofChirp }
  S.warm()

  const applyMaster = (tc = 0.25) => {
    const on = !SET.muted && SET.volume > 0 && !document.hidden
    E.master.gain.setTargetAtTime(on ? SET.volume * AMB_LEVEL : 0, ctx.currentTime, tc)
    E.music.gain.setTargetAtTime(SET.music * MUSIC_LEVEL, ctx.currentTime, 0.6)
    M?.pause(!on || !SET.music)
    if(!on||!SET.sfx)bank.silence()
    E.sfx.gain.setTargetAtTime((SET.sfx ?? 0.8) * SFX_LEVEL, ctx.currentTime, 0.1)
    // 'interrupted' (iOS: call, Siri, lock screen) needs a resume too; arm.js retries on the next tap if this one is refused
    if (on) { if (ctx.state !== 'running' && ctx.state !== 'closed') ctx.resume().catch(() => {}) } else { clearTimeout(sus); sus = setTimeout(() => { if (SET.muted || document.hidden || !SET.volume) ctx.suspend().catch(() => {}) }, 800) }
  }
  let sus = 0

  // ---- the score: its own lazy chunk; recordings load when their scene is requested ----
  let M = null, loading = false
  const loadMusic = () => {
    if (M || loading || opts.music === false || !(SET.music > 0)) return
    loading = true
    ;(PRE || import('./music/player.js')).then(m => {
      if (!API || window.__audio !== D) return
      const streams = typeof Audio === 'function' && !!ctx.createMediaElementSource
      M = D.music = m.createMusic(ctx, E.music, { moods: MOODS, recordings: streams ? TRACKS : {}, streams })
    })
  }
  // preloaded during the reveal: the song starts right away; otherwise wait a moment so the score never competes with boot
  const musicT = setTimeout(loadMusic, opts.musicDelay ?? (PRE ? 0 : MUSIC_DELAY))

  // ---- 10 Hz mix update (no per-frame work) ----
  const tick = () => {
    const s = performance.now()
    if (ctx.state === 'running') {
      const L = getL(), Z = getZ(L), now = ctx.currentTime
      const outdoors = !L.inside && L.mode !== 'orbit' && !SET.muted && SET.volume > 0 && !document.hidden
      dog.move(position(window.__dog?.n, Infinity, L).pan)
      const h = window.__home
      cat.move(h?.inside && h.hp && window.__cat ? .75*Math.tanh((window.__cat.x-h.hp.x)*1.5) : 0)
      crowd.move((Z.marketPan || 0)*.6)
      market.update(outdoors && E.amb.gain.value > 0.001 ? (Z.market || 0) * (window.__talk?.open ? 0.35 : 1) : 0)
      bees.update(outdoors ? (Z.bees || 0) * (window.__talk?.open ? 0.35 : 1) : 0)
      if (built) { const mix = mixFor(L, Z); E.setMix(mix); E.schedule(now + 0.6); D.mix = mix
        try { H.tick(L, Z, now) } catch (e) { D.hookErr = e } }
      if (M && SET.music > 0 && !document.hidden && !SET.muted && SET.volume > 0) { const sc = D.scene = sceneFor(L, Z); sc.focus = focus(window.__talk?.open, window.__fishSt); M.setScene(sc, now); M.schedule(now + 0.6) }
    }
    D.ticks++; D.tickMs = performance.now() - s; if (D.ticks > 1 && D.tickMs > D.tickMax) D.tickMax = D.tickMs
  }
  // the score ticks at once (the song must not wait on the ambience); the ambient layers join once their staged build is done
  let built = false; E.ready.then(() => { built = true })
  const iv = setInterval(tick, TICK_MS)
  const vis = () => applyMaster(0.15)
  document.addEventListener('visibilitychange', vis); addEventListener('pageshow', vis) // pageshow: back/forward-cache restore (iOS)
  window.__tpAudioWant = () => !SET.muted && SET.volume > 0 && !document.hidden // arm.js: may a tap wake the context?
  applyMaster(0.5)
  D.buildMs = performance.now() - t0; E.ready.then(() => { D.readyMs = performance.now() - t0 })

  API = {
    setVolume(v) { SET.volume = c01(v); persist(); applyMaster() },
    setMusic(v) { SET.music = c01(v); persist(); if (SET.music > 0) loadMusic(); applyMaster() },
    setSfx(v) { SET.sfx = c01(v); persist(); applyMaster() },
    mute(b = true) { SET.muted = !!b; persist(); applyMaster() },
    sfx: fx,
    get settings() { return { ...SET } },
    dispose() { S.dispose(); bank.dispose(); clearInterval(iv); clearTimeout(musicT); clearTimeout(sus); document.removeEventListener('visibilitychange', vis); removeEventListener('pageshow', vis); window.__tpAudioWant = null; if (M) M.dispose(); market.dispose(); bees.dispose(); E.dispose(); chip && chip.remove(); ctx.close().catch(() => {}); API = null; window.__audio = null; window.__tpAudio = null },
  }
  let chip = null
  if (opts.chip !== false) import('./chip.js').then(m => { if (API) chip = m.mountChip(API, getAudioSettings, onAudioSettings) })
  return API
}

/** listener + zones -> layer mix (0..1). Exported for previews/tests. */
export function mixFor(L, Z) {
  const night = Z.night, day = 1 - night, inside = L.inside ? 1 : 0, orbit = L.mode === 'orbit' ? 1 : 0, out = (1 - inside) * (1 - orbit)
  // The museum keeps its roof ambience. A house is quiet even mid-camera change.
  const house = L.loc === 'house' || (inside && !L.loc)
  const rain = Z.rain || 0, dry = 1 - 0.85 * rain // Stage C: birds shelter and crickets hush while it rains
  return {
    // (peak / sea: the reworked planet's summit and shore, reusing the wind, birds and lake-lap layers; 0 when absent)
    wind: (orbit ? 0.75 : inside ? 0 : 0.32 + 0.55 * Math.max(Z.hill, Z.peak || 0) + 0.12 * Math.max(Z.lake, Z.sea || 0)) * (1 + 0.25 * rain),
    windTone: orbit ? 0.9 : Math.max(Z.hill, Z.peak || 0),
    birds: dry * day * (inside ? 0.35 : out) * (0.25 + 0.75 * Math.max(Z.forest, 0.55 * Z.village, 0.6 * Z.meadow, 0.7 * (Z.peak || 0))),
    coo: Z.meadow > 0.4 || Z.village > 0.4,
    insects: (1 - 0.7 * rain) * night * (inside ? 0.4 : out) * (0.55 + 0.45 * Math.max(Z.meadow, Z.forest, 0.6)),
    rain: house ? 0 : rain * (orbit ? 0.35 : inside ? 0.5 : 1),
    roof: house ? rain * 0.32 : rain * inside,
    quietRain: house,
    river: out * Z.river, bubbles: out * Z.river * 0.9, lake: out * Math.max(Z.lake, Z.sea || 0),
    muffle: inside ? 0.12 : 1,
    // Stage C train: proximity (orbit = distant toy, indoors = faint), speed 0..1, riding = she's aboard (closer, louder)
    train: (Z.riding ? 1 : (Z.train || 0)) * (orbit ? 0.3 : inside ? 0.25 : 1), trainSpeed: Z.trainSpeed || 0, ...(Z.rail?{rail:Z.rail}:{}), riding: Z.riding ? 1 : 0,
  }
}
