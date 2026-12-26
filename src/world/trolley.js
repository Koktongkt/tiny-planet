// The village hand trolley: a deck on two rails with push sticks at one end and two big wheels under the other,
// pivoting about its axle. Parked, it tips back onto two legs with the push sticks up (TROLLEY.parked); to push, the
// handles come down to the hands (TROLLEY.held, or a tilt for a given grip height) and the legs fold up off the
// ground. Shared by the player's delivery trolley at the gate (GateDelivery.jsx) and Sachi's rice cart
// (FarmCart.js), each with its own load on the deck.
// Local frame: x along the trolley (push sticks at +x), y up, z across; origin on the ground under the deck.
import * as THREE from 'three'
import {composeStatic as compose} from '../props/kit.js'

export const TROLLEY = {
  handle: .391,          // from the trolley's origin back to where the pusher stands
  parked: .48, held: .22, // chassis tilts about the axle
  axle: [-.055, .105], wheel: .102,
  grip: [.35, .119], gripZ: .079, // the push sticks' ends, in the untilted chassis
  deckY: .1605,          // top of the deck planks, untilted
}
const timber = '#ad7048', honey = '#dba265'
let shared = null
function parts() {
  return shared || (shared = {
    frame: () => compose(k => {
      for (const z of [-.079, .079]) {
        k.box([.62, .024, .023], [.075, .119, z], timber)
        k.stick([.019, .09], [.35, .119, z], '#8a583e', {rot: [0, 0, Math.PI / 2]})
      }
      for (let i = 0; i < 6; i++) k.box([.057, .021, .23], [-.18 + i * .061, .150, 0], i % 2 ? honey : '#cc905b')
    }),
    wheel: () => compose(k => {
      k.ring(.094, .013, [0, 0, 0], timber)
      k.ring(.102, .005, [0, 0, 0], '#605555')
      for (let i = 0; i < 4; i++) k.box([.011, .166, .012], [0, 0, 0], honey, {rot: [0, 0, i * Math.PI / 4]})
      k.ball(.019, [0, 0, 0], '#75564a')
    }),
    legs: () => compose(k => { for (const z of [-.079, .079]) k.box([.027, 1, .023], [0, -.5, z], timber) }),
    shadow: () => compose(k => k.shadow(.53, .32)),
  })
}

/** the chassis tilt that brings the grips to height h above the ground */
export function tiltForGrip(h) {
  const [ax, ay] = TROLLEY.axle, dx = TROLLEY.grip[0] - ax, dy = TROLLEY.grip[1] - ay
  const r = Math.hypot(dx, dy), a = Math.atan2(dy, dx)
  return THREE.MathUtils.clamp(Math.asin(THREE.MathUtils.clamp((h - ay) / r, -1, 1)) - a, TROLLEY.held - .1, TROLLEY.parked)
}

/** a new trolley carrying `load` (an Object3D in the untilted chassis frame, or null). Returns
 *  { root, chassis, deck, grips (group at the sticks' ends), left, right, tilt(a), roll(spin) } */
export function buildTrolley(load = null) {
  const P = parts(), [ax, ay] = TROLLEY.axle
  const root = new THREE.Group(), stand = P.legs(), chassis = new THREE.Group(), deck = new THREE.Group(), wheels = new THREE.Group()
  root.name = 'trolley'
  stand.scale.y = .20
  chassis.position.set(ax, ay, 0); deck.position.set(-ax, -ay, 0)
  const grips = new THREE.Group(), left = new THREE.Group(), right = new THREE.Group()
  grips.position.set(...TROLLEY.grip, 0); left.position.set(0, 0, -TROLLEY.gripZ); right.position.set(0, 0, TROLLEY.gripZ)
  grips.add(left, right)
  deck.add(P.frame(), grips); if (load) deck.add(load)
  chassis.add(deck)
  const rim = P.wheel(), otherRim = P.wheel()
  rim.position.z = .132; otherRim.position.z = -.132
  wheels.position.set(ax, ay, 0); wheels.add(rim, otherRim)
  root.add(P.shadow(), stand, chassis, wheels)
  function tilt(a) {
    chassis.rotation.z = a
    // the legs hang from under the push end and reach the ground when parked, folding shorter as the handles drop
    const legTop = ay + .23 * Math.sin(a) + .014 * Math.cos(a)
    stand.position.set(ax + .23 * Math.cos(a) - .014 * Math.sin(a), legTop, 0)
    stand.scale.y = legTop * THREE.MathUtils.clamp((a - TROLLEY.held) / (TROLLEY.parked - TROLLEY.held), .3, 1)
  }
  tilt(TROLLEY.parked)
  return {root, chassis, deck, grips, left, right, tilt, get tilted() { return chassis.rotation.z }, roll(spin) { wheels.rotation.z = spin }}
}
