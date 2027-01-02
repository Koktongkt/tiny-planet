// Plays the villagers' moments (npc/moments.js) on their own rig: a pose, what they hold, a face and a sound, in the place
// where their day already has them. Their stop, their way and their clock stay as they are, except that a stop lasts as
// long as the moment played there. Installed by the lazy character loaders, like the idle and work layers.
import { Vector3 } from 'three'
import { felt, heard } from '../../animation/moments.js'
import { smooth } from '../../animation/hobby.js'
import { dayFromPhase } from '../../save/schema.js'
import { minuteAt } from '../../npc/diary.js'
import { carrying, momentAt } from '../../npc/moments.js'
import { VIEW } from '../../common.jsx'
import { memory } from '../../memory/index.js'
import { R } from '../../world.js'
import { onHouse } from '../../world/village.js'
import { periodAt, WEATHER } from '../../talk/state.js'
import { forestSlot } from '../../npc/forestDays.js'
import { poseLayer } from './poseLayer.js'
import { villageItems, villagePoses } from './villagePoses.js'
export { setDown } from './setDown.js' // from here, so that it shares this file's download

const lively = new Set(['bowls', 'bear', 'burnt', 'chase', 'puff', 'fan', 'jig', 'twirl', 'sneeze', 'pirate', 'slippery', 'pail', 'bigfish', 'weed', 'cloud', 'dizzy', 'strong', 'beedance', 'beesuit', 'tins']) // left out when motion is reduced
const alone = new Set(['doze', 'burnt', 'sock', 'squint', 'chase', 'sneeze', 'jig', 'yawn', 'twirl', 'nod', 'pail', 'hooked', 'slippery', 'weed', 'cloud', 'dizzy', 'tins']) // over as soon as somebody talks to them
const carried = new Set(['laundry', 'groceries', 'parcel', 'read'])
// They mostly look out to sea, in at a stall or down at their work. These they turn round for, a little past her, so that they can be seen.
const shown = new Set(['flask', 'gull', 'boot', 'bigfish', 'hawk', 'dry', 'octopus', 'cat', 'chart', 'bottle', 'tangle', 'crab', 'boat', 'pail', 'pirate', 'flies', 'dragonfly', 'flute',
  'sharpen', 'frog', 'crow', 'sing', 'ducklings', 'snail', 'cradle', 'hat', 'choir', 'cloud', 'strong', 'listen', 'kite', 'dizzy', 'ghost',
  'smoker', 'honeydrop', 'nosebee', 'beeheart', 'beedance', 'finds', 'sticky', 'beesuit'])
const own = { Aiko: 'lakeside-gear', Kenta: 'dockCoil' } // what they always carry, put away meanwhile
const seen = 9 // units: further off is over the horizon, where nobody would see it
// Ume turns from her bench to the path with the mortar, so that what she does is seen. The walker does the turning.
const outward = { name: 'grind', u: 0, target: onHouse(10, -.1, 1.9) }
const settle = 1.1 // seconds in place before anything starts
const _s = new Vector3(), _f = new Vector3()
const atRest = { action: 'rest', u: 0 }
function towardHer(n, f) { // f: the way their day has them face, whichever way they are turning just now
  const her = window.__player?.n
  if (!her) return null
  _s.copy(her).sub(n).projectOnPlane(n).normalize()
  const a = Math.atan2(_f.crossVectors(f, _s).dot(n), f.dot(_s)) // how far round she is
  return Math.abs(a) < 1.1 ? null : f.clone().projectOnPlane(n).normalize().applyAxisAngle(n, a - Math.sign(a) * .6).add(n)
}
// A keeper has greeted whoever came, and has empty hands, before anything new begins at the counter. What is already
// going on when she walks up is seen through, unless a gull is after the fish.
const greeting = st => st.shop && (st.shopGreeting < 9 || st.shop.u < .9), gull = st => st.shop && st.quayTime - (st.shooAt ?? -100) < 7
// Natsu has no stops of her own: she stands by her door or near Momo, or keeps one of the forest's appointments
const besideMomo = (npc, wet) => {
  const lead = window.__npcs?.find(o => o.key === npc.w.follow), a = window.__rot.a
  if (npc.st.sisterAct === 'help' || lead?.visitHost) return 'visit' // helping, or both at somebody's stall
  return forestSlot(npc.key, dayFromPhase(a), periodAt(a), a, wet)?.stage || 'stand'
}
const stageOf = (npc, st, wet) => {
  if (st.local) return st.spare || 'busy' // Masaru and the bee family keep their own clock: between two jobs they say where they are
  if (st.move > .12) return 'walk'
  if (npc.w.follow) return besideMomo(npc, wet)
  if (npc.w.mode !== 'path') return st.act ? npc.stage : 'walk' // the stage is where they are bound for until they get there
  return npc.visitHost ? 'visit' : st.act === 'sit' ? 'bench' : 'pause'
}

export function installMoments(st, name, reduced = false) {
  if (!st.contextual || !villagePoses[name]) return
  const poses = villagePoses[name], under = st.stepIdle, hobby = { pose: 'free', t: 0, u: 0, turn: 0, talking: false, heard, felt }, fore = new Vector3()
  let turn = null
  // the walker asks which way to face when they stand still
  st.turnFor = (fwd, no) => { if (no) return; fore.copy(fwd); if (turn) fwd.copy(turn).sub(npc.n) }
  let npc = null, now = null, layer = null, last = null, still = 0, hands = null, basket = null, unregister = null, size = 0
  const end = () => {
    now = null; if (st.woodCue === outward) delete st.woodCue; turn = null; delete st.hobby; st.dally = false; still = 0
    const L = st.life
    if (L) { L.arc = L.blush = L.squint = 0; L.mood = 'happy'; if (basket != null) L.basket = basket }
    basket = null
  }
  const start = (pose, secs, stage, key) => {
    hobby.bee = st.bee // the farm's own bees come when a pose asks for them (beefarm/bees.js)
    now = { secs, stage, key }; hobby.pose = pose; hobby.t = 0; st.hobby = hobby; if (pose === 'grind') st.woodCue = outward
    turn = shown.has(pose) && st.act !== 'sit' ? towardHer(npc.n, fore) : null
    st.dally = stage === 'pause' && !carried.has(pose) // the round waits, as any other stop does
    if (name === 'Hana' && st.life) { basket = !!st.life.basket; st.life.basket = false }
  }
  st.stepIdle = (dt, busy, near, stage, daylight) => {
    npc ??= st.local ?? window.__npcs?.find(o => o.st === st)
    const a = window.__rot?.a
    st.clock = (st.clock || 0) + dt
    if (!npc || a == null) return under?.(dt, busy, near, stage, daylight)
    const talking = !!npc.w.talking, wet = /rain|drizzle|storm/.test(WEATHER.kind), here = stageOf(npc, st, wet), spell = npc.spell?.until > performance.now() ? npc.spell : null, own = npc.scene?.pose ?? spell?.pose, pinned = own ?? window.__moment?.[name] // a story's own pose (stories/things/scenes.js, and a tune in coastwork.js) plays through the talk
    const her = window.__player?.n, unseen = VIEW.mode === 'orbit' || her && npc.n && npc.n.distanceTo(her) * R > seen + (now ? 3 : 0)
    const taken = unseen || st.local && !st.spare || !npc.ready || st.forestHidden || st.quayHidden || st.meadowMoment || st.teaGuest || st.act === 'teaPour' || st.quayCrate || st.fetching || st.fishAction || st.serving || st.familyLink || st.act === 'yuiTwirl' || npc.childStop?.escort || npc.childStop?.familyAct || st.holdBale || st.cart || gull(st) || npc.trip && !npc.w.leads || npc.w.event || st.woodCue && st.woodCue !== outward // Momo is on a trip all day: it only means that his sister follows
    if (now) {
      if (!talking || own || hobby.t < 3) hobby.t += dt * (reduced ? .5 : 1)
      hobby.u = Math.min(1, hobby.t / now.secs); hobby.talking = talking && !spell; hobby.tune = !!spell; hobby.wet = wet
      const load = carried.has(hobby.pose), moved = load ? here === 'visit' || hobby.pose === 'read' && here !== 'walk' : here !== now.stage
      if (taken || moved || talking && alone.has(hobby.pose) || !talking && hobby.t > now.secs || pinned && pinned !== hobby.pose || !pinned && now.key === 'pinned') end()
      else if (load && !now.pinned && !talking && here === 'pause' && hobby.pose !== 'parcel') { // puts it down where she stops
        const next = carrying(npc.key, dayFromPhase(a), minuteAt(a), wet)
        if (next !== hobby.pose) end()
      }
    } else if (!taken && (!talking || own)) {
      still = here === now?.stage || here === last?.here ? still + dt : 0; (last ??= {}).here = here
      const day = dayFromPhase(a), minute = minuteAt(a)
      if (pinned) { if (poses[pinned]?.pose && !greeting(st)) start(pinned, 1e4, here, 'pinned') }
      else if (still > (here === 'pause' || here === 'walk' ? .3 : st.local ? .7 : settle) && !(busy && here !== 'walk') && !greeting(st)) {
        const m = momentAt(npc.key, day, minute, here, wet), key = m && m.kind + day + ':' + m.slot
        const load = !m && (here === 'pause' || here === 'walk' && !near) && carrying(npc.key, day, minute, wet)
        if (m && last.key !== key && !(reduced && lively.has(m.pose))) { last.key = key; start(m.pose, m.secs, here, key) }
        else if (load) start(load, 1e4, here, 'carry')
      }
    }
    if (now) { if (st.act !== 'sit') st.actW *= 1 - smooth(hobby.t / .35); if (name === 'Ishi') st.courtRest = true; st.sisterAct = null; if (st.shop) { st.shop.action = null; st.shop = atRest } } // his cane and pipe wait, and so does a counter's own routine
    under?.(dt, busy || !!now && !carried.has(hobby.pose), near, stage, daylight)
  }
  const pose = st.momentPose = (B, S) => {
    const L = st.life
    if (now && L && !(carried.has(hobby.pose) && hobby.talking)) { L.fid = null; L.idle = 0 }
    if (!now && (!layer || layer.idle)) return
    if (!layer) {
      layer = poseLayer(S, poses, villageItems)
      unregister = memory.onTrim(layer, phase => phase === 'expired' ? layer.trim() : 0)
      layer.group.userData.surfaceRole = layer.floor.userData.surfaceRole = 'prop'
      B.root.add(layer.group); B.root.parent.add(layer.floor)
      if (st.batch) { hands = st.batch.hands; st.batch.hands = () => now ? '' : hands?.() ?? st.batch.occupied }
    }
    // on a bench or a stool the seat decides how low they are, in the rig's own measure
    hobby.seat = st.act === 'sit' && st.seatSurface != null ? st.seatSurface / (size ||= layer.floor.getWorldScale(_s).x) : null
    layer.pose(B, st)
    if (own[name]) { const gear = pose.gear ??= B.root.getObjectByName(own[name]); if (gear) gear.visible = !now }
    if (name === 'Daikichi' && now && L) { if (L.props?.spatula) L.props.spatula.visible = false; if (L.wok) L.wok.show = 0 }
    if (!now || !L || hobby.talking) return
    const f = poses[hobby.pose].face, look = typeof f === 'function' ? f(hobby) : f
    L.mood = look?.mood ?? 'happy'; L.gx = look?.gx ?? 0; L.gy = look?.gy ?? 0; L.squint = look?.squint ?? 0; L.blush = look?.blush ?? 0; L.arc = look?.shut || look?.mood === 'laugh' ? 1 : 0
    st.actMood = null
  }
  return () => { unregister?.(); layer?.dispose(); if (hands && st.batch) st.batch.hands = hands; delete st.hobby; delete st.turnFor; delete st.momentPose; if (under) st.stepIdle = under }
}
