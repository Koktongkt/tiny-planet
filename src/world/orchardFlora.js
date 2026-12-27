// What grows in the apple orchard (orchardLayout.js): poppies and daisies for AppleOrchard.jsx, grass for the vegetation layer. Its
// own seed, no shared rnd(). Kept apart from the layout, which App.jsx needs at startup for the blockers.
import { place } from '../world.js'
import { depth } from './blockers.js'
import { APPLE_TREES, BALES, ORCHARD_BLOCKERS, PIECES, orchardPoint } from './orchardLayout.js'

const seeded = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647
const FENCE = ORCHARD_BLOCKERS.filter(b => b.what === 'railBay')
// drifts: loose bands, x, y, length, bearing, flowers, [main family, second] (0 daisy, 1 cornflower, 2 buttercup, 4 poppy)
const DRIFTS = [
  [-1.1, -.3, 1.2, .9, 34, [4, 0]], [-.7, 1.2, 1.1, 1.2, 30, [4, 0]], [.5, -.55, 1, .1, 18, [0, 2]], [1.1, 1.25, .9, .5, 20, [0, 2]], [-1.9, -.7, 1, .9, 30, [4, 1]],
]
/** the flowers for wildflowers() (MeadowField.jsx), on their own seed */
export function orchardFlowers() {
  const items = [], rng = seeded(83)
  for (const [x, y, length, bearing, count, families] of DRIFTS) for (let i = 0; i < count; i++) {
    const u = (rng() + rng() - 1) * length, v = (rng() + rng() - 1) * .32, c = Math.cos(bearing), s = Math.sin(bearing)
    const X = x + u * c - v * s, Y = y + u * s + v * c
    const family = families[rng() < .7 ? 0 : 1], size = .1 + rng() * .05, flowerScale = .8 + rng() * .3; rng()
    const clear = (list, r) => list.every(o => Math.hypot(o.x - X, o.y - Y) > (r ?? o.r + .04))
    if (!clear(APPLE_TREES, .14) || !clear(BALES, .3) || !clear(PIECES)) continue
    const at = place(orchardPoint(X, Y)); if (FENCE.some(b => depth(b, at.n) > -.02)) continue
    items.push({ pos: at.pos, q: at.q, s: size, family, flowerScale })
  }
  return items
}
/** grass and one flower bush for the vegetation layer: [{ id, n, s }] */
export const ORCHARD_PLANTS = [
  [.95, .27, 'vegGrass'], [.05, -.42, 'vegTallGrass'], [1.5, 1.05, 'vegGrass'], [-.45, .87, 'vegGrass'], [1, 1.87, 'vegTallGrass'], [1.85, -.85, 'vegFlowerBush'], [-.05, 1.6, 'vegGrass'], [-1.75, -.9, 'vegTallGrass'],
].map(([x, y, id]) => ({ id, n: orchardPoint(x, y), s: 1.375 }))
