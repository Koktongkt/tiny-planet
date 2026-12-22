// The bee farm on open plot B: pure layout (no art), loaded at startup for blockers, ground colour and scatter filters.
// Positions are world units in the plot's own frame: x east (toward her house), y north (uphill). Guide: docs/bee-farm.md.
import * as THREE from 'three'
import { R, dir, height } from '../world.js'
import { OLD_WORLD } from '../world/flag.js'
import { OPEN_PLOTS } from '../world/regions.js'
const B = OPEN_PLOTS[1]
export const FARM_C = dir(B.lat, B.lon)
const N = new THREE.Vector3(0, 1, 0).projectOnPlane(FARM_C).normalize(), E = new THREE.Vector3(Math.cos(B.lon), 0, -Math.sin(B.lon))
// x east (toward her house), y north (uphill), world units
// These run for thousands of plants while the world loads, so they reuse scratch and flat arrays (docs/memory-framework.md).
const _d = new THREE.Vector3(), dist = (x, y) => Math.sqrt(x * x + y * y)
export const pt = (x, y) => { const d = Math.hypot(x, y) / R; return d < 1e-6 ? FARM_C.clone() : FARM_C.clone().multiplyScalar(Math.cos(d)).addScaledVector(_d.copy(E).multiplyScalar(x).addScaledVector(N, y).normalize(), Math.sin(d)).normalize() }
export const xy = (n) => { const d = n.angleTo(FARM_C) * R, x = n.dot(E), y = n.dot(N), l = Math.hypot(x, y) || 1; return [d * x / l, d * y / l] }
export const TRAIL = [[4.75, -3.05], [4.2, -2.35], [3.4, -1.65], [2.5, -1.0], [1.5, -.5], [.5, -.18], [-.5, 0], [-1.5, .18], [-2.4, .33], [-3.2, .45], [-3.85, .78]]
const curve = new THREE.CatmullRomCurve3(TRAIL.map(([x, y]) => new THREE.Vector3(x, 0, y))), flat = (points) => Float64Array.from(points.flatMap(p => [p.x, p.z])), P = flat(curve.getSpacedPoints(120))
const nearest = (a, x, y) => { let b = 1e9; for (let i = 0; i < a.length; i += 2) { const u = a[i] - x, v = a[i + 1] - y, d = u * u + v * v; if (d < b) b = d } return Math.sqrt(b) }
export const trailDist = (x, y) => nearest(P, x, y)
export const trailAt = (u) => { const p = curve.getPointAt(u), t = curve.getTangentAt(u); return { x: p.x, y: p.z, tx: t.x, ty: t.z } }
/** unit tangent at (x, y) pointing toward (fx, fy) */
export const facing = (x, y, fx, fy) => { const n = pt(x, y); return pt(fx, fy).sub(n).projectOnPlane(n).normalize() }
/** ground frame at (x, y), local +z toward (fx, fy), scaled from room units */
export const HOME_S = 1.25
export function frame(x, y, fx, fy, s = HOME_S, sink = .004) {
  const n = pt(x, y), f = facing(x, y, fx, fy), r = n.clone().cross(f)
  return new THREE.Matrix4().makeBasis(r, n, f).scale(new THREE.Vector3(s, s, s)).setPosition(n.clone().multiplyScalar(R + height(n) - sink))
}
const ss = THREE.MathUtils.smoothstep
const wob = (x, y) => .32 * Math.sin(y * 2.1 + 1) + .2 * Math.sin(y * 4.7 + x * 1.3)
/** 1 in the meadow, ending before the nest trees: no meadow grass on the bee farm */
export const wild = (x, y) => (1 - ss(x + .7 * wob(x, y), -2.25, -1.35)) * (1 - ss(Math.abs(y - .1), 2.0, 3.3))
/** ground tint: worn earth by her gate easing into the mown meadow track; field colour easing out at the farm's west edge */
const cEarth = new THREE.Color('#d7af77'), cField = new THREE.Color('#a3c264')
export function tint(n, col) {
  if (OLD_WORLD || n.dot(FARM_C) < .82) return
  const [x, y] = xy(n); if (x < -4.4 || x > 5.4 || Math.abs(y) > 3.6) return
  if (x > -3.6) col.lerp(cField, .72 * wild(x, y))
  const d = trailDist(x, y); if (d < .4) col.lerp(cEarth, (.3 + .6 * ss(x, -2.2, 2.2)) * (1 - ss(d, .1, .3)))
}
// The five fruit trees and the blossom tree, each with a wild honey nest: nest = its offset from the trunk, ladder = foot offset,
// height, scale. Three persimmons stand in a row along the main path; two close the bee yard on the meadow side.
export const TREES = [
  { id: 'treePersimmon', x: -.72, y: -1.86, s: 1.06, r: 1.9, nest: [.3, .28], ladder: [.5, .1, .66, 1] },
  { id: 'treePersimmon', x: -.72, y: -.7, s: .84, r: .6, nest: [.29, -.1], ladder: [.12, .42, .52, .92] },
  { id: 'treePersimmon', x: 1.98, y: -2.04, s: .8, r: 2.9, nest: [-.25, .12] },
  { id: 'treePersimmon', x: 2.5, y: -.1, s: .84, r: 1.3, nest: [-.27, -.14], ladder: [-.38, .2, .52, .92] },
  { id: 'treePersimmon', x: .66, y: -2.08, s: .66, r: 3.6, nest: [.1, .23] },
  { id: 'treeSakura', x: 3.62, y: -.6, s: .74, r: .8, nest: [-.2, -.17] },
]
// where a shaken persimmon comes to rest: three spots round each fruit tree (world units), on open grass and in reach
const ring = (t, angles) => angles.map(a => [t.x + (.27 + .05 * t.s) * Math.cos(a), t.y + (.27 + .05 * t.s) * Math.sin(a)])
export const LANDINGS = [[1.6, 5.6, 4.4], [2.4, 5.0, 1.7], [1.6, 3.6, 5.2], [1.8, 4.6, 5.6], [.5, 3.0, 4.6]].map((angles, i) => ring(TREES[i], angles))
// every nest: the trees above and the two nearest trees of the grove that already stood here (world/treeLayer.js places those)
export const NESTS = [...TREES, { x: 2.07, y: .93, s: .7, nest: [-.12, -.22] }, { x: 2.87, y: .84, s: .8, nest: [-.04, -.27] }]
  .map(t => ({ x: t.x + t.nest[0], y: t.y + t.nest[1], dx: t.nest[0], dy: t.nest[1], up: .4 - (t.id === 'treePersimmon' ? 0 : .045) + .16 * (t.s - .74), s: .78 + .5 * (t.s - .74) }))
export const HOUSE = { x: .32, y: 1.22, fx: .42, fy: .22 }
// KT's three classic hives (kind: props/items/beefarm.js HIVE_KINDS), in an arc facing the bench and the way in
export const HIVES = [{ x: .2, y: -.72, kind: 0, turn: -.64 }, { x: -.02, y: -1.2, kind: 1, turn: -.42 }, { x: .2, y: -1.68, kind: 2, turn: -.2 }]
export const BENCH = { x: 1.3, y: -1.14, fx: .05, fy: -1.15 }, TABLE = { x: 1.34, y: .56, fx: 1.09, fy: -.44 }, BASKET = { x: .98, y: .36 }
export const ARCH = { x: 3.7, y: -1.93, tx: -.776, ty: .631 } // over the trail where the flowers begin, facing her house
export const ARCH_HALF = .37 * HOME_S // post to centre
// approved shrubs (the vegetation kit): beside the arch, at the cottage corners, and at the feet of the trees
export const SHRUBS = [
  { id: 'vegFlowerBush', x: 4.2, y: -1.6, s: 1.35 }, { id: 'vegFlowerBush', x: 3.3, y: -2.4, s: 1.3 }, { id: 'vegBush', x: 4.02, y: -1.4, s: 1.05 }, { id: 'vegBush', x: 3.08, y: -2.32, s: 1.05 },
  { id: 'vegFlowerBush', x: -.36, y: .86, s: 1.2 }, { id: 'vegBush', x: -.42, y: 1.6, s: 1.3 }, { id: 'vegFlowerBush', x: 1.64, y: .94, s: 1.15 },
  { id: 'vegBush', x: -1.02, y: -1.7, s: 1.2 }, { id: 'vegFlowerBush', x: -1.0, y: -.86, s: 1.15 }, { id: 'vegBush', x: 2.26, y: -1.9, s: 1.1 }, { id: 'vegFlowerBush', x: 2.78, y: .06, s: 1.15 }, { id: 'vegBush', x: .92, y: -2.2, s: 1.0 },
]

const archPost = (side) => [ARCH.x + side * ARCH_HALF * ARCH.ty, ARCH.y - side * ARCH_HALF * ARCH.tx]
// Bare feet round solid things: [x, y, bare radius, radius where the planting is back to full height]. The hives stand IN the flowers.
const FEET = Float64Array.from([...TREES.map(t => [t.x, t.y, .1, .2]), ...LANDINGS.flat().map(([x, y]) => [x, y, .05, .13]), ...SHRUBS.map(b => [b.x, b.y, .13 * b.s, .15 * b.s + .06]), ...HIVES.map(h => [h.x, h.y, .16, .22]), [BENCH.x, BENCH.y - .16, .13, .22], [BENCH.x, BENCH.y + .16, .13, .22], [TABLE.x, TABLE.y, .26, .4], [...archPost(1), .06, .12], [...archPost(-1), .06, .12], [BASKET.x, BASKET.y, .13, .22]].flat())
// a trodden way from the trail, past the front of each hive, to the bench
const walk = flat(new THREE.CatmullRomCurve3([[.98, -.34], [.86, -.7], [.88, -1.12], [.86, -1.45]].map(([x, y]) => new THREE.Vector3(x, 0, y))).getSpacedPoints(40))
const walkDist = (x, y) => Math.min(9, nearest(walk, x, y))
/** how tall plants may stand here (0 bare .. 1): paths are trodden with a ragged edge, the cottage and its door stay clear */
export const room = (x, y) => {
  const rag = .05 * Math.sin(x * 9 + y * 4) + .04 * Math.sin(y * 13 - x * 5)
  let k = Math.min(ss(trailDist(x, y) + rag, .14, .34), ss(walkDist(x, y) + rag, .08, .24)); for (let i = 0; i < FEET.length; i += 4) { const d = dist(x - FEET[i], y - FEET[i + 1]); if (d < FEET[i + 3]) k = Math.min(k, ss(d, FEET[i + 2], FEET[i + 3])) }
  const h = Math.max(Math.abs(x - HOUSE.x) - .56, Math.abs(y - HOUSE.y) - .47), lean = Math.max(Math.abs(x - 1.08) - .36, Math.abs(y - 1.2) - .42), door = Math.max(Math.abs(x - .14) - .2, Math.abs(y - .45) - .4)
  return Math.min(k, ss(Math.min(h, lean), .02, .14), ss(door, 0, .16))
}
const n2 = (x, y) => .5 * Math.sin(x * 1.9 + 1.3 * Math.sin(y * 1.1 + .6)) + .35 * Math.sin(y * 2.7 - x * .9 + 2.1) + .15 * Math.sin(x * 5.3 + y * 4.1)
/** where the flower sea grows, 0..1: the whole bee yard, both sides of the trail and up to the cottage. It fades out just past
 *  the nest trees, so the open meadow keeps only its own sparse flowers. */
export function bloom(x, y) {
  const n = n2(x, y)
  return (1 - ss(x + .28 * n, 3.45, 4.15)) * ss(x + .16 * n, -1.62, -1.0) * ss(y, -2.75, -2.35) * (1 - ss(y + .25 * n + .32 * Math.max(0, x - 1.4), 1.15, 1.95))
}
// ---------- solid things (docs/blocking-framework.md) ----------
const circle = (x, y, r, what) => ({ n: pt(x, y), r: r / R, what })
const box = (x, y, fx, fy, hw, hd, what, more) => ({ n: pt(x, y), fwd: facing(x, y, fx, fy), hw, hd, what, ...more })
// a point in the cottage's own frame (room units, +x to the right of the door, +z out of it)
const byHouse = (x, z) => { const n = pt(HOUSE.x, HOUSE.y), f = facing(HOUSE.x, HOUSE.y, HOUSE.fx, HOUSE.fy); return xy(n.clone().addScaledVector(n.clone().cross(f), x * HOME_S / R).addScaledVector(f, z * HOME_S / R).normalize()) }
const lean = byHouse(.63, 0)
export const FARM_BLOCKERS = OLD_WORLD ? [] : [
  box(HOUSE.x, HOUSE.y, HOUSE.fx, HOUSE.fy, .52, .43, 'honeyCottage'), box(lean[0], lean[1], lean[0] + HOUSE.fx - HOUSE.x, lean[1] - 1, .29, .33, 'honeyShelf'),
  ...HIVES.map(h => box(h.x, h.y, h.x + 1, h.y + h.turn, .18, .155, 'beeHive')),
  ...TREES.map(t => circle(t.x, t.y, .075 + .05 * t.s, 'farmTree')),
  ...TREES.filter(t => t.ladder).map(t => circle(t.x + t.ladder[0], t.y + t.ladder[1], .09, 'farmLadder')),
  ...NESTS.map(t => circle(t.x, t.y, .1 * t.s / .78, 'honeyNest')), // they hang at her head height
  box(TABLE.x, TABLE.y, TABLE.fx, TABLE.fy, .26, .15, 'honeyTable'), circle(BASKET.x, BASKET.y, .13, 'fruitBasket'),
  box(BENCH.x, BENCH.y, BENCH.fx, BENCH.fy, .34, .11, 'farmBench', { usable: true }),
  circle(...archPost(1), .05, 'farmArch'), circle(...archPost(-1), .05, 'farmArch'),
]

// ---------- making room: filters after generation, so every seeded placement elsewhere stays the same ----------
/** inside the farm (its flowers, buildings and trail) */
export const inFarm = (n) => { if (OLD_WORLD || n.dot(FARM_C) < .85) return false; const [x, y] = xy(n); return x > -1.6 && x < 4.4 && y > -2.5 && y < 1.95 && !(x > 2.7 && y > 1.0) }
/** false for a wild plant that would stand on the trail or in something solid */
export const plantClear = (n) => { if (!inFarm(n)) return true; const [x, y] = xy(n); return room(x, y) > .35 }
// the six trees that crowded the lone bell tree step back behind the honey cottage
const LONE = [-3.2, 1.13], GROVE = [[.2, 2.32], [.74, 2.48], [1.26, 2.28], [.42, 3.0], [1.02, 3.06], [1.8, 2.72]]
/** moves them (in place) and returns where they stood */
export function moveGrove(trees) {
  if (OLD_WORLD) return []
  const near = trees.filter(t => { if (t.n.dot(FARM_C) < .5) return false; const [x, y] = xy(t.n); return Math.hypot(x - LONE[0], y - LONE[1]) < 2.4 }).slice(0, GROVE.length)
  return near.map((t, i) => { const from = t.n.clone(); t.n.copy(pt(...GROVE[i])); return from })
}
