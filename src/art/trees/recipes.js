// The world's trees in the house style: the yard's puffy tree (props/items/exterior.js puffTree) as a family, one kind
// per part of the world. Written against the prop builder (src/props/kit.js) with the vegetation kit's light spheres, so
// they share the cottage's colours, soft puffs, creamy top sheen, toon ramp and ink outline but stay cheap enough to
// draw by the hundred. Room units (the kit scales x1.25 into world units), y up, rooted at 0. Every recipe takes o.tier
// (0 close, 1 medium, 2 far) and o.seed. Crown puffs are `leaf` parts (season tint + crown wind); bark and fruit are not.
// Review: /propstudio.html?id=treePuffy (beside her, next to ?id=puffTree) or /vegstudio.html?mode=trees.
import { buildFir, buildPine, buildCamphor, buildShrineTree } from './evergreens.js'
import * as THREE from 'three'
import { buildPuffCrown } from './puffCrown.js'
import { puffTreeOptions } from './puffTreeVariants.js'
import { defineProp } from '../../props/kit.js'
import { SPHS } from '../vegetation/recipes.js'

const PI = Math.PI, TAGS = ['outdoor', 'plant', 'tree']
const BARK = { bark: '#cf8a54', bark2: '#b87545' }
// Keep the lobe edges rounded even on the phone's near tier. Puffy broadleaves
// have the most exposed lobes, so spend a few more segments on those crowns.
const PUFF = [[9, 6], [8, 5], [6, 4]].map(([w, h]) => new THREE.SphereGeometry(1, w, h))
const BROADLEAF = [new THREE.SphereGeometry(1, 10, 7), SPHS[1], PUFF[2]]
// Orbit trees cover a few pixels. Retain the crown layout using cheaper lobes.
const crownSphere = (o, tiers = PUFF) => o.orbit ? SPHS[3] : tiers[o.tier]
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
tree('treeFir', 'Rounded fir', [0.68, 1.05, 0.62], { bark: '#bd8359' }, {}, buildFir)
tree('treePine', 'Salt-bent pine', [0.99, 1.08, 0.54], { bark: '#a27b5c' }, {}, buildPine)
tree('treeCamphor', 'Camphor', [1.55, 1.7, 1.22], { bark: '#b6825c' }, {}, buildCamphor)
tree('treeGiant', 'Giant tree', [4.7, 4.61, 3.7], { bark: '#a67654' }, {}, buildShrineTree)
export const TREE_IDS = ['treePuffy', 'treeSakura', 'treeMaple', 'treeChestnut', 'treePersimmon', 'treeFir', 'treePine', 'treeCamphor', 'treeGiant']
