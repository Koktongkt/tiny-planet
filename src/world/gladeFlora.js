// What grows in the toadstool glade (gladeLayout.js): what she picks, flower drifts for ToadstoolGlade.jsx, ferns and grass for the vegetation layer. Its
// own seed, no shared rnd(). Kept apart from the layout, which App.jsx needs at startup for the blockers.
import { place } from '../world.js'
import { insideBlocker } from './blockers.js'
import { GLADE_BLOCKERS, HOME_S, LOGS, RING_R, STUMPS, gladePoint } from './gladeLayout.js'
import { inFrame } from './site.js'

// ---- what she picks; a number is its place in the save, so add new ones at the end ----
// shelf mushrooms on the wood's front: at the spot (room units, the piece's own frame) facing azimuth `a`
const onWood = (w, x, y, z, a) => ({ wood: w, x, y, z, a, n: inFrame(w, x, z, HOME_S * w.s) })
export const SHELVES = [onWood(LOGS[0], .06, .06, .09, 0), onWood(LOGS[1], -.1, .06, .09, 0), ...STUMPS.map(t => onWood(t, .036, .055, .104, .33))].map((s, i) => ({ ...s, i }))
export const BONNETS = [[-1.62, .16], [-.78, -.55], [.5, 1.16], [1.92, -.3], [.06, -1.6], [1.72, .72]].map(([x, y], i) => ({ i, x, y, s: 1.15 + .15 * Math.sin(i * 2.7), spin: i * 2.4, n: gladePoint(x, y) }))

const seeded = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647
// drifts: loose bands, x, y, length, bearing, flowers, [main family, second] (0 daisy, 1 cornflower, 2 buttercup)
const DRIFTS = [[1.5, .1, .7, 1.3, 14, [0, 1]], [-1.5, -.2, .8, 1.2, 18, [0, 1]], [.4, -1.4, 1.1, .1, 22, [1, 0]], [-.3, 1.25, 1, .1, 16, [0, 2]]]
/** the flowers for wildflowers() (MeadowField.jsx), on their own seed */
export function gladeFlowers() {
  const items = [], rng = seeded(97)
  for (const [x, y, length, bearing, count, families] of DRIFTS) for (let i = 0; i < count; i++) {
    const u = (rng() + rng() - 1) * length, v = (rng() + rng() - 1) * .3, c = Math.cos(bearing), s = Math.sin(bearing)
    const X = x + u * c - v * s, Y = y + u * s + v * c, family = families[rng() < .7 ? 0 : 1], size = .085 + rng() * .03, flowerScale = .75 + rng() * .3
    if (Math.hypot(X, Y) < RING_R + .25 || BONNETS.some(b => Math.hypot(b.x - X, b.y - Y) < .16)) continue // the ring's lawn stays open
    const n = gladePoint(X, Y); if (insideBlocker(n, { grow: .04, list: GLADE_BLOCKERS })) continue
    const at = place(n); items.push({ pos: at.pos, q: at.q, s: size, family, flowerScale })
  }
  return items
}
/** ferns, grass and one flower bush for the vegetation layer: [{ id, n, s }] */
export const GLADE_PLANTS = [
  [-1.5, -.02, 'vegFern'], [-1, .84, 'vegFern'], [1.72, -.12, 'vegFern'], [1, -.42, 'vegGrass'], [1.3, .92, 'vegFern'], [.1, -1.27, 'vegFern'], [1.08, -1.25, 'vegFern'], [-.9, -.78, 'vegTallGrass'], [-1.02, 1.08, 'vegGrass'],
  [-1.6, -.85, 'vegFern'], [1.9, .12, 'vegFern'], [-.42, 1.36, 'vegFern'], [1.35, -1.08, 'vegTallGrass'], [-1.98, .12, 'vegFern'], [.75, 1.2, 'vegGrass'], [-2.4, -.3, 'vegFlowerBush'],
].map(([x, y, id]) => ({ id, n: gladePoint(x, y), s: 1.375 }))
