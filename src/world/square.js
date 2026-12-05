import studio from './studioLayout.json' with { type: 'json' }
// The village market square: a tiled plaza in the open meadow west of her cottage, well back from the river, between the
// main path (north-east, past the bus stop and the lantern gate) and the coast railway (south), so its houses stand round it. Pure data (unit vectors on the planet); the layout plan is docs/superpowers/specs/2026-12-03-market-square-layout-design.md.
//
// Every slot is (d, b): d world units from the centre, b a bearing relative to the square's rotation, so
// spot(d, b) === sqSpot(d, b) in npc/routines.js. Things with a door or a counter face the well. Slots whose asset
// does not exist yet (stalls, the well, the tea house, the A-frame houses, the lantern gate...) are kept as data only:
// nothing draws or collides there yet, but scatter, trees and forage keep off them, and ?dev=square shows their footprints.
// Checked against the river, path, bridges and slope in tests/unit/market-square.test.mjs.
import * as THREE from 'three'
import { R, around, dir, pathDir } from '../world.js'
import { MARKET_DIR } from './regions.js'

export const SQUARE_C = dir(MARKET_DIR.lat, MARKET_DIR.lon) // the well
const ROTATION = 0.067 // keeps the stalls and houses clear of the main path at the new site
export const MARKET_LANDSCAPE_R = 4.8 // includes the cottages, outer trees and entrance verges
export const SQUARE_R = 2.2 // the paving's radius (world units); its broken rim runs about half a unit further into the grass
export const spot = (d, b) => around(SQUARE_C, d / R, b + ROTATION)
/** unit tangent at n pointing at the well */
export const towardWell = (n) => { const nn = n.clone().normalize(), f = SQUARE_C.clone().sub(nn); return f.addScaledVector(nn, -f.dot(nn)).normalize() }
export const inSquare = (n, pad = 0) => n.angleTo(SQUARE_C) * R < SQUARE_R + pad
// the square's ragged edge: where the tamped earth starts to thin into the grass at unit direction v (world units from the
// centre). A slow wobble so the rim reads as worn, not drawn with a compass; the ground paint (App.jsx) and the paving
// (cobbles.js) share it.
export const squareEdge = (v) => SQUARE_R - 0.15 + 0.22 * Math.sin(v.x * 37 + v.z * 23) * Math.sin(v.y * 31 - v.x * 19)

// kind: 'stall' | 'house' | 'building' | 'prop'. prop: a market catalog prop (props/items/market.js) drawn here at HOME_S
// (times scale, when set);
// style: a village house style (props/houses/styles.js). built: something stands here today. r: a rough radius (world
// units) for keep-clear lists; foot: the prop's real footprint [x0, x1, z0, z1] in world units, local +z towards the well
// (its body as baked, from makeProp at HOME_S; for Kiko's and Daikichi's stalls it runs on over their work spots).
// Picked with the footprint checker in tests/unit/market-square.test.mjs: level ground (the plaza flat, world.js),
// dry, off the path, and clear of each other.
export const SLOTS = {
  well: { d: 0, b: 0, r: 0.45, kind: 'prop', prop: 'market-well', scale: 0.6, foot: [-0.45, 0.45, -0.45, 0.45] }, // drawn at 0.6: a well a little lower than the stalls' awnings
  // the stalls round the rim, counters to the well
  oharu: { d: 2.39, b: 5.5, r: 0.85, kind: 'stall', scale: .81, prop: 'market-oharu-fish-stall', foot: [-0.64, 0.84, -0.45, 0.55] },
  daikichi: { d: 2.30, b: 0.1, r: 0.75, kind: 'stall', scale: .86, prop: 'market-soup-cart', foot: [-0.5, 0.71, -0.41, 1.0] }, // his clay stove and spot out front
  kiko: { d: 2.59, b: 1.75, r: 0.8, kind: 'stall', scale: .81, prop: 'market-red-bakery-stall', foot: [-0.56, 0.91, -0.43, 1.0] }, // includes the bread sign on the right
  fuku: { d: 2.43, b: 3.05, r: 0.85, kind: 'stall', scale: .81, prop: 'market-fuku-seed-stall', foot: [-0.85, 0.64, -0.45, 0.56] },
  store: { d: 2.48, b: 4.61, r: 0.9, kind: 'stall', scale: .76, prop: 'market-general-store', foot: [-0.84, 0.87, -0.5, 0.6] },
  kiosk: { d: 2.30, b: 3.89, r: 0.5, kind: 'stall', scale: .95, prop: 'market-indigo-kiosk', foot: [-0.44, 0.44, -0.4, 0.49] },
  tea: { d: 4.0, b: 5.4, r: 1.0, kind: 'building', prop: 'market-shizuka-tea-house', foot: [-0.93, 0.83, -0.52, 0.94] }, // a front with its parasol and tea table
  // the outer ring: the three A-frame houses side by side on the west, the cottages round the south
  aframe1: { d: 4.3, b: 2.4, r: 0.6, kind: 'house', style: 'aframe-terracotta-woodpile' },
  aframe2: { d: 4.45, b: 2.8, r: 0.66, kind: 'house', style: 'aframe-sage-laundry' },
  aframe3: { d: 4.3, b: 3.2, r: 0.64, kind: 'house', style: 'aframe-grey-birdhouse' },
  teal: { d: 4.3, b: 3.76, r: 0.67, kind: 'house', style: 'teal-flowerbox' },
  terracotta: { d: 4.3, b: 6.0, r: 0.64, kind: 'house', style: 'terracotta-lantern' },
  dustyrose: { d: 4.3, b: 0.26, r: 0.7, kind: 'house', style: 'dustyrose-laundry' },
  // the lantern gate over the entrance off the main path, and the dressing between the stalls
  gate: { d: 2.1, b: 0.91, turn: -0.26, r: 0.6, kind: 'prop', prop: 'market-lantern-string', foot: [-0.58, 0.56, -0.1, 0.1] }, // faces the cottage exit
  notice: { d: 1.8, b: 1.25, r: 0.15, kind: 'prop', prop: 'market-notice-board', foot: [-0.13, 0.13, -0.12, 0.1] },
  coin: { d: 1.75, b: 3.47, r: 0.3, kind: 'prop', prop: 'market-coin-box', foot: [-0.24, 0.28, -0.2, 0.22] },
  lamp1: { d: 2.3, b: 0.55, r: 0.1, kind: 'prop', prop: 'market-streetlamp', foot: [-0.1, 0.1, -0.1, 0.1] },
  lamp2: { d: 2.4, b: 2.4, r: 0.1, kind: 'prop', prop: 'market-streetlamp', foot: [-0.1, 0.1, -0.1, 0.1] },
  lamp3: { d: 2.5, b: 4.16, r: 0.1, kind: 'prop', prop: 'market-streetlamp', foot: [-0.1, 0.1, -0.1, 0.1] },
  lamp4: { d: 2.5, b: 5.05, r: 0.1, kind: 'prop', prop: 'market-streetlamp', foot: [-0.1, 0.1, -0.1, 0.1] },
  barrel1: { d: 1.55, b: 0.58, r: 0.17, kind: 'prop', prop: 'market-flower-barrel', foot: [-0.17, 0.16, -0.17, 0.17] },
  barrel2: { d: 2.4, b: 3.56, r: 0.17, kind: 'prop', prop: 'market-flower-barrel', foot: [-0.17, 0.16, -0.17, 0.17] },
  barrel3: { d: 2.3, b: 5.92, r: 0.17, kind: 'prop', prop: 'market-flower-barrel', foot: [-0.17, 0.16, -0.17, 0.17] },
  // the game's own pieces
  board: { d: 2.25, b: 1.33, r: 0.2, kind: 'prop', built: 'board', foot: [-0.2, 0.2, -0.1, 0.1] }, // the errands board
  bench: { d: 1.25, b: 2.6, r: 0.25, kind: 'prop', built: 'bench', foot: [-0.29, 0.29, -0.12, 0.12] },
  bench2: { d: 1.25, b: 4.9, r: 0.25, kind: 'prop', built: 'bench', foot: [-0.29, 0.29, -0.12, 0.12] },
  bus: { d: 3.33, b: 0.91, r: 0.15, kind: 'prop', built: 'bus', foot: [-0.15, 0.15, -0.15, 0.15] }, // on the main path outside the gate
}
export const studioPlane = (x,z) => [z*Math.cos(.91)-x*Math.sin(.91),z*Math.sin(.91)+x*Math.cos(.91)]
export const studioSpot = (x,z) => spot(Math.hypot(x,z),.91+Math.atan2(x,z))
export function studioFacing(x,z,yaw){
 const n=studioSpot(x,z), target=studioSpot(x+.01*Math.sin(yaw),z+.01*Math.cos(yaw))
 return target.addScaledVector(n,-target.dot(n)).normalize()
}
const lights=['lamp1','lamp2','lamp3','lamp4'], barrels=['barrel1','barrel2','barrel3','barrel4']
SLOTS.barrel4={...SLOTS.barrel3}
function relocate(s,x,z,yaw){
 s.d=Math.hypot(x,z);s.b=(.91+Math.atan2(x,z)+Math.PI*2)%(Math.PI*2)
 s.turn=.91+yaw-s.b-Math.PI
 s.studioFacing=studioFacing(x,z,yaw)
}
for(const p of studio.props){
 if(!p.id.startsWith('market-')) continue
 const s=p.id==='market-streetlamp'?SLOTS[lights.shift()]:p.id==='market-flower-barrel'?SLOTS[barrels.shift()]:Object.values(SLOTS).find(s=>s.prop===p.id)
 if (!s) continue
 relocate(s,p.x,p.z,p.yaw)
 if (s.kind !== 'stall') s.scale=p.scale
 if (p.id === 'market-coin-box' || p.id === 'market-flower-barrel') {
   s.r *= .58
   s.foot = s.foot.map(edge => edge*.58)
 }
}
for(const [id,x,z,yaw] of studio.homes) relocate(Object.values(SLOTS).find(s=>s.style===id),x,z,yaw)
relocate(SLOTS.bench,-2.4,.67,.9)
relocate(SLOTS.bench2,3.26,.69,-1.82)
relocate(SLOTS.board,-1.61,2.51,1.45)
for (const s of Object.values(SLOTS)) {
  if (s.kind === 'stall') {
    s.scale *= 0.76
    s.r *= s.scale
    s.foot = s.foot.map((edge, index) => index === 3 && edge > 0.56
      ? 0.56 * s.scale + edge - 0.56
      : edge * s.scale)
  }
  s.n = spot(s.d, s.b)
  s.fwd = s.d ? towardWell(s.n) : new THREE.Vector3()
  if (s.turn) s.fwd.applyAxisAngle(s.n, s.turn)
  if(s.studioFacing)s.fwd=s.studioFacing
  if (s.prop || s.style) s.built ??= s.prop || 'house'
}
// Meet the rerouted road on the same side of the gate as the bus.
export const entranceRoad = (() => {
  const gate = SLOTS.gate.n
  let nearest, distance = Infinity
  for (let i = 0; i < 2400; i++) {
    const point = pathDir(i * Math.PI * 2 / 2400), d = point.distanceToSquared(gate)
    if (d < distance) { nearest = point; distance = d }
  }
  return nearest
})()
SLOTS.bus.n.copy(entranceRoad)


// the market's four street lamps (lamp1..4)
export const SQUARE_LAMPS = ['lamp1', 'lamp2', 'lamp3', 'lamp4'].map(id => SLOTS[id].n)
// slots that nothing draws yet (for the dev overlay and keep-clear lists)
export const PENDING = Object.entries(SLOTS).filter(([, s]) => !s.built).map(([id, s]) => ({ id, ...s }))

// footprints on the square's tangent plane (x east, y north, world units from the well): a slot's corners, from its
// foot rectangle facing the well (houses: none, they keep their radius)
const bodyDepth = s => s.kind === 'stall' ? 0.56 * s.scale : 0.56
export function slotCorners(s, grow = 0, body = false) {
  const [x0, x1, z0, zf] = s.foot, z1 = body ? Math.min(zf, bodyDepth(s)) : zf, cx = s.d * Math.cos(s.b), cy = s.d * Math.sin(s.b)
  const f = slotForward(s), x = [-f[1], f[0]]
  return [[x0 - grow, z0 - grow], [x1 + grow, z0 - grow], [x1 + grow, z1 + grow], [x0 - grow, z1 + grow]].map(([a, c]) => [cx + x[0] * a + f[0] * c, cy + x[1] * a + f[1] * c])
}
/** true when plane point (px, py) is under a stall, building or prop (grown by `grow`): the paving leaves those bare */
export function underSlot(px, py, grow = 0) {
  for (const s of Object.values(SLOTS)) { if (!s.foot || s.built === 'bus' || s.built === 'board') continue
    const cs = slotCorners(s, grow, true); let pos = 0, neg = 0
    for (let i = 0; i < 4; i++) { const [ax, ay] = cs[i], [bx, by] = cs[(i + 1) % 4], c = (bx - ax) * (py - ay) - (by - ay) * (px - ax); if (c > 0) pos++; else neg++ }
    if (!pos || !neg) return true }
  return false
}
/** the market props' colliders as { n, r } (r in radians): one or two rows of circles across each prop's body */
export function slotColliders() {
  const out = []
  for (const s of Object.values(SLOTS)) { if (!s.prop) continue
    if (s.prop === 'market-lantern-string') { for (const x of [-0.5 * s.scale, 0.48 * s.scale]) out.push({ n: slotPoint(s, x, 0), r: 0.07 / R }); continue } // just its two posts: the entrance stays open
    const [x0, x1, z0, zf] = s.foot, z1 = Math.min(zf, bodyDepth(s)) // the body, not the work spots out front of Kiko's and Daikichi's
    const r = Math.min(z1 - z0, x1 - x0) / 2, k = Math.max(1, Math.round((x1 - x0) / (r * 1.6))), rows = z1 - z0 - 2 * r > 0.15 ? [z0 + r, z1 - r] : [z0 + r]
    for (const z of rows) for (let i = 0; i < k; i++) out.push({ n: slotPoint(s, k === 1 ? (x0 + x1) / 2 : x0 + r + (x1 - x0 - 2 * r) * i / (k - 1), z), r: r * 0.95 / R })
  }
  return out
}
// planet point -> the square's local plane (world units from the well; the inverse of spot())
const E1 = new THREE.Vector3(0, 1, 0).cross(SQUARE_C).normalize(), E2 = new THREE.Vector3().crossVectors(SQUARE_C, E1)
export function toPlane(n) { const d = n.angleTo(SQUARE_C) * R, b = Math.atan2(n.dot(E2), n.dot(E1)) - ROTATION; return [d * Math.cos(b), d * Math.sin(b)] }
const [busX, busY] = toPlane(entranceRoad)
SLOTS.bus.d = Math.hypot(busX, busY)
SLOTS.bus.b = Math.atan2(busY, busX)
/** true when planet point n is under one of the square's stalls, buildings or props (grown by `grow` world units) */
export const onSlot = (n, grow = 0) => { const [x, y] = toPlane(n); return x * x + y * y < 36 && underSlot(x, y, grow) }
// a point on the planet at local (x across, z towards the well) world units from a slot's centre
function slotForward(s) {
  const b = s.b + (s.turn ?? 0)
  return s.d ? [-Math.cos(b), -Math.sin(b)] : [0, -1]
}
export function slotPoint(s, x, z) { const f = slotForward(s), ax = [-f[1], f[0]], px = s.d * Math.cos(s.b) + ax[0] * x + f[0] * z, py = s.d * Math.sin(s.b) + ax[1] * x + f[1] * z
  return spot(Math.hypot(px, py), Math.atan2(py, px)) }


// Station and scenery footprints used by the market's anchor walkers.
export function marketObstacles() {
  const make = (n, fwd, hw, hd) => ({ n, fwd, side: new THREE.Vector3().crossVectors(n, fwd).normalize(), hw, hd })
  const scenery = studio.props.filter(p => p.id === 'puffTree' || p.id === 'fence')
    .map(p => make(studioSpot(p.x,p.z), studioFacing(p.x,p.z,p.yaw),
      p.id === 'fence' ? p.opts.len * .625 + .035 : .12 * p.scale,
      p.id === 'fence' ? .045 : .12 * p.scale))
  const fixtures = Object.values(SLOTS).flatMap(s => {
    if (s.kind === 'house') return [make(s.n,s.fwd,.52,.52)]
    if (!s.prop) return []
    if (s === SLOTS.gate) return [-.5,.48].map(x => make(slotPoint(s,x*s.scale,0),s.fwd,.07,.07))
    const [x0,x1,z0,z] = s.foot, z1 = Math.min(z,bodyDepth(s))
    const fwd = s.d ? s.fwd : studioFacing(0,0,0)
    return [make(slotPoint(s,(x0+x1)/2,(z0+z1)/2),fwd,(x1-x0)/2,(z1-z0)/2)]
  })
  return { scenery, fixtures }
}
