// Where the stories of the rice farm, the mill, the bee farm and the lake happen (sites.js puts them with the others). Whatever
// is new there stands on the farm's banks or against the mill, or lies flat.
import * as THREE from 'three'
import { R, dir, height, pathDir, BRIDGES } from '../../world.js'
import { FARM_TURN_OFF, HUT_TRAIL, farmPoint, scarecrowFacing, scarecrowSite, scarecrowWorkSpot } from '../../world/millLayout.js'
import { bankPoint, gateSpot } from '../../world/paddyChores.js'
import { hutNormal, hutPoint } from '../../world/farmHut.js'
import { MILL, millFrame } from '../../world/meadowLayout.js'
import { HIVES, pt } from '../../beefarm/layout.js'
import { lake } from '../../world/lakeRide.js'
import { bankSeat } from '../../world/lakeBank.js'
import { onHouse } from '../../world/village.js'

const PI = Math.PI
/** `d` world units further from `b` than `a` is */
const apart = (a, b, d) => a.clone().addScaledVector(a.clone().sub(b).normalize(), d / R).normalize()
const gate = k => { const { n, at } = gateSpot(k, -1); return { n, at, place: 'Rice farm', reach: .42, up: .3 } }
/** somebody beside her: `ahead` of her as she looks from `n` at `at`, and `right` of her, in world units */
const beside = (n, at, ahead, right) => {
  const f = at.clone().sub(n); f.addScaledVector(n, -n.dot(f)).normalize()
  return n.clone().addScaledVector(f, ahead / R).addScaledVector(f.clone().cross(n), right / R).normalize()
}
/** the mill's own yard: x to the right of its door as she looks at it, z out from the middle of the mill */
const { q } = millFrame(MILL), right = new THREE.Vector3(1, 0, 0).applyQuaternion(q), out = new THREE.Vector3(0, 0, 1).applyQuaternion(q)
export const yard = (x, z) => MILL.clone().multiplyScalar(R + height(MILL)).addScaledVector(right, x).addScaledVector(out, z).normalize()
/** the last of the four gates, where the lowest field lets its water go, by the scarecrow */
export const LAST = { n: bankPoint(0, PI, 1.03), along: farmPoint(-.5, -.6).sub(farmPoint(-.5, -.8)).normalize() }
const hive = HIVES[0], byCrow = farmPoint(-.15, -1.02)

export const FIELDS = {
  // Tetsuo: the four gates from the top down, then the scarecrow and his feet
  'spill top': gate(3), 'spill high': gate(2), 'spill mid': gate(1),
  'spill low': { n: farmPoint(-.63, -.64), at: LAST.n, place: 'Rice farm', reach: .42, up: .34 },
  boot: { n: byCrow, at: scarecrowSite, tetsuo: beside(byCrow, scarecrowSite, .42, -.42), place: 'Rice farm', reach: .6, up: .62 },
  hat: { n: byCrow, at: scarecrowSite, tetsuo: beside(byCrow, scarecrowSite, .42, -.42), place: 'Rice farm', reach: .6, up: .62 },
  // Sachi: beside whoever is humming (deeds.js moves these)
  ...Object.fromEntries(['cook', 'baker', 'genji', 'mio'].map(key => ['hum ' + key, { n: hutNormal.clone(), at: hutNormal, place: 'Village', reach: 1.15, up: .95, who: key }])),
  song: { n: hutPoint(0, .5), at: hutPoint(0, -.28), place: 'Rice farm', reach: .55, up: .5 },
  // Yui: the top gate, and the farm's road at the bend
  petal: { n: gateSpot(3, -1).n, at: farmPoint(.15, .53), place: 'Rice farm', reach: .5, up: .3 },
  hello: { n: gateSpot(3, -1).n, stand: apart(gateSpot(3, -1).n, gateSpot(3, 1).n, .12), at: farmPoint(.15, .53), yui: gateSpot(3, 1).n, place: 'Rice farm', reach: .5, up: .3 },
  bank: { n: farmPoint(.62, -1.02), at: HUT_TRAIL[8], yui: farmPoint(.36, -.95), place: 'Rice farm', reach: .6, up: .3 },
  // Genji and Suzu: the winch, the hinges at the front, the handle round the side, and the door
  sails: { n: yard(.3, 1.28), at: yard(0, .5), genji: yard(-.2, 1.4), place: 'Windmill Meadow', reach: .5, up: .4 },
  hinge: { n: yard(-.18, 1.12), at: yard(.05, .5), suzu: yard(.16, .88), place: 'Windmill Meadow', reach: .5, up: .45 },
  handle: { n: yard(-.62, 1.08), at: yard(-.8, .74), genji: yard(-.92, .72), place: 'Windmill Meadow', reach: .5, up: .45 },
  door: { n: yard(-.42, 1.3), at: yard(0, .5), genji: yard(-.04, .88), suzu: yard(.3, 1.02), place: 'Windmill Meadow', reach: .55, up: .45 },
  flour: { n: yard(-.42, .95), at: yard(-.42, .62), place: 'Windmill Meadow', reach: .42, up: .3 },
  // Mitsuki: the hives
  dust: { n: pt(hive.x + .42, hive.y + .5), at: pt(hive.x, hive.y), mitsuki: pt(hive.x + .62, hive.y + .1), koharu: pt(hive.x - .05, hive.y + .62), place: 'Bee farm', reach: .6, up: .46 },
  bee: { n: pt(hive.x + .42, hive.y + .5), at: pt(hive.x, hive.y), place: 'Bee farm', reach: .6, up: .5 },
  // Ren: the grassy bank, which has room for two (world/lakeBank.js)
  still: { n: bankSeat.approach, at: lake, place: 'Lake', reach: .6, up: .3 },
  shore: { n: bankSeat.approach, at: lake, place: 'Lake', reach: .6, up: .3 },
  // once the stories are over: the mud at the top gate, a flower for the water and where it comes back, and honey on her step
  mud: { n: gateSpot(3, 1).n, at: farmPoint(.15, .53), place: 'Rice farm', reach: .42, up: .3 },
  afloat: { n: farmPoint(-.63, -.64), at: LAST.n, place: 'Rice farm', reach: .42, up: .34 },
  ashore: { ...gate(3) },
  honey: { n: onHouse(0, -.2, .915), place: 'Your doorstep', up: .3, reach: .42 },
}
/** the way of the water, from the top field to the last gate: where it stops, and where a line of the story passes by */
const P = (x, y, more) => ({ n: farmPoint(x, y), ...more })
const round = (x, y, r, times) => Array.from({ length: times * 8 }, (_, i) => P(x + r * Math.sin(i * PI / 4), y + r * Math.cos(i * PI / 4)))
export const WATER = [P(.15, .56), ...round(.15, .5, .03, 2), P(.15, .45, { say: true }), P(.14, .36), P(.10, .2), P(.15, .07, { say: true, hold: 4.6 }), P(.157, 0), P(.16, -.1),
  P(.3, -.17), P(.36, -.22, { say: true }), P(.18, -.31), P(.12, -.36), P(.15, -.45), P(.12, -.55), P(-.12, -.66), P(-.36, -.70, { say: true }), P(-.52, -.705), P(-.6, -.71, { hold: 1 })]
/** the last bit of the way home for the cart, from the village road to just before Yui */
const road = pathDir(BRIDGES[0].t + FARM_TURN_OFF.hut - .06)
export const CART_WAY = [road, ...HUT_TRAIL.slice(0, 17)]
/** the bee's way home, further than you'd think: out past the gate, round the mill, over the meadow and the square, down the lane.
 *  Dry and clear all the way for somebody with legs (tests/unit/story-fields.test.mjs). `up`: how high she flies */
const D = (lat, lon, more) => ({ n: dir(lat, lon), up: .5, ...more })
const sails = Array.from({ length: 17 }, (_, i) => ({ n: yard(-1.35 * Math.sin(i * PI / 4), 1.35 * Math.cos(i * PI / 4)), up: .62, free: true }))
export const BEE_WAY = [{ n: pt(hive.x + .42, hive.y + .5), up: .42, hold: 1.2 }, D(.5816, -1.0464, { say: true }), D(.562, -1.5062), D(.4682, -1.8379), ...sails.slice(0, 16), { ...sails[16], say: true, hold: 3 }, { n: yard(-.6, 1.5), up: .55, say: true },
  D(.4501, -1.9475), D(.4077, -1.5371), D(.366, -1.1266), D(.2077, -.7833), D(.1133, -.6385, { say: true, up: .8 }), D(.0917, -.5513, { up: 1.05 }), D(.1296, -.5289, { up: 1.05 }), D(.1472, -.502, { up: 1.05 }), D(.1207, -.4342, { up: 1.05 }), D(.0516, -.4083, { up: .8 }),
  D(.0571, -.2551, { say: true }), { n: onHouse(0, 0, 2.3), up: .5, say: true }, { n: onHouse(0, 0, 1.55), up: .5 }, { n: onHouse(0, -.72, .98), up: .34, hold: 1 }]
