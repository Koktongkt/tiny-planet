// The meadow (KT, Dec 2026): a sea of tall sage-and-gold grass round the meadow's centre, one Dutch windmill on the rise
// north of the road facing the sea breeze, and a mown footpath across the field. Pure layout data (no React): App uses
// it at load for blockers and the scatter filters; world/MeadowField.jsx draws the grass and the mill.
import * as THREE from 'three'
import { R, ZONES, zv, height } from '../world.js'

// the meadow's frame: centre, uphill (north, toward the Peak) and east
export const MEADOW_C = zv(ZONES.meadow).normalize()
const NORTH = new THREE.Vector3(0, 1, 0).projectOnPlane(MEADOW_C).normalize(), EAST = MEADOW_C.clone().cross(NORTH).normalize()
/** the point d radians from the meadow's centre on bearing b (0 = north, uphill; PI / 2 = east) */
export const meadowAt = (d, b) => MEADOW_C.clone().multiplyScalar(Math.cos(d)).addScaledVector(NORTH.clone().multiplyScalar(Math.cos(b)).addScaledVector(EAST, Math.sin(b)), Math.sin(d)).normalize()
// the sea breeze blows up the slope, from the south coast toward the Peak (the grass bends this way; the mill faces into it)
export const WIND_DIR = NORTH.clone()
export const WIND_SIDE = MEADOW_C.clone().cross(WIND_DIR).normalize()

export const FIELD_R = 0.65 // the tall grass, in radians from the centre (6.8 world units; KT's pick, Dec 2026)
export const TREE_CLEAR_R = 0.48 // no trees inside this; the groves further out stand in the grass as islands
export const GRASS_H = 0.18 // the grass's height in world units: thigh-high on her (she is 0.43)
export const ROAD_VERGE = 0.3 // world units each side of the road kept short
// one windmill on the rise (props/items/windmill.js windmillDutch)
export const MILL = meadowAt(0.42, 0.78)
export const MILL_R = 0.62 // its blocker: the thatch skirt's reach, in world units
// a mill's frame: up the normal, sails (+z) facing into the breeze (toward the sea)
export function millFrame(n = MILL) {
  const up = n.clone().normalize(), fwd = WIND_DIR.clone().negate().projectOnPlane(up).normalize(), x = up.clone().cross(fwd).normalize()
  return { pos: up.clone().multiplyScalar(R + height(up) - 0.02), q: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, up, fwd)) }
}
// the mown footpath: from the road out across the field to its far side
export const TRAIL = new THREE.CatmullRomCurve3([[0.17, 1.0], [0.18, 1.55], [0.22, 2.15], [0.29, 2.6], [0.35, 3.05]].map(([d, b]) => meadowAt(d, b)))
  .getSpacedPoints(80).map(n => n.normalize())
export const nearTrail = (n, w) => TRAIL.some(p => p.angleTo(n) < w / R)

/** in the open heart of the field, where no tree stands */
export const inTreeClear = (n) => n.angleTo(MEADOW_C) < TREE_CLEAR_R
/** inside the field's circle (pad widens or narrows it, in radians) */
export const inField = (n, pad = 0) => n.angleTo(MEADOW_C) < FIELD_R + pad
/** under the tall grass: anywhere inside the field (its road verges and thinning rim included). No small plants here. */
export const underGrass = (n) => inField(n)

// ---- things to do in the meadow (KT, Dec 2026: clearings, fireflies, a kite, lying in the grass, the mill bench,
// critters). Layout only; world/MeadowLife.jsx draws them and hooks them into the game's prompts.
const step = (n, dir, u) => n.clone().addScaledVector(dir.clone().projectOnPlane(n).normalize(), u / R).normalize()
/** the bench beside the mill (its east side: the miller girl and the boy pace on the west), looking out over the field
 *  toward the sea (the square's market-bench prop). KT: beside the mill, not in front of it */
export const MILL_BENCH = (() => { const n = step(step(MILL, WIND_SIDE, 1.02), WIND_DIR, 0.12); return { n, fwd: WIND_DIR.clone().negate().projectOnPlane(n).normalize() } })()
export const MILL_BENCH_BOX = { hw: 0.29, hd: 0.12 } // its blocker (the prop's footprint, as the square's benches)
/** soft hollows pressed into the grass, where she can lie down and watch the sky */
export const HOLLOWS = [[0.3, -0.6], [0.38, 2.2], [0.4, 3.2]].map(([d, b]) => meadowAt(d, b))
export const HOLLOW_R = 0.28 // world units of flattened grass
/** the kite's stake, on the rise east of the mill; the breeze carries the kite uphill (north) from here */
export const KITE_STAKE = meadowAt(0.5, 1.3)
