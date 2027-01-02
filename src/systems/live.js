// Stage B live wiring (lazy chunk, loaded by the game UI after the first frame): garden, gifts + friendship, the daily
// errands board, food buffs and settings on top of the save (G.s.garden / friends / errands / buffs / settings, save v3).
// The rules live in the pure modules next to this file (unit-tested); this file applies them to the game state, toasts
// and the player. Debug/tests: window.__sb.
import { G, emit, actionHint, bagCue, add, take, count, newDay, DAY_HOOKS } from '../game/store.js'
import {attachFieldBook} from '../collections/fieldLessons.js'
import {giftAllowed,giftLesson} from './social.js'
import {FISH_IDS} from '../game/fishTable.js'
import { ITEMS } from '../game/items.js'
import '../game/itemsB.js'
import * as Gd from './garden.js'
import * as Fr from './friendship.js'
import * as Er from './errands.js'
import { tell } from '../ui/glass/questNews.js'
import * as Bf from './buffs.js'
import { eatRestore, foodKey } from './energy.js'
import { ACT } from '../act.js'
import { noteActivity } from '../talk/state.js'
import { PROFILES } from '../talk/profiles.js'
const nm = (id) => (ITEMS[id] && ITEMS[id].name) || id
const who = (npcId) => (PROFILES[npcId] && PROFILES[npcId].name) || npcId
export const now = () => Bf.gameMinutes(window.__rot ? window.__rot.a : 0.4)
const S = () => G.s

// ---------- days ----------
function catchUp(day) {
  const s = S(), grew = Gd.advanceTo(s.garden, day), reset = Fr.resetDay(s.friends, day), rolled = Er.rollDay(s.errands, day)
  Er.pinHallMention(s.errands, s.museum, day)
  return grew || reset || rolled
}

// ---------- garden ----------
// plot frames come from the world layout (SB.setPlots, called by the 3D side once it knows where Home is)
export function setPlots(frames) {
  const g = S().garden, byId = Object.fromEntries(g.plots.map(p => [p.id, p]))
  g.plots = frames.map(f => Object.assign(byId[f.id] || Gd.emptyPlot(f.id), { pos: f.pos, yaw: f.yaw }))
}
const plotOf = (id) => S().garden.plots.find(p => p.id === id)
const crop = (p) => p.cropId === 'herb' ? 'herbs' : p.cropId === 'skyseed' ? 'skyberry' : p.cropId
// -> the prompt for a plot: { icon, verb, name, act, alt? }
export function plotPrompt(id) {
  const p = plotOf(id); if (!p) return null
  if (!p.cropId) {
    const pack = count('seedpack') > 0, sky = count('skyseed') > 0
    if (!pack && !sky) return { icon: 'seedpack', verb: 'Empty bed —', name: 'needs seeds', act: () => actionHint('Need a Seed Packet or Sky Seed', 'seedpack') }
    const main = pack ? 'seedpack' : 'skyseed', o = { icon: main, verb: 'Plant', name: nm(main), act: () => plantAt(id, main) }
    if (pack && sky) o.alt = { verb: 'Plant Sky Seed', icon: 'skyseed', key: 'F', act: () => plantAt(id, 'skyseed') }
    return o
  }
  if (p.stage === 'withered') return { icon: 'trowel', verb: 'Clear the', name: 'withered plant', act: () => {
    if (p.stage !== 'withered') return
    Gd.clear(p)
    window.__tpAudio?.fx?.('soil_touch', {source: {x:p.pos[0], y:p.pos[1], z:p.pos[2]}, range: 2.4})
    emit()
  } }
  if (p.stage === 'ripe') return { icon: crop(p), verb: 'Harvest', name: nm(crop(p)), act: () => G.gatherAt(crop(p), {x:p.pos[0],y:p.pos[1],z:p.pos[2]}, () => harvestAt(id)) }
  if (!p.watered) return { icon: 'can', verb: 'Water', name: `the ${nm(crop(p))} (${p.stage})`, act: () => waterAt(id) }
  return { icon: crop(p), verb: 'Growing:', name: `${nm(crop(p))} (${p.stage})`, act: () => actionHint('Watered today', 'can') }
}
export function plantAt(id, seed) {
  const p = plotOf(id); if (!p || p.cropId || count(seed) < 1) return false
  const i = S().garden.plots.indexOf(p), cropId = seed === 'skyseed' ? 'skyseed' : Gd.packCrop(i, S().day)
  if (!Gd.plant(p, cropId, S().day)) return false
  take(seed, 1); window.__sbAct && window.__sbAct('place', p); G.onActivity && G.onActivity('plant')
  emit(); return true
}
export function waterAt(id) {
  const p = plotOf(id); if (!p) return false
  if (!S().tools.can) { actionHint('Need a watering can', 'can'); return false }
  if (!Gd.water(p)) return false
  window.__sbAct && window.__sbAct('water', p); G.onActivity && G.onActivity('garden'); emit(); return true
}
export function harvestAt(id) {
  const p = plotOf(id); if (!p) return null
  const out = Gd.harvest(p); if (!out) return null
  G.onActivity && G.onActivity('harvest')
  for (const [k, n] of out) add(k, n, 'pickup')
  G.fieldHarvest?.('garden')
  emit(); return out
}

// ---------- friendship + gifts ----------
export const friend = (npcId) => S().friends.list[npcId] || Fr.newFriend(npcId)
export const giftable = () => Object.entries(S().inv).filter(([k, n]) => n > 0 && giftAllowed(k) && !S().satchel.favourites.includes(k) && ITEMS[k]).map(([id, count]) => ({ id, count }))
export const prefsSeen = (npcId) => { const f = S().friends.list[npcId], o = {}; for (const [k, v] of Object.entries((f && f.seen) || {})) o[k] = v; return o }
export function giveGift(npcId, itemId) {
  if (!PROFILES[npcId]||!giftAllowed(itemId)||count(itemId)<1)return null
  const r = Fr.give(S().friends, npcId, FISH_IDS.includes(itemId)?'fish':itemId, Bf.has(S().buffs, 'cozy', now()) ? Bf.BUFFS.cozy.heartsMul : 1, S().day); if (!r) return null
  take(itemId, 1); G.storyGift?.(npcId, Fr.plainGift(itemId))
  giftLesson(G.fieldBook,who(npcId),itemId,S().day)
  const f = S().friends.list[npcId]; f.seen = { ...(f.seen || {}), [Fr.plainGift(itemId)]: r.kind }
  for (const [k, n] of r.returns) delayedGift(k, n, 2000)
  emit(); return r
}

// Journal: the first chat with someone (Talk calls this when the dialogue opens)
export function meet(npcId) { if (Fr.meet(S().friends, npcId, S().day)) emit() }

// ---------- errands ----------
export function acceptErrand(id) {
  const e = S().errands.list.find(x => x.id === id); if (!Er.accept(S().errands, id)) return false
  tell({ id, kind: 'start', favour: true, who: e.npcId }); emit(); return true // the quest card opens by itself (ui/glass/questNews.js)
}
export function deliverErrand(id) {
  const e = S().errands.list.find(x => x.id === id), r = Er.deliver(S().errands, id, S().inv); if (!r) return null
  if (r.coins) add('coin', r.coins, true)
  if (r.itemId) add(r.itemId, 1, true)
  if (r.hearts) Fr.addHearts(S().friends, e.npcId, r.hearts, S().day)
  tell({ id, kind: 'end', favour: true, who: e.npcId, gifts: [...r.coins ? [['coin', r.coins]] : [], ...r.itemId ? [[r.itemId, 1]] : []] })
  emit(); return r
}

// ---------- food buffs ----------
export const buffFor = (itemId) => { const id = foodKey(itemId); return Bf.FOOD[id] ? Bf.FOOD[id][0] : null }
export function eatFood(itemId) {
  const base = foodKey(itemId)
  if (count(itemId) < 1 || !Bf.FOOD[base]) return null
  const id = Bf.eat(S().buffs, itemId, now()); take(itemId, 1); const b = S().buffs.find(x => x.id === id); b.src = itemId
  S().energy = eatRestore(S().energy, itemId)
  window.__sbAct && window.__sbAct('feed'); applyBuffs(); emit(); return id
}
export const activeBuffs = () => Bf.active(S().buffs, now()).map(b => ({ ...b, ...Bf.BUFFS[b.id], left: Math.max(0, Math.round(b.endsAt - now())) }))
function applyBuffs() {
  const t = now(), P = window.__player, buffs = S().buffs, before = buffs.length
  Bf.prune(buffs, t)
  if (P) P.spd = Bf.has(buffs, 'swift', t) ? Bf.BUFFS.swift.speed : 1
  if (buffs.length !== before) emit() // Save expired effects without redrawing for countdown ticks.
}
// Rewards keep their original handoff. Leaving a scene suppresses the visual,
// never the credit. A reset must not transfer an old reward into a fresh save.
function delayedGift(item, amount, delay) {
  const owner = S(), epoch = G.ui.feedbackEpoch, action = ACT.t0
  const inside = window.__home?.inside, room = window.__home?.alt
  setTimeout(() => {
    if (owner !== S()) return
    add(item, amount, true)
    if (epoch === G.ui.feedbackEpoch && action === ACT.t0 &&
        inside === window.__home?.inside && room === window.__home?.alt) bagCue(item, amount)
  }, delay)
}
G.onGather = (item) => {
  noteActivity('gather', nm(item).toLowerCase())
  if (Bf.has(S().buffs, 'lucky', now()) && Math.random() < Bf.BUFFS.lucky.bonus) delayedGift(item, 1, 300)
}

// ---------- settings ----------
export function applySettings(next) {
  const s = S().settings = { ...S().settings, ...(next || {}) }
  document.documentElement.style.setProperty('--tpts', String(s.textScale || 1))
  try { localStorage.setItem('tp-audio', JSON.stringify({ volume: s.volume, music: s.music, sfx: s.sfx ?? 0.8, muted: s.muted })) } catch (e) {} // read by src/audio when it starts
  if (window.__tpAudio) import('../audio/ambient.js').then(m => { const A = m.startAudio(); A.setVolume(s.volume); A.setMusic(s.music); A.setSfx && A.setSfx(s.sfx ?? 0.8); A.mute(!!s.muted) })
  if (next) emit()
  return s
}

// ---------- boot ----------
attachFieldBook(G)
export function init() {
  catchUp(S().day)
  if (!S().garden.starter) { S().garden.starter = true; S().inv.seedpack = count('seedpack') + 2 } // two packets to start the garden
  DAY_HOOKS.push(catchUp)
  applySettings(); applyBuffs(); setInterval(applyBuffs, 2000)
  emit()
}
// debug / smoke tests: the next morning without sleeping (same hooks as a real new day)
export const nextDay = () => newDay(S().day + 1)
export function openGift(npcId) { G.ui.gift = npcId; G.ui.panel = 'gift'; emit() }
export const SB = { now, nextDay, openGift, setPlots, plotPrompt, plantAt, waterAt, harvestAt, friend, giftable, prefsSeen, giveGift, meet, acceptErrand, deliverErrand, eatFood, buffFor, activeBuffs, applySettings, catchUp, G, Gd, Fr, Er, Bf }
window.__sb = SB
init()
