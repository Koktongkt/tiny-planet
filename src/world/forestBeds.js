// Compose the existing ground layer around trunks, logs and light gaps. The
// planting runs with the lazy vegetation layer, after the trees and footpaths.
import { R } from '../world.js'
import { blockersNear, insideBlocker } from './blockers.js'
import { denseUnderstory, clearForestSite } from './forestDensity.js'
import { woodAt } from './forestLayout.js'
import { beds, caps } from './forestStops.js'
import { nearNorthWalk } from './northWood.js'
import { drift } from './planting.js'
import { mulberry32 } from './scatter.js'

// Local seed, x, y, bearing, half length, half width and bow on the forest
// tangent plane. Open banks carry only low plants, never a wall of bushes.
const thickets = [
  // The west edge breaks twice around the existing outlying camphors.
  [401, -5.39, .51, .78, .83, .44, -.19],
  [402, -5.3, -1.4, 1.04, .96, .49, .22],
  [403, -4.5, -2.55, .06, .74, .46, -.17],
  // Shaded sides of the fallen logs and planting stones.
  [404, -4.17, -.97, -.82, .52, .31, -.09],
  [405, -2.73, -2.47, 1.12, .71, .43, -.19],
  [406, -2.66, -3.66, -.3, 1.03, .39, -.14],
  [407, -1.5, -3.36, .18, .88, .49, .19],
  [408, .08, -3.83, .25, 1.08, .5, -.16],
  // The hollow past the Rain Basin, then the east log.
  [409, 1.98, -3.19, .86, .88, .47, -.21],
  [410, 3.1, -2.67, .56, 1.04, .52, -.17],
  [411, 3.99, -1.06, 1.22, 1.12, .49, -.21],
  [412, 3.85, -.45, -.14, .53, .34, .17],
  // Broken banks across the upper road into the north wood.
  [413, -2.33, 3.86, .14, 1.18, .54, .17],
  [414, -.76, 3.96, -.09, .72, .42, -.11],
  [415, .89, 3.84, -.19, 1.14, .54, -.21],
  [416, 2.45, 3.16, -.54, 1.11, .54, .14],
]
const banks = [
  [417, -4.54, 1.02, 1.38, .59, .16, .12],
  [418, -3.51, 1.19, -.71, .26, .135, -.07],
  [419, -3.87, -.66, -.49, .56, .23, -.09],
  [420, -2.63, -2.08, .53, .4, .18, -.08],
  // Low along the crossing from Ume's flower beds to the moss at the basin.
  [421, -.67, -2.75, -.38, .18, .082, .02],
  [422, 1.89, -2.71, .72, .44, .15, .08],
  [423, 2.47, 1.33, 1.14, .6, .18, -.07],
  [424, 1.12, 2.22, -.68, .43, .18, .1],
  [428, .94, .69, -1.43, .32, .13, -.05],
  [429, 2.91, .88, .93, .55, .22, .16],
  [425, -3.76, 3.43, .68, .49, .19, -.08],
  [426, -3.66, -3.24, .75, .54, .21, -.11],
  [427, .76, -3.73, .63, .62, .27, -.15],
]
const grassBreak = [430, -5.78, -.46, 1.72, .35, .15, -.10]
const low = { edge: 1.32, walk: .34, giant: 1.52, road: .46, house: 1.04, stop: .35, ruin: .10, spot: .36 }
const high = { ...low, walk: .58, road: .58, ruin: .16, stop: .45, spot: .46 }
const near = (a, b, d) => a.distanceToSquared(b) < (d / R) ** 2

export function woodlandBeds(grove, spots = [], trees = grove) {
  // Retain species in the original order. Shrub thinning and every subsequent
  // variation in vegLayer depend on that order, including the north wood.
  const stock = denseUnderstory(grove, spots)
  const base = woodAt(0, 0), solid = blockersNear(base, 7)
  const roots = trees.filter(t => near(base, t.n, 7))
  const keep = [...spots, ...beds, ...caps.map(n => ({ n }))]
  const occupied = []
  function group([seed, ...shape], open = false) {
    const [x, y, , length, width] = shape
    const list = blockersNear(woodAt(x, y), length + width + .45, solid)
    return { seed, shape, list, open }
  }
  const shade = thickets.map(row => group(row))
  const fringes = [...shade, ...banks.map(row => group(row, true))]

  // Give each bed a turn before filling in. Keep large bushes in the middle
  // and carry leaves farther along the curve, getting shorter at both tips.
  // With a different blocker layout any unused stems keep their original sites.
  function plant(groups, stems, offset, shrub = false) {
    const layers = groups.map(g => ({ ...g, rng: mulberry32(g.seed + offset) }))
    const limits = shrub ? high : low
    let index = 0
    for (let round = 0; round < 70; round++) for (const { shape, rng, list, open } of layers) {
      if (index === stems.length) return
      const t = (rng() * 2 - 1) * (shrub ? .78 : 1)
      const n = woodAt(...drift(...shape, t, rng() * 2 - 1))
      if (roots.some(tree => near(tree.n, n, shrub ? .34 : .26))) continue
      if (occupied.some(p => near(p.n, n, shrub ? .265 : p.gap))) continue
      if (insideBlocker(n, { list, grow: shrub ? .17 : .075 })) continue
      if (nearNorthWalk(n, limits.walk) || !clearForestSite(n, limits, keep)) continue
      const p = stems[index++]
      if (shrub) p.original = p.n
      p.n = n
      p.s *= (open ? .82 : 1) - .27 * t * t
      occupied.push({ n, gap: shrub ? .137 : .084 })
    }
  }
  plant(shade, stock.filter(p => p.id.endsWith('Bush')), 0, true)
  plant(fringes, stock.filter(p => p.id === 'vegFern'), 100)
  plant([...fringes, group(grassBreak, true)], stock.filter(p => p.id === 'vegTallGrass'), 200)
  return stock
}
