// The museum lawn, the birches and the first camphors share a strip of ground.
// Only the plants change here. Keep all nine chop indices and the tree layout.
import { R, place } from '../world.js'
import { BIRCHES, BOULDERS, GROVE, grovePoint } from './birchGrove.js'
import { blendEdge, drift } from './planting.js'
import { mulberry32 } from './scatter.js'

// The museum corner and the two outermost trunks sit outside the central clearing.
// Mark wild scatter only after it has taken its usual random draws.
const lawn = grovePoint(-2.16, .57), edge = grovePoint(1.58, 1.72)
export function outsideGroveBeds(n) {
  return n.distanceToSquared(GROVE) > (3.55 / R) ** 2 ||
    (n.distanceToSquared(GROVE) > (1.98 / R) ** 2 &&
     n.distanceToSquared(lawn) > (.94 / R) ** 2 && n.distanceToSquared(BIRCHES[7].n) > (.42 / R) ** 2 &&
     n.distanceToSquared(edge) > (1.13 / R) ** 2)
}

// x, y, bearing, half-length, half-width, bow, stems, local seed.
// White flowers curl behind the west boulder and stop either side of the walk.
// The cooler blues return at the far birches, then stop before the sunny gap.
const beds = [
  [-2.23, .16, -.38, .51, .17, -.11, 33, 71],
  [-2.13, 1.26, -.29, .37, .11, .07, 16, 72],
  [-1.38, -.72, -.35, .69, .24, -.17, 34, 73],
  [-.55, -1.4, .22, .56, .17, .09, 26, 74],
  [-.55, 2.15, .28, .39, .16, .11, 15, 75],
  [.49, -1.21, .52, .38, .15, -.08, 27, 76],
  [.64, .01, -.19, .32, .15, -.05, 17, 77],
  [1.68, .55, .71, .53, .21, -.16, 32, 78],
  [2.03, 2.12, 1.12, .47, .18, -.07, 26, 79],
  [.87, 2.21, .05, .34, .12, .07, 14, 80],
]

/** The meadow kit's daisies (0) and cornflowers (1), in the same places on both tiers. */
export function groveFlowers() {
  const flowers = []
  for (const [x, y, a, length, width, bow, count, seed] of beds) {
    const rng = mulberry32(seed)
    for (let i = 0; i < count; i++) {
      const t = 2 * (i + rng()) / count - 1
      const [u, v] = drift(x, y, a, length, width, bow, t, 2 * rng() - 1)
      const shade = blendEdge(-1.12, 1.47, u)
      const family = rng() < shade ? 1 : 0
      const s = .1 + rng() * .045
      const flowerScale = .82 + shade * .15 + rng() * .2 - .16 * t * t
      if (BIRCHES.some(b => Math.hypot(b.x - u, b.y - v) < .39)) continue
      if (BOULDERS.some(b => Math.hypot(b.x - u, b.y - v) < [.39, .29, .21][b.look])) continue
      const { pos, q } = place(grovePoint(u, v))
      if (flowers.some(f => f.pos.distanceToSquared(pos) < .064 ** 2)) continue
      flowers.push({ pos, q, family, s, flowerScale })
    }
  }
  return flowers
}

// A grassy lip to the daisies, then fern at the stone feet and one shaded
// bank under the first dark crowns. Leave the opposite side of the path open.
const grass = 'vegGrass', fern = 'vegFern'
export const GROVE_PLANTS = [
  [-2.42, .39, grass, .95], [-2.34, .37, grass, 1.2], [-2.19, .34, grass, .83],
  [-1.96, 1.02, grass, 1.11], [-1.84, 1.08, grass, .86],
  [-1.41, -.55, grass, 1.1], [-1.3, -.43, grass, 1.25],
  [.19, -.48, fern, .82], [.18, -.67, fern, 1.18],
  [1.72, .98, fern, 1.08], [1.82, .9, fern, .86],
  [2.83, 3.72, fern, .9], [2.93, 3.82, fern, 1.23], [3.06, 3.87, fern, 1.16],
  [3.16, 3.94, fern, .83], [3.43, 3.44, fern, .79], [3.37, 3.53, fern, 1.14],
].map(([x, y, id, s]) => ({ n: grovePoint(x, y), id, s, planted: true }))
