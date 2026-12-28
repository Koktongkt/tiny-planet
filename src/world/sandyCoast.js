// The sandy edge round the coast (KT, 28 December 2026): one thin ribbon of sand along the whole shore outside the harbour, which widens
// into dunes at three places. The ground mesh paints it (groundGeo.js); plants, sounds and the shore's lip ask here where it lies.
// Pure, own numbers, no rnd(). Guide: docs/sandy-coast.md.
import { Color } from 'three'
import { KX, duneLift, inland } from './dunes.js'

const { sin, min, max, abs, asin, atan2, PI } = Math
const ss = (a, b, t) => { t = min(1, max(0, (t - a) / (b - a))); return t * t * (3 - 2 * t) }
// where the beach widens: longitude, half length, how much wider in the middle
export const PLACES = { station: [-1.62, 2.5, 1.25], village: [.02, 1.5, .94], forest: [2.72, 1.9, 1.125] }
const FROM = 2.44 - 2 * PI, TO = .93 // the harbour begins at each end
const wrap = lon => lon > 2 ? lon - 2 * PI : lon
const bell = (lon, [at, half]) => { const d = abs(wrap(lon) - wrap(at)) * KX / half; return d < 1 ? (1 - d * d) ** 2 : 0 }
/** 1 along the open coast, easing to 0 where the harbour begins */
export const sandy = lon => { const l = wrap(lon); return ss(0, 1, (l - FROM) * KX) * ss(0, 1, (TO - l) * KX) }
/** 0 outside the dune places, rising to 1 in the middle of one */
export const beach = lon => max(...Object.values(PLACES).map(p => bell(lon, p)))
/** how far the sand reaches inland, in world units */
export function sandWidth(lon) {
  const x = wrap(lon) * KX
  let w = .37 + .095 * sin(x * 1.13 + 1) + .075 * sin(x * 2.37 + 2.1)
  for (const p of Object.values(PLACES)) w += p[2] * bell(lon, p) * (1 + .12 * sin(x * 5))
  return w * sandy(lon)
}
const LOW = Math.sin(-.88), HIGH = Math.sin(-.62)
/** how sandy the ground is here, 0 to 1 */
export function sandAt(n) {
  if (n.y < LOW || n.y > HIGH) return 0
  const lat = asin(n.y), lon = atan2(n.x, n.z), end = sandy(lon); if (!end) return 0
  const x = wrap(lon) * KX, y = inland(lat), w = sandWidth(lon) + .05 * sin(x * 9 + y * 4) + .03 * sin(x * 23)
  return max(1 - ss(w - .16, w + .06, y), ss(.004, .03, duneLift(lat, lon))) * ss(0, .5, end)
}
/** the wide sand of the dune places, where the ground needs a finer mesh */
export const wideSand = n => {
  if (n.y < LOW || n.y > HIGH) return false
  const y = inland(asin(n.y)), lon = atan2(n.x, n.z)
  return y > .3 && beach(lon) > 0 && y < max(sandWidth(lon) + .25, duneLift(asin(n.y), lon) > 0 ? 9 : 0)
}
const SAND = new Color('#f3dfb0'), LIT = new Color('#faecc8'), RIPPLE = new Color('#e4c78d'), WET = new Color('#dfc48f')
/** the sand's colour: paler up the dunes with soft wind ripples, darker by the water */
export function sandColour(n, out) {
  const lat = asin(n.y), lon = atan2(n.x, n.z), x = lon * KX, y = inland(lat), h = duneLift(lat, lon)
  out.copy(SAND).lerp(LIT, min(1, h / .28))
  if (h > .03) out.lerp(RIPPLE, .34 * ss(.35, .95, sin(y * 34 + 2.2 * sin(x * 3) + x * 5)))
  return out.lerp(WET, .7 * (1 - ss(-.02, .2, y)))
}
