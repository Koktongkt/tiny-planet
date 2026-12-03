// The village market square: a cobbled plaza south of her front gate, across the main path, with the river bending past its
// east side. Pure data (unit vectors on the planet); the layout plan is docs/superpowers/specs/2026-12-03-market-square-layout-design.md.
//
// Every slot is (d, b): d world units from the centre, b a bearing in around()'s convention (0 east, pi/2 north), so
// spot(d, b) === sqSpot(d, b) in npc/routines.js. Things with a door or a counter face the well. Slots whose asset
// does not exist yet (stalls, the well, the tea house, the A-frame houses, the lantern gate...) are kept as data only:
// nothing draws or collides there yet, but scatter, trees and forage keep off them, and ?dev=square shows their footprints.
// Checked against the river, path, bridges and slope in tests/unit/market-square.test.mjs.
import * as THREE from 'three'
import { R, around, dir } from '../world.js'

export const SQUARE_C = dir(-0.0545, 0.275) // the well
export const SQUARE_R = 2.2 // the cobbles' radius (world units)
export const SQUARE_FADE = 0.55 // the cobbles thin out into the grass over this band past SQUARE_R
export const spot = (d, b) => around(SQUARE_C, d / R, b)
/** unit tangent at n pointing at the well */
export const towardWell = (n) => { const nn = n.clone().normalize(), f = SQUARE_C.clone().sub(nn); return f.addScaledVector(nn, -f.dot(nn)).normalize() }
export const inSquare = (n, pad = 0) => n.angleTo(SQUARE_C) * R < SQUARE_R + pad
// the square's ragged edge: where the tamped earth starts to thin into the grass at unit direction v (world units from the
// centre). A slow wobble so the rim reads as worn, not drawn with a compass; the ground paint (App.jsx) and the cobbles
// (Square.jsx) share it.
export const squareEdge = (v) => SQUARE_R - 0.15 + 0.22 * Math.sin(v.x * 37 + v.z * 23) * Math.sin(v.y * 31 - v.x * 19)

// kind: 'stall' | 'house' | 'building' | 'prop' (names: Square.jsx LABELS). style: a village house style (props/houses/styles.js). built: an asset
// exists and the game draws it here today. r: footprint radius in world units.
export const SLOTS = {
  well: { d: 0, b: 0, r: 0.4, kind: 'prop' },
  kiko: { d: 1.6, b: 2.14, r: 0.5, kind: 'stall', built: 'tables' }, // her knead + bread tables stand in it for now
  daikichi: { d: 1.75, b: 1.06, r: 0.5, kind: 'stall', built: 'stove' }, // his clay stove stands in it for now
  oharu: { d: 1.7, b: 0, r: 0.45, kind: 'stall' },
  fuku: { d: 1.7, b: 3.18, r: 0.45, kind: 'stall' },
  store: { d: 1.72, b: 5.48, r: 0.4, kind: 'stall' },
  tea: { d: 2.55, b: 4.71, r: 0.6, kind: 'building' }, // a front with an outdoor seat for now
  teaSeat: { d: 1.45, b: 4.72, r: 0.3, kind: 'prop' },
  // the outer ring: the three A-frame houses side by side on the west, the built cottages south-west and south-east
  aframe1: { d: 3.4, b: 2.99, r: 0.75, kind: 'house' },
  aframe2: { d: 3.7, b: 3.42, r: 0.75, kind: 'house' },
  aframe3: { d: 3.75, b: 3.88, r: 0.75, kind: 'house' },
  teal: { d: 3.8, b: 4.42, r: 0.85, kind: 'house', style: 'teal-flowerbox', built: 'house' },
  terracotta: { d: 3.4, b: 5.2, r: 0.85, kind: 'house', style: 'terracotta-lantern', built: 'house' },
  dustyrose: { d: 3.2, b: 5.84, r: 0.85, kind: 'house', style: 'dustyrose-laundry', built: 'house' },
  gateW: { d: 2.2, b: 1.72, r: 0.1, kind: 'prop' }, // the entrance off the main path
  gateE: { d: 2.2, b: 1.44, r: 0.1, kind: 'prop' },
  board: { d: 2.25, b: 2.58, r: 0.2, kind: 'prop', built: 'board' },
  crate: { d: 1.08, b: 0.54, r: 0.15, kind: 'prop' },
  bench: { d: 1.0, b: 3.78, r: 0.25, kind: 'prop', built: 'bench' },
  bench2: { d: 1.0, b: 5.66, r: 0.25, kind: 'prop', built: 'bench' },
  bus: { d: 2.75, b: 1.27, r: 0.15, kind: 'prop', built: 'bus' },
}
for (const s of Object.values(SLOTS)) { s.n = spot(s.d, s.b); s.fwd = s.d ? towardWell(s.n) : new THREE.Vector3() }
// the square's four lamp posts, on the rim between the stalls
export const SQUARE_LAMPS = [[2.11, 0.53], [2.48, 2.79], [2.13, 3.97], [2.15, 5.72]].map(([d, b]) => spot(d, b))
// slots that nothing draws yet (for the dev overlay and keep-clear lists)
export const PENDING = Object.entries(SLOTS).filter(([, s]) => !s.built).map(([id, s]) => ({ id, ...s }))

