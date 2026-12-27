// The toadstool glade below the forest station (KT, 27 December 2026). Pure layout, no shared rnd(): x and y are world units east and
// north of the ring's middle; the railway runs along its north side at y = 2.2 and more. App.jsx registers the blockers at startup, so
// keep this small. ToadstoolGlade.jsx draws it and gladeFlora.js holds the plants. Guide: docs/toadstool-glade.md.
import { Vector3 } from 'three'
import { R, dir, place } from '../world.js'

export const GLADE = dir(-.43, 2.87)
const north = new Vector3(0, 1, 0).projectOnPlane(GLADE).normalize(), east = north.clone().cross(GLADE).normalize()
export const gladePoint = (x, y) => GLADE.clone().addScaledVector(east, x / R).addScaledVector(north, y / R).normalize()
export const HOME_S = 1.25 // room units to world units, like every prop
const { sin, cos, PI } = Math

// ---- toadstools: x, y, kind (round, parasol, button), cap colour, size. They are scenery: she picks the lilac bonnets. ----
const CAP = { round: .072, parasol: .09, button: .036 } // cap radius, room units (props/items/glade.js KINDS)
// The fairy ring: thirteen around a circle, spaced by their caps, with a gap to the south-southwest to walk in by.
export const RING_R = .7
const GAP = { at: 3.55, wide: 1.05 }, WIDE = { round: .11, parasol: .13, button: .065 }
const RING_OF = [['round', 'red'], ['parasol', 'orange'], ['button', 'orange'], ['round', 'red'], ['button', 'cream'], ['parasol', 'red'], ['round', 'orange'], ['button', 'red'], ['round', 'orange'], ['parasol', 'orange'], ['button', 'red'], ['round', 'cream'], ['button', 'orange']]
export const RING = (() => {
  const size = (i) => 1.2 + .16 * sin(i * 2.3), widths = RING_OF.map(([kind], i) => WIDE[kind] * size(i)), all = widths.reduce((a, b) => a + b)
  let along = 0
  return RING_OF.map(([kind, c], i) => {
    const a = GAP.at + GAP.wide / 2 + (along + widths[i] / 2) / all * (2 * PI - GAP.wide), q = RING_R * (1 + .05 * sin(i * 5)); along += widths[i]
    return { kind, c, x: sin(a) * q, y: cos(a) * q * .95, s: size(i) }
  })
})()
const CLUMPS = [
  ['round', 'orange', 1.44, .48, 1.3], ['button', 'red', 1.37, .27, 1.4], ['parasol', 'red', .72, .86, 1.2], // round the big one
  ['parasol', 'orange', -1.12, -.5, 1.25], ['button', 'orange', -1.26, -.38, 1.4], ['parasol', 'cream', 1.55, -.8, 1.3], ['round', 'red', 1.75, -.68, 1.2], ['button', 'cream', 1.45, -.63, 1.3],
  ['round', 'red', -1.78, .5, 1.35], ['button', 'orange', -1.68, .7, 1.4], ['parasol', 'orange', .06, 1.22, 1.3], ['button', 'red', .22, 1.1, 1.4], ['round', 'cream', -.38, -1.33, 1.2], ['button', 'red', -.2, -1.4, 1.3],
].map(([kind, c, x, y, s]) => ({ kind, c, x, y, s }))
export const TOADSTOOLS = [...RING, ...CLUMPS].map(t => ({ ...t, n: gladePoint(t.x, t.y), spin: t.x * 7, lean: .1 * sin(t.x * 9), r: CAP[t.kind] * HOME_S * t.s }))
// the two she can bounce on: cap radius .2 and top .24 room units
export const BIG_TOADS = [[1.02, .52, 'red', 1.05], [-1.22, -.98, 'orange', .84]].map(([x, y, c, s], i) => ({ i, x, y, c, s, spin: x * 7, n: gladePoint(x, y), r: .2 * HOME_S * s, top: .238 * HOME_S * s }))

// ---- old wood: a piece's front looks at the ring ----
const facing = (n) => { const { q } = place(n, 0, 0), to = GLADE.clone().sub(n); return Math.atan2(to.dot(new Vector3(1, 0, 0).applyQuaternion(q)), to.dot(new Vector3(0, 0, 1).applyQuaternion(q))) }
const wood = (x, y, s, turn = 0) => { const n = gladePoint(x, y); return { x, y, s, n, spin: facing(n) + turn } }
export const LOGS = [wood(-1.2, .25, 1.05), wood(.55, -1.07, 1)].map((l, i) => ({ ...l, i, hw: .37 * HOME_S * l.s, hd: .1 * HOME_S * l.s, top: .175 * HOME_S * l.s }))
export const STUMPS = [wood(1.45, -.2, 1.05, .3), wood(-.74, -1.05, .95, .3), wood(-.75, 1.1, .9, .3)].map((t, i) => ({ ...t, i, r: .13 * HOME_S * t.s }))

// ---- what she picks; a number is its place in the save, so add new ones at the end ----
// shelf mushrooms on the wood's front: at the spot (room units, the piece's own frame) facing azimuth `a`
const onWood = (w, x, y, z, a) => { const { q } = place(w.n, 0, w.spin); return { wood: w, x, y, z, a, n: w.n.clone().addScaledVector(new Vector3(x, 0, z).applyQuaternion(q), HOME_S * w.s / R).normalize() } }
export const SHELVES = [onWood(LOGS[0], .06, .06, .09, 0), onWood(LOGS[1], -.1, .06, .09, 0), ...STUMPS.map(t => onWood(t, .036, .055, .104, .33))].map((s, i) => ({ ...s, i }))
export const BONNETS = [[-1.62, .16], [-.78, -.55], [.5, 1.16], [1.92, -.3], [.06, -1.6], [1.72, .72]].map(([x, y], i) => ({ i, x, y, s: 1.15 + .15 * sin(i * 2.7), spin: i * 2.4, n: gladePoint(x, y) }))

const TRUNK = { treePuffy: .075, treeFir: .07 }
export const GLADE_TREES = [
  ['treePuffy', -1.95, 1, .62], ['treeFir', 2.05, .45, .72], ['treeFir', -2.3, .3, .8], ['treePuffy', 1.95, -1.05, .55], ['treeFir', 2.6, -.2, .6], ['treeFir', -2.05, -.75, .62], ['treePuffy', .35, 1.52, .5],
].map(([id, x, y, s]) => ({ id, x, y, s: s * HOME_S, spin: x * 5, n: gladePoint(x, y), r: TRUNK[id] * HOME_S * s }))

const box = (n, spin, hw, hd, what) => { const { q } = place(n, 0, spin); return { n, side: new Vector3(1, 0, 0).applyQuaternion(q), fwd: new Vector3(0, 0, 1).applyQuaternion(q), hw, hd, what } }
export const GLADE_BLOCKERS = [
  ...LOGS.map(l => box(l.n, l.spin, l.hw, l.hd, 'gladeLog')),
  ...STUMPS.map(t => ({ n: t.n, r: t.r / R, what: 'gladeStump' })),
  ...BIG_TOADS.map(t => ({ n: t.n, r: t.r * .8 / R, what: 'toadBig' })),
  ...TOADSTOOLS.map(t => ({ n: t.n, r: t.r * .7 / R, what: 'toadstool' })),
  ...GLADE_TREES.map(t => ({ n: t.n, r: t.r / R, what: t.id })),
]
