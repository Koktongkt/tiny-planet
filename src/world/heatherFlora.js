// What grows round the heather rocks (heatherLayout.js): drifts of heather and bluebells, what she picks, and the ferns and grass for the
// vegetation layer. No shared rnd(). Kept apart from the layout, which App.jsx needs at startup for the blockers.
import { R } from '../world.js'
import { insideBlocker } from './blockers.js'
import { HEATH, HEATH_BLOCKERS, TORS, WAYS, heathPoint } from './heatherLayout.js'
import { drift } from './planting.js'
import { mulberry32 } from './scatter.js'

const { sin } = Math
// ---- what she picks; a number is its place in the save, so add new ones at the end ----
const spots = (list) => list.map(([x, y, s = 1], i) => ({ i, x, y, s: s * (.95 + .1 * sin(i * 2.7)), spin: i * 2.4, n: heathPoint(x, y) }))
export const SPRIGS = spots([[-.62, -.62], [.6, -.04], [-1.2, .4], [1.02, .12], [-1.62, -.9], [.9, -1.2]])
export const CLOUDBERRIES = spots([[-.78, -.2], [-1, .62], [1.22, 1], [-1.7, .12], [1.12, -.95], [-.05, 1.35]])
export const WHITES = spots([[.3, -1.02], [1.58, .28], [-1.85, .55], [.35, 1.2], [-.72, .86]]) // one of them is in flower each day

// Spare the two climbing approaches and give the small harvests a clear outline.
const harvests = [...SPRIGS, ...CLOUDBERRIES, ...WHITES]
const doors = TORS.map((t, i) => WAYS[i][0].n.clone().multiplyScalar(2).sub(t.n).normalize())
export const PEBBLES = [[-.9, -.9], [.85, .02], [.1, -1.4], [-1.8, -.5], [.6, 1.25], [1.3, -1.4]].map(([x, y], i) => ({ x, y, seed: i, spin: x * 9, s: 1.1, n: heathPoint(x, y) }))

// A single distance check rejects the rest of the world. Stay west of the
// camphor trunks so that their existing ground cover meets the bluebells.
const west = heathPoint(-.42, .11), south = heathPoint(.64, -.91)
export function outsideHeathBeds(n) {
  return n.distanceToSquared(HEATH) > (2.75 / R) ** 2 ||
    (n.distanceToSquared(west) > (1.95 / R) ** 2 && n.distanceToSquared(south) > (1.06 / R) ** 2)
}

// x, y, bearing, half-length, half-width, bow, stems, local seed.
// One long lilac sweep turns round the west stack. The smaller one catches
// the sun below the low stone on the south side. Leave the high tor bare.
const lilac = [
  [-1.74, .07, -1.3, .78, .20, -.19, 44, 281],
  [-1.01, -.84, -.4, .73, .19, -.17, 42, 282],
  [.57, -1.44, -.13, .61, .18, -.1, 38, 283],
]
// Follow the shady side of the eastern stack up into the firs.
const bells = [
  [1.13, .61, 1.45, .55, .14, -.12, 28, 291],
  [.61, 1.43, 1.67, .55, .21, .1, 32, 292],
  [1.03, 1.93, .52, .38, .12, .08, 17, 293],
]

function plant(beds, spacing) {
  const out = []
  for (const [x, y, a, length, width, bow, count, seed] of beds) {
    const rng = mulberry32(seed)
    for (let i = 0; i < count; i++) {
      const t = 2 * (i + rng()) / count - 1
      const [u, v] = drift(x, y, a, length, width, bow, t, 2 * rng() - 1)
      const n = heathPoint(u, v), spin = rng() * 2 * Math.PI, s = .88 + .31 * rng() - .23 * t * t
      if (insideBlocker(n, { grow: .075, list: HEATH_BLOCKERS })) continue
      if (harvests.some(p => p.n.distanceToSquared(n) < (.2 / R) ** 2)) continue
      if (doors.some(d => d.distanceToSquared(n) < (.27 / R) ** 2)) continue
      if (PEBBLES.some(p => p.n.distanceToSquared(n) < (.105 / R) ** 2)) continue
      if (out.some(p => p.n.distanceToSquared(n) < (spacing / R) ** 2)) continue
      out.push({ i: out.length, x: u, y: v, n, spin, s })
    }
  }
  return out
}
// A few pink accents among the lilac. White stays exclusive to the daily find.
export const heatherDrifts = () => plant(lilac, .085).map(p => ({ ...p, pink: p.i % 6 === 2 }))
export const bluebellDrifts = () => plant(bells, .064)

// Short grass picks up at the hut end of the gorse and by the stones.
// Fern repeats the green of the camphor floor under the firs.
const grass = 'vegGrass', fern = 'vegFern'
export const HEATH_PLANTS = [
  [-2.15, 2.14, grass, .74], [-2.05, 2.04, grass, 1.06], [-1.95, 2.02, grass, .8],
  [-1.8, 1.22, grass, .86], [-1.88, 1.12, 'vegTallGrass', 1.12], [-1.79, 1.05, grass, 1.22],
  [-1.68, .86, grass, .93], [-1.83, -.53, grass, .85], [-1.48, -.71, grass, 1.1],
  [.22, -.8, grass, .81], [.32, -.79, grass, 1.05],
  [.11, 1.68, fern, 1.12], [.23, 1.75, fern, .96], [.21, 1.88, fern, 1.24],
  [1.14, 1.67, fern, .91], [1.17, 1.56, fern, 1.19], [1.31, 1.47, fern, .84],
].map(([x, y, id, s]) => ({ n: heathPoint(x, y), id, s, planted: true }))
