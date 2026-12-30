// The shore curves differently at each inlet. Measure every footprint from
// the local waterline, leaving the original pad indices and frog routes alone.
import { around, height, R, pathDir, distToCurve, waterAt, onBridge, streamNear } from '../world.js'
import { lake, landing, ruins } from './lakeRide.js'
import { coves, margin } from './lakeMargin.js'
import { bankSeat, lawn, guestBank, fishWatch } from './lakeBank.js'
import { atWater, routes, guestRoutes } from './shoreWildlife.js'
import { BLOCKERS, depth } from './blockers.js'
import { outsideMuseum } from './museumSite.js'
import { railOff } from './railway.js'
import { drawnGround } from './groundGeo.js'
import { drift } from './planting.js'
import { mulberry32 } from './scatter.js'

// Bearing offsets along the bank, lengths in world units. The short ends
// stop before the landing path, the fragments and the collection spots.
// profile, offset, half length, stems, rush fans, stones, direction
const beds = [
  ['stone', -.036, .07,  3,  0, 5,  1],
  ['flower', .157, .18,  9,  1, 1, -1],
  ['rush',  -.124, .14,  7, 10, 3, -1],
  ['flower', .014, .46, 20,  3, 2,  1],
  ['rush',  -.062, .35, 14, 12, 3,  1],
  ['rush',   .072, .174, 11, 11, 2, -1],
  ['flower', .019, .18,  9,  2, 2,  1],
  ['stone', -.037, .09,  3,  0, 6, -1],
  ['rush',  -.076, .19,  8, 10, 3, -1],
]
export const inlets = coves.map((b, i) => {
  const [profile, offset, length, stems, fans, stones, sign] = beds[i]
  return { b, i, profile, offset, length, stems, fans, stones, sign }
})
const frogLandings = [...routes, ...guestRoutes].map(([, , p]) => atWater(p.x, p.z))
const rest = [bankSeat.n, lawn, fishWatch.n, guestBank.n]
const open = n => rest.every(m => m.distanceToSquared(n) > (.32 / R) ** 2)
  && n.distanceToSquared(landing) > (.89 / R) ** 2 && n.distanceToSquared(ruins) > (.94 / R) ** 2
  && Math.abs(railOff(n)) * R > .32
function rim(b, distance) {
  return around(lake, margin(b) + distance / R, b)
}

// All dry stems use the same instanced kits, wind and season as the river.
// zoneBusy reserves the entire lake for scattering. Check the real on-shore
// solids here, including the museum and the bits of the drowned court.
export const clearRim = n => !BLOCKERS.some(b => b.what !== 'lake' && depth(b, n, .06) > 0)
export function coveGround() {
  const plants = []
  for (const { b, i, profile, offset, length, stems, sign } of inlets) {
    const rand = mulberry32(36491 + i)
    const radius = R * Math.sin(margin(b))
    for (let j = 0; j < stems; j++) {
      const t = (j + rand() * .68) * 2 / stems - 1
      const [along, inland] = drift(0, .148, 0, length, .054, sign * .039, t, rand() * 2 - 1)
      const n = rim(b + offset + along / radius, Math.max(.116, inland))
      const stream = streamNear(n)
      if (!open(n) || !outsideMuseum(n) || stream.d - stream.half < .04 || waterAt(n) || onBridge(n)) continue
      if (distToCurve(n, pathDir, 900) * R < .44 || frogLandings.some(p => p.distanceToSquared(n) < (.135 / R) ** 2)) continue
      if (plants.some(p => p.n.distanceToSquared(n) < (.045 / R) ** 2)) continue
      const roll = rand()
      const id = profile === 'flower' && roll < .66 ? 'vegFlower'
        : profile === 'rush' && roll < .46 ? 'vegTallGrass' : 'vegGrass'
      const s = (.86 + rand() * .3) * (1 - .29 * t * t)
      plants.push({ id, n, s, lift: drawnGround(n) - height(n) - .006, inlet: i })
    }
  }
  return plants
}

// Offset the rush tips from the stone group. Outlying fans stay low and
// only the denser stands carry seed heads. No reeds in the exposed coves.
export function coveWater() {
  const rocks = [], rushes = []
  for (const { b, i, profile, sign, fans, stones } of inlets) {
    const rand = mulberry32(9051 + i)
    for (let j = 0; j < stones; j++) {
      const a = b - sign * (.014 + .037 * j + rand() * .011)
      const n = rim(a, -.019 - rand() * .05)
      if (!open(n)) continue
      const w = (.075 + rand() * .055) * (1 - .41 * j / stones)
      rocks.push({ n, w, spin: rand() * 6, dark: j === 1, inlet: i })
    }
    for (let j = 0; j < fans; j++) {
      const t = (j + rand() * .6) / fans
      const a = b + sign * (.008 + (fans > 3 ? .158 : .045) * t)
      const n = rim(a, -.037 - rand() * .068)
      if (!open(n)) continue
      const tall = profile === 'rush' && t < .76
      const h = (.082 + .056 * rand()) * (tall ? 1.18 : .79)
      rushes.push({ n, h, spike: tall && j % 4 === 0, head: tall && j % 4 === 1, spin: rand() * 6, inlet: i })
    }
  }
  return { rocks, rushes }
}
