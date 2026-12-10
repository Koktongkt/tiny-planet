// Tetsuo's and Sachi's working days, built from where each paddy is in the rice year (world/riceCycle.js). Every day
// one paddy is planted, one grows, one ripens and one is cut, so every day has the whole round in it:
//
//   morning  Tetsuo floods the planting paddy and hoes the old stubble under, lane by lane; Sachi pulls seedlings
//            in the nursery bed. Then both put their back baskets on, cut the ripe paddy (half each), hang the
//            sheaves on the drying rack and stand the baskets back against the hut wall.
//   day      Sachi transplants the puddled paddy, row by row; Tetsuo threshes the sheaves at the senba-koki and
//            packs the grain in bales, drains the ripening paddy at its spill gate. Both weed and check the rest.
//   evening  Sachi carries the bales to the handcart, pushes it to the village square, hands the bales to Daikichi,
//            Kiko and Grandma Fuku, pushes the empty cart home and parks it. Tetsuo rests at the hut.
//
// A stop's `work` says which piece of which paddy it does (App.jsx feeds its progress to riceCycle.noteWork, so the
// crop changes under their hands); `bale` moves a bale at `baleAt` seconds; `cart` steers the handcart: 'push' (she
// pushes it to the stop), 'leave' (pushes it there and lets go), 'home' (pushes it home and parks it); `basket` puts
// the back basket 'on' or 'off' at `basketAt` seconds, and `wear` says it is worn on the way to and at that stop.
import {Vector3} from 'three'
import {R} from '../world.js'
import {ROWS, laneSpot, rowSpot, bundSpot, gateSpot, gaugeSpot} from '../world/paddyChores.js'
import {paddiesByStage, SEGMENTS, BALES} from '../world/riceCycle.js'
import {yardSpots, CART_REACH, CART_DECK} from '../world/farmYard.js'
import {SLOTS, slotPoint, spot} from '../world/square.js'

const A = (n, at, act, extra) => ({n, at, act, ...extra})
const along = (n, toward, d) => { const f = toward.clone().sub(n).projectOnPlane(n).normalize(); return n.clone().addScaledVector(f, d / R).normalize() }
const sideOf = (n, toward, d) => { const f = toward.clone().sub(n).projectOnPlane(n).normalize(); return n.clone().addScaledVector(new Vector3().crossVectors(n, f), d / R).normalize() }

// Paddy piece s (row s>>1, half s&1): stand in the lane beside that row, halfway along the half.
function pieceSpot(k, s, hoe) {
  const row = s >> 1, y = ROWS[row], span = .87 * Math.sqrt(1 - y * y), x = (s & 1 ? 1 : -1) * span * .5
  const lane = y + (row > 2 ? -.16 : .16)
  return hoe ? laneSpot(k, lane, x) : rowSpot(k, lane, x, y)
}
const job = (kind, act, k, s, dur) => { const p = pieceSpot(k, s, kind === 'hoe'); return A(p.n, p.at, act, {dur, entry: p.entry, stage: act, work: {kind, k, s}}) }
const chore = (p, act, dur) => A(p.n, p.at, act, {dur, entry: p.entry, stage: act})
const bund = (k, t) => chore(bundSpot(k, t), 'inspectBund', 8.5)
const water = k => chore(k > 0 ? gateSpot(k) : bundSpot(0, -1.4), 'checkWater', 8.5)
const yard = (p, act, dur, extra) => A(p.n, p.at, act, {dur, stage: act, yard: true, ...extra})
// The back basket goes on for the cut and comes off after the sheaves are hung: the stops in between are walked and
// worked with it on (`wear`); the two at the wall swap it at `basketAt` seconds.
const BASKET_AT = 1.5
function withBasket(who, list) {
  const spot = yardSpots.basket[who]
  return [yard(spot, 'takeBasket', 3.4, {basket: 'on', basketAt: BASKET_AT}), ...list.map(p => ({...p, wear: true})),
    yard(spot, 'dropBasket', 3.4, {basket: 'off', basketAt: BASKET_AT})]
}

// The square: the cart stands just inside the lantern gate; the bales go to three stalls.
const PARK_STAND = spot(1.78, .80), PARK_AT = spot(.95, .55)
const CART_SQ = along(PARK_STAND, PARK_AT, CART_REACH - CART_DECK)
const BESIDE_SQ = sideOf(CART_SQ, PARK_AT, -.19)
const STALLS = [[SLOTS.daikichi, -.33, 1.0, 'cook'], [SLOTS.kiko, -.12, .86, 'baker'], [SLOTS.daikichi, -.10, 1.0, 'cook'], [SLOTS.fuku, -.22, .92, 'grandma']]
// At home the bales are loaded from beside the parked cart.
const CART_HOME = along(yardSpots.cartPark.n, yardSpots.cartPark.at, CART_REACH - CART_DECK)
const BESIDE_HOME = sideOf(CART_HOME, yardSpots.cartPark.at, -.18)

export function farmDayPlans({survey, rest, scarecrow}) {
  const cache = new Map()
  const tetsuo = (day, per) => {
    const P = paddiesByStage(day)
    if (per === 'morning') return [
      water(P.plant),
      ...Array.from({length: SEGMENTS}, (_, s) => job('hoe', 'hoe', P.plant, s, 9)),
      ...withBasket(0, [...[5, 6, 7, 8, 9].map(s => job('cut', 'harvest', P.harvest, s, 12)), yard(yardSpots.rack[1], 'hangSheaves', 11)]),
      bund(P.grow, 1.3), survey,
    ]
    if (per === 'day') return [
      ...Array.from({length: 6}, (_, i) => yard(yardSpots.thresher, 'thresh', 14, {work: {kind: 'thresh', from: i / 6, to: (i + 1) / 6}})),
      water(P.ripe), job('weed', 'weed', P.grow, 2, 12.8), job('weed', 'weed', P.grow, 7, 12.8),
      bund(P.ripe, -1.9), job('look', 'inspectRice', P.ripe, 4, 8.5), survey, scarecrow, rest,
    ]
    return rest
  }
  const sachi = (day, per) => {
    const P = paddiesByStage(day)
    if (per === 'morning') return [
      yard(yardSpots.nursery[0], 'pullSeedlings', 10), yard(yardSpots.nursery[1], 'pullSeedlings', 10),
      ...withBasket(1, [...[0, 1, 2, 3, 4].map(s => job('cut', 'harvest', P.harvest, s, 12)), yard(yardSpots.rack[0], 'hangSheaves', 11)]),
      water(P.grow), bund(P.ripe, 2.5),
    ]
    if (per === 'day') return [
      ...Array.from({length: SEGMENTS}, (_, s) => job('plant', 'plant', P.plant, s, 16)),
      job('weed', 'weed', P.grow, 5, 12.8), job('look', 'inspectRice', P.ripe, 1, 8.5), bund(P.plant, -2.2), rest,
    ]
    if (per === 'evening') {
      const run = []
      for (let i = 0; i < BALES; i++) run.push(
        yard(yardSpots.stack, 'liftBale', 4, {bale: 'pick', baleAt: 1.2}),
        A(BESIDE_HOME, CART_HOME, 'loadCart', {dur: 4, stage: 'loadCart', bale: 'load', baleAt: 2.0, carry: true, yard: true}))
      run.push(yard(yardSpots.cartPark, 'takeCart', 1.5, {cart: 'push'}),
        A(PARK_STAND, PARK_AT, 'parkCart', {dur: 3.2, stage: 'parkCart', cart: 'leave'}))
      for (const [slot, x, z, host] of STALLS) run.push(
        A(BESIDE_SQ, CART_SQ, 'liftBale', {dur: 3.2, stage: 'liftBale', bale: 'unload', baleAt: 1.2}),
        A(slotPoint(slot, x, z), slot.n, 'deliverRice', {dur: 6, stage: 'deliverRice', host, carry: true, bale: 'give', baleAt: 1.8}))
      run.push(A(PARK_STAND, PARK_AT, 'takeCart', {dur: 1.5, stage: 'takeCart', cart: 'push'}),
        yard(yardSpots.cartPark, 'parkCart', 3.2, {cart: 'home'}), rest)
      return run
    }
    return [yard(yardSpots.cartPark, 'parkCart', 2, {cart: 'home'}), rest]
  }
  return who => (day, per) => {
    const key = who + day + per
    if (!cache.has(key)) { if (cache.size > 24) cache.clear(); cache.set(key, (who ? sachi : tetsuo)(day, per)) }
    return cache.get(key)
  }
}
