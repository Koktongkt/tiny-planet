// Where a story asks her to do something: her gate, her letterbox, and the five high places for a ribbon.
// A ribbon's cane is pushed in against something solid that already stands there, so it needs no blocker of its own.
import * as THREE from 'three'
import { R, height, zv, ZONES } from '../../world.js'
import { onHouse } from '../../world/village.js'
import { yardGate } from '../../home/yard.js'
import { LETTERBOX_SPOTS } from '../../world/lane.js'
import { MILL, MILL_BENCH } from '../../world/meadowLayout.js'
import { harbourLift, coastGarden } from '../../world/harbourPlan.js'
import { hutPoint } from '../../world/farmHut.js'
import { summit } from '../../world/keeperTrail.js'
import { keeperColliders, keeperLift } from '../../world/keeperFloor.js'

const toward = (a, b, u) => { const f = b.clone().addScaledVector(a, -a.dot(b)).normalize(); return a.clone().addScaledVector(f, u / R).normalize() }
const giant = zv(ZONES.giant).normalize()
const lantern = keeperColliders().reduce((a, b) => b.r * R < .09 && b.n.angleTo(summit) < a.n.angleTo(summit) ? b : a)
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
}
/** the ground she stands on there, from the planet's middle */
export const floorAt = n => R + height(n) + harbourLift(n) + keeperLift(n)
for (const s of Object.values(SITES)) s.pos = s.n.clone().multiplyScalar(floorAt(s.n))
/** uphill, which on this planet is one place */
export const uphill = n => summit.clone().addScaledVector(n, -summit.dot(n)).normalize()
SITES.step.along = onHouse(0, .5, .915).sub(SITES.step.n).projectOnPlane(SITES.step.n).normalize()
/** a frame on the ground there: x along `along`, y up */
export const frameAt = (s, along) => new THREE.Matrix4().makeBasis(along, s.n, along.clone().cross(s.n)).setPosition(s.pos)
