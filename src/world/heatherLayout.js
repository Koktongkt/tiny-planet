// The heather rocks on the open lawn down from the rice farm's hut, beside the forest (KT, 27 December 2026). Pure layout, no shared rnd(): x and y are
// world units east and north of the middle. App.jsx registers the blockers at startup, so keep this small. HeatherRocks.jsx draws it and
// heatherFlora.js holds the plants. Guide: docs/heather-rocks.md.
import { R, dir } from '../world.js'
import { HOME_S, inFrame, site } from './site.js'

export const HEATH = dir(.567, 1.438)
export const heathPoint = site(HEATH)
export { HOME_S }

// ---- the stones: x, y, turn, size. The two tall stacks can be climbed. ----
const stones = (list, id, r) => list.map(([x, y, spin, s], i) => ({ i, id, x, y, spin, s: s * HOME_S, n: heathPoint(x, y), r: r * HOME_S * s }))
export const TORS = stones([[-.25, .25, .04, 1.05], [-.8, 1.7, 6.1, .72]], 'heathTor', .37)
export const STACKS = stones([[.95, .7, 1.6, .95], [-1.35, -.3, 2.4, 1], [.7, -.7, .5, .68], [1.5, -.3, 4, .8]], 'heathStack', .25)
// The way up a tall stack, room units in its own frame: x, z, how high its top is, how far it reaches. The last one is the top.
export const CLIMB = [[.56, .2, .2, .19], [.48, -.24, .42, .19], [.08, -.42, .67, .19], [.02, 0, .945, 0]]
export const WAYS = TORS.map(t => CLIMB.map(([x, z, top, r]) => ({ n: inFrame(t, x, z, t.s), top: top * t.s, r: r * t.s })))

export const GORSE = [[1.88, .16, .95], [-2.05, -.75, 1.05], [1.65, -.85, .9], [-1.5, 1.05, .85]].map(([x, y, s]) => ({ x, y, s, n: heathPoint(x, y), spin: x * 9, r: .15 * HOME_S * s }))
const TRUNK = { treePuffy: .075, treeFir: .07 }
export const HEATH_TREES = [['treeFir', .45, 2.1, .65], ['treeFir', .85, 2.35, .5], ['treeFir', 1.95, -1.3, .55], ['treePuffy', -1.35, 2.15, .5]]
  .map(([id, x, y, s]) => ({ id, x, y, s: s * HOME_S, spin: x * 5, n: heathPoint(x, y), r: TRUNK[id] * HOME_S * s }))

const round = (list, what) => list.map(t => ({ n: t.n, r: t.r / R, what: what ?? t.id }))
export const HEATH_BLOCKERS = [...round(TORS), ...WAYS.flatMap(way => round(way.slice(0, 3), 'heathStep')), ...round(STACKS), ...round(GORSE, 'gorse'), ...round(HEATH_TREES)]
