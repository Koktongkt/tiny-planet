// The birch grove on the lawn between the museum and the camphor forest (KT, 26 December 2026: "Full"). Pure layout, no shared
// rnd(): x and y are world units east and north of the lawn's middle. App.jsx registers the blockers, BirchGrove.jsx draws the
// birches and boulders, and groveFlora.js holds what grows under them. Guide: docs/birch-grove.md.
import { Vector3 } from 'three'
import { R, dir, place } from '../world.js'

export const GROVE = dir(-.09, 1.5)
const north = new Vector3(0, 1, 0).projectOnPlane(GROVE).normalize(), east = north.clone().cross(GROVE).normalize()
export const grovePoint = (x, y) => GROVE.clone().addScaledVector(east, x / R).addScaledVector(north, y / R).normalize()

const LOOKS = ['treeBirchCloud', 'treeBirch', 'treeBirchTwin'], HOME_S = 1.25
export const BIRCHES = [
  [.2, .5, 1.02], [1, 1.15, .9], [1.25, .25, 1.08], [-.5, 1.25, .95], [.35, 1.75, 1.1], [-.95, .35, 1.05], [-.35, -.25, .84], [-1.15, 1.75, .9], [1.45, 2.1, .95],
].map(([x, y, s], i) => ({ i, id: LOOKS[i % 3], x, y, s, spin: i * 1.9, n: grovePoint(x, y) }))
/** where a birch's bark is at chest height (world units from its middle) */
export const birchBark = (t) => .056 * HOME_S * t.s

// look: 0 a big mossy boulder with two small ones, 1 a pair, 2 two pebbles. r: how far each reaches (world units)
export const BOULDERS = [[.55, -.55, 0], [1.7, .72, 2], [-.75, .8, 1], [1.05, 1.8, 2], [-1.6, -.2, 0], [.55, 1.1, 2]]
  .map(([x, y, look], i) => ({ x, y, look, seed: 1 + i * 1.3, spin: i * 2.1, s: 1.15 * HOME_S, n: grovePoint(x, y) }))
const REACH = [.3, .22, .13]

export const GROVE_BLOCKERS = [
  ...BIRCHES.map(t => ({ n: t.n, r: (t.id === 'treeBirchTwin' ? .1 : .08) * HOME_S * t.s / R, what: t.id })),
  ...BOULDERS.map(b => ({ n: b.n, r: REACH[b.look] / R, what: 'boulder' })),
]
