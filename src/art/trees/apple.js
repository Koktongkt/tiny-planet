// The apple orchard's trees (KT, 27 December 2026): a short warm trunk, soft green puffs and big apples nestled among them.
//   treeApple       round and low, one wide crown
//   treeAppleFork   the trunk splits into two boughs, each with its own cloud
//   treeAppleYoung  a small tree tied to a stake
// Same rules as ./recipes.js: room units, rooted at 0, tiers 0 close, 1 medium, 2 far, plus a cheaper `orbit` one. Crown puffs are
// `leaf` parts. This file loads with the orchard, so the trees stay out of the startup chunk.
import * as THREE from 'three'
import { defineProp } from '../../props/kit.js'
import { SPHS } from '../vegetation/recipes.js'

export const APPLE_IDS = ['treeApple', 'treeAppleFork', 'treeAppleYoung']
const PAL = { bark: '#b98058', root: '#a56f4b', leaf: '#93bd4c', leaf2: '#7dab45', leaf3: '#b2d162', apple: '#e2554a', blush: '#ee8557', stem: '#7a5236', sprig: '#a5cf5c', stake: '#d9b083', tie: '#f4e3c0' }
const PUFF = [new THREE.SphereGeometry(1, 14, 10), SPHS[1], new THREE.SphereGeometry(1, 6, 4)]
const TUBE = [12, 8, 6].map(n => new THREE.LatheGeometry([[1.16, 0], [1.1, .02], [.9, .16], [.78, .5], [.74, 1]].map(p => new THREE.Vector2(...p)), n))
const ORBIT_TUBE = new THREE.CylinderGeometry(.74, 1, 1, 5, 1, true).translate(0, .5, 0)
const ARM = [9, 7].map(n => new THREE.CylinderGeometry(.62, 1, 1, n).translate(0, .5, 0))
// an apple: a ball with a dimple at the top and a slightly narrow foot
const apple = (around, up) => { const g = new THREE.SphereGeometry(1, around, up), p = g.attributes.position
  for (let i = 0; i < p.count; i++) { const y = p.getY(i), r = Math.hypot(p.getX(i), p.getZ(i)), low = y < 0 ? 1 + y * .16 : 1
    p.setXYZ(i, p.getX(i) * low, y * .92 - (y > 0 ? .3 * Math.max(0, 1 - r / .5) : 0), p.getZ(i) * low) }
  g.computeVertexNormals(); return g }
const FRUIT = [apple(12, 9), apple(8, 6), SPHS[3]]
const LEAF = new THREE.SphereGeometry(1, 7, 4), STEM = new THREE.CylinderGeometry(1, 1, 1, 5, 1)
const UP = new THREE.Vector3(0, 1, 0), ONE = new THREE.Vector3(1, 1, 1)

function bough(k, o, from, to, r) {
  const a = new THREE.Vector3(...from), d = new THREE.Vector3(...to).sub(a)
  k.within(new THREE.Matrix4().compose(a, new THREE.Quaternion().setFromUnitVectors(UP, d.clone().normalize()), ONE), () => k.add(ARM[Math.min(1, o.tier)], [0, 0, 0], 'bark', { scale: [r, d.length(), r], shade: .12 }))
}
function trunk(k, o, H, r) {
  k.add(o.orbit ? ORBIT_TUBE : TUBE[o.tier], [0, 0, 0], 'bark', { scale: [r, H, r], hi: .05, shade: .2 })
  if (o.tier === 2) return
  for (let i = 0; i < 4; i++) { const a = i * 1.57 + o.seed; k.add(SPHS[1 + o.tier], [Math.sin(a) * r * .95, r * .28, Math.cos(a) * r * .95], 'root', { scale: [r * .5, r * .4, r * .9], rot: [0, a, 0] }) }
}
/** one apple with its stem and a leaf */
export function appleFruit(k, pos, r, o = { tier: 0 }, i = 0) {
  k.add(FRUIT[o.tier], pos, i % 3 === 2 ? 'blush' : 'apple', { scale: [r, r, r], rot: [.18 * Math.sin(i * 3), i, .18 * Math.cos(i * 2)], hi: .22, shade: .2, out: o.tier === 0 })
  if (o.tier) return
  k.add(STEM, [pos[0], pos[1] + r * .82, pos[2]], 'stem', { scale: [r * .075, r * .62, r * .075], out: false })
  k.add(LEAF, [pos[0] + Math.sin(i * 2) * r * .42, pos[1] + r * 1.02, pos[2] + Math.cos(i * 2) * r * .42], 'sprig', { scale: [r * .24, r * .07, r * .46], rot: [-.35, i * 2, 0], order: 'YXZ', out: false })
}
// lobes: [x, y, z, radius, colour, flatness]
function crown(k, o, lobes) {
  for (const [x, y, z, r, c, flat = .86] of lobes) k.add(o.orbit ? SPHS[3] : PUFF[o.tier], [x, y, z], c, { scale: [r, r * flat, r], hi: .25, shade: .22, leaf: true })
}
// The apples spread evenly over the crown's skin: count of them round `mid`, each where a ray
// from mid leaves the last puff in its way, between the heights low and high (sine of the ray's tilt).
function hang(k, o, lobes, mid, count, size, low = -.42, high = .55, turn = 0) {
  if (o.orbit) return
  for (let i = 0; i < count; i += o.tier === 2 ? 2 : 1) {
    const sy = low + (high - low) * ((i * .618) % 1), a = turn + i * 2.39996 + .25 * Math.sin(i * 5), d = [Math.sin(a) * Math.sqrt(1 - sy * sy), sy, Math.cos(a) * Math.sqrt(1 - sy * sy)]
    let far = 0
    for (const [x, y, z, r, , flat = .86] of lobes) { // the ray against each flattened ball
      const e = [mid[0] - x, (mid[1] - y) / flat, mid[2] - z], f = [d[0], d[1] / flat, d[2]]
      const A = f[0] ** 2 + f[1] ** 2 + f[2] ** 2, B = e[0] * f[0] + e[1] * f[1] + e[2] * f[2], C = e[0] ** 2 + e[1] ** 2 + e[2] ** 2 - r * r, q = B * B - A * C
      if (q > 0) far = Math.max(far, (-B + Math.sqrt(q)) / A)
    }
    if (far) appleFruit(k, d.map((v, j) => mid[j] + v * (far + size * .12)), size * (.92 + .16 * Math.abs(Math.sin(i * 2.3))), o, i)
  }
}
const tree = (id, name, size, seed, build) => defineProp(id, { name, size, tags: ['outdoor', 'plant', 'tree'], pal: PAL, opts: { tier: 0, seed, shadow: false } }, build)

tree('treeApple', 'Apple tree', [.86, .98, .86], .4, (k, o) => {
  trunk(k, o, .42, .075)
  if (o.tier < 2) { bough(k, o, [0, .3, 0], [.17, .5, .05], .034); bough(k, o, [0, .32, 0], [-.16, .52, -.04], .032) }
  const ring = [...Array(6)].map((_, i) => { const a = i * Math.PI / 3 + o.seed; return [Math.sin(a) * .25, .53 + .035 * Math.sin(i * 2.6), Math.cos(a) * .25, .175 + .018 * Math.sin(i * 4), i % 2 ? 'leaf2' : 'leaf'] })
  const puffs = [...ring, [0, .62, 0, .27, 'leaf'], [.13, .75, .08, .16, 'leaf3'], [-.14, .73, .06, .165, 'leaf'], [.01, .74, -.14, .16, 'leaf'], [0, .85, 0, .125, 'leaf3']]
  crown(k, o, puffs); hang(k, o, puffs, [0, .62, 0], 13, .05)
})
tree('treeAppleFork', 'Forked apple tree', [.94, 1.02, .7], 1.1, (k, o) => {
  trunk(k, o, .3, .078)
  bough(k, o, [0, .26, 0], [.25, .56, .03], .05); bough(k, o, [0, .26, 0], [-.23, .66, -.03], .048)
  const cloud = (x, y, z, s) => [[x, y, z, .185 * s, 'leaf'], [x + .15 * s, y - .03, z + .06, .14 * s, 'leaf2'], [x - .14 * s, y - .02, z + .07, .145 * s, 'leaf'], [x + .02, y - .03, z - .14 * s, .145 * s, 'leaf2'], [x + .03, y - .02, z + .15 * s, .135 * s, 'leaf'], [x - .01, y + .13 * s, z, .135 * s, 'leaf3']]
  for (const [x, y, z, s, turn] of [[.27, .62, .03, .98, 0], [-.24, .76, -.03, 1.08, 1.4]]) { const puffs = cloud(x, y, z, s); crown(k, o, puffs); hang(k, o, puffs, [x, y, z], 7, .048, -.4, .5, turn) }
})
tree('treeAppleYoung', 'Young apple tree', [.44, .74, .44], 2.1, (k, o) => {
  trunk(k, o, .4, .036)
  if (o.tier < 2) { k.stick([.014, .5], [.085, .24, .02], 'stake'); k.stick([.011, .12], [.044, .33, .01], 'tie', { rot: [0, 0, Math.PI / 2 - .1], out: false }) }
  const puffs = [[0, .47, 0, .15, 'leaf'], [.095, .45, .05, .105, 'leaf2'], [-.09, .46, .05, .11, 'leaf'], [0, .45, -.1, .105, 'leaf2'], [.01, .58, 0, .112, 'leaf3']]
  crown(k, o, puffs); hang(k, o, puffs, [0, .48, 0], 5, .038, -.35, .3, .3)
})
