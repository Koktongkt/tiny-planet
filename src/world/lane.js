// Where the village lane pieces stand (props/items/lane.js and the market's street lamp): a letterbox at every house,
// two washing lines and the path lanterns. Pure layout data: App.jsx takes the blockers, world/Lane.jsx draws it.
import * as THREE from 'three'
import { R, place } from '../world.js'
import { OLD_WORLD } from './flag.js'
import { HOUSES, HB, LAMPS, onHouse } from './village.js'
import { HOME_S, YARD } from '../home/yard.js'
import { cottages } from './harbourPlan.js'
import { MILL_HOME } from './meadowLayout.js'
import { HOUSE, pt, facing } from '../beefarm/layout.js'

const front = (q) => new THREE.Vector3(0, 0, 1).applyQuaternion(q)
/** local (x, z) in world units from a site { n, fwd }: +z out of its front, +x to its right as you face it from outside */
export const beside = ({ n, fwd }, x, z) => n.clone().addScaledVector(n.clone().cross(fwd), x / R).addScaledVector(fwd, z / R).normalize()
const site = (s, x, z) => { const n = beside(s, x, z); return { n, fwd: s.fwd.clone().projectOnPlane(n).normalize() } }
const house = (i) => ({ n: HOUSES[i], fwd: front(HB(i).q) })

// ---------- letterboxes: one at every house, left of the door as you face it ----------
const COLOURS = ['coral', 'butter', 'sage', 'teal', 'coral', 'sage', 'rose', 'shore', 'butter', 'forest', 'rose', 'rose', 'butter'] // by HOUSES index
const SIDE = [-.66, .62]
// (house: its own spot, where a tree, a lamp or a neighbour's wall takes the usual one)
const OWN = { 0: YARD.mailbox, 1: [.66, .62], 3: [-.6, .7], 7: [.74, .54], 8: [-.86, .62], 11: [-.6, .72], 12: [.5, .86] }
export const LETTERBOX_SPOTS = OLD_WORLD ? [] : [
  ...HOUSES.map((_, i) => ({ id: COLOURS[i], ...site(i === 7 ? cottages[2] : i === 8 ? cottages[1] : house(i), ...(OWN[i] ?? SIDE)) })),
  { id: 'shore', ...site(cottages[0], ...SIDE) },
  { id: 'butter', ...site(MILL_HOME, -.86, .72) },
  { id: 'honey', ...site({ n: pt(HOUSE.x, HOUSE.y), fwd: facing(HOUSE.x, HOUSE.y, HOUSE.fx, HOUSE.fy) }, ...SIDE) },
]

// ---------- washing lines: behind the teal house in the village, and at Natsu and Momo's in the forest ----------
const turned = (i, x, z, turn) => { const n = onHouse(i, x, z), fwd = front(HB(i).q).projectOnPlane(n).normalize().applyAxisAngle(n, turn); return { n, fwd } }
export const WASHING_SPOTS = OLD_WORLD ? [] : [ // basket: where it waits along the line, room units
  { load: 'village', basket: -.12, ...turned(3, 0, -1.25, Math.PI) },
  { load: 'forest', basket: -.2, ...turned(9, .86, -.37, Math.PI / 2) },
]

// ---------- path lanterns: the market's street lamp at KT's medium size ----------
export const LAMP_SCALE = .8 * HOME_S
export const LAMP_SPOTS = OLD_WORLD ? [] : LAMPS.map((n, i) => ({ n, spin: i }))

/** an upright matrix on the ground at a site */
export function standing({ n, fwd, spin }, scale = HOME_S, lift = -.004) {
  const p = place(n, lift, spin ?? 0)
  const q = fwd ? new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(n.clone().cross(fwd).normalize(), n, fwd)) : p.q
  return new THREE.Matrix4().compose(p.pos, q, new THREE.Vector3().setScalar(scale))
}

// Solid at foot height: each post, and the washing from post to post with the basket under it (docs/blocking-framework.md)
export const LANE_BLOCKERS = [
  ...LETTERBOX_SPOTS.map(({ n }) => ({ n, r: .06 / R, what: 'letterbox' })),
  ...LAMP_SPOTS.map(({ n }) => ({ n, r: .08 / R, what: 'pathLantern' })),
  ...WASHING_SPOTS.flatMap(s => [
    ...[-3, -2, -1, 0, 1, 2, 3].map(k => ({ n: beside(s, k * .5 * HOME_S / 3, 0), r: .1 / R, what: 'washingLine' })),
    { n: beside(s, s.basket * HOME_S, .13 * HOME_S), r: .1 / R, what: 'washingBasket' },
  ]),
]
