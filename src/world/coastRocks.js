// The lighthouse's pale granite carried on round the rest of the sea coast: groups of one to three just off the bank, with
// uneven gaps, clear of the coves, the sea sanctuary and the harbour's own rocks (skerries). KT, 24 December 2026.
// Plain numbers, so the blocker list and the skiff's chart can read them at startup. Rows: [lat, lon, size] by group.
import { R, dir } from '../world.js'

const GROUPS = [
  [[-.828, 2.950, .291], [-.832, 3.015, .186]],
  [[-.826, -3.081, .195], [-.822, -3.037, .132], [-.820, -3.120, .079]],
  [[-.827, -2.430, .178], [-.827, -2.391, .116]],
  [[-.823, -2.286, .163], [-.822, -2.251, .099], [-.816, -2.321, .084]],
  [[-.827, -2.073, .180], [-.823, -2.107, .088], [-.827, -2.038, .085]],
  [[-.831, -1.881, .211], [-.829, -1.837, .129]],
  [[-.827, -1.182, .223], [-.831, -1.134, .125], [-.819, -1.226, .103]],
  [[-.823, -.506, .212], [-.825, -.550, .106], [-.824, -.463, .095]],
  [[-.823, -.371, .176], [-.818, -.332, .107]],
  [[-.826, -.223, .238], [-.833, -.175, .126], [-.827, -.266, .091]],
  [[-.832, .179, .263], [-.830, .127, .140], [-.821, .231, .129]],
  [[-.823, .419, .215], [-.827, .371, .130]],
  [[-.834, .598, .293]],
]
// { n, fwd, s, r }, as the harbour's skerries (harbourPlan.js)
export const coastRocks = GROUPS.flat().map(([lat, lon, s], i) => {
  const n = dir(lat, lon), fwd = dir(lat - .1, lon).projectOnPlane(n).normalize().applyAxisAngle(n, i * 1.43)
  return { n, fwd, s, r: 1.08 * s / R }
})
// in stretches of a sixth of the coast, so only the near ones are drawn
export function coastReaches() {
  const by = new Map()
  for (const rock of coastRocks) { const key = Math.floor((Math.atan2(rock.n.x, rock.n.z) + Math.PI) / (Math.PI / 3)); if (!by.has(key)) by.set(key, []); by.get(key).push(rock) }
  return [...by.values()].map(rocks => ({ rocks, n: rocks.reduce((sum, r) => sum.add(r.n), rocks[0].n.clone().multiplyScalar(0)).normalize() }))
}
