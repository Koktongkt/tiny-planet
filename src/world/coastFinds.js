// The few one-off sights along the quiet stretches of the sea coast: two lines of old mooring posts in the shallows, a small
// boat pulled up on the grass, and driftwood. KT, 25 December 2026. Plain numbers, so the blocker list and the skiff's
// chart can read them at startup; CoastLife.jsx draws them. Clear of trees, boulders, the train and the walks.
import { R, dir } from '../world.js'
import { KX, inland } from './dunes.js'
import { HOME_S, axes } from './site.js'

const site = (lat, lon, turn = 0) => { const n = dir(lat, lon), fwd = dir(lat - .1, lon).projectOnPlane(n).normalize().applyAxisAngle(n, turn); return { n, fwd } }
const POST_H = [.36, .26, .32, .21] // above the water
// each line runs along the shore, stepping a little further out; the first post is the gull's
export const postLines = [-2.8, -.905].map(lon => POST_H.map((h, i) => ({ ...site(-.8165 - .0035 * i, lon + .042 * i), h, r: .06 / R })))
export const beached = { ...site(-.761, -1.55, .75), hw: .24, hd: .42 }
export const driftwood = [[-.78, 2.8, -.25, 1], [-.78, -2.12, .3, .85], [-.756, -1.858, .3, 1], [-.779, -.69, .35, 1], [-.78, -.05, -.3, .9]]
  .map(([lat, lon, turn, s]) => ({ ...site(lat, lon, turn), s, hw: .24 * s, hd: .06 * s }))
// On and beside the dunes (docs/sandy-coast.md): longitude, units east of it, units inland, turn, size
const onSand = ([id, lon, dx, y, spin, s]) => { const n = dir(-.804 + y / R, lon + dx / KX); return { id, n, spin, s: s * HOME_S, ...axes(n, spin) } }
const STATION = -1.62, VILLAGE = .02, FOREST = 2.72, pine = 'treeDunePine', fence = 'duneFence', castle = 'sandcastle', pail = 'beachPail', shell = 'beachShell'
// App.jsx leaves out the wild trees between the sea and the rails from the forest shore round to the village sand, so only bent pines
// stand there (KT, 28 December 2026)
export const pineCoast = n => { const lon = Math.atan2(n.x, n.z); return inland(Math.asin(n.y)) < 2.5 && (lon < .45 || lon > 2.5) }
export const dunePines = [[pine, STATION, -2, 1.55, .3, 1.15], [pine, STATION, 2.05, 1.6, 2.9, 1], [pine, STATION, 2.65, 1.15, .1, .75],
  [pine, VILLAGE, -.75, 1.35, .3, .85], [pine, VILLAGE, 1.42, .72, .5, .95], [pine, VILLAGE, 2.08, .5, 2.8, .8], [pine, VILLAGE, 2.8, .82, .2, 1.05], [pine, VILLAGE, 1.8, 1.65, 3.3, .9], [pine, FOREST, -1.45, 1.6, .2, 1.05], [pine, FOREST, .2, 1.55, 3, .85],
  // in the old trees' places: beside and behind the forest dunes, then along the thin sand on either side of the station
  [pine, 2.262, 0, 1.04, 2.9, 1], [pine, 2.297, 0, .1, 1, .75], [pine, 2.62, 0, 1.95, 1.2, .95], [pine, 3.135, 0, .95, 2.6, 1], [pine, -3.085, 0, .5, .6, .8], [pine, -3.04, 0, 1.15, 0, 1.1], [pine, -2.965, 0, .6, 3, .85],
  [pine, -1.12, 0, .75, .2, .9], [pine, -1.05, 0, 1.25, 2.8, 1.05], [pine, -.985, 0, .6, .5, .8], [pine, -.91, 0, 1.5, 3.2, 1], [pine, -.775, 0, 1.4, .1, .85]].map(onSand)
export const beachThings = [[fence, STATION, -.7, 1.42, .1, 1], [fence, STATION, -.2, 1.5, -.15, 1], [castle, STATION, 1.15, .42, .5, 1], [pail, STATION, 1.47, .36, 1, .9], [shell, STATION, -.75, .36, 1, 1.1], [shell, STATION, 1.95, .4, 2, 1.1],
  [castle, VILLAGE, .12, .42, .5, 1], [pail, VILLAGE, .42, .36, 1, .9], [shell, VILLAGE, .9, .36, 1, 1.1], [shell, FOREST, -.4, .36, 1, 1.1]].map(onSand)
// she builds these herself (BeachPlay.jsx); until then a heap of sand lies there
export const castles = beachThings.filter(t => t.id === castle)
// What she picks on the sand; a number is its place in the save, so add new ones at the end.
const spots = list => list.map(([lon, dx, y, s = 1], i) => ({ i, ...onSand(['', lon, dx, y, i * 2.4, s * (.95 + .1 * Math.sin(i * 2.7))]) }))
export const BEACH_SOUTH = -.45, BEACH_WEST = -2.45
export const BEACH_PICKS = {
  beach_grass: spots([[STATION, -.1, 1], [STATION, 1.95, .42], [VILLAGE, -.5, .75], [VILLAGE, .75, .62], [FOREST, 0, 1.15], [FOREST, 1.15, .52]]),
  sea_holly: spots([[STATION, .1, .55], [STATION, 2.4, .18], [VILLAGE, -.3, 1.15], [VILLAGE, 1.55, .22], [FOREST, .35, .7], [FOREST, -.95, .4]]),
  // the sand dollar washes up at one of these each day
  sand_dollar: spots([[STATION, -.95, .3], [STATION, .3, .2], [VILLAGE, -.9, .3], [VILLAGE, 1.2, .2], [FOREST, -.4, .3], [FOREST, 1.25, .22], [BEACH_SOUTH, 0, .2], [BEACH_WEST, 0, .2]]),
}
const round = (list, r) => list.map(({ id, n, s }) => ({ n, r: r * s / R, what: id }))
export const coastFinds = [...postLines.flat().map(({ n, r }) => ({ n, r, what: 'mooringPost' })),
  { n: beached.n, fwd: beached.fwd, hw: beached.hw, hd: beached.hd, what: 'beachedBoat' },
  ...driftwood.map(({ n, fwd, hw, hd }) => ({ n, fwd, hw, hd, what: 'driftwood' })),
  ...round(dunePines, .07), ...round(beachThings.filter(t => t.id === castle), .15), ...round(beachThings.filter(t => t.id === pail), .055),
  ...beachThings.filter(t => t.id === fence).map(({ id, n, side, fwd, s }) => ({ n, side, fwd, hw: .27 * s, hd: .03 * s, what: id }))]
