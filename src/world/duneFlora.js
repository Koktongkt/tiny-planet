// The shore stays open at the water and between the five shoulders. All
// distances are world units, measured inland from the same line as dunes.js.
import { dir, R } from '../world.js'
import { reach } from './blockers.js'
import { drift } from './planting.js'
import { mulberry32 } from './scatter.js'
import { BEACH_PICKS, coastFinds } from './coastFinds.js'
import { HOME_S } from './site.js'
import { DUNES, KX } from './dunes.js'
import { sandWidth } from './sandyCoast.js'

const picked = Object.values(BEACH_PICKS).flat()
const at = (lon, y) => dir(-.804 + y / R, lon)
const free = n => picked.every(p => p.n.distanceToSquared(n) > (.21 / R) ** 2) &&
  coastFinds.every(b => b.n.distanceToSquared(n) > ((reach(b) + .07) / R) ** 2)

// The longer sweep of marram runs with the ridge. A break in the crest
// separates it from the short one. Offsets are fractions of this dune's
// half length and width. The last two columns give the bow and stem count.
const shoulders = [
  [[.28,.36,.51,.09,8], [-.45,-.17,.2,-.05,4]],
  [[-.22,.29,.56,.06,8], [.58,-.06,.17,-.07,3]],
  [[.23,.28,.56,.075,8], [-.51,-.05,.23,-.065,4]],
  [[-.20,.26,.65,.09,9], [.17,-.30,.29,-.07,4]],
  [[.26,.18,.52,.063,6], [-.53,-.08,.21,-.055,3]],
]
// On the lawn side of each beach. Short sea holly grows by the fence
// and under pines. The pink cushions sit in the lee of the slope.
// beach longitude, units east, inland, direction, half length, count.
const edges = [
  [-1.62,-1.65,1.39,.44,.21,4], [-1.62,.95,1.49,-.07,.173,3],
  [.02,-.46,1.39,-.37,.157,3], [.02,1.23,.99,-.31,.15,3],
  [2.72,-1.21,1.41,.09,.182,4], [2.72,.83,1.23,.24,.135,3],
]

let flora
export function duneFlora() {
  if (flora) return flora
  const marram = [], holly = [], thrift = [], used = []
  function bed(lon, y, angle, length, bow, count, edge = false) {
    const rng = mulberry32(Math.round(lon * 1e6))
    for (let i = 0; i < count; i++) {
      const t = (i + .18 + rng() * .64) * 2 / count - 1
      const [x, v] = drift(0, y, angle, length, edge ? .049 : .083, bow, t, 2 * rng() - 1)
      const n = at(lon + x / KX, v)
      const spin = .95 + .58 * rng() + (i % 3) * .43, s = (1.01 + .22 * rng()) * (1 - .26 * t * t)
      if (!free(n) || used.some(m => m.distanceToSquared(n) < (.062 / R) ** 2)) continue
      used.push(n)
      if (!edge) marram.push({ n, spin, s: s * HOME_S, ears: i % 3 !== 0 && Math.abs(t) < .85 })
      else if (i % 3 === 1) holly.push({ n, spin, s: s * HOME_S })
      else thrift.push({ n, sea: dir(-1.2, lon).projectOnPlane(n).normalize(), s: .055 * s, seed: Math.floor(spin * 1e5) })
    }
  }
  DUNES.forEach(([lon, mid, long, wide, , turn], index) => {
    for (const [x, y, length, bow, count] of shoulders[index])
      bed(lon + x * long / KX, mid + y * wide, turn, length * long, bow, count)
  })
  for (const [lon, x, y, angle, length, count] of edges) bed(lon + x / KX, y, angle, length, .047, count, true)
  // A few pinched groups where the narrow ribbon meets a bent pine or log.
  // The intervening stretches stay bare down to the sea.
  for (const lon of [-3.05,-2.87,-2.06,-1.09,-.954,-.727,-.21,.353,.598,2.995]) {
    bed(lon, sandWidth(lon) + .055, Math.sin(lon * 4) * .32, .166, .069, 4)
  }
  return flora = { marram, holly, thrift }
}
