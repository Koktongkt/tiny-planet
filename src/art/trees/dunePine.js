// The bent pine of the sandy coast (KT, 28 December 2026): a trunk leaning away from the sea wind under flat clouds of needles.
// Same rules as ./recipes.js: room units, rooted at 0, tiers 0 close, 1 medium, 2 far, plus a cheaper `orbit` one. Needles are `leaf`
// parts. This file loads with the dunes (world/DuneCoast.jsx), so the tree stays out of the startup chunk.
import * as THREE from 'three'
import { defineProp } from '../../props/kit.js'
import { SPHS } from '../vegetation/recipes.js'

const PAL = { bark: '#a8734f', root: '#94623f', n0: '#5f9a63', n1: '#4d8757', n2: '#7fb374', n3: '#94c281' }
const BIG = [new THREE.SphereGeometry(1, 13, 8), SPHS[1], SPHS[2]], SMALL = [SPHS[1], SPHS[2]]
const LIMB = [9, 6, 5].map(n => new THREE.CylinderGeometry(.8, 1, 1, n, 1, true).translate(0, .5, 0))
const TRUNK = [[0, -.02, 0], [.03, .2, 0], [.12, .42, .01], [.28, .62, 0], [.47, .76, 0]]
const PADS = [[.56, .84, 0, .27], [.3, .93, -.09, .2], [-.1, .65, .07, .15], [.82, .76, .05, .16]]
const UP = new THREE.Vector3(0, 1, 0), ONE = new THREE.Vector3(1, 1, 1), { sin, cos } = Math

function limb(k, o, from, to, r) {
  const a = new THREE.Vector3(...from), d = new THREE.Vector3(...to).sub(a), turn = new THREE.Quaternion().setFromUnitVectors(UP, d.clone().normalize())
  k.within(new THREE.Matrix4().compose(a, turn, ONE), () => k.add(LIMB[o.tier], [0, 0, 0], 'bark', { scale: [r, d.length() * 1.06, r], shade: .15 }))
}
// a cloud of needles: a flat pad with soft puffs round it and a lit one on top
function pad(k, o, [x, y, z, r], s) {
  const puff = (g, p, c, scale, hi = .22) => k.add(g, p, 'n' + c, { scale, hi, shade: .2, leaf: true })
  puff(o.orbit ? SPHS[3] : BIG[o.tier], [x, y, z], s % 2, [r, r * .42, r * .86])
  if (o.orbit) return
  if (o.tier < 2) for (let i = 0; i < 6; i++) { const a = i * 1.05 + s, q = r * .62; puff(SMALL[o.tier], [x + sin(a) * q, y + r * (.06 + .05 * sin(i * 3 + s)), z + cos(a) * q * .86], (i + s) % 3, [r * .46, r * .33, r * .44]) }
  puff(SPHS[o.tier + 1], [x - r * .08, y + r * .26, z], 2 + s % 2, [r * .52, r * .28, r * .48], .25)
}
defineProp('treeDunePine', { name: 'Bent dune pine', size: [1.15, 1.05, .55], tags: ['outdoor', 'plant', 'tree'], pal: PAL, opts: { tier: 0, shadow: false } }, (k, o) => {
  for (let i = 0; i < 4; i++) limb(k, o, TRUNK[i], TRUNK[i + 1], .058 - i * .009)
  if (o.tier < 2) {
    limb(k, o, [.1, .38, 0], [-.08, .58, .06], .024); limb(k, o, [.26, .6, 0], [.3, .8, -.1], .024)
    for (let i = 0; i < 4; i++) k.add(SPHS[2], [sin(i * 1.6) * .05, .01, cos(i * 1.6) * .05], 'root', { scale: [.035, .025, .06], rot: [0, i * 1.6, 0] })
  }
  PADS.forEach((p, s) => pad(k, o, p, s))
})
