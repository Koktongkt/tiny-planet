import {roomActors} from '../physics/actorSpace.js'
// Mochi, the house cat. Lives indoors only. A small state machine picks cat things to do (nap in the sunbeam or on
// the bed, groom, stretch + yawn, chase the yarn ball, sit on the windowsill, knead the quilt, wander), comes over
// to rub against her ankles when she's near, purrs with hearts when petted (E), and sometimes just ignores her.
import * as THREE from 'three'
import { startAct } from '../act.js'
import React, { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Quadruped, newPet, POSE0 } from './Quadruped.jsx'
import { HOME, freeAt, clearFloorLine, resolve } from '../home/state.js'
import { atRoom } from '../game/prompt/anchors.js'
import { STILL } from '../game/prompt/still.js'
import { newRest, petOffer, petLeft } from './petPrompt.js'
const CREST = newRest() // Mochi's bubble: offered after 3 s standing still beside him (or when he rubs her ankles), then rests 10 min
import { SPOTS, LAYOUT, BEAM_SPOT } from '../home/interior.jsx'
import { GEO, cel, OUT, canvasTex } from '../home/kit.jsx'
import { T, q } from '../common.jsx'
import { toast } from '../game/store.js'
import { Hearts, burst } from './fx.jsx'
import { visit, meetCat, catGreeting } from './houseVisit.js'
import { newNav, navStep } from './catNav.js'

import { CAT_CFG } from './catConfig.js'
export { CAT_CFG }
// nap spots (room-local; y = surface height). from: floor point to hop up from. claim: she can be 'beaten' to it
// (round9: all from the prop layout of her round room, home/interior.jsx)
const pick = (w) => { let s = 0; for (const k in w) s += w[k]; let r = Math.random() * s; for (const k in w) { r -= w[k]; if (r <= 0) return k } return Object.keys(w)[0] }
const _w = SPOTS.window, _pb = SPOTS.petBed, _pbF = Math.hypot(_pb.x, _pb.z), _pl = LAYOUT.poufL
const SPOT = { beam: { x: BEAM_SPOT.x, get z() { return BEAM_SPOT.z }, y: 0, face: 2.2 },
  bed: { x: SPOTS.cat.bed.x, z: SPOTS.cat.bed.z, y: 0.17, from: SPOTS.cat.bed.from, face: -1.2, claim: 'the bed' }, bedK: { x: SPOTS.cat.knead.x, z: SPOTS.cat.knead.z, y: 0.17, from: SPOTS.cat.knead.from },
  sill: { x: _w.x, z: _w.z, y: _w.y, from: _w.from, face: _w.face }, sillNap: { x: _w.x, z: _w.z, y: _w.y, from: _w.from, face: _w.face + 1.2 },
  rug: { x: 0.05, z: 0.5, y: 0.012, face: 1.4, claim: 'the rug' }, chair: { x: _pl.x, z: _pl.z, y: 0.105, from: { x: _pl.x - 0.2, z: _pl.z + 0.16 }, face: 2.6, claim: 'the pouf' },
  shelf: { x: SPOTS.shelf.x, z: SPOTS.shelf.z, y: SPOTS.shelf.y, from: SPOTS.shelf.from, face: 0.3, claim: null },
  hearth: { x: SPOTS.hearth.x, z: SPOTS.hearth.z, y: 0, face: SPOTS.hearth.face }, // part C: in front of the stove after she adds a log
  basket: { x: _pb.x, z: _pb.z, y: 0.05, from: { x: _pb.x * (1 - 0.3 / _pbF), z: _pb.z * (1 - 0.3 / _pbF) }, face: 2.0, claim: 'her bed' } }
// she joins in with what you're doing: the armrest while you read, the table at tea time, the counter while you cook.
// y = the surface she sits on; from = the floor point she hops up from; toast = said once when she settles.
const _ch = SPOTS.chair, _chD = [Math.sin(_ch.face), Math.cos(_ch.face)], _chS = [_chD[1], -_chD[0]], _tb = SPOTS.table, _ct = LAYOUT.counter
const _ctAt = (lx, lz) => { const co = Math.cos(_ct.yaw), si = Math.sin(_ct.yaw); return { x: _ct.x + lx * co + lz * si, z: _ct.z - lx * si + lz * co } }
const JOIN_CHANCE = { sleep: .5, read: .9 } // otherwise .75: he has his own plans too
const JOIN = {
  sleep: { ...SPOT.bed, y: .181, toast: 'curls up at your feet.' },
  read: {
    x: _ch.x - _chS[0] * .126 + _chD[0] * .025,
    z: _ch.z - _chS[1] * .126 + _chD[1] * .025, y: .242,
    from: { x: _ch.x + _chD[0] * .32 - _chS[0] * .15, z: _ch.z + _chD[1] * .32 - _chS[1] * .15 },
    arm: true, toast: 'settles on the armrest to read with you.',
  },
  tea: { x: _tb.x - 0.07, z: _tb.z + 0.1, y: _tb.h, from: { x: _tb.x - 0.1, z: _tb.z + 0.38 }, toast: 'hops up onto the table to supervise the tea.' },
  cook: { ..._ctAt(0.39, 0.03), y: 0.238, from: _ctAt(0.39, 0.4), toast: 'jumps onto the counter for a closer look at dinner.' },
}
// how she sleeps: curled nose-to-tail, a tidy loaf, or flopped on her side (only on the floor, the bed or her cushion)
const NAP_POSES = { curl: 1, loaf: 0.7, side: 0.55 }, SIDE_OK = new Set(['beam', 'rug', 'basket', 'bed', 'hearth'])
const napPose = (where) => { const w = { ...NAP_POSES }; if (!SIDE_OK.has(where)) w.side = 0; return pick(w) }
const WATCH = new Set(['water','lamp','curtain'])
const OBSERVERS = new Set(['groom','sitnear','bat','wander'])
const JOINABLE = new Set(['wander', 'groom', 'sitnear', 'bat', 'aloof', 'nap', 'sill', 'follow', 'ask', 'chase', 'zoom', 'claim', 'knead', 'stretch'])
export const CAT_SCALE = 0.7 // round6: Mochi ~30% smaller so she reads as a pet next to her
const ang = (a) => Math.atan2(Math.sin(a), Math.cos(a))
import { CAT } from './catState.js'
export { CAT }
const FORCE = q.get('cat')

export function Cat() {
  const st = useMemo(() => newPet(), []), root = useRef(), ball = useRef(), hearts = useRef()
  const nav = useMemo(newNav, [])
  const c = CAT
  const go = (state, dur, extra = {}) => { c.state = state; c.t = 0; c.dur = dur; c.target = null; c.navFail = false; c.yawned = false; Object.assign(nav, newNav()); Object.assign(c, { sub: 0 }, extra) }
  if (!c.init) { c.init = true
    if (FORCE) { const s = FORCE; if (s === 'nap') Object.assign(c, { x: SPOT.beam.x, z: SPOT.beam.z, y: 0 }); if (s === 'bed' || s === 'knead') Object.assign(c, { x: SPOT.bed.x, z: SPOT.bed.z, y: 0.29 }); if (s === 'sill') Object.assign(c, { x: SPOT.sill.x, z: SPOT.sill.z, y: SPOT.sill.y, yaw: SPOT.sill.face })
      if (s === 'rub' || s === 'pet' || s === 'ignore') Object.assign(HOME.hp, { x: -0.3, z: -0.32, yaw: -1.9 }), Object.assign(c, { x: -0.58, z: -0.4, yaw: 1.3 }); if (s === 'chase' || s === 'bat') Object.assign(c, { x: -0.2, z: 0.6 }); const NF = ['bed', 'rug', 'chair', 'shelf', 'sillNap', 'basket']; if (NF.includes(s)) Object.assign(c, { x: SPOT[s].x, z: SPOT[s].z, y: SPOT[s].y, onFrom: SPOT[s].from }); if (q.get('petcam')) Object.assign(HOME.hp, { x: 0.6, z: 0.8, yaw: -2.2 })
      if (JOIN[s]) { const j = JOIN[s]; Object.assign(c, { x: j.x, z: j.z, y: j.y, onFrom: j.from }); c.lastDoing = s }
      if (s === 'ask' || s === 'follow') Object.assign(HOME.hp, { x: -0.1, z: 0.55, yaw: 0.5 }), Object.assign(c, { x: -0.25, z: 0.3 })
      go(NF.includes(s) ? 'nap' : s === 'pet' ? 'petted' : JOIN[s] ? 'join' : s, 999, { where: NF.includes(s) ? s : JOIN[s] ? s : 'beam', forced: true, napPose: q.get('nap') || 'curl' }); if (s === 'pet') c.dur = 999 }
  }
  // petting / proximity
  useMemo(() => { HOME.near.push((consider) => {
    if (!HOME.inside || HOME.busy || c.hop || c.state === 'eat' || c.ball.held) return
    const d = Math.hypot(HOME.hp.x - c.x, HOME.hp.z - c.z) + Math.max(0, c.y - 0.3)
    if (d >= 0.38) { petLeft(CREST, performance.now()); return }
    const quiet = petOffer(CREST, { asking: c.state === 'rub', stillMs: STILL.ms, now: performance.now() }) === 'quiet'
    consider({ kind: 'ext', inside: true, id: 'cat' + (quiet ? '~q' : ''), quiet, at: (out) => atRoom(c.x, c.z, (c.y || 0) + 0.3)(out), icon: 'hand', verb: 'Pet', name: c.name, chip: true, act: () => petCat() }, d, 0.38)
  }) }, [])
  // her voice (audio/mochi.js): the mouth opens with it
  const say = (kind, o) => { c.sayT = kind === 'meow' ? 0.6 : 0.32; c.sayK = kind; window.__tpAudio?.mochi?.(kind, o) }
  function petCat() { petLeft(CREST, performance.now()); startAct('pet', { dur: 1.6, item: 'cat' }); window.__lastAct = { kind: 'cat', t: performance.now() }
    if (c.state === 'nap') { go('stretch', 2.6, { after: Math.random() < 0.6 ? 'petted' : 'ignore' }); toast(`${c.name} opens one eye… then stretches.`, 'leaf'); return }
    if (c.state === 'ignore' || c.ignoreCD > 0 || Math.random() < 0.22) { go('ignore', 3.5); c.ignoreCD = 4; toast(`${c.name} flicks her tail and looks the other way.`, 'leaf'); return }
    go('petted', 3.8); c.mood = Math.min(1, c.mood + 0.25); burst(hearts.current, 6); say('mew', { delay: 0.2 }); toast(`${c.name} purrs happily ♥`, 'hand')
  }
  useFrame((_, dt) => {
    st.frozen = !HOME.inside; if (st.frozen) return // he lives indoors: nothing to simulate while she's out
    if (c.photo) { c.photo(st, null); return } // Stage C photo mode: brain frozen, pose held
    dt = Math.min(dt, 0.05); c.t += dt; c.clock = (c.clock || 0) + dt; c.ignoreCD -= dt; c.approachCD -= dt
    const g = st.goal, hp = HOME.hp, dHer = Math.hypot(hp.x - c.x, hp.z - c.z), onFloor = c.y < 0.01
    // her walking speed (smoothed), Mochi's tummy, and what she's busy with in the house (Activities.jsx)
    const herV = Math.hypot(hp.x - (c.hx ?? hp.x), hp.z - (c.hz ?? hp.z)) / dt; c.hx = hp.x; c.hz = hp.z; c.herV = (c.herV || 0) + (herV - (c.herV || 0)) * Math.min(1, dt * 4)
    c.hunger = (c.hunger ?? 150) + dt; c.askCD = (c.askCD ?? 20) - dt; c.followCD = (c.followCD ?? 25) - dt; c.wob = 0
    const doing = window.__homeAct?.A?.doing || null
    Object.assign(g, POSE0); g.tailUp = 0.45; g.tailWag = 0.12; g.tailSpeed = 2.2
    let move = 0, speed = 0.18, face = null, legs = null
    // ---------- hop arc onto / off furniture ----------
    if (c.hop) { const h = c.hop; h.t += dt / h.dur; const k = Math.min(1, h.t); c.x = h.a.x + (h.b.x - h.a.x) * k; c.z = h.a.z + (h.b.z - h.a.z) * k; c.y = h.a.y + (h.b.y - h.a.y) * k + Math.sin(k * Math.PI) * (0.12 + Math.abs(h.b.y - h.a.y) * 0.4)
      c.yaw += ang(Math.atan2(h.b.x - h.a.x, h.b.z - h.a.z) - c.yaw) * Math.min(1, dt * 12); g.crouch = k < 0.15 ? 1 : 0; g.stretch = k > 0.15 && k < 0.7 ? 0.6 : 0; g.tailUp = 0.9
      if (k >= 1) {
        c.hop = null
        if (dHer < 1.3 && !HOME.fade) window.__tpAudio?.fx?.('landing',{vol:(1-dHer/1.3)*(c.y < .01 ? .72 : .4),pan:.7*Math.tanh(c.x-hp.x)})
      }
      st.speed = 0; apply(dt); return }
    const hopTo = (b) => { c.hop = { a: { x: c.x, y: c.y, z: c.z }, b, t: 0, dur: 0.45 + Math.abs(b.y - c.y) * 0.35 } }
    // go somewhere (catNav.js: a committed path round furniture, turn-then-walk, and a give-up instead of shaking in a
    // corner); returns true on arrival. A give-up sets c.navFail and the brain picks something else below.
    const walkTo = (tx, tz, r = 0.05, fast, pace) => {
      const s = navStep(nav, c, tx, tz, { dt, pace: pace ?? (fast ? 0.55 : 0.2), r, free: freeAt, clear: clearFloorLine, loose: !onFloor })
      if (s.arrived) return true
      if (s.giveUp) { c.navFail = true; return false }
      move = s.move; speed = s.speed; return false }
    const approachOnFloor = (tx, tz, radius, pace) => walkTo(tx, tz, radius, false, pace)
    // reach a spot that may be up on furniture
    const reach = (s, fast) => { if (Math.abs(c.y - s.y) < 0.02) return Math.hypot(s.x - c.x, s.z - c.z) < 0.08 || walkTo(s.x, s.z, 0.06, fast)
      if (c.y > 0.01 && (s.y < 0.01 || Math.hypot(s.x - c.x, s.z - c.z) > 0.15)) { const f = c.onFrom || { x: c.x + (c.x > 0.6 ? -0.3 : 0.28), z: c.z }; c.onFrom = null; hopTo({ x: f.x, y: 0, z: f.z }); return false }
      if (!s.from) { walkTo(s.x, s.z, 0.06, fast); return false } const f = s.from; if (walkTo(f.x, f.z, 0.06, fast)) c.onFrom = f, hopTo({ x: s.x, y: s.y, z: s.z }); return false }
    // ---------- brain ----------
    // round7: she filled his bowl: he heads over and eats (unless forced / mid-cuddle)
    if (c.bowl > 0 && c.state !== 'eat' && !c.forced && c.state !== 'petted' && c.state !== 'stretch') { go('eat', 30, { ate: 0 }); say('meow', { delay: 0.3 }) }
    else if (c.ball.held && c.state !== 'eat' && c.state !== 'followYarn') go('followYarn', Infinity, { forced: false })
    else if (!c.ball.held && c.state === 'followYarn') next()
    // she sat down to read / made tea / started cooking: Mochi often comes to join in
    if (doing !== c.lastDoing) { c.lastDoing = doing
      if (JOIN[doing] && !c.forced && !c.ball.held && !(c.bowl > 0) && JOINABLE.has(c.state) && Math.random() < (JOIN_CHANCE[doing] ?? .75)) go('join', 90, { where: doing, settled: false, leaveT: 0 }) }
    // hungry and the bowl is empty: come and ask (and lead her to the bowl)
    if (c.hunger > 240 && c.askCD < 0 && !(c.bowl > 0) && !c.forced && dHer < 1.8 && !doing && ['wander', 'groom', 'sitnear', 'bat', 'aloof', 'sill', 'follow'].includes(c.state)) {
      c.asks = (c.asks || 0) + 1; c.askCD = c.asks >= 3 ? 200 : 75; go('ask', 40, { loops: 0, subT: 0, told: false }) }
    const pair = visit.pair
    if (pair && !pair.claimed && !doing && !c.bowl && !c.ball.held && !c.forced) {
      pair.claimed = true
      go('pip', 10)
    }
    const S = c.state
    if (S === 'pip') {
      if (!pair || doing) go('groom', 2.5)
      else if (pair.catReady || walkTo(meetCat[0], meetCat[1], .018, true)) {
        pair.catReady = true
        face = -Math.PI / 2
        catGreeting(g, pair.t)
      }
    }
    else if (S === 'eat') {
      const b = SPOTS.bowl
      if (!onFloor) reach({ x: c.x, z: c.z, y: 0 }, true)
      else if (c.ate > 0 || approachOnFloor(b.eatX, b.eatZ, 0.015, 0.35)) {
        face = Math.atan2(b.x - c.x, b.z - c.z)
        c.ate = (c.ate || 0) + dt
        const chew = Math.sin(c.ate * 10)
        g.crouch = 0.55; g.headPitch = 0.75 + chew * 0.06; g.mouth = Math.max(0, chew) * 0.3; g.eyes = 0.45; g.tailUp = 0.7; g.tailWag = 0.25; g.earBack = -0.1
        if (c.ate > 5.5) { c.bowl = 0; c.hunger = 0; c.asks = 0; toast(`${c.name} licks the bowl clean and washes her face.`, 'fish', 2600); go('groom', 4) }
      } else g.tailUp = 1.1
      if (c.t > c.dur) { c.bowl = 0; next() }
    }
    else if (S === 'followYarn') {
      g.tailUp = 1.1; g.tailWag = 0.4
      if (!onFloor) reach({ x: c.x, z: c.z, y: 0 })
      else if (approachOnFloor(hp.x, hp.z, c.sub ? 0.31 : 0.24, 0.65)) {
        c.sub = 1
        face = Math.atan2(c.ball.hx - c.x, c.ball.hz - c.z)
        g.headPitch = -0.3
      } else c.sub = 0
    }
    else if (S === 'wander') { if (!c.target) { for (let i = 0; i < 20; i++) { const x = -1.3 + Math.random() * 2.6, z = -0.8 + Math.random() * 1.7; if (freeAt(x, z, 0.08)) { c.target = { x, z }; break } } }
      if (!onFloor) reach({ x: c.x, z: c.z, y: 0 }); else if (c.target && walkTo(c.target.x, c.target.z, 0.06)) c.target = null
      if (c.t > c.dur) next() }
    else if (S === 'nap' || S === 'claim') { const s = SPOT[c.where] || SPOT.beam; if (c.forced) Object.assign(c, { x: s.x, z: s.z, y: s.y })
      if (S === 'claim' && Math.abs(c.y - s.y) < 0.02 && Math.hypot(s.x - c.x, s.z - c.z) < 0.08 && !c.claimed) { c.claimed = true; if (s.claim) toast(`${c.name} gets to ${s.claim} first and curls up. It's hers now.`, 'leaf', 3200) }
      if (c.forced || reach(s, S === 'claim')) { face = s.face ?? 2.2; g.eyes = S === 'claim' && c.t < 4 ? 0.35 : 0; g.tailWag = 0.03; g.earBack = 0.1
        const P = c.napPose || 'curl'
        if (P === 'loaf') { g.lie = 1; g.headPitch = 0.18; g.tailUp = 0.1 } // a tidy loaf, paws tucked
        else if (P === 'side') { g.lie = 1; g.roll = 0.3; g.headTilt = -0.55; g.headPitch = 0.05; g.pawL = 0.45; g.pawR = 0.3; g.tailUp = -0.2 } // flopped on her side, paws out
        else g.curl = 1
        if (S === 'claim' && c.t < 4) g.headPitch = -0.2
        if (c.t > 3) { // dreaming: an ear flicks, a paw paddles, the tail tip twitches
          if (Math.random() < dt * 0.3) st[Math.random() < 0.5 ? 'twL' : 'twR'] = 1
          if (Math.random() < dt * 0.12) c.pawTw = 0.35; if (Math.random() < dt * 0.15) c.tailTw = 0.7
          if (c.pawTw > 0) { c.pawTw -= dt; g.pawL = Math.max(g.pawL, 0.3 + Math.sin(c.pawTw * 40) * 0.15) }
          if (c.tailTw > 0) { c.tailTw -= dt; g.tailWag = 0.5; g.tailSpeed = 9 } }
        // halfway through a long nap she sometimes shifts: a little stretch where she lies, then a new position
        if (!c.forced && !c.shifted && c.t > c.dur * 0.5 && c.dur > 14) { c.shifted = true; if (Math.random() < 0.4) c.shiftT = 1.2 }
        if (c.shiftT > 0) { c.shiftT -= dt; g.curl = 0; g.roll = 0; g.lie = 0.7; g.stretch = 0.6; g.eyes = 0.15; if (c.shiftT <= 0) c.napPose = napPose(c.where) } }
      if (c.t > c.dur) go('stretch', 2.6) }
    else if (S === 'stretch') { const k = c.t / c.dur; if (k > 0.36 && !c.yawned) { c.yawned = true; if (Math.random() < 0.3) window.__tpAudio?.mochi?.('mew', { vol: 0.5, rate: 1.2 }) } g.stretch = k < 0.55 ? 1 : 0; g.mouth = k > 0.35 && k < 0.7 ? 1 : 0; g.eyes = g.mouth ? 0.15 : 1; g.earBack = g.mouth * 0.5; g.tailUp = 0.9; g.headPitch = g.mouth ? -0.45 : 0
      if (c.t > c.dur) { if (c.after) { const a = c.after; c.after = null; if (a === 'petted') { go('petted', 3.5); burst(hearts.current, 6); say('mew') } else go(a, 3) } else next() } }
    else if (S === 'groom') { if (!onFloor && c.y < 0.2) reach({ x: c.x, z: c.z, y: 0 }); g.sit = 1; const k = c.t / c.dur, lick = Math.sin(c.t * 7) > 0; g.eyes = 0.3
      c.gside ??= Math.random() < 0.5 ? 1 : -1
      if (k < 0.4) { g.pawL = 0.85; g.headPitch = 0.35 + (lick ? 0.12 : 0); g.headYaw = -0.25; g.headTilt = 0.35; g.mouth = lick ? 0.15 : 0 } // lick the paw
      else if (k < 0.62) { const w = Math.sin(c.t * 5); g.pawL = 1.05 + w * 0.12; g.headPitch = 0.1 + w * 0.18; g.headTilt = 0.45; g.headYaw = -0.15; g.eyes = 0.1; g.earBack = 0.25 } // wash the face over the ear
      else { g.headYaw = 1.25 * c.gside; g.headPitch = 0.55 + (lick ? 0.1 : 0); g.headTilt = -0.2 * c.gside; g.bodyYaw = 0.25 * c.gside; g.mouth = lick ? 0.15 : 0 } // lick her side
      if (c.t > c.dur) { c.gside = null; if (c.dur >= 3.5 && Math.random() < 0.75) go('shake', 0.8); else next() } }
    else if (S === 'shake') { // a full-body shake to settle the fur, head first
      const k = c.t / c.dur, env = Math.sin(Math.min(1, k) * Math.PI); c.wob = Math.sin(c.t * 34) * 0.2 * env; g.sit = k < 0.2 ? 1 - k * 5 : 0
      g.headTilt = Math.sin(c.t * 34 + 0.6) * 0.9 * env; g.headYaw = Math.sin(c.t * 34) * 0.35 * env; g.eyes = 0.15; g.earBack = 0.6 * env; g.tailWag = 1; g.tailSpeed = 22; g.tailUp = 0.8
      if (c.t > c.dur) next() }
    else if (S === 'ask') { // hungry: sit at her feet, look up and meow, then trot to the bowl and look back at her
      c.subT += dt; g.tailUp = 1; g.tailWag = 0.15
      if (!onFloor) reach({ x: c.x, z: c.z, y: 0 }, true)
      else if (c.sub === 0) { if (walkTo(hp.x, hp.z, 0.17, false, 0.38)) { c.sub = 1; c.subT = 0; c.nextMeow = 0.3 } }
      else if (c.sub === 1) { g.sit = 1; face = Math.atan2(hp.x - c.x, hp.z - c.z); g.headPitch = -0.5; g.eyes = 1; g.earBack = -0.2
        if (dHer > 0.32) c.sub = 0
        if (c.subT > c.nextMeow) { say('meow'); c.nextMeow = c.subT + 2.4 + Math.random() * 0.8; if (!c.told) { c.told = true; toast(`${c.name} sits at your feet and meows… then glances over at her bowl.`, 'fish', 3200) } }
        if (c.subT > 5.5) { c.sub = 2; c.subT = 0 } }
      else if (c.sub === 2) { const b = SPOTS.bowl; if (walkTo(b.eatX, b.eatZ, 0.04, false, 0.38)) { c.sub = 3; c.subT = 0 } }
      else { const b = SPOTS.bowl; g.sit = 1
        if (c.subT < 1.6) { face = Math.atan2(hp.x - c.x, hp.z - c.z); g.headPitch = -0.3; if (!c.meowed && c.subT > 0.5) { c.meowed = true; say('meow') } }
        else { face = Math.atan2(b.x - c.x, b.z - c.z); g.headPitch = 0.55; g.sniff = 0.4 } // looks pointedly into the empty bowl
        if (c.subT > 3.6) { c.meowed = false; c.loops++; if (c.loops < 2) { c.sub = 0; c.subT = 0 } else go('aloof', 4) } }
      if (c.t > c.dur) next() }
    else if (S === 'follow') { // trail a step behind her; when she stops, sit close by and look up at her
      const bx = hp.x - Math.sin(hp.yaw) * 0.26, bz = hp.z - Math.cos(hp.yaw) * 0.26, moving = c.herV > 0.06
      g.tailUp = 1.05; g.tailWag = 0.12
      if (!onFloor) reach({ x: c.x, z: c.z, y: 0 }, true)
      else if (moving) { c.stillT = 0; walkTo(bx, bz, 0.06, false, Math.max(0.16, Math.min(0.6, c.herV * 1.05 + Math.hypot(bx - c.x, bz - c.z) * 0.5))) }
      else { c.stillT = (c.stillT || 0) + dt; if (dHer > 0.34) walkTo(hp.x, hp.z, 0.26, false, 0.3); else { g.sit = 1; face = Math.atan2(hp.x - c.x, hp.z - c.z); g.headPitch = -0.3 } }
      if (c.t > c.dur || c.stillT > 7 || (doing && doing !== 'walk')) go('sitnear', 3) }
    else if (S === 'join') { const j = JOIN[c.where]
      if (j.arm && !c.forced && (doing !== 'read' || Number.isFinite(HOME.pose?.release))) {
        if (c.y > .04) reach({x: j.from.x, z: j.from.z, y: 0})
        else next()
      }
      else if (c.where === 'sleep' && doing !== 'sleep' && !c.forced) {
        if (c.settled) go('nap', 13, { where: 'bed', napPose: 'curl', shifted: true })
        else next()
      }
      else if (c.where === 'sleep' && HOME.pose?.time < 4 && onFloor && !c.forced) {
        // Leave space for the player's legs until the quilt is pulled back.
        if (walkTo(j.from.x, j.from.z, .06, true)) g.sit = 1
      }
      else if (doing !== c.where && !c.forced) { c.leaveT += dt; g.sit = 1; if (c.leaveT > 1.2) { c.t = 0; go('stretch', 2.6) } }
      else if (c.forced || reach(j, true)) { if (c.forced) Object.assign(c, { x: j.x, z: j.z, y: j.y })
        if (!c.settled) { c.settled = true; if (!c.forced) toast(`${c.name} ${j.toast}`, 'leaf', 3000) }
        if (c.where === 'sleep') {
          g.curl = 1; g.eyes = 0; g.purr = .72; g.tailWag = .025; face = j.face
        }
        else if (j.arm) { g.lie = 1; g.eyes = 0.15; g.purr = 1; g.headPitch = 0.12; g.tailWag = 0.05; face = _ch.face + .12 }
        else { g.sit = 1; face = Math.atan2(hp.x - c.x, hp.z - c.z); g.headPitch = -0.15; g.tailUp = -0.2; g.tailWag = 0.3; g.tailSpeed = 2.5; g.eyes = 0.7
          const sniff = Math.sin(c.t * 0.7) > 0.6; if (sniff) { g.sniff = 0.5; g.headYaw = 0.5 } } } // eyes on the cup / the pot
      if (c.t > c.dur && !c.forced && !HOME.pose?.free) next() }
    else if (S === 'sill') { if (c.forced || reach(SPOT.sill)) { g.sit = 1; face = SPOT.sill.face; const bird = Math.sin(c.t * 0.23 + 1) > 0.55; if (bird && !c.bird && Math.random() < 0.6) say('mew', { rate: 1.12 }); c.bird = bird; g.headYaw = bird ? Math.sin(c.t * 2.1) * 0.35 : Math.sin(c.t * 0.4) * 0.5; g.headPitch = bird ? -0.25 : 0; g.tailUp = -0.4; g.tailWag = bird ? 0.8 : 0.35; g.tailSpeed = bird ? 9 : 1.6; g.earBack = bird ? -0.3 : 0; g.mouth = bird && Math.sin(c.t * 22) > 0.3 ? 0.35 : 0 /* chattering at a bird */; if (Math.sin(c.t * 0.9) > 0.92) g.headTilt = 0.3 } if (c.t > c.dur) next() }
    else if (S === 'knead') { if (c.forced || reach(SPOT.bedK)) { if (c.forced) Object.assign(c, { x: SPOT.bedK.x, z: SPOT.bedK.z, y: SPOT.bedK.y }); g.lie = 0.35; const a = Math.sin(c.t * 6); g.pawL = Math.max(0, a) * 0.45; g.pawR = Math.max(0, -a) * 0.45; g.eyes = 0.2; g.purr = 1; g.tailUp = 0.3; face = 1.2 } if (c.t > c.dur) go('nap', 10 + Math.random() * 8, { where: 'bed', napPose: napPose('bed'), shifted: false }) }
    else if (S === 'chase') { const b = c.ball; if (!onFloor) reach({ x: c.x, z: c.z, y: 0 }); else {
        const dx = b.x - c.x, dz = b.z - c.z, d = Math.hypot(dx, dz)
        if (c.sub === 0) { if (d > 0.22) walkTo(b.x, b.z, 0.2); else { c.sub = 1; c.subT = 0 } } // stalk
        else if (c.sub === 1) { c.subT += dt; c.yaw += ang(Math.atan2(dx, dz) - c.yaw) * Math.min(1, dt * 8); g.crouch = 1; g.earBack = 0.3; g.tailWag = 0.6; g.tailSpeed = 9; g.tailUp = -0.2; if (c.subT > 1.1) { c.sub = 2; c.subT = 0; c.pa = { x: c.x, z: c.z } } } // butt wiggle
        else { c.subT += dt; const k = Math.min(1, c.subT / 0.32); c.x = c.pa.x + (b.x - c.pa.x) * k * 0.92; c.z = c.pa.z + (b.z - c.pa.z) * k * 0.92; resolve(c, 0.04); g.hop = Math.sin(k * Math.PI) * 0.09; g.stretch = 0.8; g.pawL = g.pawR = 0.5
          if (k >= 1) { const a = Math.random() * 6.28; b.vx = Math.sin(a) * 0.9; b.vz = Math.cos(a) * 0.9; c.sub = 0; c.hits = (c.hits || 0) + 1; if (c.hits > 3 && !c.forced) { c.hits = 0; go('groom', 4) } } } }
      if (c.t > c.dur && !c.forced) next() }
    else if (S === 'zoom') { // sudden zoomies: dash between random spots, ears back, tail up, with little skids
      if (!onFloor) reach({ x: c.x, z: c.z, y: 0 }); else { if (!c.target) { for (let i = 0; i < 20; i++) { const x = -1.3 + Math.random() * 2.6, z = -0.8 + Math.random() * 1.7; if (freeAt(x, z, 0.06) && Math.hypot(x - c.x, z - c.z) > 0.5) { c.target = { x, z }; break } } c.skid = 0.25 }
        if (c.skid > 0) { c.skid -= dt; g.crouch = 0.8; g.earBack = 0.8 } else if (c.target && walkTo(c.target.x, c.target.z, 0.08, true)) c.target = null
        speed = 0.95; g.earBack = 0.7; g.tailUp = 1.2; g.tailWag = 0.3; g.tailSpeed = 12; g.eyes = 1 }
      if (c.t > c.dur) go(Math.random() < 0.5 ? 'groom' : 'sitnear', 3 + Math.random() * 2) }
    else if (S === 'bat') { const b = c.ball, dx = b.x - c.x, dz = b.z - c.z, d = Math.hypot(dx, dz) // sit by the yarn and bat it about
      if (d > 0.3) c.atBall = false
      if (!onFloor) reach({ x: c.x, z: c.z, y: 0 }); else if (d > 0.12 && !c.atBall) { if (walkTo(b.x, b.z, 0.1)) c.atBall = true } else { face = Math.atan2(dx, dz); g.sit = 1; g.headPitch = 0.3; g.earBack = -0.2; g.tailWag = 0.5; g.tailSpeed = 6
        const k = (c.t * 1.4) % 1, swipe = k > 0.7; const right = Math.floor(c.t * 1.4) % 2; g.pawL = swipe && !right ? 1 : 0; g.pawR = swipe && right ? 1 : 0
        if (swipe && !c.batted && d < 0.17) { c.batted = true; const a = Math.atan2(dx, dz) + (right ? -0.9 : 0.9); b.vx = Math.sin(a) * 0.35; b.vz = Math.cos(a) * 0.35 } if (!swipe) c.batted = false }
      if (c.t > c.dur && !c.forced) next() }
    else if (S === 'aloof') { if (!onFloor && c.y < 0.2) reach({ x: c.x, z: c.z, y: 0 }); g.sit = 1; face = Math.atan2(c.x - hp.x, c.z - hp.z); const lick = c.t > 1.2 && Math.sin(c.t * 7) > 0; g.pawL = c.t > 1.2 ? 0.85 : 0; g.headPitch = c.t > 1.2 ? 0.35 + (lick ? 0.12 : 0) : -0.1; g.headYaw = c.t < 1.2 ? 0.6 : -0.25; g.eyes = 0.4; g.tailWag = 0.6; g.tailSpeed = 6; g.earBack = 0.35; if (c.t > c.dur && !c.forced) next() }
    else if (S === 'approach') { if (!onFloor) reach({ x: c.x, z: c.z, y: 0 }); else if (walkTo(hp.x, hp.z, 0.13)) go('rub', 4.5, { ra: Math.atan2(c.x - hp.x, c.z - hp.z) }); g.tailUp = 1; g.tailWag = 0.15; if (c.t > 8) next() }
    else if (S === 'rub') { // weave around her ankles, leaning in
      c.rdir ??= 1; const na = c.ra + dt * 1.3 * c.rdir, nx = hp.x + Math.sin(na) * 0.115, nz = hp.z + Math.cos(na) * 0.115
      if (freeAt(nx, nz, 0.042)) c.ra = na; else c.rdir = -c.rdir // furniture in the way: turn round and weave back
      const tx = hp.x + Math.sin(c.ra) * 0.115, tz = hp.z + Math.cos(c.ra) * 0.115
      c.x += (tx - c.x) * Math.min(1, dt * 5); c.z += (tz - c.z) * Math.min(1, dt * 5); resolve(c, 0.04)
      c.yaw += ang(c.ra + Math.PI / 2 * c.rdir - c.yaw) * Math.min(1, dt * 6); legs = 0.12 // legs keep stepping as he weaves (no extra push forward)
      g.tailUp = 1.1; g.tailWag = 0.1; g.headTilt = -0.45; g.headYaw = -0.5; g.eyes = 0.3; g.purr = 1; g.bodyYaw = -0.15
      if (c.t > c.dur && !c.forced) go('sitnear', 4) }
    else if (S === 'hearth') { // part C: she fed the fire: he trots to the hearth, sits and watches the flames, then curls up in the warmth
      const s = SPOT.hearth; if (!onFloor) reach({ x: c.x, z: c.z, y: 0 }); else if (walkTo(s.x, s.z, 0.05, c.t < 2)) { face = s.face; if (c.t < 9 + (c.sitT ??= 0)) { g.sit = 1; g.eyes = 0.45; g.headPitch = -0.1; g.tailWag = 0.08 } else { g.curl = 1; g.eyes = 0; g.tailWag = 0.03 } } else c.sitT = c.t
      if (c.t > c.dur) { c.sitT = null; go('stretch', 2.6) } }
    else if (S === 'sitnear') { g.sit = 1; face = Math.atan2(hp.x - c.x, hp.z - c.z); g.headPitch = -0.3; g.tailWag = 0.25; if (c.t > c.dur) next() }
    else if (S === 'petted') { if (onFloor && dHer > 0.2 && !c.forced) walkTo(hp.x, hp.z, 0.16); g.sit = c.y > 0.1 ? 0 : 1; g.lie = c.y > 0.1 ? 1 : 0; face = Math.atan2(hp.x - c.x, hp.z - c.z); g.eyes = 0.05; g.headPitch = -0.35; g.headTilt = 0.4 * Math.sin(c.t * 1.5); g.tailUp = 1.1; g.tailWag = 0.08; g.purr = 1; g.earBack = -0.1
      if (c.forced && c.t % 1.2 < dt) burst(hearts.current, 3); if (c.t > c.dur) go('sitnear', 3) }
    else if (S === 'ignore') { g.sit = 1; face = Math.atan2(c.x - hp.x, c.z - hp.z); g.tailWag = 0.7; g.tailSpeed = 7; g.tailUp = -0.1; g.earBack = 0.6; g.eyes = 0.5; if (c.t > c.dur && !c.forced) next() }
    // couldn't get there (wedged in a corner, the way blocked): don't tremble at it; sit and wash a paw, or wander off
    if (c.navFail) { c.navFail = false; Object.assign(nav, newNav())
      if (S === 'wander' || S === 'zoom') c.target = null
      else if (!c.forced && S !== 'groom') go(Math.random() < 0.5 ? 'groom' : 'wander', 2.5 + Math.random() * 2) }
    // she's close: sometimes come and say hello
    if (!doing && (S === 'wander' || S === 'groom' || S === 'sitnear' || S === 'bat') && dHer < 0.9 && c.approachCD < 0 && !c.forced) { c.approachCD = 9 + Math.random() * 8; const r = Math.random(); if (r < 0.42 * (0.5 + c.mood)) { go('approach', 8); if (Math.random() < 0.6) say('mew') } else if (r < 0.72) go('aloof', 4 + Math.random() * 3) }
    // she heads for a comfy spot: sometimes he races her to it and curls up there (claims it)
    c.claimCD -= dt; c.scanT -= dt
    if (c.scanT < 0 && !c.forced) { c.scanT = 0.5; const mv = Math.hypot(hp.x - (c.hpx ?? hp.x), hp.z - (c.hpz ?? hp.z)); c.hpx = hp.x; c.hpz = hp.z
      if (mv > 0.03 && c.followCD < 0 && !doing && ['wander', 'groom', 'sitnear', 'bat', 'aloof'].includes(S) && Math.random() < 0.1 * (0.5 + c.mood)) { c.followCD = 60 + Math.random() * 40; go('follow', 22 + Math.random() * 15, { stillT: 0 }) }
      else if (S !== 'pip' && mv > 0.03 && c.claimCD < 0 && S !== 'eat' && S !== 'followYarn' && S !== 'claim' && S !== 'petted' && S !== 'rub' && S !== 'hearth' && S !== 'follow' && S !== 'ask' && S !== 'join' && S !== 'shake') for (const k of ['rug', 'chair', 'bed']) { const sp = SPOT[k], d1 = Math.hypot(hp.x - sp.x, hp.z - sp.z)
        if (d1 < 0.55 && d1 > 0.18 && Math.hypot(c.x - sp.x, c.z - sp.z) < 1.6) { c.claimCD = 40; if (Math.random() < 0.55) { go('claim', 14 + Math.random() * 10, { where: k, claimed: false, napPose: napPose(k), shifted: true }); break } } } }
    function next() { const day = T.day > 0.5, cd = c.cd || (c.cd = {}), now = c.clock || 0
      const W = { nap: day ? 1.3 : 0.5, napBasket: 1.3, napBed: 1.1, napRug: 0.9, napChair: 0.8, napShelf: 0.7, napSill: day ? 0.5 : 0.9, groom: 1.4, stretch: 0.7, chase: 1.1, bat: 1.2, sill: day ? 1.5 : 0.7, knead: 0.8, zoom: T.night > 0.5 || T.dusk > 0.4 ? 0.9 : 0.45, wander: 1.4 }
      for (const k in W) if ((cd[k] ?? -1) > now) W[k] = 0
      if (c.lastK) W[c.lastK] *= 0.25 // rarely the same thing twice in a row
      const k = pick(W); c.lastK = k; cd[k] = now + ({ zoom: 70, napShelf: 60, knead: 45, chase: 30, bat: 25, stretch: 15 }[k] ?? 20) * (0.7 + Math.random() * 0.6)
      const nap = (where) => go('nap', 12 + Math.random() * 14, { where, napPose: napPose(where), shifted: false, shiftT: 0 })
      if (k === 'nap') nap('beam'); else if (k === 'napBasket') nap('basket'); else if (k === 'napBed') nap('bed'); else if (k === 'napRug') nap('rug'); else if (k === 'napChair') nap('chair'); else if (k === 'napShelf') nap('shelf'); else if (k === 'napSill') nap('sillNap')
      else if (k === 'groom') go('groom', 4 + Math.random() * 3); else if (k === 'stretch') go('stretch', 2.6); else if (k === 'chase') go('chase', 12); else if (k === 'bat') go('bat', 6 + Math.random() * 5); else if (k === 'sill') go('sill', 10 + Math.random() * 10); else if (k === 'knead') go('knead', 4); else if (k === 'zoom') go('zoom', 4 + Math.random() * 2.5); else go('wander', 3 + Math.random() * 3) }
    // voice: mouth opens with a meow (a long 'mee-ow' shape) or a quick mew; the head lifts a little
    if (c.sayT > 0) { const L = c.sayK === 'meow' ? 0.6 : 0.32, k = 1 - c.sayT / L; c.sayT -= dt
      g.mouth = Math.max(g.mouth, Math.sin(Math.min(1, k) * Math.PI) * (c.sayK === 'meow' ? 0.9 : 0.5)); g.headPitch -= 0.15 * Math.sin(Math.min(1, k) * Math.PI); g.eyes = Math.max(g.eyes, 0.5) }
    if (onFloor && dHer < 1.25 && WATCH.has(doing) && OBSERVERS.has(S)) {
      g.headYaw = Math.max(-.52, Math.min(.52, ang(Math.atan2(hp.x - c.x, hp.z - c.z) - c.yaw)))
      g.headTilt = .21
    }
    c.purr = g.purr // hooks.js turns her recorded purr up from this
    if (face != null) c.yaw += ang(face - c.yaw) * Math.min(1, dt * 4)
    if (move) { const s = speed * move; c.x += Math.sin(c.yaw) * s * dt; c.z += Math.cos(c.yaw) * s * dt; if (onFloor) resolve(c, 0.04) }
    st.speed += ((legs ?? move * speed) - st.speed) * Math.min(1, dt * 8); st.run = speed > 0.4 ? 1 : 0; st.phase += dt * st.speed / (CAT_CFG.stride * CAT_SCALE) * 1.6
    apply(dt)
  })
  function apply(dt) {
    if(c.y>.14)roomActors.remove(c)
    else roomActors.floor(c,.085,p=>freeAt(p.x,p.z,.04))
    root.current.position.set(c.x, c.y, c.z); root.current.rotation.set(0, c.yaw, c.wob || 0)
    // yarn ball rolls with friction and bounces off walls / furniture
    const b = c.ball
    if (b.held) { ball.current.position.set(b.hx, b.hy, b.hz); return } // part C: in her hand (Activities.jsx keeps hx/hy/hz on her hand)
    const nx = b.x + b.vx * dt, nz = b.z + b.vz * dt
    if (freeAt(nx, nz, 0.03)) { b.x = nx; b.z = nz }
    else if (freeAt(nx, b.z, 0.03)) { b.x = nx; b.vz *= -0.6 }
    else if (freeAt(b.x, nz, 0.03)) { b.z = nz; b.vx *= -0.6 }
    else { b.vx *= -0.6; b.vz *= -0.6 }
    const friction = 0.985 ** (dt * 60)
    b.vx *= friction; b.vz *= friction; const sp = Math.hypot(b.vx, b.vz); b.spin += sp * dt / 0.03
    ball.current.position.set(b.x, 0.03, b.z); ball.current.rotation.set(b.spin, Math.atan2(b.vx, b.vz), 0)
  }
  return <>
    <group ref={root}><group scale={CAT_SCALE}><Quadruped cfg={CAT_CFG} st={st} /></group><Hearts gref={hearts} y={0.14} size={0.085} /></group>
    <group ref={ball}><mesh geometry={GEO.sph} material={cel('#c97b9a')} scale={0.03} /><mesh geometry={GEO.sph} material={OUT.petProp} scale={0.03} />{[0, 1, 2].map(i => <mesh key={i} geometry={GEO.tor} material={cel('#e8a0bb')} scale={[0.029, 0.029, 0.02]} rotation={[i * 1.1, i * 0.7, 0]} />)}</group>
  </>
}
