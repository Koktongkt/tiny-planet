// She hops up onto a low seat, sits facing the side she came from (or bounces first), and hops down again to where she stood. It uses the
// shared bench seat (marketSeat.js), so any step or "Hop down" gets her off. One hopper per place; its scene calls step() every frame.
import * as THREE from 'three'
import { R } from '../world.js'
import { HOME } from '../home/state.js'
import { emit } from '../game/store.js'
import { MARKET_SEAT_TOP, takeMarketSeat } from './marketSeat.js'
import { handsFree } from './shakeTrees.jsx'
import { BOUNCE, HOP, bounceAt, hopAt } from './hop.js'

const FLOOR = MARKET_SEAT_TOP - .063 // the seat height that leaves her feet where they stand
const smooth = THREE.MathUtils.smoothstep, _c = new THREE.Vector3(), _hop = {}
const signed = (a, b, n) => Math.atan2(_c.crossVectors(a, b).dot(n), a.dot(b))
/** a soft rustle underfoot */
export const rustle = (vol = .8) => { for (const d of [0, .09, .2]) window.__tpAudio?.fx?.('step_grass', { delay: d, vol: vol - d * 2 }) }

/**
 * landed(spot, bounce): she has come down on it; bounce is its number, or -1 when she settles to sit.
 * Returns { hop, climb(P, spot, bounces), down(), sitting(P), step(dt), release() }.
 * A spot is { n, pos: its foot, fwd: the way its front faces, top: how high she sits, world units }. hop.press is how far the seat is pushed down, 0..1.
 * A tall one also has steps: [{ n, top }], the stones she hops up by, one at a time and standing; she then sits facing `view`, and goes
 * down the same way. The camera rises with her (marketSeat.rise). stepped(top) is called as she lands on each one.
 */
export function hopper({ landed, stepped } = {}) {
  const hop = { spot: null, P: null, phase: null, t: 0, k: 0, bounces: 0, press: 0, leaving: false, from: new THREE.Vector3(), seat: new THREE.Vector3(), n: new THREE.Vector3(), out: new THREE.Vector3(), turn: new THREE.Vector3(), aim: new THREE.Vector3(), way: [], leg: 0, stand: 0, dip: 0 }
  // Knees up while she is in the air, then heels resting against the seat with a slow, happy kick. Her arms go up on a bounce.
  function pose(B, t, w) {
    const air = hop.phase === 'sit' ? 0 : _hop.bend || 0, kick = hop.phase === 'sit' ? .13 : 0, cheer = hop.phase === 'bounce' ? air : 0
    for (const [k, s] of [['L', -1], ['R', 1]]) {
      B['th' + k].rotation.x -= (.12 + .3 * air) * w
      B['sh' + k + 'n'].rotation.x -= (.62 - .5 * air + kick * Math.sin(t * 2.3 + s * 1.3)) * w
      if (cheer) { B['up' + k].rotation.x -= 1.5 * cheer * w; B['up' + k].rotation.z += s * .5 * cheer * w }
    }
    const up = hop.stand * w
    if (up) { // on her feet: she folds up a little as she jumps and lands, arms out for balance
      const fold = Math.max(air * .8, hop.dip)
      for (const [k, s] of [['L', -1], ['R', 1]]) {
        const th = B['th' + k].rotation, sh = B['sh' + k + 'n'].rotation, arm = B['up' + k].rotation
        th.x += (-.06 - 1.05 * fold - th.x) * up; sh.x += (.08 + 1.35 * fold - sh.x) * up; B['ft' + k].rotation.x += (-.3 * hop.dip - B['ft' + k].rotation.x) * up
        arm.x += (.1 - .5 * air - arm.x) * up; arm.z += s * (.25 + .75 * air) * up
      }
      B.root.position.y += (-.035 * hop.dip - B.root.position.y) * up; B.chest.rotation.x += .16 * fold * up
    }
    B.head.rotation.y += .16 * Math.sin(t * .5) * w * (1 - cheer) * (1 - hop.stand)
    B.head.rotation.x -= (.07 + .1 * cheer) * w
  }
  function climb(P, spot, bounces = 0) {
    if (hop.phase || !handsFree(P)) return
    const away = P.n.clone().sub(spot.n).projectOnPlane(spot.n).normalize()
    if (spot.steps) hop.out.copy(spot.view)
    else if (spot.fwd) hop.out.copy(spot.fwd).multiplyScalar(away.dot(spot.fwd) < 0 ? -1 : 1); else hop.out.copy(away)
    hop.from.copy(P.n)
    hop.seat.copy(spot.n).addScaledVector(hop.out, .01 / R).normalize(); hop.n.copy(P.n)
    hop.way = [{ n: hop.from, top: 0 }, ...spot.steps ?? [], { n: hop.seat, top: spot.top - .012 - FLOOR }]
    P.target = null
    takeMarketSeat(P, { n: hop.n, bench: hop.n, fwd: P.fwd.clone(), top: FLOOR, pose, leave: down })
    if (!P.marketSeat) return
    Object.assign(hop, { spot, P, phase: 'up', t: 0, k: 0, stand: 0, bounces, press: 0, leaving: false }); leg(0); rustle(.5)
  }
  const again = (bounces) => { if (hop.phase === 'sit') { Object.assign(hop, { phase: 'bounce', t: 0, k: 0, bounces }); emit() } }
  function down() { if (hop.phase === 'sit') { hop.phase = 'down'; leg(hop.way.length - 2); rustle(.4) } else if (hop.phase === 'bounce') hop.leaving = true }
  function release() { if (hop.P?.marketSeat?.leave === down) { hop.P.n.copy(hop.from); hop.P.marketSeat = null } hop.phase = hop.P = hop.spot = null; hop.press = 0 }
  function settle() { hop.phase = 'sit'; hop.t = 0; hop.press = 0; landed?.(hop.spot, -1); if (hop.leaving) { hop.leaving = false; down() } emit() }
  /** the next hop of the way: which stone, and which way she turns as she jumps to it */
  function leg(i) {
    hop.leg = i; hop.t = 0; hop.dip = 0; hop.turn.copy(hop.P.fwd)
    const up = hop.phase === 'up', to = hop.way[up ? i + 1 : i], last = hop.way.length - 2
    if (up && i === last) hop.aim.copy(hop.out)
    else if (up || last) hop.aim.copy(to.n).sub(hop.way[up ? i : i + 1].n).projectOnPlane(to.n).normalize()
    else hop.aim.copy(hop.turn) // down from a low seat: she keeps facing out
  }
  function step(dt) {
    const { P, spot } = hop; if (!hop.phase) return
    if (P.marketSeat?.leave !== down || HOME.inside || HOME.alt) return release()
    hop.t += Math.min(dt, .05)
    const seat = P.marketSeat, up = hop.phase === 'up', last = hop.way.length - 2, tall = last > 0, a = hop.way[hop.leg], b = hop.way[hop.leg + 1], top = hop.way[last + 1].top
    let k = 1, high = top, dur = 0
    if (hop.phase === 'bounce') {
      k = Math.min(1, hop.t / BOUNCE.dur); bounceAt(k, hop.k, _hop); _hop.along = 1
      hop.press = _hop.press; high = top + _hop.lift - spot.top * BOUNCE.squash * _hop.press
    } else {
      if (hop.phase !== 'sit') { dur = tall ? HOP.stone : up ? HOP.up : HOP.down; k = Math.min(1, hop.t / dur) }
      high = a.top + hopAt(up ? k : hop.phase === 'down' ? 1 - k : 1, b.top - a.top, _hop).high
      if (tall) hop.stand = hop.leg < last ? 1 : hop.phase === 'sit' ? 0 : up ? 1 - smooth(k, .35, .95) : smooth(k, .05, .5)
    }
    hop.n.copy(a.n).lerp(b.n, _hop.along).normalize(); P.n.copy(hop.n); seat.n = seat.bench = hop.n
    seat.top = FLOOR + high; if (tall) seat.rise = high
    if (up || tall && hop.phase === 'down') P.fwd.copy(hop.turn).applyAxisAngle(P.n, signed(hop.turn, hop.aim, P.n) * smooth(k, .1, .85)).projectOnPlane(P.n).normalize() // she turns in the air
    P.face?.copy(P.fwd)
    if (k < 1 || hop.phase === 'sit') return
    if (up ? hop.leg < last : hop.phase === 'down' && hop.leg) { // on a stone: a small dip, then on to the next
      if (!hop.dip) stepped?.(hop.way[up ? hop.leg + 1 : hop.leg])
      const rest = (hop.t - dur) / HOP.rest
      if (rest < 1) hop.dip = Math.max(.01, Math.sin(Math.PI * rest)); else leg(hop.leg + (up ? 1 : -1))
      return
    }
    if (hop.phase === 'down') return release()
    if (up && hop.bounces) { hop.phase = 'bounce'; hop.t = hop.k = 0; landed?.(spot, 0) }
    else if (hop.phase === 'bounce' && !hop.leaving && ++hop.k < hop.bounces) { hop.t = 0; landed?.(spot, hop.k) }
    else settle()
  }
  return { hop, climb, again, down, sitting: (P) => hop.phase === 'sit' && P.marketSeat?.leave === down, step, release }
}
