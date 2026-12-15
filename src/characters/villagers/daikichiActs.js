// Daikichi's own motion, posed on top of the shared life layer (life.js runs first; these add to the same bones). His
// feel (KT): a fiery, passionate, loud noodle cook.
//   station  his wok station stands in front of him (L.station). His left hand keeps hold of the wok handle the whole
//            time and his right hand holds the spatula; at the station he cooks most of the time
//   cook     an energetic stir-fry: the left hand shakes the wok back and forth, every beat a big toss (the wok tips up,
//            the noodles fly and land back in, the flame flares), the right hand works the spatula fast, knees
//            bouncing, head bobbing in time, a shout on each toss
//   welcome  the player comes near (st.greetN bumps): he leans in, throws a fist up high (the spatula, at the
//            station) with a big open-mouthed shout, then pumps it twice
//   laugh    a belly laugh: a hand (both, away from the station) on his belly, shoulders bouncing, eyes squeezed shut
//   wave     a big wave over his head at a passer-by (the game's passing greet, and now and then out front)
// In the game (App.jsx, the cook's day plan) st.act says where he is: 'cook' at his stove, 'tout' out front looking
// round for customers, and st.tool = 'spatula' when he strolls the square with it in hand.
// Everything is additive, frame-rate independent and fades in and out with the fidget envelope. The wok is not on a
// bone: daikichiPost places it each frame so its handle end follows his left hand while the bowl stays over the stove.
import * as THREE from 'three'
import { envelope, triggerBlink } from '../../animation/lifeCore.js'

const sst = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
const bump = (k, n = 1) => Math.max(0, Math.sin(k * Math.PI * n))
const TAU = Math.PI * 2
const toward = (bone, ax, v, w) => { bone.rotation[ax] += (v - bone.rotation[ax]) * w } // blend a joint toward a held pose

export function startGesture(L, g) { L.fid = g; L.fu = 0; L.fidPrev = g; L.fidN = L.P.fidgetEvery[0] + 2 }

/** the props attachGear hung on him and in front of him (found once by name) */
function props(L, B) {
  if (L.props) return L.props
  const f = (n) => B.root.getObjectByName(n) || B.root.parent?.getObjectByName(n) || null
  const P = { station: f('dkStation'), wok: f('dkWok'), food: f('dkFood'), spatula: f('dkSpatula'), handL: f('dkHandL') }
  if (P.station && P.wok && P.spatula && P.handL) L.props = P // the gear mounts a frame or two after the body: keep looking until it is all there
  return P
}

// the toss beat inside the cook move (seconds per beat)
const BEAT = 1.35

/** run after lifeStep: the station hold, his moves, and the flame and food (the wok itself is placed in daikichiPost) */
export function daikichiActs(L, B, st, dt) {
  const FID = L.P.fidgets, mv = st.move || 0, idleOk = mv < 0.2, Pr = props(L, B)
  // at his stove: in the studio when it is switched on; in the game once he has arrived for the 'cook' stop
  L.station = L.studio ? !!L.studioStation : st.act === 'cook' && (st.actW || 0) > 0.6
  const at = L.station && idleOk, tout = !L.studio && st.act === 'tout' && idleOk
  // a passer-by greets him (the game's passing wave): a big wave back, once per greeting
  if (st.act === 'wave' && !L.waveSeen && idleOk && !at) { L.waveSeen = 1; startGesture(L, 'wave') }
  if (st.act !== 'wave') L.waveSeen = 0
  // the player came near: the studio / walker bumps st.greetN
  if (st.greetN && st.greetN !== L.greetSeen) { L.greetSeen = st.greetN; if (idleOk) { startGesture(L, 'welcome'); triggerBlink(L.blink) } }
  // at the station he picks from his station list instead (life.js rolls from the day set)
  const list = at ? L.P.station : tout ? L.P.tout : null // out front he picks from his tout list
  if (list && L.fid && L.fid !== L.seenFid && !list.includes(L.fid) && L.fid !== 'welcome' && L.fid !== 'wave') startGesture(L, list[Math.floor(Math.random() * list.length)])
  if (!at && L.fid === 'cook') startGesture(L, 'look') // no cooking without the station
  L.seenFid = L.fid
  const fid = idleOk && L.fid && FID[L.fid] ? L.fid : null
  const d = fid ? FID[fid] : 1, k = fid ? L.fu / d : 0
  let toss = 0, shake = 0, stir = 0, fire = 0.35, hop = 0

  // the station hold: left hand on the wok handle, right hand with the spatula over the wok (blended in and out)
  const hw = L.holdW = (L.holdW ?? 0) + ((at ? 1 : 0) - (L.holdW ?? 0)) * Math.min(1, dt * 5)
  if (hw > 0.01) {
    toward(B.upL, 'x', -0.62, hw); toward(B.upL, 'z', 0.18, hw); toward(B.foL, 'x', -1.05, hw)
    toward(B.upR, 'x', -0.78, hw); toward(B.upR, 'z', -0.55, hw); toward(B.foR, 'x', -0.85, hw)
    B.chest.rotation.x += 0.05 * hw; B.head.rotation.x += 0.08 * hw; L.gy = Math.min(L.gy ?? 0, -0.45 * hw) // eyes on the wok
    if (!fid) { L.mood = 'focus'; stir = 0.25 * hw } // between moves: a slow, idle stir
  }

  if (fid === 'cook') {
    const e = envelope(L.fu, d, 0.6), ph = L.fu / BEAT, b = ph - Math.floor(ph) // b: 0..1 inside each beat
    // the toss: pull back and flick up at the start of each beat; the shake runs between tosses
    toss = (sst(0.0, 0.12, b) * (1 - sst(0.22, 0.42, b))) * e
    shake = Math.sin(L.fu * TAU * 3.2) * (1 - toss) * e
    stir = (0.6 + 0.4 * (1 - toss)) * e
    hop = sst(0.06, 0.2, b) * (1 - sst(0.2, 0.46, b)) * e // the noodles fly up and land back in
    fire = 0.45 + 0.55 * e * (0.4 + 0.6 * sst(0.0, 0.1, b) * (1 - sst(0.18, 0.5, b))) // the flame roars on each toss
    // the left arm drives the wok: back-and-forth shake, a sharp pull-back and lift on the toss
    B.upL.rotation.x += 0.07 * shake + 0.12 * toss; B.foL.rotation.x += -0.05 * shake - 0.14 * toss
    // the whole body cooks: knees bounce on the beat, a lean into the toss, head bobbing in time
    const bob = Math.abs(Math.sin(L.fu * TAU * 1.6)) * e
    B.root.position.y -= 0.0045 * bob + 0.003 * toss; B.thL.rotation.x -= 0.18 * bob; B.shLn.rotation.x += 0.3 * bob; B.thR.rotation.x -= 0.18 * bob; B.shRn.rotation.x += 0.3 * bob
    B.chest.rotation.x += 0.05 * toss; B.chest.rotation.y += 0.05 * Math.sin(L.fu * TAU * 0.8) * e; B.head.rotation.z += 0.06 * Math.sin(L.fu * TAU * 1.6) * e
    // a shout on every toss, fierce focus in between
    L.mood = toss > 0.35 ? 'excited' : 'focus'; L.blush = Math.max(L.blush, 0.6 * e)
    if (L.fu - dt < BEAT * Math.floor(ph) + 0.02 && L.fu >= BEAT * Math.floor(ph) + 0.02 && Math.floor(ph) % 2 === 1) triggerBlink(L.blink)
  } else if (fid === 'welcome') {
    const e = envelope(L.fu, d, 0.25), up = sst(0.05, 0.25, k) * (1 - sst(0.82, 1, k)), pump = up * bump((L.fu - d * 0.32) * 2.6 / 1.0, 1) * sst(0.3, 0.36, k)
    // leans in and throws the right fist (the spatula, at the station) high, then pumps it twice
    B.root.rotation.x += 0.07 * e; B.chest.rotation.x += 0.06 * e; B.root.position.y += 0.003 * bump(sst(0, 0.3, k))
    toward(B.upR, 'x', -2.7 + 0.3 * pump, up); toward(B.upR, 'z', 0.42, up); toward(B.foR, 'x', -0.25 - 0.55 * pump, up) // up and out to his side, clear of the face
    if (!at) { B.upL.rotation.z -= 0.25 * e; B.foL.rotation.x -= 0.6 * e; B.upL.rotation.x -= 0.25 * e } // a fist at his side
    B.head.rotation.z -= 0.06 * e
    L.mood = 'excited'; L.blush = Math.max(L.blush, e); L.squint = 0.15; L.gy = 0.1
  } else if (fid === 'laugh') {
    const e = envelope(L.fu, d, 0.3), sh = Math.abs(Math.sin(L.fu * 17)) * e, roll = Math.sin(L.fu * 5) * e
    // a hand on his belly (both away from the station), shoulders bouncing, the whole body shaking with it
    toward(B.upR, 'x', -0.35, e); toward(B.upR, 'z', -0.42, e); toward(B.foR, 'x', -1.25, e)
    if (!at) { toward(B.upL, 'x', -0.35, e); toward(B.upL, 'z', 0.42, e); toward(B.foL, 'x', -1.25, e) }
    B.chest.rotation.x -= 0.05 * sh; B.root.position.y += 0.003 * sh; B.upL.rotation.z -= 0.04 * sh; B.upR.rotation.z += 0.04 * sh
    B.head.rotation.z += 0.09 * roll; B.chest.rotation.z += 0.03 * roll
    L.mood = 'laugh'; L.arc = e; L.blush = Math.max(L.blush, e)
  } else if (fid === 'wave') {
    const e = envelope(L.fu, d, 0.25), w = Math.sin(L.fu * 9) * e
    // the free arm up high and out to his side, the hand sweeping side to side; a big grin
    const sd = st.tool === 'spatula' ? 'L' : 'R', s_ = sd === 'R' ? 1 : -1
    toward(B['up' + sd], 'x', -2.4, e); toward(B['up' + sd], 'z', s_ * (0.5 + 0.28 * w), e); toward(B['fo' + sd], 'x', -0.45, e)
    B.head.rotation.z -= s_ * 0.07 * e; B.chest.rotation.z -= s_ * 0.03 * e; B.root.position.y += 0.002 * Math.abs(w)
    L.mood = 'excited'; L.blush = Math.max(L.blush, e); L.squint = 0.12
  }
  if (fid !== 'laugh') L.arc = 0
  // strolling the square with his spatula: the right forearm up, the spatula held upright like a baton
  const cw = L.carryW = (L.carryW ?? 0) + ((st.tool === 'spatula' && !at ? 1 : 0) - (L.carryW ?? 0)) * Math.min(1, dt * 5)
  if (cw > 0.01 && !(fid === 'welcome' || fid === 'laugh')) { toward(B.foR, 'x', -1.05, 0.8 * cw); toward(B.upR, 'z', -0.12, 0.5 * cw) }

  // the right hand works the spatula: quick little circles into the wok
  if (stir > 0) { const a = L.fu * TAU * (fid === 'cook' ? 2.6 : 1.1); B.upR.rotation.x += 0.08 * Math.sin(a) * stir; B.upR.rotation.z += 0.07 * Math.cos(a) * stir; B.foR.rotation.x += 0.12 * Math.cos(a) * stir }

  // hand the wok state to daikichiPost (it places the wok once the bones are final)
  L.wok = { toss, shake, hop, show: hw }
  if (Pr.station) Pr.station.visible = !!(L.studio && L.station)
  if (Pr.spatula) Pr.spatula.visible = hw > 0.2 || cw > 0.2
  const own = fid === 'welcome' || fid === 'laugh' ? envelope(L.fu, d, 0.25) : 0 // those moves pose the right arm themselves
  if (Pr.spatula) Pr.spatula.rotation.x = 0.55 - 2.1 * cw * (1 - hw) * (1 - own) // carried: tipped up like a baton; at the wok: angled down into it
  L.fireT = (L.fireT || 0) + dt
  L.fire = fire // the stove's flame reads this (StoveParts)
}

const _h = new THREE.Vector3(), _c = new THREE.Vector3()
/** after lifePost: put the wok's handle end in his left hand and its bowl over the stove, tipped by the toss */
export function daikichiPost(L) {
  const Pr = L.props, W = L.wok; if (!Pr || !Pr.wok || !W) return
  Pr.wok.visible = W.show > 0.5 && !!L.station
  if (!Pr.wok.visible || !Pr.handL || !Pr.station) return
  const space = Pr.wok.parent; space.updateWorldMatrix(true, false); Pr.handL.updateWorldMatrix(true, false)
  space.worldToLocal(Pr.handL.getWorldPosition(_h))
  const top = Pr.station.userData.top // the stove ring centre (station space = wok space)
  _c.set(top.x, top.y, top.z)
  // the bowl rides on the ring, nudged back and forth by the shake and pulled up and back on the toss
  const yaw = Math.atan2(_c.x - _h.x, _c.z - _h.z)
  Pr.wok.position.set(_h.x, _h.y, _h.z)
  const reach = Math.hypot(_c.x - _h.x, _c.z - _h.z), lift = (_c.y + 0.006 + 0.012 * W.toss) - _h.y
  Pr.wok.rotation.set(0, yaw, 0)
  const arm = Pr.wok.children[0] // the wok body: handle end at the origin, bowl along +z
  arm.rotation.x = -Math.atan2(lift, reach) * 0.85 - 0.22 * W.toss // tip the far edge up on the toss
  arm.scale.setScalar(1)
  arm.userData.reach = reach
  // keep the bowl centre at the stove: the handle length is fixed, so the bowl slides along with the hand
  if (Pr.food) { Pr.food.position.y = Pr.food.userData.y + 0.03 * W.hop; Pr.food.rotation.x = -1.6 * W.hop; Pr.food.rotation.z = 0.4 * W.hop * Math.sin(L.fireT * 3) }
}
