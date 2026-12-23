import {snackPose} from './forestSnack.js'
// Momo's own motion, posed on top of the shared life layer (life.js runs first; these add to the same bones). His feel
// (KT): a playful, curious little boy who loves acorns. Studio: ?view=charstudio&dev=chibi-drafts&char=momo&life,
// window.__momoDo('toss'), window.__momoGreet(), ?act=nap for the nap.
// Curious
//   bug      spots a bug at his feet, squats with his hands on his knees, follows it with his head as it crawls past,
//            then points at it, delighted
//   inspect  his acorn up to one eye, a squint; then shaken beside his ear, listening; then held up, beaming
//   poke     squats and pokes at something in the grass, three little pokes, then dusts his hands (clap clap)
// Playful
//   toss     throws his acorn up and catches it in both hands; about one time in three he fumbles it, it bounces in the
//            grass in front of him, he gasps, scrambles down for it and holds it up, relieved
//   airplane arms out like wings, he runs a little loop, banking into the turn, and lands back where he started
//   hops     two frog hops forward from a crouch, arms flung up, then shuffles back
// The player (st.greetN bumps)
//   greet    either shows her his acorn (up on his toes, the acorn held high) or plays boo (crouches hiding behind his
//            hands, peeks, then springs up arms wide)
// Walk: a quick eager toddle, the head bobbing with his steps, now and then a curious glance aside at the ground.
// Nap (st.act 'nap'): curled up on his side in the grass, holding his acorn.
// Everything is additive and frame-rate independent; it fades in and out with the fidget's own timeline.
import { siblingCue } from './natsuActs.js'
import { envelope, triggerBlink, approach } from '../../animation/lifeCore.js'
import * as THREE from 'three'

const sst = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
const bump = (k, n = 1) => Math.max(0, Math.sin(k * Math.PI * n))
const win = (k, a, b, c, d) => sst(a, b, k) * (1 - sst(c, d, k)) // up over a..b, down over c..d
const TAU = Math.PI * 2
const _w = new THREE.Vector3()

export function startGesture(L, g) { L.fid = g; L.fu = 0; L.fidPrev = g; L.fidN = L.P.fidgetEvery[0] + 2 }

// a squat toward the ground in front (additive; d 0..1), knees out a little like a small child
function squat(B, d) {
  B.root.position.y -= 0.082 * d; B.root.rotation.x += 0.1 * d; B.chest.rotation.x += 0.1 * d // knees, not a bow: a bow hides his face under the cap
  B.thL.rotation.x -= 1.45 * d; B.shLn.rotation.x += 1.8 * d; B.thR.rotation.x -= 1.45 * d; B.shRn.rotation.x += 1.8 * d
  B.thL.rotation.z -= 0.12 * d; B.thR.rotation.z += 0.12 * d; B.ftL.rotation.x -= 0.3 * d; B.ftR.rotation.x -= 0.3 * d
}
// little running steps on the spot (for the airplane loop and the shuffle back), s = strength
function steps(B, ph, s) {
  const a = Math.sin(ph) * s, b = Math.max(0, Math.sin(ph)) * s, c = Math.max(0, -Math.sin(ph)) * s
  B.thL.rotation.x -= 0.55 * a; B.thR.rotation.x += 0.55 * a; B.shLn.rotation.x += 0.9 * b; B.shRn.rotation.x += 0.9 * c
  B.root.position.y += 0.004 * Math.abs(Math.sin(ph)) * s
}

function props(L, B) {
  if (L.props) return L.props
  const f = (n) => B.root.getObjectByName(n) || null
  const par = B.root.parent
  return (L.props = { hand: f('momoAcorn'), fly: par?.getObjectByName('momoAcornFly') || null, bug: par?.getObjectByName('momoBug') || null })
}

/** run after lifeStep: his fidgets, the greeting, the walk, the nap and the acorn */
export function momoActs(L, B, st, dt) {
  const FID = L.P.fidgets, mv = st.move || 0, free = !st.act || st.act === 'play' || st.greeting, idleOk = mv < 0.2 && free, Pr = props(L, B)
  const forest=idleOk && st.forestAct
  if(forest && forest!==L.forest){
    const first={acorn:'inspect',apprentice:'poke',gift:'greet',bug:'bug'}[forest]
    if(forest==='gift')L.greetKind='show'
    if(first)startGesture(L,first)
  }
  L.forest=forest
  // Keep his running and hopping fidgets away from water, logs and carvings.
  const careful=forest==='snack'||forest==='shelter'||forest==='reach'||forest==='balance'||forest==='copy'
  if(careful && !st.greeting)L.fid=null
  // The pointing part of his discovery is safe beside the rope. Keep hops on open ground.
  if(st.lakeActivity==='fossilVisit' && idleOk){
    if(!L.atDig || L.fid==='hops' || L.fid==='airplane')startGesture(L,'bug')
    L.atDig=true
  }else L.atDig=false
  if (st.greetN && st.greetN !== L.greetSeen) { L.greetSeen = st.greetN; if (idleOk) { L.greetKind = L.greetForce || (L.rnd() < 0.5 ? 'show' : 'boo'); L.greetForce = null; startGesture(L, 'greet'); triggerBlink(L.blink) } }
  if(st.koharuGame&&idleOk&&L.koharuStart!==st.koharuGame.start){
    L.koharuStart=st.koharuGame.start
    startGesture(L,"toss")
  }
  // the big moves (airplane, hops) at most once each per idle spell: a second roll becomes a toss
  if (L.idle < 0.5) L.spell = {}
  if (L.fid && L.seenFid !== L.fid && (L.fid === 'airplane' || L.fid === 'hops')) { L.spell = L.spell || {}; if (L.spell[L.fid]) startGesture(L, 'toss'); else L.spell[L.fid] = 1 }
  if (L.fid === 'toss' && L.seenFid !== 'toss') L.fumble = L.rnd() < 0.35
  L.seenFid = L.fid
  const fid = idleOk && L.fid && FID[L.fid] ? L.fid : null
  const d = fid ? FID[fid] : 1, k = fid ? L.fu / d : 0
  const cue = siblingCue(fid, k, L.fumble)
  if (cue && cue !== L.lastSiblingCue) st.siblingEvent = { kind: cue, at: st.t }
  L.lastSiblingCue = cue
  let acorn = 0, fly = null, spinTo = 0, offX = 0, offZ = 0, rollZ = 0, bug = null
  if (fid === 'bug') {
    const sq = win(k, 0.08, 0.26, 0.86, 1), notice = win(k, 0, 0.1, 0.2, 0.3), follow = win(k, 0.28, 0.36, 0.66, 0.72), point = win(k, 0.68, 0.76, 0.86, 0.95)
    squat(B, 0.9 * sq)
    B.head.rotation.x += 0.1 * notice // spots it (the eyes do the looking down: a bow hides his face under the cap)
    // hands on his knees
    const hk = sq * (1 - point)
    B.upL.rotation.x -= 0.55 * hk; B.upR.rotation.x -= 0.55 * hk; B.foL.rotation.x -= 0.35 * hk; B.foR.rotation.x -= 0.35 * hk
    B.upL.rotation.z += 0.1 * hk; B.upR.rotation.z -= 0.1 * hk
    // the bug crawls from his right to his left: his head follows it, tilting with interest
    const bx = Math.sin((sst(0.28, 0.7, k) - 0.5) * 2.2) // -1 .. 1
    const bz = win(k, 0.02, 0.1, 0.9, 0.98); if (bz > 0) bug = [0.06 * bx, 0.09, bz] // x, z in front of him, size
    B.head.rotation.y += 0.42 * bx * follow; B.chest.rotation.y += 0.1 * bx * follow; B.head.rotation.z += 0.16 * follow * Math.sin(k * 20) * 0.5 + 0.1 * follow
    B.head.rotation.x += 0.04 * sq; B.head.rotation.z += 0.12 * sq
    L.gx = 0.8 * bx * follow; L.gy = -0.9 * sq * (1 - point * 0.4)
    // points at it with his right hand, a little bounce on his heels
    B.upR.rotation.x -= 1.15 * point; B.upR.rotation.z += 0.35 * point; B.foR.rotation.x += 0.2 * point; B.head.rotation.z -= 0.1 * point
    B.root.position.y += 0.004 * point * Math.max(0, Math.sin(L.fu * 14))
    L.mood = point > 0.3 ? 'excited' : sq > 0.3 ? 'focus' : 'happy'; L.blush = Math.max(L.blush, point)
  } else if (fid === 'inspect') {
    const eye = win(k, 0.08, 0.2, 0.42, 0.5), ear = win(k, 0.46, 0.54, 0.74, 0.8), beam = win(k, 0.78, 0.86, 0.94, 1)
    acorn = win(k, 0, 0.08, 0.92, 1)
    // up to his right eye, peering at it
    B.upR.rotation.x -= 1.35 * eye; B.upR.rotation.z -= 0.3 * eye; B.foR.rotation.x -= 1.75 * eye; B.foR.rotation.z -= 0.2 * eye
    B.head.rotation.z += 0.12 * eye; B.head.rotation.y -= 0.1 * eye; B.head.rotation.x += 0.04 * eye
    if (eye > 0.3) { L.squint = Math.max(L.squint, 0.35 * eye); L.gx = -0.3; L.gy = -0.1 }
    // shaken beside his ear, head tilted to listen
    const sh = Math.sin(L.fu * 30) * ear
    B.upR.rotation.x -= 0.55 * ear; B.upR.rotation.z += 0.75 * ear; B.foR.rotation.x -= 1.95 * ear; B.foR.rotation.z += 0.18 * sh
    B.head.rotation.z -= 0.2 * ear; B.head.rotation.y -= 0.15 * ear
    if (ear > 0.3) { L.gx = 0.6; L.gy = 0.25 }
    // held up in front, beaming
    B.upR.rotation.x -= 1.4 * beam; B.foR.rotation.x -= 0.9 * beam; B.root.position.y += 0.004 * bump(sst(0.8, 0.95, k))
    L.mood = beam > 0.3 ? 'excited' : eye > 0.3 || ear > 0.3 ? 'focus' : 'happy'; L.blush = Math.max(L.blush, beam)
  } else if (fid === 'poke') {
    const sq = win(k, 0, 0.18, 0.7, 0.84), reach = win(k, 0.14, 0.26, 0.62, 0.7), dust = win(k, 0.8, 0.86, 0.94, 1)
    squat(B, 0.9 * sq)
    const pk = Math.max(0, Math.sin((L.fu - 0.26 * d) * 9)) * win(k, 0.26, 0.3, 0.58, 0.62) // three little pokes
    B.upR.rotation.x -= (0.85 + 0.25 * pk) * reach; B.foR.rotation.x -= 0.2 * reach; B.upR.rotation.z -= 0.1 * reach
    B.upL.rotation.x -= 0.45 * sq; B.foL.rotation.x -= 0.4 * sq // the other hand on his knee
    B.head.rotation.x += 0.06 * sq; B.head.rotation.z += 0.14 * reach; L.gy = -0.95 * sq
    // stands and dusts his hands: clap clap
    const cl = Math.max(0, Math.sin(L.fu * 22)) * dust
    B.upL.rotation.x -= 0.75 * dust; B.upR.rotation.x -= 0.75 * dust; B.foL.rotation.x -= 0.7 * dust; B.foR.rotation.x -= 0.7 * dust
    B.upL.rotation.z += (0.28 + 0.06 * cl) * dust; B.upR.rotation.z -= (0.28 + 0.06 * cl) * dust
    L.mood = dust > 0.3 ? 'happy' : sq > 0.3 ? 'focus' : 'happy'
  } else if (fid === 'toss') {
    const cup = win(k, 0, 0.12, 0.88, 0.98), dip = bump(sst(0.14, 0.26, k)), rel = 0.26, cat = 0.56
    acorn = win(k, 0, 0.06, 0.9, 1)
    // both hands cupped in front of his tummy
    B.upL.rotation.x -= 0.85 * cup; B.upR.rotation.x -= 0.85 * cup; B.foL.rotation.x -= 0.7 * cup; B.foR.rotation.x -= 0.7 * cup
    B.upL.rotation.z += 0.3 * cup; B.upR.rotation.z -= 0.3 * cup
    // a dip at the knees and the throw: the hands flick up
    B.root.position.y -= 0.008 * dip; B.thL.rotation.x -= 0.25 * dip; B.shLn.rotation.x += 0.4 * dip; B.thR.rotation.x -= 0.25 * dip; B.shRn.rotation.x += 0.4 * dip
    const flick = bump(sst(0.2, 0.32, k)); B.upL.rotation.x -= 0.45 * flick; B.upR.rotation.x -= 0.45 * flick
    // in flight: he watches it go up and come down
    const u = sst(rel, cat, k) === 0 ? 0 : Math.min(1, (k - rel) / (cat - rel)), inAir = k > rel && k < cat
    if (Pr.hand) { Pr.hand.getWorldPosition(_w); if (B.root.parent) B.root.parent.worldToLocal(_w) }
    if (k <= rel) L.tossFrom = [_w.x, _w.y, _w.z]
    if (inAir && L.tossFrom) { const f = L.tossFrom, h = 0.2 * 4 * u * (1 - u)
      fly = [f[0] + (_w.x - f[0]) * u, f[1] + (_w.y - f[1]) * u + h, f[2] + (_w.z - f[2]) * u + 0.03 * Math.sin(u * Math.PI), L.fu * 9]
      L.gy = 0.9 * Math.sin(u * Math.PI); B.head.rotation.x -= 0.18 * Math.sin(u * Math.PI) }
    if (L.fu - dt < cat * d && L.fu >= cat * d) triggerBlink(L.blink)
    if (!L.fumble) {
      // caught: a pleased little hop, the acorn held up by his face
      const hop = bump(sst(cat, cat + 0.12, k)), show = win(k, cat + 0.08, cat + 0.16, 0.86, 0.96)
      B.root.position.y += 0.012 * hop; B.ftL.rotation.x += 0.3 * hop; B.ftR.rotation.x += 0.3 * hop
      B.upR.rotation.x -= 0.6 * show; B.foR.rotation.x -= 0.8 * show; B.head.rotation.z += 0.1 * show
      acorn *= inAir ? 0 : 1
      L.mood = k > cat && k < 0.9 ? 'excited' : inAir ? 'focus' : 'happy'; L.blush = Math.max(L.blush, show)
    } else {
      // fumbled: it bounces off his hands into the grass in front; he gasps, scrambles down, grabs it, relieved
      const fall = Math.min(1, Math.max(0, (k - cat) / 0.1)), drop = k > cat && k < 0.73
      if (drop && L.tossFrom) { const g = Math.min(1, Math.max(0, (k - cat - 0.1) / 0.06)), bz = 0.075, by0 = 0.012
        const x = _w.x * (1 - fall), y = fall < 1 ? _w.y + (by0 - _w.y) * fall * fall + 0.03 * Math.sin(fall * Math.PI) : by0 + 0.015 * Math.sin(g * Math.PI)
        fly = [x, y, _w.z + (bz - _w.z) * fall, L.fu * 12 * (1 - g)] }
      const gasp = win(k, cat, cat + 0.04, cat + 0.12, cat + 0.16), sq = win(k, 0.64, 0.72, 0.8, 0.88), grab = win(k, 0.66, 0.72, 0.78, 0.84), relief = win(k, 0.84, 0.9, 0.95, 1)
      B.root.position.y += 0.005 * gasp; B.upL.rotation.z -= 0.5 * gasp; B.upR.rotation.z += 0.5 * gasp; B.chest.rotation.x -= 0.06 * gasp
      squat(B, 0.95 * sq); B.upR.rotation.x -= 0.9 * grab; B.head.rotation.x += 0.25 * sq
      B.upR.rotation.x -= 1.4 * relief; B.foR.rotation.x -= 0.9 * relief; B.head.rotation.z += 0.12 * relief
      acorn *= k > rel && k < 0.76 ? 0 : 1
      if (k > cat) L.gy = -0.9 * (sq + gasp * 0.5)
      L.mood = relief > 0.3 ? 'excited' : gasp > 0.3 || sq > 0.3 ? 'focus' : inAir ? 'focus' : 'happy'; L.blush = Math.max(L.blush, relief)
    }
  } else if (fid === 'airplane') {
    const wings = win(k, 0, 0.1, 0.9, 1), fly_ = win(k, 0.1, 0.2, 0.8, 0.9)
    // arms straight out like wings
    B.upL.rotation.z -= 1.4 * wings; B.upR.rotation.z += 1.4 * wings
    B.foL.rotation.x += 0.1 * wings; B.foR.rotation.x += 0.1 * wings
    // a loop to his left, back to where he started (circle through the start point; he turns as he runs)
    const th = TAU * sst(0.12, 0.88, k), r = 0.075
    offX = r * (1 - Math.cos(th)); offZ = r * Math.sin(th); spinTo = th
    const bank = 0.22 * fly_
    rollZ -= bank; B.chest.rotation.z += 0.08 * Math.sin(L.fu * 7) * fly_ // banking, wobbling the wings
    B.upL.rotation.z += 0.1 * Math.sin(L.fu * 7) * fly_; B.upR.rotation.z += 0.1 * Math.sin(L.fu * 7) * fly_ // the wings rock together
    B.root.rotation.x += 0.12 * fly_
    steps(B, L.fu * 17, fly_)
    L.mood = fly_ > 0.3 ? 'excited' : 'happy'; L.blush = Math.max(L.blush, fly_)
  } else if (fid === 'hops') {
    const crouch1 = win(k, 0, 0.12, 0.14, 0.18), air1 = bump(sst(0.16, 0.34, k)), land1 = win(k, 0.32, 0.36, 0.42, 0.46)
    const air2 = bump(sst(0.44, 0.62, k)), land2 = win(k, 0.6, 0.64, 0.68, 0.74), back = sst(0.74, 0.98, k), shuffle = win(k, 0.74, 0.8, 0.92, 0.98)
    const cr = Math.max(crouch1, land1, land2)
    squat(B, 0.95 * cr)
    B.upL.rotation.x -= 0.5 * cr; B.upR.rotation.x -= 0.5 * cr; B.upL.rotation.z += 0.15 * cr; B.upR.rotation.z -= 0.15 * cr // frog hands down in front
    const air = air1 + air2
    B.root.position.y += 0.045 * air; B.thL.rotation.x -= 0.4 * air; B.shLn.rotation.x += 0.7 * air; B.thR.rotation.x -= 0.4 * air; B.shRn.rotation.x += 0.7 * air
    B.upL.rotation.x -= 1.2 * air; B.upR.rotation.x -= 1.2 * air; B.upL.rotation.z -= 0.6 * air; B.upR.rotation.z += 0.6 * air // arms flung up
    offZ = 0.045 * (sst(0.16, 0.34, k) + sst(0.44, 0.62, k)) * (1 - back)
    steps(B, L.fu * 14, 0.45 * shuffle)
    L.mood = air > 0.2 || land2 > 0.3 ? 'excited' : 'happy'; L.blush = Math.max(L.blush, air)
  } else if (fid === 'greet') {
    if (L.greetKind === 'boo') {
      const hide = win(k, 0, 0.12, 0.42, 0.5), peek = win(k, 0.26, 0.3, 0.36, 0.42), pop = win(k, 0.46, 0.52, 0.8, 0.9), giggle = win(k, 0.7, 0.78, 0.92, 1)
      squat(B, 0.85 * hide)
      // hands over his eyes (peeking out round one of them)
      B.upL.rotation.x -= 1.6 * hide; B.upR.rotation.x -= (1.6 - 0.5 * peek) * hide; B.foL.rotation.x -= 2.1 * hide; B.foR.rotation.x -= 2.1 * hide
      B.upL.rotation.z += 0.42 * hide; B.upR.rotation.z -= (0.42 - 0.3 * peek) * hide; B.head.rotation.x += 0.15 * hide; B.head.rotation.z -= 0.12 * peek
      // BOO: springs up, arms wide
      const spring_ = bump(sst(0.46, 0.6, k))
      B.root.position.y += 0.025 * spring_; B.ftL.rotation.x += 0.4 * pop; B.ftR.rotation.x += 0.4 * pop
      B.upL.rotation.z -= 1.5 * pop; B.upR.rotation.z += 1.5 * pop; B.upL.rotation.x -= 0.6 * pop; B.upR.rotation.x -= 0.6 * pop
      B.foL.rotation.x -= 0.6 * pop; B.foR.rotation.x -= 0.6 * pop; B.chest.rotation.x -= 0.06 * pop
      B.head.rotation.z += 0.1 * Math.sin(L.fu * 13) * giggle; B.chest.rotation.x += 0.03 * Math.sin(L.fu * 15) * giggle
      if (L.fu - dt < 0.46 * d && L.fu >= 0.46 * d) triggerBlink(L.blink)
      if (hide > 0.5 && peek < 0.3) L.open = Math.min(L.open, 0.05)
      L.mood = pop > 0.3 ? 'excited' : 'happy'; L.blush = Math.max(L.blush, pop + giggle); L.squint = Math.max(L.squint, 0.3 * giggle)
    } else {
      const e = win(k, 0, 0.15, 0.82, 1), pop = bump(sst(0, 0.3, k)), bb = Math.max(0, Math.sin(L.fu * 12)) * e
      acorn = e
      B.root.position.y += 0.008 * pop + 0.003 * bb; B.ftL.rotation.x += 0.45 * e; B.ftR.rotation.x += 0.45 * e
      // the acorn held up high in his right hand, the left fist bouncing
      B.upR.rotation.x -= 0.5 * e; B.upR.rotation.z += 2.0 * e; B.foR.rotation.x -= 0.25 * e
      B.upL.rotation.x -= 0.9 * e; B.foL.rotation.x -= (1.4 + 0.3 * bb) * e; B.upL.rotation.z += 0.15 * e
      B.head.rotation.z -= 0.1 * e; L.gx = 0.25 * e
      L.mood = 'excited'; L.blush = Math.max(L.blush, e); L.squint = Math.max(L.squint, 0.1)
    }
  }
  if(careful && !fid){
    const t=st.forestTime%7
    const w=win(t,0,.6,2.5,3.3)
    if(forest==='snack'||forest==='shelter'){
      B.head.rotation.y+=.26*Math.sin(t)*w
    }else if(forest==='balance'){
      const sway=.13*Math.sin(4*t)*w
      B.upL.rotation.z-=1.32*w
      B.upR.rotation.z+=1.32*w
      B.head.rotation.z-=sway
      B.chest.rotation.z+=sway
      B.thR.rotation.x-=.52*w
      B.shRn.rotation.x+=.76*w
    }else if(forest==='reach'){
      const reach=win(t,0,.37,.6,1.2)
      squat(B,.52*reach)
      B.upR.rotation.x-=reach
      B.head.rotation.y+=.53*win(t,.64,1.2,1.74,2.43)
    }else{
      B.head.rotation.x-=.21*w
      B.upR.rotation.x-=(1.5+.24*Math.cos(4*t))*w
      B.upR.rotation.z+=.32*Math.sin(4*t)*w
    }
  }
  // the loop / hop displacement and turn: the rig never resets the root's yaw, x or z, so apply only the change
  B.root.rotation.y += spinTo - (L.spinA || 0); L.spinA = spinTo
  B.root.position.x += offX - (L.offXA || 0); L.offXA = offX
  B.root.position.z += offZ - (L.offZA || 0); L.offZA = offZ
  // the walk: a quick eager toddle, the head bobbing with his steps; now and then a curious glance aside at the ground
  if (mv > 0.2 && !L.fid && free) {
    const p = st.phase || 0
    B.head.rotation.z += 0.07 * Math.sin(p) * mv; B.chest.rotation.z += 0.02 * Math.sin(p) * mv; B.root.rotation.x += 0.04 * mv
    L.glanceN = (L.glanceN ?? 4) - dt
    if (L.glanceN <= 0) { L.glanceU = 0; L.glanceSd = L.rnd() < 0.5 ? -1 : 1; L.glanceN = 4 + L.rnd() * 5 }
    if (L.mood === 'happy') L.blush = Math.max(L.blush, 0.4 * mv)
  } else L.glanceU = 9
  L.glanceU = (L.glanceU ?? 9) + dt
  const gl = envelope(L.glanceU, 1.4, 0.3)
  if (gl > 0) { B.head.rotation.y += 0.45 * L.glanceSd * gl; B.head.rotation.x += 0.12 * gl; L.gx = 0.8 * L.glanceSd * gl; L.gy = -0.5 * gl; if (L.mood === 'happy') L.mood = 'focus' }
  // the nap: curled up on his side in the grass (the base nap pose sits him down; this lays the sitting pose on its side,
  // so his knees come up to his tummy), hugging his acorn, head resting on his arm
  const nap = st.act === 'nap' ? (st.actW ?? 1) : 0; let napX = 0
  L.nap = approach(L.nap || 0, nap, nap > L.nap ? 2.5 : 5, dt)
  if (L.nap > 0.001) { const z = L.nap * L.nap * (3 - 2 * L.nap)
    rollZ += 1.42 * z; B.root.position.y += 0.075 * z; napX = 0.16 * z // the root pivots at his feet: rolled onto his side he tips over by his height, so slide back to lie where he sat
    B.upL.rotation.x -= 0.9 * z; B.upR.rotation.x -= 1.1 * z; B.foL.rotation.x -= 1.5 * z; B.foR.rotation.x -= 1.3 * z
    B.upL.rotation.z += 0.35 * z; B.upR.rotation.z -= 0.25 * z
    B.head.rotation.x += 0.18 * z; B.head.rotation.z -= 0.25 * z; B.chest.rotation.x += 0.2 * z
    acorn = Math.max(acorn, z)
    // slow breathing
    B.chest.scale.y *= 1 + 0.02 * Math.sin((L.t = (L.t || 0) + dt) * 1.6) * z
  }
  // the root's roll (and x) are never reset by the rig either: apply only the change
  B.root.position.x += napX - (L.napXA || 0); L.napXA = napX
  B.root.rotation.z += rollZ - (L.rollA || 0); L.rollA = rollZ
  // the acorn in his hand grows in and out (it lives in his overalls pocket); ?acorn keeps it out for the review shots
  L.acornS = approach(L.acornS ?? 0, Math.max(acorn, L.keepAcorn ? 1 : 0), 10, dt)
  if(st.woodCue?.name==='copycat'){
    const u=st.woodCue.u,w=Math.sin(Math.PI*Math.max(0,(u-.26)/.74))
    B.upR.rotation.x-=1.45*w;B.upR.rotation.z+=.38*w*Math.sin(u*24)
    B.head.rotation.z+=.26*w*Math.cos(u*24)
  }
  snackPose(L,B,forest==='snack' && !st.greeting,st.forestTime)
  if (Pr.hand) { const s = forest==='snack'?0:L.acornS; Pr.hand.visible = s > 0.02; Pr.hand.scale.setScalar(1.6 * Math.max(0.01, s)) }
  if (Pr.bug) { Pr.bug.visible = !!bug && !L.atDig; if (bug) { Pr.bug.position.set(B.root.position.x + bug[0], 0.003, B.root.position.z + bug[1]); Pr.bug.rotation.y = Math.PI / 2 + 0.3 * Math.sin(L.fu * 8); Pr.bug.scale.setScalar(2.0 * Math.max(0.01, bug[2])) } }
  if (Pr.fly) { Pr.fly.visible = !!fly; if (fly) { Pr.fly.position.set(fly[0], fly[1], fly[2]); Pr.fly.rotation.set(fly[3], fly[3] * 0.6, 0) } }
}
