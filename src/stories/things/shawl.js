// Fuku's shawl over the back of the red reading chair, in the armchair's own frame (src/props/items/house.js). The colours are
// the story's: berries for the pink, acorns for the brown, and the flower she chose along both edges.
import * as THREE from 'three'
import { compose } from '../../props/kit.js'

export const EDGE = { sunpetal: '#f3c14e', lavender: '#b39bdc', moonleaf: '#9fd0c9' }
const X = -.03, WIDE = .172, BACK = .125, FRONT = .118, R = .053, OVER = Math.PI * R, LONG = BACK + OVER + FRONT
const ridge = x => .275 + .058 * Math.sqrt(Math.max(0, 1 - (x / .158) ** 2))
/** a point of the cloth: x across, s along it from the hem behind to the hem in front, `lift` off its middle */
function at(x, s, lift, out) {
  const y = ridge(x), loose = s < BACK ? (BACK - s) / BACK : s > BACK + OVER ? (s - BACK - OVER) / FRONT : 0
  const off = lift + loose * (.0045 * Math.sin(x * 105) + .003)
  if (s < BACK) return out.set(x, y - (BACK - s), -.11 - R - off)
  if (s > BACK + OVER) return out.set(x + loose * loose * .004, y - (s - BACK - OVER), -.11 + R + off)
  const a = (s - BACK) / R
  return out.set(x, y + Math.sin(a) * (R + off), -.11 - Math.cos(a) * (R + off))
}
const v = new THREE.Vector3()
// (x runs the other way, so the outside of the box stays the outside of the cloth)
function band(from, to, thick, wide = WIDE) {
  const g = new THREE.BoxGeometry(wide, to - from, thick, 14, Math.max(1, Math.round((to - from) / .011)), 1), p = g.attributes.position
  for (let i = 0; i < p.count; i++) { const { x, y, z } = at(X - p.getX(i), (from + to) / 2 + p.getY(i), p.getZ(i), v); p.setXYZ(i, x, y, z) }
  g.computeVertexNormals()
  return g
}
export function buildShawl(k, stripe) {
  const edge = EDGE[stripe] || EDGE.sunpetal, inch = LONG / 13
  k.add(band(0, LONG, .009), [0, 0, 0], 'wool')
  ;[edge, null, 'berry', null, 'acorn', null, 'berry', null, 'acorn', null, 'berry', null, edge].forEach((c, i) => c && k.add(band(i * inch + .002, (i + 1) * inch - .002, .0115, WIDE + .0016), [0, 0, 0], c, { out: false }))
  for (const s of [.001, LONG - .001]) for (let i = 0; i < 10; i++) { const p = at(X + (i / 9 - .5) * (WIDE - .012), s, 0, v); k.stick([.0032, .022], [p.x, p.y - .009, p.z], i % 2 ? 'wool' : edge, { rot: [0, 0, (i % 3 - 1) * .12], out: false }) }
}
export const makeShawl = stripe => compose(k => buildShawl(k, stripe), { wool: '#fbeedb', berry: '#e794a4', acorn: '#a9764e' })
