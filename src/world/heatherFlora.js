// What grows round the heather rocks (heatherLayout.js): drifts of heather and bluebells, what she picks, and the ferns and grass for the
// vegetation layer. No shared rnd(). Kept apart from the layout, which App.jsx needs at startup for the blockers.
import { R } from '../world.js'
import { insideBlocker } from './blockers.js'
import { HEATH_BLOCKERS, TORS, WAYS, heathPoint } from './heatherLayout.js'

const { sin, cos, sqrt, abs } = Math
// ---- what she picks; a number is its place in the save, so add new ones at the end ----
const spots = (list) => list.map(([x, y, s = 1], i) => ({ i, x, y, s: s * (.95 + .1 * sin(i * 2.7)), spin: i * 2.4, n: heathPoint(x, y) }))
export const SPRIGS = spots([[-.62, -.62], [.6, -.04], [-1.2, .4], [1.02, .12], [-1.62, -.9], [.9, -1.2]])
export const CLOUDBERRIES = spots([[-.78, -.2], [-1, .62], [1.22, 1], [-1.7, .12], [1.12, -.95], [-.05, 1.35]])
export const WHITES = spots([[.3, -1.02], [1.58, .28], [-1.85, .55], [.35, 1.2], [-.72, .86]]) // one of them is in flower each day

// ---- drifts: x, y, half length, half width, turn, how many ----
const HEATHER = [[-.45, -.85, .85, .24, .12, 16], [.62, .2, .35, .34, .6, 10], [-1, .22, .5, .28, -.5, 11], [1, .12, .42, .22, 1.1, 8], [-1.5, -.78, .45, .22, .3, 9], [-.45, 1.05, .6, .24, .1, 12], [1.2, -.75, .5, .24, .35, 10], [-1.72, .55, .35, .25, 1, 9]]
const BLUEBELLS = [[-.65, -1.2, .8, .18, .1, 14], [.45, -1.3, .6, .18, .05, 11], [1.4, .35, .3, .3, .3, 7], [-1.7, -1.2, .45, .2, .2, 9], [.15, 1, .4, .2, .1, 8]]
const PICKED = [...SPRIGS, ...CLOUDBERRIES, ...WHITES]
// she steps up from the open grass in front of each stack's first stone
const doorstep = TORS.map((t, i) => WAYS[i][0].n.clone().multiplyScalar(2).sub(t.n).normalize())
function drift(list, room) {
  const out = []; let i = 0
  for (const [x, y, a, b, turn, n] of list) for (let j = 0; j < n; j++) {
    const g = j * 2.4 + x * 5, q = sqrt((j + .5) / n), u = sin(g) * a * q, v = cos(g) * b * q, X = x + u * cos(turn) - v * sin(turn), Y = y + u * sin(turn) + v * cos(turn), p = heathPoint(X, Y); i++
    if (insideBlocker(p, { grow: room, list: HEATH_BLOCKERS }) || PICKED.some(s => Math.hypot(s.x - X, s.y - Y) < .15) || doorstep.some(d => d.angleTo(p) * R < .2)) continue
    out.push({ i, x: X, y: Y, n: p, spin: i * 1.7, s: .8 + .4 * abs(sin(i * 3.7)) })
  }
  return out
}
/** mostly lilac with a pink clump here and there (KT's pick); the white ones are for finding */
export const heatherDrifts = () => drift(HEATHER, .06).map(p => ({ ...p, pink: p.i % 6 === 2 }))
export const bluebellDrifts = () => drift(BLUEBELLS, .06)

export const PEBBLES = [[-.9, -.9], [.85, .02], [.1, -1.4], [-1.8, -.5], [.6, 1.25], [1.3, -1.4]].map(([x, y], i) => ({ x, y, seed: i, spin: x * 9, s: 1.1, n: heathPoint(x, y) }))
/** ferns and grass for the vegetation layer: [{ id, n, s }] */
export const HEATH_PLANTS = [
  [-.95, .62, 'vegFern'], [.4, .85, 'vegFern'], [-1.72, .35, 'vegFern'], [1.35, -.62, 'vegFern'], [.15, -.95, 'vegTallGrass'], [-.4, 1.62, 'vegFern'], [-1.95, -.6, 'vegTallGrass'], [2.02, -.5, 'vegFern'], [-.15, -1.55, 'vegGrass'], [1.05, 1.25, 'vegTallGrass'],
].map(([x, y, id]) => ({ id, n: heathPoint(x, y), s: 1.35 }))
