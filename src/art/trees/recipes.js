// The world's trees in the house style: the yard's puffy tree (props/items/exterior.js puffTree) as a family, one kind
// per part of the world. Written against the prop builder (src/props/kit.js) with the vegetation kit's light spheres, so
// they share the cottage's colours, soft puffs, creamy top sheen, toon ramp and ink outline but stay cheap enough to
// draw by the hundred. Room units (the kit scales x1.25 into world units), y up, rooted at 0. Every recipe takes o.tier
// (0 close, 1 medium, 2 far) and o.seed. Crown puffs are `leaf` parts (season tint + crown wind); bark and fruit are not.
// Review: /propstudio.html?id=treePuffy (beside her, next to ?id=puffTree) or /vegstudio.html?mode=trees.
import * as THREE from 'three'
import { defineProp } from '../../props/kit.js'
import { SPHS } from '../vegetation/recipes.js'

const PI = Math.PI, TAGS = ['outdoor', 'plant', 'tree']
const BARK = { bark: '#cf8a54', bark2: '#b87545' }
const hash = (i, seed) => ((Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453) % 1 + 1) % 1
// crown puffs: one light-sphere level per tier (lvl 1 ≈ 84 tris up close; the far tier is the coarsest)
const PUFF = [1, 2, 3]
function puff(k, o, r, pos, name, i, extra = {}) {
  const j = 0.88 + 0.24 * hash(i, o.seed), rr = Array.isArray(r) ? r.map(v => v * j) : [r * j, r * j * 0.94, r * j]
  return k.add(SPHS[PUFF[o.tier]], pos, name, { hi: 0.25, shade: 0.22, leaf: true, ...extra, scale: rr })
}
// light bark parts: an open tapered tube (the crown hides its top), squashed-sphere root flares, thin tube arms
const TUBE = [8, 6, 5].map(n => new THREE.CylinderGeometry(0.62, 1, 1, n, 1, true).translate(0, 0.5, 0))
const ARM = [6, 5, 4].map(n => new THREE.CylinderGeometry(0.55, 1, 1, n, 1, false).translate(0, 0.5, 0)) // closed: no hole at a tip
// the yard tree's trunk: tapered, with root flares and branch arms up into the crown (fewer bits far away)
// top: how high the tube runs (up into the crown's core, hidden by the puffs, so no tier ever shows a floating crown)
function trunk(k, o, H, R = 0.07, lean = 0, arms = 2, roots = 3, top = H) {
  k.add(TUBE[o.tier], [0, 0, 0], 'bark', { scale: [R, Math.max(H, top), R], rot: [0, 0, lean], hi: 0.04, shade: 0.25 })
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

// puffy tree: the yard tree (village, lawns, paths)
tree('treePuffy', 'Puffy tree (wild)', [0.7, 1.05, 0.7], { leaf: '#a2cc4a', leaf2: '#8fbd3f', leaf3: '#b6d963' }, { h: 0.44, crown: 0.32 }, (k, o) => {
  const H = o.h, C = o.crown, cy = H + C * 0.7
  trunk(k, o, H, 0.07, 0, 2, 3, cy)
  crown(k, o, cy, C, [[1, 0, 0.25, 0.78, 'leaf'], [7, 0.78, -0.05, 0.46, 'leaf', 'leaf2'], [5, 0.5, 0.62, 0.42, 'leaf', 'leaf3']], [0.98, 0.36, 'leaf3'])
})
// sakura: a rounder, lighter crown (the season patch blossoms it pink every spring)
tree('treeSakura', 'Sakura', [0.72, 1.0, 0.72], { leaf: '#b3d46a', leaf2: '#a1c85c', leaf3: '#c4de80' }, { h: 0.4, crown: 0.34 }, (k, o) => {
  const H = o.h, C = o.crown, cy = H + C * 0.62
  trunk(k, o, H, 0.065, 0.06, 2, 3, cy)
  crown(k, o, cy, C, [[1, 0, 0.2, 0.82, 'leaf'], [6, 0.74, 0, 0.5, 'leaf', 'leaf2'], [4, 0.42, 0.6, 0.48, 'leaf3', 'leaf']], [0.9, 0.38, 'leaf3'])
})
// maple: a little taller, layered puffs (red / orange in autumn)
tree('treeMaple', 'Maple', [0.62, 1.15, 0.62], { leaf: '#9bc64a', leaf2: '#86b440', leaf3: '#b0d35c' }, { h: 0.5, crown: 0.28 }, (k, o) => {
  const H = o.h, C = o.crown, cy = H + C * 0.6
  trunk(k, o, H, 0.06, 0, 2, 3, cy + C * 0.4)
  crown(k, o, cy, C, [[6, 0.8, 0, 0.44, 'leaf', 'leaf2'], [5, 0.6, 0.6, 0.42, 'leaf3', 'leaf'], [3, 0.32, 1.15, 0.38, 'leaf', 'leaf3']], [1.55, 0.32, 'leaf3'])
})
// chestnut: broad, dense, deeper green (gold-brown in autumn)
tree('treeChestnut', 'Chestnut', [0.82, 1.0, 0.82], { leaf: '#7fae3a', leaf2: '#6f9c34', leaf3: '#92bf48' }, { h: 0.4, crown: 0.38 }, (k, o) => {
  const H = o.h, C = o.crown, cy = H + C * 0.6
  trunk(k, o, H, 0.08, 0, 2, 3, cy)
  crown(k, o, cy, C, [[1, 0, 0.2, 0.8, 'leaf'], [8, 0.8, -0.02, 0.44, 'leaf', 'leaf2'], [5, 0.48, 0.55, 0.42, 'leaf3', 'leaf']], [0.88, 0.34, 'leaf3'])
})
// persimmon: small, open crown with orange fruit (the fruit keeps its colour all year)
tree('treePersimmon', 'Persimmon', [0.6, 0.9, 0.6], { leaf: '#98c24a', leaf2: '#86b040', leaf3: '#acd05a', fruit: '#f08a2a', stalk: '#6f8a3a' }, { h: 0.36, crown: 0.28 }, (k, o) => {
  const H = o.h, C = o.crown, cy = H + C * 0.66
  trunk(k, o, H, 0.06, -0.05, 2, 3, cy)
  crown(k, o, cy, C, [[1, 0, 0.18, 0.66, 'leaf'], [6, 0.82, 0, 0.4, 'leaf', 'leaf2'], [3, 0.42, 0.62, 0.4, 'leaf3']], [0.92, 0.3, 'leaf'])
  const n = o.tier === 2 ? 4 : 8
  for (let i = 0; i < n; i++) { const a = i * 2.39996 + o.seed, rr = C * (0.95 + 0.15 * hash(i + 40, o.seed)), y = cy + C * (-0.25 + 0.7 * hash(i + 60, o.seed))
    k.add(SPHS[o.tier ? 3 : 2], [Math.sin(a) * rr, y, Math.cos(a) * rr], 'fruit', { scale: [0.045, 0.04, 0.045], hi: 0.35, out: o.tier === 0 }) }
})
// rounded fir: three soft stacked tiers, deeper blue-green (peak, cliff, forest edges)
tree('treeFir', 'Rounded fir', [0.62, 1.2, 0.62], { leaf: '#5f9a5a', leaf2: '#4f8a55', leaf3: '#72aa66' }, { h: 0.16, crown: 0.3 }, (k, o) => {
  const H = o.h, C = o.crown
  trunk(k, o, H + 0.1, 0.05, 0, 0, 3, C * 2.2)
  crown(k, o, 0, C, [[6, 0.8, 0.95, 0.46, 'leaf2', 'leaf'], [5, 0.56, 1.8, 0.42, 'leaf', 'leaf3'], [3, 0.3, 2.55, 0.38, 'leaf3', 'leaf']], [3.1, 0.32, 'leaf3'])
})
// salt-bent pine: a leaning trunk and two or three flat cloud puffs (harbour, coast)
tree('treePine', 'Salt-bent pine', [0.8, 1.1, 0.7], { leaf: '#5e9654', leaf2: '#4f8649', leaf3: '#6fa862' }, { h: 0.62, crown: 0.36 }, (k, o) => {
  const H = o.h, C = o.crown, lean = 0.28
  trunk(k, o, H * 0.9, 0.055, -lean, 1, 3)
  const tx = Math.sin(lean) * H, ty = Math.cos(lean) * H
  const clouds = [[tx + C * 0.2, ty + C * 0.15, 0, 1], [tx - C * 0.7, ty - C * 0.25, C * 0.3, 0.8], [tx + C * 0.9, ty - C * 0.35, -C * 0.2, 0.7]]
  clouds.slice(0, o.tier === 2 ? 2 : 3).forEach(([x, y, z, sz], i) => { for (let j = 0; j < 4; j++) { if (o.tier === 2 && j % 2) continue; const a = j / 4 * PI * 2 + i
    puff(k, o, [C * 0.42 * sz, C * 0.22 * sz, C * 0.42 * sz], [x + Math.sin(a) * C * 0.38 * sz, y, z + Math.cos(a) * C * 0.38 * sz], ['leaf', 'leaf2', 'leaf3'][(i + j) % 3], i * 4 + j) }
    puff(k, o, [C * 0.5 * sz, C * 0.28 * sz, C * 0.5 * sz], [x, y + C * 0.12 * sz, z], 'leaf3', 20 + i) })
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
