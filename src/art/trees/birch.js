// The birch grove's three trees (KT, 26 December 2026): white bark with dark bands, and spring-green puffs in the house style.
//   treeBirch       slim, one tall egg-shaped crown
//   treeBirchCloud  little clouds on short branches, the white trunk showing between them
//   treeBirchTwin   two trunks from one foot under a loose, drooping crown
// Same rules as ./recipes.js: room units, rooted at 0, tiers 0 close, 1 medium, 2 far, plus a cheaper `orbit` one. Crown puffs are
// `leaf` parts. This file loads with the grove (world/BirchGrove.jsx), so the trees stay out of the startup chunk.
import * as THREE from 'three'
import { defineProp } from '../../props/kit.js'
import { SPHS } from '../vegetation/recipes.js'

export const BIRCH_IDS = ['treeBirch', 'treeBirchCloud', 'treeBirchTwin']
const PAL = { bark: '#f3ebdc', band: '#5d4a42', root: '#d9cbb6', leaf: '#a9cc52', leaf2: '#90b944', leaf3: '#c6dd74' }
const PUFF = [new THREE.SphereGeometry(1, 14, 10), SPHS[1], new THREE.SphereGeometry(1, 6, 4)]
const SMALL = SPHS.slice(1)
const PROFILE = [[.98, 0], [1.12, .012], [.93, .1], [.84, .4], [.6, 1]]
const TUBE = [12, 8, 6].map(n => new THREE.LatheGeometry(PROFILE.map(p => new THREE.Vector2(...p)), n))
const ORBIT_TUBE = new THREE.CylinderGeometry(.6, 1, 1, 5, 1, true).translate(0, .5, 0)
const ARM = [8, 6].map(n => new THREE.CylinderGeometry(.5, 1, 1, n).translate(0, .5, 0))
// a dark dash: a flat arc that hugs the trunk and runs out to a point at both ends (radius 1, half a unit tall before scaling)
const dash = (arc, around, segments) => {
  const g = new THREE.TorusGeometry(1, .1, around, segments, arc).rotateX(Math.PI / 2).rotateY(Math.PI / 2 + arc / 2), p = g.attributes.position, uv = g.attributes.uv
  for (let i = 0; i < p.count; i++) {
    const a = Math.atan2(p.getX(i), p.getZ(i)), thin = Math.sqrt(1 - Math.abs(uv.getX(i) * 2 - 1) ** 3), x = Math.sin(a), z = Math.cos(a)
    p.setXYZ(i, x + (p.getX(i) - x) * thin, p.getY(i) * thin * 5, z + (p.getZ(i) - z) * thin)
  }
  return g // the arc's own normals: a point has no face to take one from
}
const LONG = [dash(2.5, 5, 8), dash(2.5, 4, 5), dash(2.5, 3, 3)], SHORT = [dash(1.35, 5, 5), dash(1.35, 4, 3), dash(1.35, 3, 2)]
const UP = new THREE.Vector3(0, 1, 0), ONE = new THREE.Vector3(1, 1, 1)
// the trunk's radius at height t (0 the foot, 1 the top), as PROFILE draws it
const girth = t => t < .1 ? 1 : t < .4 ? .93 - (t - .1) * .3 : .84 - (t - .4) * .4
const jitter = (i, seed) => .9 + .2 * (((Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453) % 1 + 1) % 1)

function stem(k, o, H, r, { seed = o.seed, x = 0, z = 0, lean = 0 } = {}) {
  const frame = new THREE.Matrix4().makeRotationY(o.seed).setPosition(x, 0, z).multiply(new THREE.Matrix4().makeRotationZ(lean))
  k.within(frame, () => {
    k.add(o.orbit ? ORBIT_TUBE : TUBE[o.tier], [0, 0, 0], 'bark', { scale: [r, H, r], hi: .05, shade: .16 })
    if (o.orbit) return
    // the dark bands: long and short dashes round the trunk (every other one far away)
    for (let i = 0; i < 9; i += o.tier === 2 ? 3 : 1) {
      const t = .07 + i * .092 + .02 * Math.sin(i * 5 + seed), a = i * 2.4 + seed, R = r * girth(t)
      k.add((i % 3 ? SHORT : LONG)[o.tier], [0, t * H, 0], 'band', { scale: [R * .98, i % 3 ? .0095 : .016, R * .98], rot: [0, a, .08 * Math.sin(i * 3)], out: false, shade: 0 })
    }
    if (o.tier === 2) return
    for (let i = 0; i < 3; i++) { const a = i * 2.09 + seed
      k.add(SPHS[1 + o.tier], [Math.sin(a) * r * .9, r * .3, Math.cos(a) * r * .9], 'root', { scale: [r * .5, r * .42, r * .95], rot: [0, a, 0] }) }
  })
}
function arm(k, o, from, to, r) {
  if (o.tier === 2) return
  const a = new THREE.Vector3(...from), d = new THREE.Vector3(...to).sub(a), turn = new THREE.Quaternion().setFromUnitVectors(UP, d.clone().normalize())
  k.within(new THREE.Matrix4().compose(a, turn, ONE), () => k.add(ARM[o.tier], [0, 0, 0], 'bark', { scale: [r, d.length(), r], shade: .1 }))
}
const puff = (k, o, scale, pos, colour, small = false) => k.add(o.orbit ? SPHS[3] : (small ? SMALL : PUFF)[o.tier], pos, colour, { scale, hi: .25, shade: .22, leaf: true })
const birch = (id, name, size, seed, build) => defineProp(id, { name, size, tags: ['outdoor', 'plant', 'tree'], pal: PAL, opts: { tier: 0, seed, shadow: false } }, build)

birch('treeBirch', 'Slim birch', [.56, 1.4, .56], 1.7, (k, o) => {
  const s = o.seed
  stem(k, o, .98, .048)
  puff(k, o, [.2, .27, .2], [0, .98, 0], 'leaf')
  for (let i = 0; i < 6; i++) { const a = i * 1.047 + s, j = jitter(i, s); puff(k, o, [.115 * j, .15 * j, .115 * j], [Math.sin(a) * .155, .84 + .05 * (i % 2), Math.cos(a) * .155], i % 2 ? 'leaf2' : 'leaf') }
  for (let i = 0; i < 4; i++) { const a = i * 1.57 + .5 + s; puff(k, o, [.1, .12, .1], [Math.sin(a) * .115, 1.11, Math.cos(a) * .115], i % 2 ? 'leaf3' : 'leaf', true) }
  puff(k, o, [.1, .13, .1], [0, 1.25, 0], 'leaf3', true)
})

const CLOUDS = [[.2, .72, .7, .13], [.21, .84, 2.1, .14], [.2, .95, 3.9, .135], [.16, 1.08, 5.2, .125], [.07, 1.23, 1, .15]] // out, up, bearing, size
birch('treeBirchCloud', 'Cloudy birch', [.7, 1.36, .7], 1, (k, o) => {
  const s = o.seed
  stem(k, o, 1.12, .047)
  CLOUDS.forEach(([out, y, bearing, r], i) => {
    const a = bearing + s, x = Math.sin(a) * out, z = Math.cos(a) * out
    if (i < 4) arm(k, o, [0, y - .17, 0], [x * .9, y - .02, z * .9], .017)
    puff(k, o, [r * 1.12, r * .82, r * 1.12], [x, y, z], i % 2 ? 'leaf2' : 'leaf')
    for (let j = 0; j < 4; j++) {
      if (o.tier === 2 && j % 2) continue
      const b = j * 1.57 + a, w = r * .62 * jitter(j + i * 5, s)
      puff(k, o, [w, r * .52, r * .62], [x + Math.sin(b) * r * .8, y - r * .22, z + Math.cos(b) * r * .8], j % 2 ? 'leaf2' : 'leaf', true)
    }
    puff(k, o, [r * .62, r * .5, r * .62], [x + .01, y + r * .55, z], 'leaf3', true)
  })
})

const LOOSE = [[-.09, 1.02, 0, .2, .22], [.14, .93, .04, .17, .18], [-.23, .86, .05, .12, .17], [-.13, .84, -.15, .12, .16], [-.08, .82, .17, .115, .16], [.12, .79, -.12, .115, .15], [.27, .8, .05, .11, .16], [.13, .8, .19, .11, .15]]
const LIT = [[-.1, 1.2, .02, .115], [.13, 1.07, .03, .1], [-.19, 1.08, -.05, .09], [-.02, 1.1, .13, .09]]
birch('treeBirchTwin', 'Twin birch', [.72, 1.32, .6], 2.4, (k, o) => {
  const s = o.seed, c = Math.cos(s), n = Math.sin(s), turn = (x, y, z) => [x * c + z * n, y, -x * n + z * c]
  stem(k, o, .98, .046, { x: -.03, lean: .1 }); stem(k, o, .84, .038, { seed: s + 2, x: .05, z: .01, lean: -.2 })
  LOOSE.forEach(([x, y, z, r, h], i) => puff(k, o, [r, h, r], turn(x, y, z), i % 2 ? 'leaf2' : 'leaf'))
  LIT.forEach(([x, y, z, r]) => puff(k, o, [r, r, r], turn(x, y, z), 'leaf3', true))
})
