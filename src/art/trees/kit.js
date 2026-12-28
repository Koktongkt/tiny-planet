// House-style trees for THREE.InstancedMesh (see ./recipes.js for the shapes). Like the vegetation kit: cached geometry
// per id + tier + opts in world units, a toon body material and an instanced ink-outline hull, both with the same crown
// wind. Wind and season tint act only where leafMask is 1 (crown puffs); bark and fruit stay put and keep their colour.
//   const { body, outline } = treeGeo('treePuffy', tier)   // tier 0 close, 1 medium, 2 far (outline null at tier 2)
import * as THREE from 'three'
import { memory } from '../../memory/index.js'
import { shareOutlineBuffers, disposePair } from '../vegetation/shared.js'
import { Builder, CATALOG, RAMP, mkOutline } from '../../props/kit.js'
import { wind,forestGain,forestWind,coastGain,coastalWind } from '../../world/wind.js'
import { TREE_IDS } from './recipes.js'
import { injectCamFade } from '../../world/cameraFade.js'
export { TREE_IDS }

const HOME_S = 1.25 // room units -> world units (her house scale)
const SCALE = new THREE.Matrix4().makeScale(HOME_S, HOME_S, HOME_S)
// season patch kind per tree (src/art/season/patch.js): leaf = deciduous, sakura = blossoms every spring, ever = evergreen
export const TREE_KIND = { treePuffy: 'leaf', treeSakura: 'sakura', treeMaple: 'leaf', treeChestnut: 'leaf', treePersimmon: 'leaf', treeFir: 'ever', treePine: 'ever', treeCamphor: 'ever', treeGiant: 'ever',
  treeBirch: 'leaf', treeBirchCloud: 'leaf', treeBirchTwin: 'leaf' /* ./birch.js, loaded with its grove */,
  treeApple: 'leaf', treeAppleFork: 'leaf', treeAppleYoung: 'leaf' /* ./apple.js, loaded with its orchard */,
  treeDunePine: 'ever' /* ./dunePine.js, loaded with the dunes */ }
// crown sway (world units: displacement ~ sway * (height above `base`)^2, crown puffs only)
const SWAY = { treeGiant: 0.012 }, BASE = { treeGiant: 2.4, treeCamphor: 0.9 }
const swayOf = (id) => SWAY[id] ?? 0.05, baseOf = (id) => BASE[id] ?? 0.45

// shared and memoised per id + tier + opts: do not dispose
export function treeGeo(id, tier = 0, opts = {}) {
  const key = `${id}|${tier}|${JSON.stringify(opts)}`
  return memory.resources.acquire(memory.world, 'tree:geometry:' + key, () => {
    const d = CATALOG[id], k = new Builder({ ...d.pal })
    d.build(k, { ...d.opts, ...opts, tier })
    const { body, outline } = k.geos()
    body.applyMatrix4(SCALE); body.computeBoundingSphere()
    if (tier === 2 || !outline) { outline?.dispose(); return { body, outline: null } }
    outline.applyMatrix4(SCALE); outline.computeBoundingSphere()
    shareOutlineBuffers(body, outline)
    return { body, outline }
  }, disposePair)
}

export const treeWindGLSL = (sway, base) => `
  #ifdef USE_INSTANCING
    vec4 twp = instanceMatrix * vec4(0., 0., 0., 1.);
  #else
    vec4 twp = vec4(0.);
  #endif
  float tw = max(position.y - ${base.toFixed(3)}, 0.) * leafMask;
  tw *= sqrt(${coastGain('twp')});
  float tg = ${forestGain('twp')} * 1.55 + sin(uTime*1.1 + twp.x*0.7 + twp.z*0.5) * 0.6 + sin(uTime*2.3 + twp.y*1.3) * 0.4;
  transformed.x += tw*tw*${sway.toFixed(4)}*tg; transformed.z += tw*tw*${sway.toFixed(4)}*0.6*cos(uTime*0.9 + twp.x);`

// the props' toon look (RAMP, warm emissive) + crown wind
export function treeMaterial(id) {
  const kind = TREE_KIND[id], sway = swayOf(id), base = baseOf(id)
  const mat = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: RAMP, emissive: new THREE.Color('#3a2418'), emissiveIntensity: 0.18 })
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = wind.time
    sh.uniforms.uForest=forestWind
    sh.uniforms.uCoast=coastalWind
    sh.vertexShader = 'uniform vec4 uForest; uniform float uTime,uCoast;\nattribute float leafMask;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + treeWindGLSL(sway, base))
    injectCamFade(sh) // see-through for the follow camera (world/cameraFade.js)
  }
  mat.customProgramCacheKey = () => `tree-${kind}-${sway}-${base}-fade`
  return mat
}
// Same pen as the village props, with the body material's crown wind.
export function treeOutline(id) {
  const kind = TREE_KIND[id], sway = swayOf(id), base = baseOf(id)
  const mat = mkOutline(undefined, undefined, { wind: treeWindGLSL(sway, base), time: wind.time })
  mat.uniforms.uForest=forestWind
  mat.uniforms.uCoast=coastalWind
  mat.vertexShader='uniform vec4 uForest; uniform float uCoast;\n'+mat.vertexShader
  mat.onBeforeCompile = injectCamFade
  mat.customProgramCacheKey = () => `treeOutline-${kind}-${sway}-${base}-fade`
  return mat
}

// A world instance has no local shader overrides. Season, wind profile and
// camera fade match across all trees with this key, including the canopy fills.
export function worldTreeMaterials(id) {
  const key = `tree:material:${TREE_KIND[id]}|${swayOf(id)}|${baseOf(id)}`
  return memory.resources.acquire(memory.world, key, () => ({
    body: treeMaterial(id), outline: treeOutline(id),
  }), disposePair)
}
