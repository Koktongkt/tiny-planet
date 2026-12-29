// The places villagers share: the square's benches, stalls and work spots, and the small helpers that write down a stop.
// Each villager's own day is in npc/villagers/, and npc/routines.js puts everybody in order.
import * as THREE from 'three'
import { R, around } from '../world.js'
import { VILLAGE } from '../world/village.js'
import { SLOTS, spot, slotPoint, stallStool } from '../world/square.js'
import { BAKER_SPOTS, TABLE_GAP, tableSpot, bakeryTables } from '../world/bakeryTables.js'
import { OLD_WORLD } from '../world/flag.js'
import { CART_BURNER } from '../world/cartBurner.js'
import { HOME_S } from '../home/yard.js'
import { CAST_SCALE } from '../art/chibi/castScale.js'
import { teaGuestSeat, teaTable } from '../world/teaHouse.js'

export const tangentAt = (n, b = 0) => { const e1 = new THREE.Vector3(0, 1, 0).cross(n).normalize(); const e2 = new THREE.Vector3().crossVectors(n, e1); return e1.multiplyScalar(Math.cos(b)).addScaledVector(e2, Math.sin(b)) }
export const SQ = around(VILLAGE, 0.0, 0)
export const sqSpot = OLD_WORLD ? (d, b) => around(SQ, d / R, b) : spot
// the market square (world/square.js): spots sit in the open ring between the well and the stalls (d 0.8-1.2)
export const BENCH = { n: SLOTS.bench.n, fwd: null }; BENCH.fwd = SQ.clone().sub(BENCH.n)
// the square's second bench (Mr. Tanabe's occasional break): a seat x along it, and a point in front of it to face
export const BENCH2 = SLOTS.bench2
export const bench2Seat = (x) => { const nn = BENCH2.n.clone().normalize(), f = BENCH2.fwd.clone().addScaledVector(nn, -BENCH2.fwd.dot(nn)).normalize(), side = new THREE.Vector3().crossVectors(nn, f); return nn.addScaledVector(side, x / R).addScaledVector(f, 0.005 / R).normalize() }
export const BENCH2_FRONT = BENCH2.n.clone().addScaledVector(BENCH2.fwd.clone().addScaledVector(BENCH2.n, -BENCH2.fwd.dot(BENCH2.n)).normalize(), 1 / R).normalize() // 1 unit in front
export const benchSeat = (x) => { const nn = BENCH.n.clone().normalize(), f = BENCH.fwd.clone().addScaledVector(nn, -BENCH.fwd.dot(nn)).normalize(), side = new THREE.Vector3().crossVectors(nn, f); return nn.addScaledVector(side, x / R).addScaledVector(f, 0.005 / R).normalize() }
export const CHAT_A = sqSpot(0.85, 2.75), CHAT_B = CHAT_A.clone().addScaledVector(tangentAt(CHAT_A, 0.3), 0.34 / R).normalize()
export const SWEEP = sqSpot(0.95, 4.35)
// the baker's work spots: kneading (the oven side) and selling; her tables stand on the square side of each
const bakery = SLOTS.kiko
// Keep the L at the front-left corner, with its open end facing the storefront.
export const prepTop = slotPoint(bakery, -.697, .455)
const breadTop = slotPoint(bakery, -.467, .605)
const prepSide = slotPoint(bakery, -.467, .455)
const breadSide = slotPoint(bakery, -.467, .36)
const prep = tableSpot(prepTop, prepSide, TABLE_GAP)
const sale = tableSpot(breadTop, breadSide, TABLE_GAP)
export const OVEN = OLD_WORLD ? sqSpot(...BAKER_SPOTS.oven) : prep.n
export const STALL = OLD_WORLD ? sqSpot(...BAKER_SPOTS.stall) : sale.n
export const bakeryFacing = OLD_WORLD ? SQ : breadTop
export const BAKERY_FRONT = OLD_WORLD ? sqSpot(...BAKER_SPOTS.front) : slotPoint(bakery, -.06, .445)
function counter(kind, n, worker) {
  const fwd = worker.clone().projectOnPlane(n).normalize()
  return { kind, n, fwd, side: new THREE.Vector3().crossVectors(n, fwd).normalize() }
}
export const BAKERY_TABLES = OLD_WORLD ? bakeryTables(OVEN, STALL, SQ) : [
  counter('knead', prepTop, OVEN), counter('bread', breadTop, STALL),
]
// fwd: a unit tangent direction, or {at: point} to face a point
export const A = (n, at, act, extra) => ({ n, at, act, ...extra })
// Daikichi the noodle cook (chibi): his clay stove stands at his stall all the time and he walks to it to cook. The
// rest of his day varies: out front looking round for customers (and waving at passers-by), or strolling the square
// with his spatula in hand. The stove sits STOVE_AHEAD in front of where he cooks; it matches STOVE_Z (0.205) in
// ChibiDaikichi.jsx times the scale he is drawn at, so his wok lands on its ring.
export const DAIKICHI_SCALE = CAST_SCALE.daikichi // head top 0.55 in the game (KT)
// Spots checked clear of houses, colliders and the path with ?at=cook: __cookSpots() / __cookFind() (and away from the
// bench, the chat spot, Kiko's tables and work spots, the laundry line and Hana's square spots)
export const COOK = (() => {
  const cart = SLOTS.daikichi
  const scale = HOME_S * cart.scale
  const socket = slotPoint(cart, CART_BURNER.x * scale, CART_BURNER.z * scale)
  // Stand behind the side burner, facing parallel to the cart’s serving front.
  const n = OLD_WORLD ? slotPoint(cart, -.10, .64)
    : tableSpot(socket, socket.clone().sub(cart.fwd), .205 * DAIKICHI_SCALE).n
  const fwd = (OLD_WORLD ? slotPoint(cart, -.10, 1.2) : socket.clone()).projectOnPlane(n).normalize()
  const stove = n.clone().addScaledVector(fwd, 0.205 * DAIKICHI_SCALE / R).normalize()
  return { n, fwd, stove, tout: slotPoint(cart, -.12, .62), // just in front of his counter
    strollA: slotPoint(cart, -.61, .77), strollB: slotPoint(cart, .47, .91) }
})()
/** a stop on the stool that belongs to a stall, looking out over the square */
export function onStool(id, stage, dur) {
  const n = stallStool(id)
  return A(n, SQ, 'sit', { stage, dur, bench: n, snap: true })
}
/** a stop at a stall, in front of whoever keeps it */
export function browse(slot,x,z,host,dur){
  return A(slotPoint(slot,x,z),slot.n,'look',{stage:'browse',host,dur})
}
// One tea break for everybody who takes one. App.jsx (teaStop) sends each guest to whichever stool is free.
export const teaBreak = A(teaGuestSeat.n, teaTable, 'sit', { bench: teaGuestSeat.bench,
  stage: 'drinkTea', host: 'yukata lady', snap: true, dur: 16, teaSeat: true })
