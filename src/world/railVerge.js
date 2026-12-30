// Follow the actual rail grade and nearby habitat. Positive sides face inland.
// Longitudes anchor the beds. Their lengths and offsets are in world units.
import { R, height, waterAt, pathDir, distToCurve } from '../world.js'
import { insideBlocker } from './blockers.js'
import { mulberry32 } from './scatter.js'
import { drift } from './planting.js'
import { halts } from './railReview.js'
import { lonAtArc, railPoint, railSpan, railOff, onTrestle, vergeHeight } from './railway.js'

const short = 'vegGrass', tall = 'vegTallGrass', fern = 'vegFern'
const bush = 'vegBush', bloom = 'vegFlowerBush'
// [longitude, side, length, stems, strongest ground cover, optional shrub]
// Leave the fishing net, clay, driftwood, and the two shell beaches open.
const lake = [
  [.353, 1, .72, 9, tall], [.397, -1, .38, 5, short],
  [.462, 1, .77, 11, tall, bush], [.778, 1, .43, 6, short],
  [.814, -1, .71, 10, tall], [.888, -1, .29, 4, short],
  [.935, 1, .45, 6, short], [1.128, 1, .53, 7, short],
]
// Short banks either side of the exposed inlet. Shrubs sit back by the houses.
const harbour = [
  [1.266, 1, .39, 5, short], [1.693, 1, .47, 6, short],
  [1.765, -1, .26, 4, short], [2.139, -1, .51, 7, short],
]
const wood = [
  [2.406, 1, .68, 10, tall], [2.448, -1, .42, 6, fern, bush],
  [2.521, 1, 1.13, 16, fern, bush], [2.563, -1, .59, 8, tall],
  [2.88, 1, .85, 13, fern, bush], [2.908, -1, .33, 5, short],
  [2.965, 1, .51, 7, fern], [3.019, -1, .78, 12, fern, bloom],
  [3.106, -1, .37, 6, fern], [3.121, 1, 1.22, 17, fern, bush],
  [3.23, 1, .6, 9, tall], [3.302, -1, .92, 13, fern, bush],
  [3.328, 1, .45, 7, fern], [3.407, 1, .86, 12, fern, bush],
  [3.453, -1, .51, 7, tall], [3.493, 1, .43, 6, short],
]
const meadow = [
  [3.999, 1, .52, 7, short], [4.079, 1, 1.11, 15, tall, bloom],
  [4.12, -1, .34, 5, short], [4.227, -1, .68, 9, tall],
  [4.291, 1, .84, 11, tall, bloom], [4.686, 1, .55, 8, short],
  [4.746, -1, .84, 12, tall], [4.872, 1, 1.06, 14, tall, bloom],
  [4.962, -1, .32, 5, short], [5.106, 1, .86, 12, tall],
  [5.159, -1, .48, 7, short],
]

export function railVerge() {
  const plants = []
  const crossings = [1.35558, 1.83759, ...halts.filter(h => h.side < 0)
    .map(h => lonAtArc(railSpan(0, h.lon) + h.access))]
  for (const [lon, side, length, count, kind, shrub] of [...lake, ...harbour, ...wood, ...meadow]) {
    const rng = mulberry32(20261224 + Math.round(lon * 1000))
    const centre = railSpan(0, lon)
    function grow(id, along, across, s) {
      const a = lonAtArc(centre + along)
      if (onTrestle(a) || crossings.some(c => Math.abs(railSpan(c, a)) < .51) ||
          halts.some(h => Math.abs(railSpan(h.lon, a)) < 1.18) || Math.abs(railSpan(1.042, a)) < .5) return
      const x = side * across, n = railPoint(a, x), wide = id === bush || id === bloom
      if (Math.abs(railOff(n)) * R < (wide ? .46 : .29) || waterAt(n) ||
          distToCurve(n, pathDir, 360) * R < (wide ? .46 : .31) ||
          insideBlocker(n, { grow: wide ? .16 : .065 })) return
      plants.push({ id, n, s, lift: vergeHeight(a, x, n) - height(n), planted: true })
    }
    if (shrub) grow(shrub, length * (rng() - .5) * .44, .568, .78 + .13 * rng())
    for (let i = 0; i < count; i++) {
      const t = 2 * (i + .13 + rng() * .74) / count - 1
      const [along, across] = drift(0, .331, 0, length * .5, .069, shrub ? .036 : .09, t, rng() * 2 - 1)
      const id = Math.abs(t) < .76 && rng() > .14 ? kind : short
      grow(id, along, across, (.97 + .19 * rng()) * (1 - .33 * t * t))
    }
  }
  return plants
}
