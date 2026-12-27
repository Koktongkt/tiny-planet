// The apple orchard between the village and the meadow (KT, 27 December 2026). Pure layout, no shared rnd(): x and y are world units
// east and north of its middle, with the houses to the east and the wheat to the west. App.jsx registers the blockers at startup, so
// keep this small. AppleOrchard.jsx draws it and orchardFlora.js holds the flowers. Guide: docs/orchard.md.
import { Vector3 } from 'three'
import { R, dir, place } from '../world.js'

export const ORCHARD = dir(-.15, -.98)
const north = new Vector3(0, 1, 0).projectOnPlane(ORCHARD).normalize(), east = north.clone().cross(ORCHARD).normalize()
export const orchardPoint = (x, y) => ORCHARD.clone().addScaledVector(east, x / R).addScaledVector(north, y / R).normalize()
const HOME_S = 1.25 // room units to world units, like every prop

// The big trees first: a tree's number is its place in the save, so add new ones at the end. The young ones are too small to shake.
const ROUND = 'treeApple', FORK = 'treeAppleFork', YOUNG = 'treeAppleYoung'
const TRUNK = { [ROUND]: .087, [FORK]: .09, [YOUNG]: .05 } // the bark at chest height, room units
export const APPLE_TREES = [
  [.75, .1, 1.12, FORK], [-.2, -.25, 1.1, ROUND], [.2, .95, 1.05, FORK], [1.35, .85, 1.05, ROUND], [-.6, .7, 1, FORK], [.85, 1.7, 1.1, ROUND], [-.25, 1.75, 1, FORK],
  [1.6, -.35, .94, YOUNG], [.35, -.8, .88, YOUNG],
].map(([x, y, s, id], i) => ({ i, id, x, y, s, spin: i * 1.9, n: orchardPoint(x, y), young: id === YOUNG, bark: TRUNK[id] * HOME_S * s }))
export const BIG_TREES = APPLE_TREES.filter(t => !t.young)

// The hay: x, y, turn. Every bale is the planet's one rolled bale (props/items/hay.js) at its one size. A bale's number is its place in
// the save too, so add new ones at the end.
const BALE = { top: .319, hw: .15, hd: .17 } // height, half its length and half its width, world units
export const BALES = [
  [-1.35, .1, .5], [-1.6, .75, 1.5], [-1.3, 1.5, 2.6], [-2.2, .2, 2.1], [-1.02, -.45, .7], [-1.36, -.62, -.5],
].map(([x, y, spin], i) => ({ i, x, y, spin, n: orchardPoint(x, y), ...BALE }))

// baskets, crates and the ladder: prop id, x, y, turn, size, how far it reaches (world units)
export const PIECES = [
  ['appleBasket', .42, -.2, .4, 1, .13], ['pickLadder', .75, -.05, 0, 1.2, .1], ['appleCrate', 1.05, .4, .6, 1, .17],
  ['appleBasket', -.42, .42, 1, .95, .12], ['appleCrate', 1.35, .42, -.2, 1, .17],
].map(([id, x, y, spin, s, r]) => ({ id, x, y, spin, s, r, n: orchardPoint(x, y) }))

// The split-rail fence on the village path's side, in bays from post to post. The gap lets her walk in.
const BAY = .775
const axes = (n, spin) => { const { q } = place(n, 0, spin); return { side: new Vector3(1, 0, 0).applyQuaternion(q), fwd: new Vector3(0, 0, 1).applyQuaternion(q) } }
const run = (x0, y0, x1, y1) => {
  const count = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / BAY)), at = (k) => orchardPoint(x0 + (x1 - x0) * k / count, y0 + (y1 - y0) * k / count)
  return Array.from({ length: count }, (_, i) => { const n = at(i + .5), along = at(i + 1).sub(at(i)), { side, fwd } = axes(n, 0)
    return { n, spin: Math.atan2(-along.dot(fwd), along.dot(side)), end: i === count - 1 } })
}
export const RAILS = [...run(-.35, -1.25, 1.95, -1.15), ...run(-1.75, -1.05, -1, -1.3)]

const box = (n, spin, hw, hd, what) => ({ n, ...axes(n, spin), hw, hd, what })
export const ORCHARD_BLOCKERS = [
  ...APPLE_TREES.map(t => ({ n: t.n, r: (t.bark + .01) / R, what: t.id })),
  ...BALES.map(b => box(b.n, b.spin, b.hw, b.hd, 'hayBale')),
  ...PIECES.map(p => ({ n: p.n, r: p.r / R, what: p.id })),
  ...RAILS.map(r => box(r.n, r.spin, BAY / 2 + .02, .05, 'railBay')),
]
