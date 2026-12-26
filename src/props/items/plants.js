// Her indoor plants, and the pot, soil and flowers they share. Room units, front = +z, base on y = 0.
// `part` splits a plant for the cottage: 'pot' stays put, 'leaves' bend with the watering (src/home/leafBend.js).
import * as THREE from 'three'
import { defineProp as define } from '../kit.js'
const defineProp = (id, meta, build) => define(id, { ...meta, fit: true }, build) // small round parts get light shapes (kit.js)

const PI = Math.PI, LO = [8, 6]
const TAU = PI * 2

/** a round-bellied pot on a saucer: rolled lip, then a mound of dark crumbly soil with two pebbles and a tuft of moss */
export function pot(k, r, h, o = {}) {
  if (o.saucer !== false) k.pill([r * 1.08, 0.012], [0, 0.006, 0], 'potRim', { bevel: 0.45 })
  k.pill([r, h - 0.006], [0, h / 2 + 0.003, 0], 'pot', { bevel: 0.32, belly: 0.13, taper: 0.1 })
  k.ring(r * 1.03, r * 0.15, [0, h * 0.97, 0], 'potRim', { rot: [PI / 2, 0, 0] })
  k.dome([r * 0.95, r * 0.24, r * 0.95], [0, h * 0.93, 0], 'soil', { out: false, hi: 0.1, shade: 0.25 })
  const on = (a, d, size, c) => k.ball(size, [Math.sin(a) * d * r, h * 0.93 + r * 0.24 * Math.sqrt(1 - (d / 0.95) ** 2) + size[1] * 0.3, Math.cos(a) * d * r], c, { out: false, lo: LO, rot: [0, a, 0] })
  for (let i = 0; i < 9; i++) { const s = r * (0.075 + (i % 3) * 0.02); on(i * 2.4 + 0.5, 0.36 + (i % 4) * 0.13, [s, s * 0.7, s], i % 3 ? 'crumb' : 'soilDark') }
  on(0.55, 0.7, [r * 0.15, r * 0.1, r * 0.12], 'pebble'); on(0.95, 0.62, [r * 0.1, r * 0.075, r * 0.09], 'cream')
  for (const [a, d, s] of [[-0.75, 0.62, 0.17], [-0.45, 0.72, 0.13], [-1.05, 0.74, 0.12]]) on(a, d, [r * s, r * s * 0.7, r * s], 'moss')
}
export const POT_PAL = { pot: 'pot', potRim: 'potRim', soil: '#7d5236', soilDark: '#63402a', crumb: '#94664a', pebble: '#d9cdc2', moss: '#8fbf56' }

/** a flower with eight separate petals and a button eye, tipped by `tilt` toward angle `a` */
export function bloom(k, pos, r, petal = 'white', eye = 'quilt', a = 0, tilt = 0) {
  k.within(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(tilt, a, 0, 'YXZ')).setPosition(...pos), () => {
    for (let i = 0; i < 8; i++) { const t = i / 8 * TAU; k.ball([r * 0.21, r * 0.1, r * 0.33], [Math.sin(t) * r * 0.62, r * 0.05, Math.cos(t) * r * 0.62], petal, { rot: [-0.22, t, 0], order: 'YXZ', out: false, lo: LO, shade: 0.24 }) }
    k.ball([r * 0.31, r * 0.2, r * 0.31], [0, r * 0.1, 0], eye, { out: false, lo: [10, 6] })
  })
}
// one plump leaf with a pale rib down the middle
function ribbed(k, pos, l, a, e, name, o = {}) {
  k.leaf(pos, l, a, e, name, o)
  k.within(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(PI / 2 - e, a, o.roll || 0, 'YXZ')).scale(new THREE.Vector3(l, l, l)).setPosition(...pos), () => {
    for (const [y, z, s, t] of [[0.34, -0.046, 0.2, 0.08], [0.68, -0.005, 0.17, 0.17]]) k.ball([0.022, s, 0.014], [0, y, z], 'leafLight', { rot: [t, 0, 0], out: false, lo: [6, 5] }) })
}

// mark which way the next leaf hangs when the plant is thirsty (only for plants whose leaves move)
const lean = (k, o, a, give) => { if (o.part === 'leaves') k.hinge = [Math.sin(a), Math.cos(a), give] }

defineProp('plant', { name: 'Pothos', size: [0.22, 0.24, 0.22], tags: ['plant', 'outdoor'], pal: { ...POT_PAL, leaf: 'leaf' } }, (k, o) => {
  if (o.part !== 'leaves') pot(k, 0.068, 0.11)
  if (o.part === 'pot') return
  for (let i = 0; i < 9; i++) { const a = i * 2.39996 + 0.3, up = i < 3; lean(k, o, a, up ? 0.6 : 1); k.leaf([Math.sin(a) * 0.016, 0.115 + (up ? 0.022 : 0), Math.cos(a) * 0.016], (up ? 0.1 : 0.092) + (i % 3) * 0.008, a, up ? 1.05 : 0.5 + (i % 2) * 0.16, i % 3 === 0 ? 'leafLight' : 'leaf', { roll: Math.sin(i * 1.7) * 0.25 }) }
  lean(k, o, 0, 0)
  for (const [a, len, n] of [[0.6, 0.15, 4], [2.4, 0.11, 3], [-1.3, 0.19, 5]]) k.vine([Math.sin(a) * 0.07, 0.118, Math.cos(a) * 0.07], a, len, n, 0.075)
})

defineProp('bigPlant', { name: 'Leafy floor plant', size: [0.34, 0.48, 0.34], tags: ['plant'], pal: { ...POT_PAL, leaf: 'leaf', stem: 'leafDark' } }, (k, o) => {
  if (o.part !== 'leaves') pot(k, 0.1, 0.15)
  if (o.part === 'pot') return
  // stems rise apart out of the soil and arch over, tall leaves in the middle and low ones round the outside
  const tier = [[3, 0.02, 0.255, 0.045, 1.05, 0.12, 0.2], [5, 0.036, 0.175, 0.075, 0.62, 0.128, 0.75], [5, 0.05, 0.085, 0.082, 0.3, 0.108, 1.35]]
  let n = 0
  for (const [count, r0, h, r1, e, l, turn] of tier) for (let i = 0; i < count; i++, n++) {
    const a = turn + i / count * TAU + Math.sin(n * 2.1) * 0.12, up = h * (1 + Math.sin(n * 1.7) * 0.1), s = Math.sin(a), c = Math.cos(a), at = t => new THREE.Vector3(s * (r0 + (r1 - r0) * t * t), 0.15 + up * (1.25 * t - 0.25 * t * t), c * (r0 + (r1 - r0) * t * t))
    lean(k, o, a, h > 0.2 ? 0.5 : 1)
    for (let j = 0; j < 3; j++) { const p = at(j / 3), q = at((j + 1) / 3), d = q.clone().sub(p), len = d.length(); k.stick([0.0062, len + 0.011], p.clone().add(q).multiplyScalar(0.5).toArray(), 'stem', { rot: [Math.acos(d.y / len), a, 0], order: 'YXZ', out: false }) }
    ribbed(k, at(0.98).toArray(), l, a, e, n % 3 === 0 ? 'leafLight' : 'leaf', { w: 0.84, roll: Math.sin(n * 1.3) * 0.18 })
  }
})

const STEMS = [[0, 0, 0.115, 0.036, 0], [0.4, 0.052, 0.085, 0.032, 1], [1.75, 0.05, 0.1, 0.034, 0], [2.95, 0.052, 0.075, 0.03, 2], [4.1, 0.05, 0.1, 0.034, 1], [5.3, 0.052, 0.08, 0.032, 0]]
defineProp('flowerPot', { name: 'Daisy pot', size: [0.17, 0.2, 0.17], tags: ['plant', 'outdoor'], pal: { ...POT_PAL, leaf: 'leaf', p0: 'white', p1: '#f9bccb', p2: '#ffdf8a' } }, (k, o) => {
  if (o.part !== 'leaves') pot(k, 0.065, 0.1)
  if (o.part === 'pot') return
  for (let i = 0; i < 7; i++) { const a = i * 2.39996; lean(k, o, a, 0.7); k.leaf([Math.sin(a) * 0.01, 0.102, Math.cos(a) * 0.01], 0.056 + (i % 3) * 0.006, a, 0.5 + (i % 2) * 0.2, i % 3 ? 'leaf' : 'leafLight', { roll: Math.sin(i * 1.7) * 0.3 }) }
  for (const [a, r, h, size, c] of STEMS) { const s = Math.sin(a), z = Math.cos(a), tilt = r ? 0.5 : 0.12; lean(k, o, a, r ? 1 : 0.35)
    k.stick([0.0032, h + 0.01], [s * r * 0.55, 0.1 + h / 2, z * r * 0.55], 'leafDark', { rot: [r ? Math.atan2(r * 0.9, h) : 0, a, 0], order: 'YXZ', out: false })
    bloom(k, [s * r, 0.103 + h, z * r], size, 'p' + c, c === 2 ? 'orange' : 'quilt', a, tilt) }
})
