// The camphor forest's climbing plants and crown-only canopy puffs, as instanced geometry in camphor tree space
// (drawn by world/ForestDensity.jsx with each tree's own transform). Ivy (ivy.js) and vines (vines.js) are sampled from
// the grove camphor's own mesh, so they sit on its real bark and crown undersides. Three tiers from one seeded plan:
// close, medium (fewer, larger leaves) and far. Both ink themselves, so neither draws an outline hull.
import * as THREE from 'three'
import { RAMP } from '../../props/kit.js'
import { treeGeo, worldTreeMaterials } from './kit.js'
import { memory } from '../../memory/index.js'
import { wind } from '../../world/wind.js'
import { injectCamFade } from '../../world/cameraFade.js'
import { camphorSurface } from './bark.js'
import { ivyTiers } from './ivy.js'
import { vineTiers } from './vines.js'

// keep only the triangles whose three corners are crown (leafMask 1)
export function crownOnly(geo) {
  const lm = geo.attributes.leafMask, idx = geo.index.array, keep = []
  for (let i = 0; i < idx.length; i += 3) if (lm.getX(idx[i]) > .5 && lm.getX(idx[i + 1]) > .5 && lm.getX(idx[i + 2]) > .5) keep.push(idx[i], idx[i + 1], idx[i + 2])
  // The world owns the crown and the source tree for the same lifetime.
  // Only the triangle selection changes. Bounds still use the entire tree.
  const g = new THREE.BufferGeometry()
  for (const [name, attr] of Object.entries(geo.attributes)) g.setAttribute(name, attr)
  g.setIndex(keep); g.computeBoundingSphere(); return g
}

// The bee farm trees' leaf (props/items/beefarm.js): a soft lens, a six-point ring pointed at the tip, and a raised centre on each face (8 vertices,
// 12 triangles, smooth normals). Faces +z, tip toward +y.
export const LEAF = (() => {
  const ring = [[0, 1.25], [.8, .5], [.8, -.45], [0, -1], [-.8, -.45], [-.8, .5]], pos = [0, 0, 1, 0, 0, -1], idx = []
  for (const [x, y] of ring) pos.push(x, y, 0)
  for (let i = 0; i < 6; i++) { const a = 2 + i, b = 2 + (i + 1) % 6; idx.push(0, b, a, 1, a, b) } // the ring runs clockwise seen from +z
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g
})()

const SWAY = `
  #ifdef USE_INSTANCING
    vec4 vwp = instanceMatrix * vec4(0., 0., 0., 1.);
  #else
    vec4 vwp = vec4(0.);
  #endif
  float vh = hang * hang;
  transformed.x += vh * .06 * sin(uTime * 1.3 + vwp.x * 2.1 + position.z * 3.);
  transformed.z += vh * .045 * cos(uTime * 1.05 + vwp.z * 1.7 + position.x * 3.);`
// key `tree-ever-…`: the season patch treats the leaves (leafMask 1) like the camphor's evergreen crown.
// The ink sits just inside a leaf's own edge, as wide as the outline hull would draw it (props/kit.js mkOutline).
const RIM = `
  { float wide = .0042 * (.65 + .35 * clamp(length(vViewPosition) * .35, 0., 2.)), aa = max(fwidth(vRim), 1e-5);
    outgoingLight = mix(outgoingLight, vec3(.0685, .0423, .0356), 1. - smoothstep(wide - aa * .6, wide + aa * .6, vRim)); }`
export function climbMaterial() {
  const m = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: RAMP, emissive: new THREE.Color('#3a2418'), emissiveIntensity: .18, side: THREE.DoubleSide })
  m.onBeforeCompile = (sh) => { sh.uniforms.uTime = wind.time
    sh.vertexShader = 'uniform float uTime;\nattribute float leafMask, hang, rim;\nvarying float vRim;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vRim = rim;\n' + SWAY)
    sh.fragmentShader = 'varying float vRim;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', RIM + '\n#include <opaque_fragment>')
    injectCamFade(sh) }
  m.customProgramCacheKey = () => 'tree-ever-climb-fade'
  return m
}

function disposeClimbers({ ivy, vine, crown, crownInk, mats }) {
  for (const g of new Set([...ivy, ...vine, ...crown, crownInk])) g.dispose()
  // Crown materials belong to the shared tree palette.
  mats.climb.dispose()
}

export function buildClimbers(close, touch = false) {
  return memory.resources.acquire(memory.world, `tree:climbers:${close}|${touch}`, () => {
    const surface = camphorSurface(), ivy = ivyTiers(surface, touch), vine = vineTiers(surface, touch)
    const tree = tier => treeGeo('treeCamphor', tier, { grove: true })
    const far = crownOnly(tree(2).body)
    const { body, outline } = worldTreeMaterials('treeCamphor')
    return {
      ivy, vine,
      crown: [crownOnly(tree(close).body), close === 1 ? far : crownOnly(tree(1).body), far],
      crownInk: crownOnly(tree(close).outline),
      mats: { crown: body, crownInk: outline, climb: climbMaterial() },
    }
  }, disposeClimbers)
}
