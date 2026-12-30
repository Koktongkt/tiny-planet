// What grows in the toadstool glade (gladeLayout.js): what she picks, flower drifts for ToadstoolGlade.jsx, ferns and grass for the vegetation layer. Its
// own seed, no shared rnd(). Kept apart from the layout, which App.jsx needs at startup for the blockers.
import { R, place } from '../world.js'
import { insideBlocker } from './blockers.js'
import { GLADE_BLOCKERS, HOME_S, LOGS, RING_R, STUMPS, gladePoint } from './gladeLayout.js'
import { inFrame } from './site.js'
import { drift } from './planting.js'
import { mulberry32 } from './scatter.js'

// ---- what she picks; a number is its place in the save, so add new ones at the end ----
// shelf mushrooms on the wood's front: at the spot (room units, the piece's own frame) facing azimuth `a`
const onWood = (w, x, y, z, a) => ({ wood: w, x, y, z, a, n: inFrame(w, x, z, HOME_S * w.s) })
export const SHELVES = [onWood(LOGS[0], .06, .06, .09, 0), onWood(LOGS[1], -.1, .06, .09, 0), ...STUMPS.map(t => onWood(t, .036, .055, .104, .33))].map((s, i) => ({ ...s, i }))
export const BONNETS = [[-1.62, .16], [-.78, -.55], [.5, 1.16], [1.92, -.3], [.06, -1.6], [1.72, .72]].map(([x, y], i) => ({ i, x, y, s: 1.15 + .15 * Math.sin(i * 2.7), spin: i * 2.4, n: gladePoint(x, y) }))

// The big fern group sits behind the west log. The smaller one bends round
// the east stump. Leave the fronts bare for the shelf mushrooms and seats.
const fern = 'vegFern', grass = 'vegGrass', tall = 'vegTallGrass'
export const GLADE_PLANTS = [
  [-1.82, .25, fern, .85], [-1.63, .39, fern, 1.62], [-1.48, .53, fern, 1.48],
  [-1.35, .68, fern, 1.16],
  [1.69, -.10, fern, 1.36], [1.77, .08, fern, 1.47], [1.84, .25, fern, .94],
  [.24, -1.53, fern, .93], [.39, -1.47, fern, 1.31], [.59, -1.42, tall, .84],
  [-1.04, 1.22, tall, .96], [-.89, 1.36, fern, .94],
  // The short turf stops on either side of the south-southwest opening.
  [-.91, -1.38, grass, .98], [-1.03, -1.55, grass, .72], [-.13, -1.19, grass, .83],
  [-2.4, -.3, 'vegFlowerBush', 1.375],
].map(([x, y, id, s]) => ({ id, n: gladePoint(x, y), s, planted: id !== 'vegFlowerBush' }))

// Unequal sweeps of the meadow's daisies, cornflowers and buttercups.
// Seed, count, dominant family, x, y, bearing, half-length, half-width, bow.
const beds = [
  [971, 15, 1, .96, -1.54, .12, .57, .115, -.12],
  [972, 9, 0, 1.56, -1.17, .52, .29, .09, -.045],
  [973, 11, 0, -1.68, -1.04, 1.36, .38, .125, .08],
  [974, 7, 1, 1.23, .99, -.42, .31, .08, .09],
  [975, 5, 2, -.44, 1.43, .36, .29, .06, .05],
]
export function gladeFlowers() {
  const items = [], occupied = []
  for (const [seed, count, main, ...shape] of beds) {
    const rng = mulberry32(seed)
    for (let i = 0; i < count; i++) {
      const t = (i + rng()) * 2 / count - 1, [x, y] = drift(...shape, t, rng() * 2 - 1)
      const n = gladePoint(x, y)
      if (Math.hypot(x, y) < RING_R + .25 || BONNETS.some(b => Math.hypot(b.x - x, b.y - y) < .2)) continue
      if (insideBlocker(n, { grow: .075, list: GLADE_BLOCKERS }) || GLADE_PLANTS.some(p => p.n.distanceTo(n) * R < .1)) continue
      if (occupied.some(p => p.distanceTo(n) * R < .047)) continue
      const { pos, q } = place(n), family = rng() < .81 ? main : main ? 0 : 1
      items.push({ pos, q, family, s: .085 + .026 * rng(), flowerScale: 1.02 - .27 * t * t + .08 * rng() })
      occupied.push(n)
    }
  }
  return items
}
