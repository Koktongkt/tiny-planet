// Two bends and a single tuft per terrace. Angles follow the actual bund, in
// radians from its eastern end. The gaps leave room at the gates and gauges.
import { bankPoint } from './paddyChores.js'
import { bankLift } from './paddyInspections.js'
import { mulberry32 } from './scatter.js'

const bends = [
  [[.69, 1.18], [4.51, 4.77], 3.91],
  [[1.81, 2.04], [5.36, 5.61], .90],
  [[.90, 1.21], [2.04, 2.29], 4.27],
  [[1.55, 2.22], [5.29, 5.56], 1.03],
]
const tall = 'vegTallGrass', short = 'vegGrass', bloom = 'vegFlower'

// The long uphill curve rises to a tuft of tall grass, the lower one
// runs from grass to pale flowers. The crop rows keep their regular spacing.
export function paddyVerge(k) {
  const [high, low, tip] = bends[k], rng = mulberry32(301220 + k), plants = []
  function grow([a, b], mix) {
    for (const [j, id] of mix.entries()) {
      const t = (j + .10 * (rng() - .5)) / Math.max(1, mix.length - 1)
      const middle = Math.max(0, Math.sin(Math.PI * t))
      const radius = 1.137 - .036 * middle + .034 * (rng() - .5)
      const n = bankPoint(k, a + (b - a) * t, radius)
      plants.push({ id, n, lift: bankLift(n) - .003, spin: rng() * Math.PI * 2,
        s: .68 + .52 * middle + .14 * rng(), tint: (j + k) % 2 })
    }
  }
  grow(high, [short, tall, bloom, tall, tall, tall, short])
  grow(low, [short, bloom, bloom, short])
  grow([tip, tip], [short])
  return plants
}

// Short turf on the crest uses the middle of selected faces in the same
// 96-face ring as RiceFarm. Leave the spillways and the inspection stops bare.
const crests = [
  [26, 57, 59, 60, 76, 82, 84],
  [9, 11, 12, 14, 17, 34, 35, 36, 58, 59],
  [18, 21, 22, 31, 35, 65, 76, 77, 78, 80],
  [11, 12, 13, 16, 17, 22, 24, 64, 79],
]
export function paddyCrest(k) {
  const rng = mulberry32(301230 + k)
  return crests[k].map(i => {
    const n = bankPoint(k, (i + .5) * Math.PI / 48)
    return { n, lift: bankLift(n) - .003, spin: rng() * Math.PI * 2, s: .65 + .25 * rng() }
  })
}
