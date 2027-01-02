import { outdoor } from './outdoorIndex.js'
import { detail } from './detailIndex.js'
import { chimes, KEEP } from './chimeIndex.js'
import { fishingSounds } from './fishing.js'
import { crowdBalance, getLayers } from './layers.js'
import { localAmbience } from './localAmbience.js'
import { ruinBank, seals } from './ruins.js'
import {voyage} from './voyage.js'
import { contactBank } from './contacts.js'
import { outdoorGround } from './ground.js'
import { villageLife } from './villageLife.js'
import { foley } from './foley.js'
import { recordedReactions } from './recordedReactions.js'
import { dialogueVoice } from './dialogueVoice.js'
import { recordings } from './music/recordings.js'
import { createDirector } from './music/director.js'
// Tiny Planet audio runtime (lazy chunk; loaded by arm.js on the first user gesture): ambience (engine.js), the
// score (music/player.js, its own chunk, a few seconds later) and the activity SFX (sfx.js + hooks.js).
// Contract (roadmap/stage-b-contract.md): startAudio({ getListener, getZones }) -> { setVolume, setMusic, setSfx, mute, dispose, sfx }
// Extra: getAudioSettings() -> { volume, music, sfx, muted } (for <SettingsPanel value>), onAudioSettings(fn) -> unsubscribe.
import { directional, spatial, focus, priority } from './spatial.js'
import { R } from '../world.js'
import { marketAmbience } from './market.js'
import { beeHum } from './bees.js'
import { buildGraph } from './engine.js'
import { zonesAt, defaultListener } from './zones.js'
import { objectBank } from './objects.js'
import { createSfx } from './sfx.js'
import { activityBank } from './activities.js'
import { hookGame } from './hooks.js'
import { createSteps } from './steps.js'
import { createPip, pipNear } from './pip.js'
import { createCatVoices, mochiNear } from './mochi.js'
import { marketCat } from './kinako.js'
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
  return { phase: L.phase, sailing: L.sailing, sleeping: L.sleeping, region: Z.region, loc: L.loc || (L.inside ? 'house' : 'outdoor'), period: n > 0.6 ? 'night' : n > 0.15 ? 'evening' : 'day', season: L.season || (T && T.season) || DEFAULT_SEASON, rain: Z.rain || 0, orbit: L.mode === 'orbit' ? 1 : 0 }
}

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
  const objects = objectBank(ctx)
  const details = objectBank(ctx, async signal => {
    const r = await fetch(new URL('./detail.mp3',import.meta.url),{signal})
    if (!r.ok) throw Error('Detail sounds unavailable')
    return ctx.decodeAudioData(await r.arrayBuffer())
  }, detail, false)
  const outdoorsBank = objectBank(ctx, async signal => {
    const r = await fetch(new URL('./outdoor.mp3', import.meta.url),{signal})
    if (!r.ok) throw Error('Outdoor contacts unavailable')
    return ctx.decodeAudioData(await r.arrayBuffer())
  }, outdoor, false)
  // The quest card's wind chimes are only fetched when a story is being told (`warm`), and let go soon after.
  const chimeBank = objectBank(ctx, async signal => {
    const r = await fetch(new URL('./chimes.mp3', import.meta.url), { signal })
    if (!r.ok) throw Error('Wind chimes unavailable')
    return ctx.decodeAudioData(await r.arrayBuffer())
  }, chimes, false)
  let chimesUntil = 0
  const tendChimes = () => chimeBank.tick(!SET.muted && SET.volume > 0 && SET.sfx > 0 && !document.hidden && ctx.currentTime < chimesUntil)
  const objectSound = name => objects.take(name) || details.take(name) || outdoorsBank.take(name) || chimeBank.take(name)
  const E = buildGraph(ctx, undefined, objectSound), getL = opts.getListener || defaultListener, getZ = opts.getZones || zonesAt
  const dog = directional(ctx, E.buses.animals), cat = directional(ctx, E.buses.animals)
  const crowd = directional(ctx, E.amb)
  const position = (source, range, L = getL()) => L.inside ? { gain: 0, pan: 0 } : spatial(L.n, source, L.right, R, range)
  const market = marketAmbience(ctx, crowd.input), bees = beeHum(ctx, E.wildlife)
  const contacts=contactBank(ctx)
  const ruins = ruinBank(ctx)
  const audible = () => !SET.muted && SET.volume > 0 && SET.sfx > 0 && !document.hidden && ctx.state === 'running'
  const world = foley(ctx, E.buses, R, audible)
  const bank = activityBank(ctx, E.sfx, audible, undefined, name => objectSound(name) || contacts.take(name) || world.sample(name))
  const sample = name => objectSound(name) || contacts.take(name) || bank.take(name) || world.sample(name)
  const boats=voyage(ctx,E.sfx,sample,outdoorGround)
  const S = createSfx(ctx, E.sfx, E.buses, sample, audible)
  S.foley = world
  S.ground = outdoorGround
  S.steps = createSteps(ctx, E.buses.footsteps, undefined, contacts)
  S.pip = createPip(ctx, dog.input)
  const calico = directional(ctx, E.buses.animals)
  const cats = createCatVoices(ctx, cat.input, calico.input)
  S.mochi = cats.mochi
  S.kinako = marketCat(cats.kinako, calico, R, () => ctx.state === 'running' &&
    !SET.muted && SET.volume > 0 && SET.sfx > 0 && !document.hidden && getLayers().animals > 0)
  S.local = localAmbience(ctx, E)
  const H = hookGame(S)
  const voices=recordedReactions(ctx)
  S.dialogue = dialogueVoice(ctx, E.buses.villagers, R, () => !SET.muted && SET.volume > 0 && SET.sfx > 0 && !document.hidden, voices)
  const D = window.__audio = { ctx, E, S, H,
    get detailBytes() { return details.bytes + outdoorsBank.bytes + chimeBank.bytes },
    ticks: 0, tickMs: 0, tickMax: 0, buildMs: 0, mix: null, music: null, scene: null }
  // Pet recordings already follow the visible mouths. Never substitute a tone.
  const pip = (kind, o = {}) => {
    const vol = (o.vol ?? 1) * pipNear(getL(), window.__dog)
    return audible() && vol > .01 && S.pip.play(kind, { ...o, vol })
  }
  const mochi = (kind, o = {}) => {
    const vol = (o.vol ?? 1) * mochiNear(window.__home, window.__cat)
    return audible() && vol > .01 && S.mochi.play(kind, { ...o, vol })
  }
  S.fishing = fishingSounds(ctx, E.sfx, audible, sample)
  function fx(name, o) {
    if (!o?.source) return S.play(name, o)
    const L = getL()
    if (L.mode === 'orbit') return false
    const { gain, pan } = position(o.source, o.range, L)
    if (Object.hasOwn(seals, name)) {
      if (!gain || L.mode === 'orbit' || SET.muted || !SET.sfx || !SET.volume || document.hidden || ctx.state !== 'running') return false
      return S.play('keeper_resonance', {pan, vol:gain * (o.vol ?? 1)}, ruins.take(name))
    }
    const weight = priority(name) === 0
      ? focus(window.__talk?.open || window.__talk?.desk?.open, window.__fishSt) * (1 - .28 * (D.mix?.cover || 0))
      : 1
    return gain > 0 && S.play(name, { ...o, pan, vol: gain * weight * (o.vol ?? 1) })
  }
  window.__tpAudio = { boat:boats.play, position, activity:bank.play, warm() { chimesUntil = ctx.currentTime + KEEP; tendChimes() }, fishing:S.fishing, stopActivity:bank.stop, applyLayers: E.applyLayers, wildlife: E.wildlife, ctx, sfx: E.sfx, play: (kind) => H.act(kind), fx, pip, mochi }
  window.__tpAudio.kinako = kind => S.kinako.say(kind, getL(), window.__calico)
  window.__tpAudio.recall = S.dialogue.recall // a keepsake on her shelf
  window.__tpAudio.foley=S.foley.play
  S.life = villageLife(ctx, S.foley, voices, R, name => cats.sample(name) || sample(name),
    (n, pan, gain) => S.steps.play(S.ground(n), {neighbour:true, pan, vol:.32*gain, rate:.93}))

  const applyMaster = (tc = 0.25) => {
    const on = !SET.muted && SET.volume > 0 && !document.hidden
    E.master.gain.setTargetAtTime(on ? SET.volume * AMB_LEVEL : 0, ctx.currentTime, tc)
    E.music.gain.setTargetAtTime(SET.music * MUSIC_LEVEL, ctx.currentTime, 0.6)
    M?.pause(!on || !SET.music)
    if (!on) { S.local.stop(); E.stop(); bees.stop(); outdoorsBank.release() }
    if (!on || !SET.sfx) { details.release(); chimeBank.release() }
    if (!on || !SET.sfx) { S.silence(); S.kinako.silence(); ruins.release() }
    if(!on||!SET.sfx) { boats.silence(); bank.silence(); S.fishing.stop(); S.steps.silence(); S.dialogue.stop(); S.foley.silence(); S.life.reset() }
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
      M = D.music = m.createMusic(ctx, E.music, { director: streams ? createDirector() : null, recordings: streams ? recordings : {}, streams, slots:opts.slots })
    })
  }
  // preloaded during the reveal: the song starts right away; otherwise wait a moment so the score never competes with boot
  const musicT = setTimeout(loadMusic, opts.musicDelay ?? (PRE ? 0 : MUSIC_DELAY))

  // ---- 10 Hz mix update (no per-frame work) ----
  const tick = () => {
    const s = performance.now()
    if (ctx.state === 'running') {
      const L = getL(), Z = getZ(L), now = ctx.currentTime
      const speaking=window.__talk?.open || window.__talk?.desk?.open
      const balance=crowdBalance(Z.market,speaking,window.__fishSt)
      S.foley.tick(L,!!(speaking||window.__fishSt),balance.incidental)
      const listening = !SET.muted && SET.volume > 0 && !document.hidden
      const outdoors = listening && !L.inside && L.mode !== 'orbit'
      details.tick(listening && SET.sfx > 0 && L.mode !== 'orbit')
      tendChimes()
      // On Sounds zero the carriage latch is still owned by Ambience.
      outdoorsBank.tick(outdoors && (SET.sfx > 0 || (Z.train > 0 && getLayers().ambience > 0)))
      ruins.tick(Z.region, outdoors && SET.sfx > 0)
      boats.tick(window.__player,outdoors && SET.sfx>0 && L.loc!=='train',Z.lake>.3||Z.harbour>.25,window.__bike?.RIDE,speaking||window.__fishSt)
      dog.move(position(window.__dog?.n, Infinity, L).pan)
      S.kinako.tick(L, window.__calico, now)
      const h = window.__home
      cat.move(h?.inside && h.hp && window.__cat ? .75*Math.tanh((window.__cat.x-h.hp.x)*1.5) : 0)
      crowd.move((Z.marketPan || 0)*.6)
      market.update(outdoors && E.amb.gain.value > 0.001 ? balance.market : 0)
      bees.update(outdoors && L.loc !== 'train' && getLayers().animals > 0
        ? (Z.bees || 0) * (speaking ? .35 : 1) : 0, Z.beePan, .98+.025*Math.sin(now*.82), .91+.09*Math.sin(now*1.3))
      if (listening) {
        const mix = mixFor(L, Z, balance.bed*focus(speaking, window.__fishSt))
        S.local.tick(L, h, mix, getLayers().ambience > 0)
        E.setMix(mix); D.mix = mix
        try { H.tick(L, Z, now) } catch (e) { D.hookErr = e } }
      if (M && SET.music > 0 && !document.hidden && !SET.muted && SET.volume > 0) { const sc = D.scene = sceneFor(L, Z); sc.focus = focus(speaking, window.__fishSt); M.setScene(sc, now); M.schedule(now + 0.6) }
    }
    D.ticks++; D.tickMs = performance.now() - s; if (D.ticks > 1 && D.tickMs > D.tickMax) D.tickMax = D.tickMs
  }
  const iv = setInterval(tick, TICK_MS)
  const vis = () => applyMaster(0.15)
  document.addEventListener('visibilitychange', vis); addEventListener('pageshow', vis) // pageshow: back/forward-cache restore (iOS)
  window.__tpAudioWant = () => !SET.muted && SET.volume > 0 && !document.hidden // arm.js: may a tap wake the context?
  applyMaster(0.5)
  D.buildMs = D.readyMs = performance.now() - t0

  API = {
    setVolume(v) { SET.volume = c01(v); persist(); applyMaster() },
    setMusic(v) { SET.music = c01(v); persist(); if (SET.music > 0) loadMusic(); applyMaster() },
    setSfx(v) { SET.sfx = c01(v); persist(); applyMaster() },
    mute(b = true) { SET.muted = !!b; persist(); applyMaster() },
    sfx: fx,
    get settings() { return { ...SET } },
    dispose() { S.local.dispose(); objects.dispose(); details.dispose(); outdoorsBank.dispose(); chimeBank.dispose(); ruins.dispose(); boats.dispose(); S.steps.dispose(); contacts.dispose(); S.foley.dispose(); S.dialogue.dispose(); S.pip.dispose(); cats.dispose(); S.dispose(); S.fishing.dispose(); bank.dispose(); clearInterval(iv); clearTimeout(musicT); clearTimeout(sus); document.removeEventListener('visibilitychange', vis); removeEventListener('pageshow', vis); window.__tpAudioWant = null; if (M) M.dispose(); opts.slots?.dispose(); market.dispose(); bees.dispose(); E.dispose(); chip && chip.remove(); ctx.close().catch(() => {}); API = null; window.__audio = null; window.__tpAudio = null },
  }
  let chip = null
  if (opts.chip !== false) import('./chip.js').then(m => { if (API) chip = m.mountChip(API, getAudioSettings, onAudioSettings) })
  return API
}

/** listener + zones -> layer mix (0..1). Exported for previews/tests. */
export function mixFor(L, Z, attention = 1) {
  const night = Z.night, day = 1 - night, inside = L.inside ? 1 : 0, orbit = L.mode === 'orbit' ? 1 : 0, out = (1 - inside) * (1 - orbit)
  // The museum keeps its roof ambience. A house is quiet even mid-camera change.
  const house = L.loc === 'house' || (inside && !L.loc)
  const rain = Z.rain || 0, dry = 1 - 0.85 * rain // Stage C: birds shelter and crickets hush while it rains
  const breeze = Z.breeze ?? .32, gust = Z.gust || 0
  const shore = Z.surf ?? Z.sea ?? 0, harbour = Z.harbour || 0
  const falls = Z.falls || 0, exposure = Math.max(Z.hill, Z.peak || 0, Z.sea || 0)
  const shelter = inside ? (house ? .08 : .17) : orbit ? 0 : 1
  const cover = out * (Z.riding ? .86 : Z.cover || 0)
  const water = shelter * attention * (1 - .23 * cover)
  const current = water * Z.river * (1 - .78 * falls) * (1 - .85 * Z.lake) * (1 - .84 * harbour) * (1 - .65 * (Z.sea || 0))
  return {
    cover,
    wind: attention * (1 - .44 * cover) * (1 - .25 * out * (Z.court || 0)) * (inside ? shelter * .55 : orbit ? .75 :
      Math.min(1, (.16 + .43 * exposure + .37 * breeze + .09 * rain) * (1 - .38 * Z.forest) * (1 - .32 * Z.meadow))),
    windTone: orbit ? .9 : Math.min(1, exposure * .75 + breeze * .25),
    leaves: water * Z.forest * Math.min(1, .2 + .52*breeze + .65*gust + .15*rain),
    leavesPan: (Z.gustPan || 0) * gust,
    grass: out * attention * Z.meadow * (.24 + .76*breeze) * (1 - .65*Z.forest) * (1 - .5*rain),
    falls: water * falls, fallsPan: Z.fallsPan || 0, riverPan: Z.riverPan || 0,
    lakePan: Z.lakePan || 0, surfPan: Z.surfPan || 0, dockPan: Z.dockPan || 0,
    surf: water * shore * (1 - .75*harbour) * (.6 + .4*breeze),
    dock: water * harbour * (.55 + .45*breeze),
    attention,
    birds: attention * dry * day * (inside ? 0.35 : out) * (0.25 + 0.75 * Math.max(Z.forest, 0.55 * Z.village, 0.6 * Z.meadow, 0.7 * (Z.peak || 0))),
    insects: attention * out * (Z.insects || 0), insectsPan: Z.insectsPan || 0, phrase: Z.phrase,
    rain: house ? 0 : rain * (orbit ? 0.35 : inside ? 0.5 : 1 - .64 * cover - .14 * (Z.canopy || 0)),
    roof: house ? rain * 0.32 : rain * (inside + .46 * cover),
    quietRain: house,
    river: current, bubbles: current * .9, lake: water * Z.lake,
    muffle: inside ? (house ? .12 : .23) : 1 - .24 * cover,
    // Stage C train: proximity (orbit = distant toy, indoors = faint), speed 0..1, riding = she's aboard (closer, louder)
    train: (Z.riding ? 1 : (Z.train || 0)) * (orbit ? 0.3 : inside ? 0.25 : 1), trainPan: Z.trainPan || 0, trainSpeed: Z.trainSpeed || 0, ...(Z.rail?{rail:Z.rail}:{}), riding: Z.riding ? 1 : 0,
  }
}
