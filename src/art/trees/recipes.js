// The world's trees in the house style: the yard's puffy tree (props/items/exterior.js puffTree) as a family, one kind
// per part of the world. Written against the prop builder (src/props/kit.js) with the vegetation kit's light spheres, so
// they share the cottage's colours, soft puffs, creamy top sheen, toon ramp and ink outline but stay cheap enough to
// draw by the hundred. Room units (the kit scales x1.25 into world units), y up, rooted at 0. Every recipe takes o.tier
// (0 close, 1 medium, 2 far) and o.seed. Crown puffs are `leaf` parts (season tint + crown wind); bark and fruit are not.
// Review: /propstudio.html?id=treePuffy (beside her, next to ?id=puffTree) or /vegstudio.html?mode=trees.
import * as THREE from 'three'
import { buildPuffCrown } from './puffCrown.js'
import { puffTreeOptions } from './puffTreeVariants.js'
import { defineProp } from '../../props/kit.js'
import { SPHS } from '../vegetation/recipes.js'

const PI = Math.PI, TAGS = ['outdoor', 'plant', 'tree']
const BARK = { bark: '#cf8a54', bark2: '#b87545' }
const hash = (i, seed) => ((Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453) % 1 + 1) % 1
// Keep the lobe edges rounded even on the phone's near tier. Puffy broadleaves
// have the most exposed lobes, so spend a few more segments on those crowns.
const PUFF = [[9, 6], [8, 5], [6, 4]].map(([w, h]) => new THREE.SphereGeometry(1, w, h))
const BROADLEAF = [new THREE.SphereGeometry(1, 10, 7), SPHS[1], PUFF[2]]
// Orbit trees cover a few pixels. Retain the crown layout using cheaper lobes.
const crownSphere = (o, tiers = PUFF) => o.orbit ? SPHS[3] : tiers[o.tier]
function puff(k, o, r, pos, name, i, extra = {}) {
  const j = 0.88 + 0.24 * hash(i, o.seed), rr = Array.isArray(r) ? r.map(v => v * j) : [r * j, r * j * 0.94, r * j]
  return k.add(crownSphere(o), pos, name, { hi: 0.25, shade: 0.22, leaf: true, ...extra, scale: rr })
}
// light bark parts: an open tapered tube (the crown hides its top), squashed-sphere root flares, thin tube arms
const TUBE = [10, 8, 6].map(n => new THREE.LatheGeometry([
  new THREE.Vector2(0.91, 0), new THREE.Vector2(1, 0.045),
  new THREE.Vector2(0.85, 0.22), new THREE.Vector2(0.62, 1),
], n))
const ORBIT_TUBE = new THREE.CylinderGeometry(0.62, 1, 1, 5, 1, true).translate(0, 0.5, 0)
const ARM = [8, 6, 5].map(n => new THREE.CylinderGeometry(0.55, 1, 1, n, 1, false).translate(0, 0.5, 0)) // closed: no hole at a tip
// the yard tree's trunk: tapered, with root flares and branch arms up into the crown (fewer bits far away)
// top: how high the tube runs (up into the crown's core, hidden by the puffs, so no tier ever shows a floating crown)
function trunk(k, o, H, R = 0.07, lean = 0, arms = 2, roots = 3, top = H) {
  k.add(o.orbit ? ORBIT_TUBE : TUBE[o.tier], [0, 0, 0], 'bark', { scale: [R, Math.max(H, top), R], rot: [0, 0, lean], hi: 0.04, shade: 0.25 })
  if (o.tier === 2) return
  for (let i = 0; i < roots; i++) { const a = i * (PI * 2 / roots) + o.seed
    k.add(SPHS[2 + Math.min(1, o.tier)], [Math.sin(a) * R * 0.95, R * 0.45, Math.cos(a) * R * 0.95], 'bark2', { scale: [R * 0.55, R * 0.45, R * 1.05], rot: [0, a, 0], shade: 0.2 }) }
  // arms grow from 0.7 H up into the lower crown (between the trunk top and the crown's core), steep enough to stay inside it
  const reach = H + 0.6 * (Math.max(H, top) - H) + 0.03, L = (reach - H * 0.7) / 0.85
  for (let i = 0; i < arms; i++) { const s = i % 2 ? 1 : -1, a = i * 2.4 + o.seed
    k.add(ARM[o.tier], [Math.sin(lean) * -H * 0.7 + Math.sin(a) * R * 0.3, H * 0.7, Math.cos(a) * R * 0.3], 'bark', { scale: [R * 0.42, L, R * 0.42], rot: [Math.cos(a) * 0.3 * s, 0, -s * 0.45], hi: 0.04 }) }
}
// a crown of rings: [[count, ringR, y, size, colours...], ...] round (0, cy, 0); far tier thins rings of 7+
function crown(k, o, cy, C, rings, top) {
  let i = 0
  for (const [n, rr, y, sz, ...cols] of rings) for (let j = 0; j < n; j++, i++) {
    if (o.tier === 2 && n >= 7 && j % 2) continue // far away: thin only the big rings (small rings would leave holes)
    const a = j / n * PI * 2 + o.seed + y * 3
    puff(k, o, C * sz, [Math.sin(a) * C * rr, cy + C * y, Math.cos(a) * C * rr], cols[j % cols.length], i)
  }
  if (top) puff(k, o, C * top[1], [0, cy + C * top[0], 0], top[2], i)
}
const tree = (id, name, size, pal, opts, build) => defineProp(id, { name, size, tags: TAGS, pal: { ...BARK, ...pal }, opts: { tier: 0, seed: 1, shadow: false, ...opts } }, build)

// Preserve the world placement IDs for saved layouts and seasonal behaviour.
function worldPuff(id, dimensions, h, crown, variant) {
  const { pal, crownWidth, crownHeight } = puffTreeOptions(variant)
  tree(id, 'Puffy tree', dimensions, pal, { h, crown, crownWidth, crownHeight }, (k, o) => {
    trunk(k, o, o.h, 0.07, 0, 2, 3, o.h + o.crown * 0.7)
    buildPuffCrown(o, (scale, pos, colour) => {
      k.add(crownSphere(o, BROADLEAF), pos, colour, { scale, hi: 0.25, shade: 0.22, leaf: true })
    })
  })
}
worldPuff('treePuffy', [0.7, 1.05, 0.7], 0.44, 0.32, {})
worldPuff('treeSakura', [0.72, 1.0, 0.72], 0.40, 0.34, { foliage: 'sage', bark: 'weathered' })
worldPuff('treeMaple', [0.62, 1.15, 0.62], 0.5, 0.28, { shape: 'upright', foliage: 'honey' })
worldPuff('treeChestnut', [0.82, 1.0, 0.82], 0.4, 0.38, { shape: 'spreading', foliage: 'fern', bark: 'chestnut' })
// A squat orange fruit with a four-pointed cap. Share the cap mesh across fruits and tiers.
const calyx = new THREE.BufferGeometry()
const points = []
for (let i = 0; i < 4; i++) {
  const a = i * PI / 2, sin = Math.sin(a), cos = Math.cos(a)
  points.push(-cos * 0.20, 0, sin * 0.20, sin * 0.8, -0.19, cos * 0.8, cos * 0.20, 0, -sin * 0.20)
}
calyx.setAttribute('position', new THREE.Float32BufferAttribute(points, 3))
calyx.computeVertexNormals()
const persimmonStem = new THREE.CylinderGeometry(0.7, 1, 1, 4, 1, true).translate(0, 0.5, 0)
const fruitTiers = [SPHS[2], SPHS[3], new THREE.OctahedronGeometry(1)]
const persimmonPalette = puffTreeOptions({ foliage: 'fern', bark: 'chestnut' }).pal
tree('treePersimmon', 'Persimmon', [1.02, 1.08, 1.02], persimmonPalette,
  { h: 0.48, crown: 0.36, seed: 0.3, crownWidth: 1.19, crownHeight: 0.88 }, (k, o) => {
    trunk(k, o, o.h, 0.07, 0, 2, 3, o.h + o.crown * 0.7)
    let lobe = 0
    buildPuffCrown(o, (scale, pos, colour) => {
      const i = lobe++
      k.add(crownSphere(o), pos, colour, { scale, hi: 0.25, shade: 0.22, leaf: true })
      if (![1, 2, 3, 4, 5, 6, 7, 8, 11, 12].includes(i)) return
      if (o.tier === 2 && i % 3 === 0) return
      const [x, y, z] = pos, [rx, ry, rz] = scale
      const angle = Math.atan2(x, z), reach = i >= 8 ? 1.06 : 0.93
      const px = x + Math.sin(angle) * rx * reach, pz = z + Math.cos(angle) * rz * reach
      const py = y - ry * (i >= 8 ? 0.24 : 0.71) - 0.012
      const r = i % 3 === 0 ? 0.047 : 0.054
      k.add(fruitTiers[o.tier], [px, py, pz], i % 3 === 0 ? '#e47b34' : '#dc6728',
        { scale: [r, r * 0.79, r], hi: 0.19, out: false })
      if (o.tier < 2) {
        const top = py + r * 0.81
        k.add(calyx, [px, top, pz], '#556e33', { scale: [r, r, r], rot: [0, angle, 0], out: false })
        k.add(persimmonStem, [px, top, pz], '#785032', { scale: [0.0048, 0.034, 0.0048], out: false })
      }
    })
  })
// rounded fir: three soft stacked tiers, deeper blue-green (peak, cliff, forest edges)
tree('treeFir', 'Rounded fir', [0.62, 1.2, 0.62], { leaf: '#5f9a5a', leaf2: '#4f8a55', leaf3: '#72aa66' }, { h: 0.16, crown: 0.3 }, (k, o) => {
  const H = o.h, C = o.crown
  trunk(k, o, H + 0.1, 0.05, 0, 0, 3, C * 2.2)
  // A continuous centre joins the scalloped tiers at every mesh resolution.
  k.add(crownSphere(o), [0, C * 1.79, 0], 'leaf', { leaf: true, scale: [C * 0.51, C * 1.25, C * 0.51] })
  crown(k, o, 0, C, [[5, 0.69, 1.02, 0.52, 'leaf2', 'leaf'], [4, 0.47, 1.75, 0.50, 'leaf', 'leaf3'], [3, 0.24, 2.43, 0.45, 'leaf3', 'leaf']], [2.99, 0.39, 'leaf3'])
})
// salt-bent pine: a leaning trunk and two or three flat cloud puffs (harbour, coast)
tree('treePine', 'Salt-bent pine', [0.8, 1.1, 0.7], { leaf: '#5e9654', leaf2: '#4f8649', leaf3: '#6fa862' }, { h: 0.62, crown: 0.36 }, (k, o) => {
  const H = o.h, C = o.crown, lean = 0.28
  trunk(k, o, H, 0.055, -lean, 0, 3, H + C * 0.12)
  const tx = Math.sin(lean) * H, ty = Math.cos(lean) * H
  const clouds = [[tx + C * 0.10, ty + C * 0.15, 0, 1], [tx - C * 0.61, ty - C * 0.27, C * 0.26, 0.83], [tx + C * 0.75, ty - C * 0.36, -C * 0.16, 0.72]]
  const start = [tx * 0.76, ty * 0.76, 0]
  const up = new THREE.Vector3(0, 1, 0)
  clouds.forEach(([x, y, z, size], i) => {
    const arm = new THREE.Vector3(x - start[0], y - start[1], z)
    const rotation = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(up, arm.clone().normalize()))
    k.add(ARM[o.tier], start, 'bark', { scale: [0.031, arm.length(), 0.031], rot: [rotation.x, rotation.y, rotation.z], hi: 0.04 })
    const r = C * size
    puff(k, o, [r * 0.59, r * 0.31, r * 0.51], [x, y, z], 'leaf3', i)
    const lobes = o.tier === 2 ? 2 : 3
    for (let j = 0; j < lobes; j++) {
      const a = j / lobes * PI * 2 + i + o.seed
      puff(k, o, [r * 0.40, r * 0.24, r * 0.37], [x + Math.sin(a) * r * 0.32, y - r * 0.05, z + Math.cos(a) * r * 0.30], j % 2 ? 'leaf2' : 'leaf', i * 3 + j + 3)
    }
  })
})
// camphor: a broad, spreading crown on a thick rooted trunk, darker greens (the forest)
tree('treeCamphor', 'Camphor', [1.4, 1.75, 1.4], { leaf: '#5f9e48', leaf2: '#4f8a42', leaf3: '#6fae52' }, { h: 0.95, crown: 0.6 }, (k, o) => { // the canopy starts ~1.0 world up: the follow camera passes under it
  const H = o.h, C = o.crown, cy = H + C * 0.3
  trunk(k, o, H, 0.1, 0, 3, 5, cy)
  crown(k, o, cy, C, [[1, 0, 0.2, 0.75, 'leaf'], [9, 0.85, -0.05, 0.42, 'leaf', 'leaf2'], [6, 0.5, 0.45, 0.42, 'leaf3', 'leaf']], [0.8, 0.36, 'leaf3'])
})
// giant tree: the camphor's language at giant scale (rope, streamers and torii stay in zones.jsx)
tree('treeGiant', 'Giant tree', [3.2, 3.6, 3.2], { leaf: '#5aa24f', leaf2: '#4a8a50', leaf3: '#7cc062' }, { h: 2.3, crown: 1.25, seed: 3 }, (k, o) => {
  const H = o.h, C = o.crown, cy = H + C * 0.3
  trunk(k, o, H, 0.36, 0, 5, 6, cy)
  crown(k, o, cy, C, [[1, 0, 0.25, 0.7, 'leaf'], [12, 0.9, 0, 0.36, 'leaf', 'leaf2', 'leaf3'], [8, 0.58, 0.5, 0.36, 'leaf3', 'leaf'], [4, 0.28, 0.85, 0.32, 'leaf']], [1.05, 0.3, 'leaf3'])
})
export const TREE_IDS = ['treePuffy', 'treeSakura', 'treeMaple', 'treeChestnut', 'treePersimmon', 'treeFir', 'treePine', 'treeCamphor', 'treeGiant']
