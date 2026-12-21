// Hana's own motion, posed on top of the shared life layer (life.js runs first; these add to the same bones). Her feel
// (KT): a cheerful, bubbly, energetic kid who loves flowers.
//   twirl    spins once on the spot, arms out, skirt flaring and pigtails swinging out, then lands in a little pose
//            (hands clasped under her chin, one heel up). Rare: at most once per idle spell; a second roll becomes bounce
//   sniff    spots a flower at her feet, squats, cups it in both hands, sniffs it with her eyes closed, then a happy sway
//   pick     squats and picks a flower, holds it up to admire it, then tucks it into her hat band, where it stays for the
//            rest of the day (with the basket on her arm, it goes into the basket instead)
//   bounce   can't stand still: little bounces on her toes, fists up by her chin
//   butterfly a butterfly flutters in and loops in front of her face; she follows it with her eyes and head, lunges and
//            claps her cupped hands shut, it slips out just above, she peeks into her empty hands, looks up and laughs
//   greet    the player comes near (st.greetN bumps): pops up onto her toes and waves both arms over her head
//   walk     a happy walk: smiling, her head bobbing side to side with her steps (no extra spring in the step)
//   basket   sometimes she carries a small basket of flowers hanging from her left hand; it stays level as she moves
// Everything is additive, frame-rate independent and fades in and out with the fidget envelope.
import { envelope, triggerBlink } from '../../animation/lifeCore.js'
import { T } from '../../common.jsx'

const sst = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
const bump = (k, n = 1) => Math.max(0, Math.sin(k * Math.PI * n))
const TAU = Math.PI * 2

export function startGesture(L, g) { L.fid = g; L.fu = 0; L.fidPrev = g; L.fidN = L.P.fidgetEvery[0] + 2 }

// a squat toward something on the ground in front (additive; d 0..1)
function squat(B, d) {
  B.root.position.y -= 0.085 * d; B.root.rotation.x += 0.1 * d; B.chest.rotation.x += 0.14 * d // knees, not a bow (a bow hides her face under the hat)
  B.thL.rotation.x -= 1.4 * d; B.shLn.rotation.x += 1.75 * d; B.thR.rotation.x -= 0.9 * d; B.shRn.rotation.x += 1.5 * d
  B.ftL.rotation.x -= 0.25 * d; B.ftR.rotation.x -= 0.25 * d
}

/** the props attachLook hung on her bones (found once by name) */
function props(L, B) {
  if (L.props) return L.props
  const f = (n) => B.root.getObjectByName(n) || null
  return (L.props = { hat: f('hanaHatFlower'), hand: f('hanaHandFlower'), basket: f('hanaBasket'), extra: f('hanaBasketExtra'), dress: f('hanaDress'), bfly: B.root.parent?.getObjectByName('hanaButterfly') || null, ground: B.root.parent?.getObjectByName('hanaGroundFlower') || null })
}

/** run after lifeStep: her fidgets, the greeting, the happy walk, the basket and the flower props */
export function hanaActs(L, B, st, dt) {
  const FID = L.P.fidgets, mv = st.move || 0, idleOk = mv < 0.2, Pr = props(L, B)
  const admire=idleOk && st.forestAct==='admire'
  if(admire && !L.gardenVisit)startGesture(L,'sniff')
  L.gardenVisit=admire
  // the day's flower in her hat goes at night (a fresh one tomorrow); the basket is rolled each morning
  const night = T.night > 0.6
  if (night) L.hatFlower = 0
  if (L.wasNight && !night && L.basketAuto) L.basket = Math.random() < 0.5
  L.wasNight = night
  if (L.basket == null) { L.basket = Math.random() < 0.5; L.basketAuto = true }
  // the player came near: the studio / walker bumps st.greetN
  if (st.greetN && st.greetN !== L.greetSeen) { L.greetSeen = st.greetN; if (idleOk) { startGesture(L, 'greet'); triggerBlink(L.blink) } }
  // twirl at most once per idle spell: a second roll becomes a bounce
  if (L.idle < 0.5) L.twirlSpell = 0
  if (L.fid === 'twirl' && L.seenFid !== 'twirl') { if (L.twirlSpell) startGesture(L, 'bounce'); else L.twirlSpell = 1 }
  L.seenFid = L.fid
  let handFlower = 0, flare = 0, calm = 0, spinTo = 0, ground = 0, lungeTo = 0, bf = null
  L.pig = L.pig || { x: 0, y: 0 }
  const fid = idleOk && L.fid && FID[L.fid] ? L.fid : null
  const d = fid ? FID[fid] : 1, k = fid ? L.fu / d : 0
  if (fid === 'twirl') {
    const wind = bump(sst(0, 0.2, k)), spin = sst(0.16, 0.72, k), sp = bump(spin), open = sst(0.12, 0.24, k) * (1 - sst(0.7, 0.84, k))
    const pose = sst(0.74, 0.86, k) * (1 - sst(0.93, 1, k))
    spinTo = TAU * spin // a full turn, so she ends facing where she started
    B.root.position.y += 0.004 * open - 0.004 * wind; B.ftL.rotation.x += 0.4 * open; B.ftR.rotation.x += 0.4 * open
    B.upL.rotation.z -= 1.1 * open; B.upR.rotation.z += 1.1 * open; B.foL.rotation.x -= 0.25 * open; B.foR.rotation.x -= 0.25 * open
    B.head.rotation.z += 0.1 * sp
    // the landing pose: hands clasped under her chin, head tilted, one heel kicked up behind
    B.upL.rotation.x -= 1.15 * pose; B.upR.rotation.x -= 1.15 * pose; B.foL.rotation.x -= 1.95 * pose; B.foR.rotation.x -= 1.95 * pose
    B.upL.rotation.z += 0.42 * pose; B.upR.rotation.z -= 0.42 * pose; B.head.rotation.z += 0.14 * pose
    B.thL.rotation.x += 0.12 * pose; B.shLn.rotation.x += 0.9 * pose
    flare = sp
    if (L.pig) { L.pig.x = sp; L.pig.y = sp }
    L.mood = pose > 0.3 ? 'excited' : 'happy'; L.blush = Math.max(L.blush, open + pose); L.squint = 0.1
  } else if (fid === 'sniff') {
    const down = sst(0, 0.22, k) * (1 - sst(0.78, 0.95, k)), cup = sst(0.14, 0.32, k) * (1 - sst(0.74, 0.9, k))
    const sn = sst(0.34, 0.44, k) * (1 - sst(0.62, 0.7, k)), sway = sst(0.62, 0.7, k) * (1 - sst(0.86, 0.96, k))
    squat(B, 0.9 * down)
    B.upL.rotation.x -= 0.95 * cup; B.upR.rotation.x -= 0.95 * cup; B.upL.rotation.z += 0.3 * cup; B.upR.rotation.z -= 0.3 * cup
    B.foL.rotation.x -= 0.35 * cup; B.foR.rotation.x -= 0.35 * cup
    B.head.rotation.x += 0.22 * down + 0.08 * sn + 0.025 * Math.sin(L.fu * 15) * sn // little sniffs
    B.head.rotation.z += 0.13 * Math.sin(L.fu * 5) * sway; B.chest.rotation.z += 0.04 * Math.sin(L.fu * 5) * sway
    calm = sn; L.gy = -0.8 * down * (1 - sn); ground = sst(0, 0.12, k) * (1 - sst(0.9, 1, k))
    L.mood = 'happy'; L.blush = Math.max(L.blush, sn + sway)
  } else if (fid === 'pick') {
    const sq = sst(0, 0.18, k) * (1 - sst(0.3, 0.42, k)), reach = sst(0.05, 0.2, k) * (1 - sst(0.3, 0.42, k)), tug = bump(sst(0.24, 0.32, k))
    const adm = sst(0.36, 0.46, k) * (1 - sst(0.6, 0.68, k)), tuck = sst(0.6, 0.7, k) * (1 - sst(0.84, 0.94, k))
    squat(B, 0.85 * sq)
    B.upR.rotation.x -= 1.3 * reach - 0.2 * tug; B.upR.rotation.z += 0.1 * reach; B.foR.rotation.x -= 0.3 * reach
    B.root.position.y += 0.002 * tug; B.head.rotation.x += 0.35 * sq
    // holds it up in front of her face to admire it
    B.upR.rotation.x -= 1.25 * adm; B.upR.rotation.z -= 0.5 * adm; B.foR.rotation.x -= 1.3 * adm; B.head.rotation.z += 0.12 * adm; B.head.rotation.y -= 0.1 * adm
    if (L.basket) { // into the basket on her left arm: the right hand comes across and down
      B.upR.rotation.x -= 0.55 * tuck; B.upR.rotation.z -= 0.45 * tuck; B.foR.rotation.x -= 0.6 * tuck; B.chest.rotation.y += 0.12 * tuck; B.head.rotation.x += 0.2 * tuck
    } else { // up to the hat band on her right side
      B.upR.rotation.x -= 0.8 * tuck; B.upR.rotation.z += 1.25 * tuck; B.foR.rotation.x -= 1.55 * tuck; B.head.rotation.z += 0.1 * tuck
    }
    handFlower = k > 0.27 && k < 0.77 ? 1 : 0
    if (k >= 0.77 && L.pickDone !== L.fu0) { L.pickDone = L.fu0; if (L.basket) L.basketExtra = 1; else L.hatFlower = 1 }
    L.gy = -0.8 * sq + 0.2 * adm; L.mood = adm > 0.3 ? 'excited' : 'happy'; L.blush = Math.max(L.blush, adm)
  } else if (fid === 'bounce') {
    const e = envelope(L.fu, d, 0.3), b = Math.max(0, Math.sin(L.fu * TAU * 2.2)) * e
    B.root.position.y += 0.0035 * b; B.ftL.rotation.x += 0.35 * b; B.ftR.rotation.x += 0.35 * b; B.chest.rotation.x -= 0.03 * b
    B.upL.rotation.x -= 1.0 * e; B.upR.rotation.x -= 1.0 * e; B.foL.rotation.x -= 1.7 * e; B.foR.rotation.x -= 1.7 * e
    B.upL.rotation.z += 0.3 * e; B.upR.rotation.z -= 0.3 * e; B.head.rotation.z += 0.07 * Math.sin(L.fu * 9) * e
    L.mood = e > 0.5 && Math.sin(L.fu * TAU * 1.1) > 0.75 ? 'excited' : 'happy'; L.blush = Math.max(L.blush, e)
  } else if (fid === 'butterfly') {
    // the butterfly's path (her model space, she faces +z): in from the front right, a loop at face height, a dodge up as
    // her hands close, a flutter above her, then away to the left
    const H = (L.bfH || 0.4) - 0.035, ent = sst(0, 0.22, k), loop = sst(0.18, 0.5, k), esc = sst(0.55, 0.62, k), away = sst(0.8, 1, k), a = L.fu * 3.2
    const bx = (1 - ent) * 0.55 + 0.05 * Math.sin(a) * loop - 0.04 * esc - 0.6 * away
    const by = H + (1 - ent) * 0.35 + 0.025 * Math.sin(a * 1.7) + 0.07 * esc + 0.3 * away + 0.015 * Math.sin(L.fu * 9)
    const bz = 0.34 + (1 - ent) * 0.5 + 0.04 * Math.cos(a) * loop - 0.02 * esc + 0.2 * away
    bf = [bx, by, bz, Math.min(1, sst(0, 0.06, k) * 1.2) * (1 - sst(0.94, 1, k))]
    // she follows it: head turns toward it (no head pitch up: the eyes do the looking up), chest a little
    const yaw = Math.atan2(bx, Math.max(0.05, bz)), pit = Math.atan2(by - H, Math.hypot(bx, bz)), tr = sst(0.08, 0.2, k) * (1 - sst(0.92, 1, k))
    B.head.rotation.y += Math.max(-0.5, Math.min(0.5, yaw * 0.6)) * tr; B.chest.rotation.y += yaw * 0.18 * tr
    L.gx = Math.max(-1, Math.min(1, yaw / 0.55)) * tr; L.gy = Math.max(-1, Math.min(1, pit / 0.4)) * tr
    // creeps in, then the lunge: up on her toes, leaning in, both cupped hands reaching up and clapping shut
    const ready = sst(0.32, 0.48, k) * (1 - sst(0.5, 0.56, k)), lunge = sst(0.5, 0.58, k) * (1 - sst(0.7, 0.82, k))
    const peek = sst(0.6, 0.66, k) * (1 - sst(0.72, 0.78, k)), laugh = sst(0.72, 0.8, k) * (1 - sst(0.92, 1, k))
    B.root.position.y -= 0.01 * ready; B.thL.rotation.x -= 0.25 * ready; B.shLn.rotation.x += 0.4 * ready; B.thR.rotation.x -= 0.25 * ready; B.shRn.rotation.x += 0.4 * ready
    B.upL.rotation.x -= 0.8 * ready + 1.75 * lunge; B.upR.rotation.x -= 0.8 * ready + 1.75 * lunge; B.foL.rotation.x -= 0.9 * ready + 0.25 * lunge; B.foR.rotation.x -= 0.9 * ready + 0.25 * lunge
    B.upL.rotation.z += 0.2 * ready + 0.25 * lunge; B.upR.rotation.z -= 0.2 * ready + 0.25 * lunge // hands come together
    B.root.rotation.x += 0.12 * lunge; B.chest.rotation.x += 0.05 * lunge; B.ftL.rotation.x += 0.5 * lunge; B.ftR.rotation.x += 0.5 * lunge; B.root.position.y += 0.007 * lunge
    lungeTo = 0.03 * lunge
    // peeks into her hands (empty!), then looks up after it and laughs, hands open
    B.head.rotation.x += 0.2 * peek; B.upL.rotation.x += 1.1 * peek; B.upR.rotation.x += 1.1 * peek; B.foL.rotation.x -= 0.9 * peek; B.foR.rotation.x -= 0.9 * peek
    B.upL.rotation.x -= 0.6 * laugh; B.upR.rotation.x -= 0.6 * laugh; B.foL.rotation.x -= 1.2 * laugh; B.foR.rotation.x -= 1.2 * laugh; B.upL.rotation.z -= 0.25 * laugh; B.upR.rotation.z += 0.25 * laugh
    B.chest.rotation.x -= 0.04 * laugh * (0.5 + 0.5 * Math.sin(L.fu * 14)); B.head.rotation.z += 0.1 * Math.sin(L.fu * 6) * laugh
    if (peek > 0.3) L.gy = -0.7
    if (L.fu - dt < d * 0.58 && L.fu >= d * 0.58) triggerBlink(L.blink) // the clap
    L.mood = laugh > 0.3 || (lunge > 0.5 && k < 0.6) ? 'excited' : peek > 0.3 ? 'focus' : 'happy'; L.blush = Math.max(L.blush, laugh + 0.5 * tr)
  } else if (fid === 'greet') {
    const e = envelope(L.fu, d, 0.2), pop = bump(sst(0, 0.28, k)), w = Math.sin(L.fu * 10) * e
    B.root.position.y += 0.006 * pop; B.ftL.rotation.x += 0.45 * pop; B.ftR.rotation.x += 0.45 * pop
    // both arms up over her head in a V, waving side to side (kept forward, clear of the hat brim)
    B.upL.rotation.x -= 0.55 * e; B.upL.rotation.z -= 1.75 * e + 0.25 * w; B.foL.rotation.x -= 0.3 * e
    B.upR.rotation.x -= 0.55 * e; B.upR.rotation.z += 1.75 * e - 0.25 * w; B.foR.rotation.x -= 0.3 * e
    B.head.rotation.z += 0.1 * Math.sin(L.fu * 5) * e; B.chest.rotation.z += 0.03 * Math.sin(L.fu * 5) * e
    if (L.pig) L.pig.y = 0.6 * pop
    L.mood = 'excited'; L.blush = Math.max(L.blush, e); L.squint = 0.1
  }
  // the rig never resets the root's yaw, so apply only the change (taking the finished full turn back off is invisible)
  B.root.rotation.y += spinTo - (L.spinA || 0); L.spinA = spinTo
  B.root.position.z += lungeTo - (L.lungeA || 0); L.lungeA = lungeTo // (the rig does not reset the root's z either)
  if (fid !== L.lastFid) { L.fu0 = (L.fu0 || 0) + 1; L.lastFid = fid } // one pick = one flower
  // the happy walk: a smile and a little side-to-side head bob in time with her steps (no extra bounce)
  if (mv > 0.2 && !L.fid) {
    if (!st.batch) {
      const sway = Math.sin(st.phase || 0) * mv
      B.head.rotation.z += .06 * sway
      B.chest.rotation.z += .015 * sway
    }
    if (L.mood === 'happy') L.blush = Math.max(L.blush, 0.45 * mv)
  }
  // the basket: hangs from her left hand; the arm stays bent a little and swings less, the basket stays level
  const bw = L.basketW = (L.basketW ?? 0) + ((L.basket||admire ? 1 : 0) - (L.basketW ?? 0)) * Math.min(1, dt * 6)
  if (bw > 0.01) {
    const busyL = fid === 'twirl' || fid === 'greet' || fid === 'bounce' ? envelope(L.fu, d, 0.3) : 0, hw = bw * (1 - busyL) // her own two-armed moves take the arm back
    B.upL.rotation.x += (-0.12 - B.upL.rotation.x) * 0.6 * hw; B.upL.rotation.z += (0.05 - B.upL.rotation.z) * 0.6 * hw; B.foL.rotation.x += (-0.55 - B.foL.rotation.x) * 0.8 * hw
  }
  if (Pr.basket) {
    Pr.basket.visible = L.basket||admire
    st.flowerBasket=Pr.basket
    if(st.woodCue?.name==='basket'){
      const w=Math.sin(Math.PI*st.woodCue.u)**2
      B.head.rotation.x+=.25*w;B.head.rotation.y+=.27*w;B.foL.rotation.x-=.28*w
    }
    // keep it hanging level: undo the arm chain's tilt (and a soft swing from her walk)
    const rx = B.root.rotation.x + B.hips.rotation.x + B.chest.rotation.x + B.upL.rotation.x + B.foL.rotation.x
    const rz = B.root.rotation.z + B.hips.rotation.z + B.chest.rotation.z + B.upL.rotation.z + B.foL.rotation.z
    Pr.basket.rotation.set(-rx + 0.08 * Math.sin((st.phase || 0) + 0.6) * mv, 0, -rz)
  }
  if (Pr.extra) Pr.extra.visible = L.basket && !!L.basketExtra
  if (Pr.hand) Pr.hand.visible = handFlower > 0
  if (Pr.hat) Pr.hat.visible = !!L.hatFlower
  if (Pr.bfly) { Pr.bfly.visible = !!bf && bf[3] > 0.01
    if (bf) { Pr.bfly.position.set(bf[0], bf[1], bf[2]); Pr.bfly.scale.setScalar(Math.max(0.01, bf[3]) * 1.7); Pr.bfly.rotation.set(0.3, Math.atan2(bf[0], bf[2]) + Math.PI + 0.6 * Math.sin(L.fu * 2), 0.15 * Math.sin(L.fu * 3))
      const fl = Math.sin(L.fu * 30) * 0.9; Pr.bfly.children[0].rotation.z = 0.25 + fl; Pr.bfly.children[1].rotation.z = -0.25 - fl } }
  if (Pr.ground) { Pr.ground.visible = ground > 0.01; Pr.ground.scale.setScalar(Math.max(0.01, ground)) }
  if (Pr.dress) { const s = 1 + 0.16 * flare; Pr.dress.scale.set(s, 1, s) }
  // eyes softly closed for the sniff
  if (calm > 0) { L.open = Math.min(L.open, 1 - 0.92 * calm); L.squint = Math.max(L.squint, 0.4 * calm) }
  hanaHair(L)
}

/** after lifeStep's hair springs: fling the pigtails out during a twirl, up on the greeting hop (L.pig 0..1 each frame) */
export function hanaHair(L) {
  const P = L.pig, OFF = L.hairOff; if (!P || !OFF) return
  OFF[0] -= 0.008 * P.x; OFF[3] += 0.008 * P.x; OFF[1] += 0.005 * P.y; OFF[4] += 0.005 * P.y
  P.x = 0; P.y = 0
}
