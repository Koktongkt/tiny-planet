// Outdoor plant recipes in the house-area style: written against the chibi prop builder (src/props/kit.js) so they
// share the yard props' colours, soft round parts, creamy top sheen, toon ramp and ink outline. Room units, y up,
// rooted at y = 0 (the kit scales them into world units). Every recipe takes o.tier (0 close, 1 medium, 2 far) and its
// counts as options (leaves / lumps / flowers), which the later variation step randomises.
// Review: /propstudio.html?id=vegBush (next to her) or /vegstudio.html (lineup, meadow, tiers, yard comparison).
import * as THREE from 'three'
import { defineProp } from '../../props/kit.js'

const PI = Math.PI, TAGS = ['outdoor', 'plant', 'vegetation']
// World plants are drawn by the thousand, so every round part is a LIGHT sphere: leaves about 80 / 36 / 20 triangles at
// tiers 0 / 1 / 2 (the house props use 20 x 14 spheres, ~500 triangles each). Smooth normals keep them round at game
// distance. Big parts (bush lumps) take one level finer, so their outline stays round up close.
export const SPHS = [new THREE.SphereGeometry(1, 11, 8), new THREE.SphereGeometry(1, 8, 6), new THREE.SphereGeometry(1, 6, 4), new THREE.SphereGeometry(1, 5, 3)]
const STEMS = [new THREE.CylinderGeometry(1, 1, 1, 6, 1, true), new THREE.CylinderGeometry(1, 1, 1, 4, 1, true)]
// a ball part at a light sphere: lvl 0 finest .. 3 coarsest; by default one level below the tier (leaves)
function blob(k, tier, r, pos, name, o = {}, lvl = tier + 1) {
  return k.add(SPHS[Math.min(3, lvl)], pos, name, { ...o, scale: Array.isArray(r) ? r : [r, r, r] })
}
// one plump almond leaf from the root at `base`, length l, azimuth a (0 = +z), elevation e above the ground
function leaf(k, tier, base, l, a, e, name, w = 0.22, o = {}, lvl = tier + 1) {
  const c = Math.cos(e), s = Math.sin(e)
  return blob(k, tier, [l * w, l * 0.5, l * 0.1], [base[0] + Math.sin(a) * c * l * 0.45, base[1] + s * l * 0.48, base[2] + Math.cos(a) * c * l * 0.45], name,
    { rot: [PI / 2 - e, a, 0], order: 'YXZ', ...o }, lvl)
}
// the yard flower: five petals and an eye, facing up (tilted by `tilt` toward +z), centred at pos
function flower(k, tier, pos, r, petal, eye, o = {}) {
  const m = new THREE.Matrix4().compose(new THREE.Vector3(...pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(o.tilt || 0, o.yaw || 0, 0)), new THREE.Vector3(1, 1, 1))
  const ft = tier >= 1 ? 3 : 2 // petals and eye are small: one sphere level coarser than leaves
  k.within(m, () => {
    // the yard's petals are wider than long (they read at bush distance); o.radial makes long separate petals for close-up
    const [pw, pl, po] = o.radial ? [0.3, 0.46, 0.62] : [0.5, 0.32, 0.55]
    for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2; blob(k, tier, [r * pw, r * 0.2, r * pl], [Math.sin(a) * r * po, 0, Math.cos(a) * r * po], petal, { rot: [0, a, 0], out: false, tint: !!o.tint }, ft) }
    blob(k, tier, [r * 0.34, r * 0.24, r * 0.34], [0, r * 0.1, 0], eye, { out: false }, ft)
  })
}
const cap = (n, tier, far) => tier === 2 ? Math.min(n, far) : n

// ---------- grass: the yard's sprout, a few plump leaves (no spiky blades) ----------
function grass(k, o, L, lift) {
  const n = cap(o.leaves, o.tier, o.far)
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996 + 0.4, e = i === 0 ? 1.18 + lift : 0.78 + lift + (i % 2) * 0.14, l = i === 0 ? L : L * (0.84 - 0.05 * (i % 3))
    leaf(k, o.tier, [0, 0, 0], l, a, e, i % 2 ? 'b' : 'a')
  }
}
defineProp('vegGrass', { name: 'Grass tuft', size: [0.08, 0.06, 0.08], tags: TAGS, pal: { a: '#8dc04a', b: '#a6d35e' }, opts: { leaves: 3, far: 2, tier: 0, shadow: false } },
  (k, o) => grass(k, o, 0.062, 0))
defineProp('vegTallGrass', { name: 'Tall grass', size: [0.09, 0.1, 0.09], tags: TAGS, pal: { a: '#86bb46', b: '#a6d35e' }, opts: { leaves: 5, far: 3, tier: 0, shadow: false } },
  (k, o) => grass(k, o, 0.095, 0.12))

// ---------- fern: fronds that rise, then arch out and droop at the tip ----------
defineProp('vegFern', { name: 'Fern', size: [0.18, 0.07, 0.18], tags: TAGS, pal: { a: '#6fa84a', b: '#86b84e' }, opts: { leaves: 6, far: 4, tier: 0, shadow: false } }, (k, o) => {
  const n = cap(o.leaves, o.tier, o.far)
  for (let i = 0; i < n; i++) {
    const a = i / n * PI * 2 + 0.3, sz = 1 - 0.12 * (i % 2), c = i % 2 ? 'b' : 'a'
    // two segments along an arch: up, then out and drooping (the tip a sphere level lighter)
    const segs = [[0.055, 1.15, 0.24, o.tier + 1], [0.062, 0.12, 0.28, o.tier + 2]]
    let x = 0, y = 0
    for (const [l0, e, w, lvl] of segs) { const l = l0 * sz; leaf(k, o.tier, [Math.sin(a) * x, y, Math.cos(a) * x], l, a, e, c, w, {}, lvl); x += Math.cos(e) * l * 0.82; y += Math.sin(e) * l * 0.86 }
  }
})

// ---------- bush: the yard bush's puffy lumps in the flowering bush's brighter greens ----------
const LUMPS = [[0, 0.06, 0, 0.085, 'a'], [0.085, 0.045, 0.02, 0.066, 'b'], [-0.085, 0.045, 0.02, 0.066, 'c'], [0.02, 0.11, -0.02, 0.062, 'b'], [-0.04, 0.08, 0.05, 0.05, 'a']]
const BUSH = { a: '#86b545', b: '#9cc952', c: '#76a33b' }
const lumps = (k, o) => LUMPS.slice(0, cap(o.lumps, o.tier, 3)).forEach(([x, y, z, r, c]) => blob(k, o.tier, r, [x, y, z], c, { hi: 0.22 }, o.tier))
defineProp('vegBush', { name: 'Bush (wild)', size: [0.24, 0.16, 0.2], tags: TAGS, pal: { ...BUSH }, opts: { lumps: 5, tier: 0 } }, (k, o) => lumps(k, o))

// ---------- flowering bush: the yard's, with five-petal flowers dotted over it ----------
const SPOTS = [[-0.03, 0.15, 0.03], [0.07, 0.1, 0.05], [-0.09, 0.08, 0.05], [0.03, 0.14, -0.05], [0.1, 0.07, -0.02], [-0.06, 0.12, -0.04]]
defineProp('vegFlowerBush', { name: 'Flowering bush (wild)', size: [0.26, 0.17, 0.22], tags: TAGS,
  pal: { ...BUSH, f1: '#f7b5c8', f2: '#ffe07a', f3: '#fffaf0', eye: '#f2b33c' }, opts: { lumps: 5, flowers: 4, tier: 0 } }, (k, o) => {
  lumps(k, o)
  const n = Math.min(cap(o.flowers, o.tier, 2), SPOTS.length)
  for (let i = 0; i < n; i++) flower(k, o.tier, SPOTS[i], 0.032, ['f1', 'f2', 'f3'][i % 3], 'eye')
})

// ---------- wildflower: the yard flower on a short stem with two leaves; petals take the instance colour ----------
defineProp('vegFlower', { name: 'Wildflower', size: [0.07, 0.08, 0.07], tags: TAGS,
  pal: { petal: '#ffffff', eye: '#f2b33c', stem: '#71963e', a: '#8dc04a', b: '#9bbb52' }, opts: { leaves: 2, tier: 0, shadow: false } }, (k, o) => {
  const h = 0.062
  k.add(STEMS[o.tier ? 1 : 0], [0, h / 2, 0], 'stem', { scale: [0.0042, h, 0.0042], out: false }) // a thin open tube
  for (let i = 0; i < Math.min(o.leaves, 4); i++) leaf(k, o.tier, [0, 0.004 + i * 0.008, 0], 0.026, 1.5 + i * PI * 0.9, 0.95, i % 2 ? 'b' : 'a', 0.3)
  flower(k, o.tier, [0, h, 0], 0.03, 'petal', 'eye', { tilt: 0.35, tint: true, radial: true })
})
