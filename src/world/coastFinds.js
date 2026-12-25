// The few one-off sights along the quiet stretches of the sea coast: two lines of old mooring posts in the shallows, a small
// boat pulled up on the grass, and driftwood. KT, 25 December 2026. Plain numbers, so the blocker list and the skiff's
// chart can read them at startup; CoastLife.jsx draws them. Clear of trees, boulders, the train and the walks.
import { R, dir } from '../world.js'

const site = (lat, lon, turn = 0) => { const n = dir(lat, lon), fwd = dir(lat - .1, lon).projectOnPlane(n).normalize().applyAxisAngle(n, turn); return { n, fwd } }
const POST_H = [.36, .26, .32, .21] // above the water
// each line runs along the shore, stepping a little further out; the first post is the gull's
export const postLines = [-2.8, -.905].map(lon => POST_H.map((h, i) => ({ ...site(-.8165 - .0035 * i, lon + .042 * i), h, r: .06 / R })))
export const beached = { ...site(-.761, -1.55, .75), hw: .24, hd: .42 }
export const driftwood = [[-.78, 2.8, -.25, 1], [-.78, -2.12, .3, .85], [-.779, -.69, .35, 1], [-.78, -.05, -.3, .9]]
  .map(([lat, lon, turn, s]) => ({ ...site(lat, lon, turn), s, hw: .24 * s, hd: .06 * s }))
export const coastFinds = [...postLines.flat().map(({ n, r }) => ({ n, r, what: 'mooringPost' })),
  { n: beached.n, fwd: beached.fwd, hw: beached.hw, hd: beached.hd, what: 'beachedBoat' },
  ...driftwood.map(({ n, fwd, hw, hd }) => ({ n, fwd, hw, hd, what: 'driftwood' }))]
