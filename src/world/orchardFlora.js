// The orchard shares the meadow's folded flowers and the village's garden plants.
import { place } from '../world.js'
import { depth } from './blockers.js'
import { APPLE_TREES, BALES, ORCHARD_BLOCKERS, PIECES, orchardPoint } from './orchardLayout.js'
import { blendEdge, drift } from './planting.js'
import { mulberry32 } from './scatter.js'

const FENCE = ORCHARD_BLOCKERS.filter(b => b.what === 'railBay')
const DAISY = 0, CORNFLOWER = 1, BUTTERCUP = 2, POPPY = 4

// The long gap between the fence and the ladder turns west through the hay.
// Bend the beds away from that line. Leave the middle of the split fence open.
// x, y, bearing, half-length, half-width, bow, candidates, own seed
const DRIFTS = [
  [.8, -1.34, .06, .42, .105, -.06, 16, 83], // outside the village fence
  [.44, -.93, .1, .53, .095, -.035, 18, 91], // under the little tree
  [1.19, 1.34, .61, .54, .21, -.08, 12, 17],
  [.06, .14, .6, .51, .18, .08, 15, 49], // the last daisies
  [-.43, 1.24, .91, .64, .18, .12, 23, 48],
  [-1.85, -.36, .91, .76, .21, -.09, 26, 26], // low beside the nearest hay
  [-1.86, 1.87, -.22, .78, .18, .14, 19, 61], // level with the meadow flowers
]

/** Flowers for wildflowers() in MeadowField.jsx. Each drift draws from its own seed. */
export function orchardFlowers() {
  const items = []
  for (const [x, y, a, length, width, bow, count, seed] of DRIFTS) {
    const rng = mulberry32(seed)
    for (let i = 0; i < count; i++) {
      const t = 2 * (i + rng()) / count - 1
      const [u, v] = drift(x, y, a, length, width, bow, t, 2 * rng() - 1)
      // As she walks west the warm white and yellow give way to red and blue.
      const west = blendEdge(-.2, 1.2, -u)
      const accent = rng() < .29
      const family = rng() < west ? (accent ? CORNFLOWER : POPPY) : (accent ? BUTTERCUP : DAISY)
      const s = .1 + rng() * .05, flowerScale = .76 + west * .22 + rng() * .2
      const clear = (list, r) => list.every(o => Math.hypot(o.x - u, o.y - v) > (r ?? o.r + .06))
      if (!clear(APPLE_TREES, .19) || !clear(BALES, .3) || !clear(PIECES)) continue
      const n = orchardPoint(u, v)
      if (FENCE.some(b => depth(b, n) > -.055)) continue
      const { pos, q } = place(n)
      if (items.some(f => f.pos.distanceToSquared(pos) < .062 ** 2)) continue
      items.push({ pos, q, s, family, flowerScale })
    }
  }
  return items
}

// Stay on the short-grass side of the meadow margin and outside the market.
// The meadow's own grass already surrounds the bales.
export const ORCHARD_PLANTS = [
  [1.07, -1.35, 'vegGrass', 1.05], [.04, -.89, 'vegTallGrass', 1.24],
  [1.5, 1.05, 'vegGrass', 1.28], [-.14, -.98, 'vegGrass', 1.13],
  [1.04, 1.9, 'vegTallGrass', 1.33], [1.44, -1.51, 'vegFlowerBush', .98],
  [.98, 1.34, 'vegGrass', .98], [.69, -.97, 'vegTallGrass', 1.08],
].map(([x, y, id, s]) => ({ id, n: orchardPoint(x, y), s }))
