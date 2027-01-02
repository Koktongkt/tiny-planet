// Where a story asks her to do something: her gate, her letterbox, the five high places for a ribbon, a duck on a roof, the
// tea table, and what there is to look under in the forest.
// Whatever is new there stands against something solid that already has a blocker, or lies flat, so it needs none of its own.
import * as THREE from 'three'
import { R, around, height, zv, ZONES } from '../../world.js'
import { onHouse } from '../../world/village.js'
import { yardGate } from '../../home/yard.js'
import { LETTERBOX_SPOTS } from '../../world/lane.js'
import { MILL, MILL_BENCH } from '../../world/meadowLayout.js'
import { harbourLift, coastGarden, coastPosts, cottages, east, west } from '../../world/harbourPlan.js'
import { scarecrowFacing, scarecrowSite } from '../../world/millLayout.js'
import { SLOTS } from '../../world/square.js'
import { ARCH, HIVES, pt } from '../../beefarm/layout.js'
import { shelfPoint } from '../../world/forestStops.js'
import { timber, woodAt } from '../../world/forestLayout.js'
import { teaTable, teaService } from '../../world/teaHouse.js'
import { lake } from '../../world/lakeRide.js'
import { hutPoint } from '../../world/farmHut.js'
import { summit } from '../../world/keeperTrail.js'
import { keeperColliders, keeperLift } from '../../world/keeperFloor.js'
import { pierLift } from '../../world/walkDeck.js'
import { FIELDS } from './fields.js'
import { SHORES, seaLevel } from './shores.js'

const toward = (a, b, u) => { const f = b.clone().addScaledVector(a, -a.dot(b)).normalize(); return a.clone().addScaledVector(f, u / R).normalize() }
const giant = zv(ZONES.giant).normalize()
const lantern = keeperColliders().reduce((a, b) => b.r * R < .09 && b.n.angleTo(summit) < a.n.angleTo(summit) ? b : a)
const roof = cottages[2], [, hollow] = timber, trunk = (bearing, d) => shelfPoint(Math.sin(bearing) * d, Math.cos(bearing) * d) // round the great camphor
const lamp = coastPosts.find(p => p.lamp && p.n.angleTo(east.n) < p.n.angleTo(west.n)), hive = HIVES[1], bench = SLOTS.bench
const patch = (n, at, place) => ({ n, at, place, reach: .5, up: .3 })
const duck = { n: toward(roof.n, roof.n.clone().add(roof.fwd), 1.35), at: toward(roof.n, roof.n.clone().add(roof.fwd), .5), place: 'Harbour', reach: .85, up: .4 }
export const SITES = {
  gate: { n: onHouse(0, ...yardGate().c), place: 'Your garden gate', up: .34 },
  letter: { n: LETTERBOX_SPOTS[0].n, place: 'Your letterbox', up: .42 },
  answer: { n: LETTERBOX_SPOTS[0].n, place: 'Your letterbox', up: .42 },
  step: { n: onHouse(0, .19, .915), place: 'Your doorstep', up: .3 },
  'ribbon mill': { n: toward(MILL, MILL_BENCH.n, .58), place: 'Windmill Meadow', reach: .75 },
  'ribbon pier': { n: coastGarden.find(p => p.id === 'market-mooring').n, place: 'Harbour', reach: .55 },
  'ribbon rice': { n: hutPoint(-.47, .24), place: 'Rice farm', reach: .6 },
  'ribbon tree': { n: toward(giant, summit, .62), place: 'Camphor Forest', reach: .8 },
  'ribbon peak': { n: lantern.n, place: 'Keepers’ Peak', reach: .55 },
  // the harbour's duck, on the ridge of the third cottage. Three readings, one place to stand.
  'duck morning': duck, 'duck day': duck, 'duck evening': duck,
  // in the forest: `at` is the thing itself, `n` is where she stands
  'under leaf': { n: woodAt(-1.62, -1.9), at: woodAt(-1.4, -1.58), place: 'Camphor Forest', reach: .5, up: .3 },
  'under bark': { n: trunk(4.37, .84), at: trunk(4.37, .53), place: 'Camphor Forest', reach: .5, up: .4 },
  'under log': { n: toward(hollow.a, hollow.b, -.4), at: toward(hollow.a, hollow.b, -.078), place: 'Camphor Forest', reach: .5, up: .3 },
  half: { n: trunk(6, .98), at: trunk(6, .76), place: 'Camphor Forest', reach: .5, up: .3 },
  // from Natsu's step to Granny Ume's door
  jar: { n: onHouse(9, .05, .98), back: onHouse(9, .21, .7), at: onHouse(9, .21, .7), place: 'Camphor Forest', reach: .6 },
  knock: { n: onHouse(10, .08, 1.02), at: onHouse(10, .08, .78), place: 'Camphor Forest', reach: .6 },
  moth: { n: onHouse(10, .16, 1.02), at: onHouse(10, -.3, .6), lamp: onHouse(10, .248, .403), place: 'Camphor Forest', reach: .65 },
  // the tea table: she pours for a guest, and once for Shizuka
  pour: { n: teaTable, at: teaTable, stand: teaService, place: 'Tea house', reach: .75, up: .42 },
  cup: { n: teaTable, at: teaTable, stand: teaService, place: 'Tea house', reach: .75, up: .42 },
  // Kenta: beside him, wherever he is on the big pier (deeds.js moves it), and his box, halfway along it (nobody stops there in the evening: Mina watches the sea from the small one)
  race: { n: east.at(-.8, -.1).clone(), place: 'Harbour', reach: .8, up: .72 },
  box: { n: east.at(.26, -.05), stand: east.at(.24, .15), aim: east.at(1, .15), at: east.at(.5, -.02), boy: east.at(.34, -.3), place: 'Harbour', reach: .6, up: .3 },
  // Goro's wall, by Natsu and Momo's step
  wall: { n: onHouse(9, -.3, 1.06), stand: onHouse(9, -.7, 1.1), aim: onHouse(9, -.48, .4), at: onHouse(9, -.36, .8), momo: onHouse(9, .06, .98), seat: onHouse(9, .16, .72), place: 'Camphor Forest', reach: .55, up: .34 },
  // a patch of flowers in each of Hana's five places
  'flower meadow': patch(toward(MILL, zv(ZONES.meadow), 1.5), toward(MILL, zv(ZONES.meadow), 1.78), 'Windmill Meadow'),
  'flower forest': patch(woodAt(-.42, .24), woodAt(-.68, .06), 'Camphor Forest'),
  'flower lake': patch(around(lake, .467, 3.1), around(lake, .44, 3.1), 'Lake'),
  'flower rice': patch(hutPoint(.5, 1.25), hutPoint(.5, .96), 'Rice farm'),
  'flower bees': patch(pt(-1.5, -.35), pt(-1.5, -.63), 'Bee farm'),
  // Sota's Captains, who are on an expedition
  'captain bark': { n: trunk(4.37, .84), at: trunk(4.37, .53), place: 'Camphor Forest', reach: .5, up: .4 },
  'captain hat': { n: toward(scarecrowSite, scarecrowSite.clone().add(scarecrowFacing), .46), at: scarecrowSite, place: 'Rice farm', reach: .55, up: .62, high: true },
  'captain lamp': { n: east.at(1.3, -.3), at: lamp.n, place: 'Harbour', reach: .5, up: .62, high: true },
  'captain bench': { n: toward(bench.n, bench.n.clone().add(bench.fwd), .42), at: bench.n, place: 'Square', reach: .55, up: .34 },
  // the shelf by Sota's wall
  jars: { n: onHouse(1, .42, 1.12), at: onHouse(1, .42, .74), boy: onHouse(1, .12, .95), place: 'Your lane', reach: .6, up: .42 },
  parcel: { n: onHouse(1, -.4, 1.1), at: onHouse(1, -.15, .86), boy: onHouse(1, .1, .92), place: 'Your lane', reach: .6 },
  // the queen's little door, and the rules at the farm's arch
  hive: { n: pt(hive.x + .42, hive.y + .42 * hive.turn), at: pt(hive.x, hive.y), place: 'Bee farm', reach: .55, up: .46 },
  sign: { n: pt(ARCH.x + .5, ARCH.y + .06), at: pt(ARCH.x + .2, ARCH.y + .58), place: 'Bee farm', reach: .6, up: .4 },
  ...FIELDS, // the rice farm, the mill, the bees and the lake
  ...SHORES, // the lake's dock, the harbour and the sea
}
SITES.lids = SITES.away = SITES.jars
/** where somebody stands at their own door: near enough to being at home */
export const DOORS = { 'big sister': SITES.jar.back, 'old lady': SITES.knock.at, mother: SITES.parcel.at }
/** the seven jars along the dark bit, from Natsu's door to Ume's. Each stands at the foot of something that is already solid. */
export const JARS = [[3.39, 1], [3.32, .08], [3.03, -.09], [3.18, -.73], [2.73, -.67], [2.48, -1.23], [1.95, -1.84]].map(p => ({ n: woodAt(...p) }))
/** the ground she stands on there, from the planet's middle */
export const floorAt = n => R + height(n) + harbourLift(n) + keeperLift(n) + pierLift(n)
for (const s of Object.values(SITES)) s.pos = s.n.clone().multiplyScalar(s.sea ? seaLevel + .1 : floorAt(s.n))
/** uphill, which on this planet is one place */
export const uphill = n => summit.clone().addScaledVector(n, -summit.dot(n)).normalize()
SITES.step.along = onHouse(0, .5, .915).sub(SITES.step.n).projectOnPlane(SITES.step.n).normalize()
/** a frame on the ground there: x along `along`, y up */
export const frameAt = (s, along) => new THREE.Matrix4().makeBasis(along, s.n, along.clone().cross(s.n)).setPosition(s.pos)
