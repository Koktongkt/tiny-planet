// What grows under the birches (birchGrove.js): flower drifts for BirchGrove.jsx, ferns and grass for the vegetation layer. Its own
// seed, no shared rnd(). Kept apart from the trees' layout, which App.jsx needs at startup for the blockers.
import { place } from '../world.js'
import { BIRCHES, BOULDERS, grovePoint } from './birchGrove.js'

const seeded = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647
// drifts: long loose bands that follow the path, one or two flower families in each (0 daisy, 1 cornflower, 2 buttercup, 3 cosmos, 5 salvia)
const DRIFTS = [ // x, y, length, bearing, flowers, [main, second]
  [.7, -1.35, 1.5, .95, 34, [1, 0]], [1.95, 1, .7, .9, 14, [0, 2]], [-.35, -1, .9, .7, 26, [5, 0]], [.2, 1.05, .8, .8, 18, [0, 1]],
  [-1.5, -.95, 1.1, .4, 34, [3, 0]], [-1.35, 1.1, 1.1, .9, 30, [1, 2]], [2.2, 1.75, .7, .9, 16, [5, 0]],
]
/** the flowers for wildflowers() (MeadowField.jsx), on their own seed */
export function groveFlowers() {
  const items = [], rng = seeded(71)
  for (const [x, y, length, bearing, count, families] of DRIFTS) for (let i = 0; i < count; i++) {
    const u = (rng() + rng() - 1) * length, v = (rng() + rng() - 1) * .3, c = Math.cos(bearing), s = Math.sin(bearing)
    const X = x + u * c - v * s, Y = y + u * s + v * c
    const family = families[rng() < .7 ? 0 : 1], size = .1 + rng() * .05, flowerScale = .8 + rng() * .3; rng()
    if (BOULDERS.some(b => Math.hypot(b.x - X, b.y - Y) < [.36, .26, .17][b.look]) || BIRCHES.some(b => Math.hypot(b.x - X, b.y - Y) < .11)) continue
    const at = place(grovePoint(X, Y)); items.push({ pos: at.pos, q: at.q, s: size, family, flowerScale })
  }
  return items
}
/** ferns and grass for the vegetation layer: [{ id, n, s }] */
export const GROVE_PLANTS = [
  [.37, .38, 'vegFern'], [.3, -.4, 'vegFern'], [1.12, 1, 'vegTallGrass'], [1.4, .1, 'vegFern'], [.82, -.36, 'vegGrass'], [-.62, 1.12, 'vegFern'], [-.52, .62, 'vegTallGrass'],
  [.5, 1.6, 'vegFern'], [.1, 1.7, 'vegGrass'], [-1.1, .2, 'vegFern'], [-.2, -.1, 'vegFern'], [-1.3, -.4, 'vegFern'], [-1, 1.7, 'vegFern'], [1.6, 2, 'vegFern'],
].map(([x, y, id]) => ({ id, n: grovePoint(x, y), s: 1.375 }))
