// What grows on the sandy coast (sandyCoast.js): beach grass over the dunes, and small uneven pockets of beach grass, thrift and sea holly
// where the sand meets the lawn, with clean sand between them. Own seed, no shared rnd(). Pure.
import { dir, R } from '../world.js'
import { reach } from './blockers.js'
import { mulberry32 } from './scatter.js'
import { BEACH_PICKS, coastFinds } from './coastFinds.js'
import { HOME_S } from './site.js'
import { DUNES, KX, duneLift } from './dunes.js'
import { sandWidth } from './sandyCoast.js'

const { sin, cos, sqrt, round, floor } = Math, HIGH_BEACH = 1.7
const at = (lon, y) => dir(-.804 + y / R, lon)
const PICKED = Object.values(BEACH_PICKS).flat()
const free = (n, room) => PICKED.every(p => p.n.angleTo(n) * R > .19) && coastFinds.every(b => b.n.angleTo(n) * R > reach(b) + room)
let flora
/** { marram, holly: [{ n, spin, s, ears }], thrift: [{ n, sea, s, seed }] for the coast's own cushions (coastLife.js) } */
export function duneFlora() {
  if (flora) return flora
  const rng = mulberry32(77), marram = [], holly = [], thrift = []
  for (const [lon, mid, long, wide] of DUNES) for (let j = 0, n = round(long * 13); j < n; j++) {
    const a = j * 2.4 + lon, q = sqrt((j + .5) / n), p = at(lon + sin(a) * long * .72 * q / KX, mid + .1 + cos(a) * wide * .55 * q), s = (.85 + .35 * rng()) * HOME_S
    if (free(p, .06)) marram.push({ n: p, spin: j * 1.7, s, ears: j % 2 === 1 })
  }
  // from one end of the open coast to the other
  for (let x = (2.44 - 2 * Math.PI) * KX + .8, end = .93 * KX - .8; x < end;) {
    const long = .3 + .5 * rng(), count = 2 + floor(rng() * 4)
    for (let i = 0; i < count; i++) {
      const lon = (x + long * rng()) / KX, kind = rng(), y = sandWidth(lon) - .06 + .16 * rng(), spin = rng() * 6, s = .8 + .35 * rng(), p = at(lon, y)
      if (y > HIGH_BEACH || duneLift(-.804 + y / R, lon) > .01 || !free(p, .06)) continue
      if (kind < .62) marram.push({ n: p, spin, s: s * HOME_S, ears: i % 2 === 1 })
      else if (kind < .84) thrift.push({ n: p, sea: dir(-1.2, lon).projectOnPlane(p).normalize(), s: .042 * s, seed: floor(spin * 1e5) })
      else holly.push({ n: p, spin, s: s * HOME_S })
    }
    x += long + .9 + 2.1 * rng()
  }
  return flora = { marram, holly, thrift }
}
