// Outdoor plant kit in the house-area style, for THREE.InstancedMesh. The shapes are the catalog recipes in
// ./recipes.js (built with the chibi prop builder, so they match the yard props); this file turns them into world-unit
// geometry per detail tier and supplies the matching instanced materials.
//
//   const { body, outline } = bushGeo(tier, opts)   // tier 0 close, 1 medium, 2 far (outline is null at tier 2)
//   new THREE.InstancedMesh(body, plantMaterial(sway), n) + new THREE.InstancedMesh(outline, plantOutline(sway), n)
//
// Two draws per plant type up close (body + ink outline), one at tier 2. Both materials use the same wind, so the
// outline sways with its plant.
import * as THREE from 'three'
import { memory } from '../../memory/index.js'
import { shareOutlineBuffers, disposePair } from './shared.js'
import { Builder, CATALOG, RAMP, PAL } from '../../props/kit.js'
import { wind,forestGain,forestWind } from '../../world/wind.js'
import './recipes.js'

export const PLANT_PALETTE = {
  grass: ['#8dc04a', '#a6d35e'],
  shrub: ['#86b545', '#9cc952', '#76a33b'],
  fern: ['#6fa84a', '#86b84e'],
  flower: ['#fffaf0', '#ffe07a', '#f7b5c8', '#c9b3e8', '#f5b89e', '#a8d8e8'],
}
const HOME_S = 1.25 // room units -> world units (her house scale, home/yard.js HOME_S; kept local to avoid an import cycle)
const SCALE = new THREE.Matrix4().makeScale(HOME_S, HOME_S, HOME_S)
// the season patch kind of each plant's body (src/art/season/patch.js classifies kit materials by it). Bushes are 'grass',
// not 'leaf': the leaf kind turns a third of tree crowns into spring sakura, which made the kit's bright bushes white.
export const PLANT_KIND = { vegGrass: 'grass', vegTallGrass: 'grass', vegFern: 'grass', vegBush: 'grass', vegFlowerBush: 'grass', vegFlower: 'flower' }
// Shared and memoised per id + tier + opts: callers must not dispose the result.
export function plantGeo(id, tier = 0, opts = {}) {
  const key = `${id}|${JSON.stringify({ ...CATALOG[id].opts, ...opts, tier })}`
  return memory.resources.acquire(memory.world, 'plant:geometry:' + key, () => plant(id, tier, opts), disposePair)
}
function plant(id, tier, opts) {
  const d = CATALOG[id], k = new Builder({ ...d.pal }, { lo: tier > 0 })
  d.build(k, { ...d.opts, ...opts, tier })
  const { body, outline } = k.geos()
  body.applyMatrix4(SCALE); body.computeBoundingSphere()
  if (tier === 2 || !outline) { outline?.dispose(); return { body, outline: null } }
  outline.applyMatrix4(SCALE); outline.computeBoundingSphere()
  shareOutlineBuffers(body, outline)
  return { body, outline }
}
export const grassGeo = (tier = 0, opts = {}) => plantGeo('vegGrass', tier, opts)
export const tallGrassGeo = (tier = 0, opts = {}) => plantGeo('vegTallGrass', tier, opts)
export const fernGeo = (tier = 0, opts = {}) => plantGeo('vegFern', tier, opts)
export const bushGeo = (tier = 0, opts = {}) => plantGeo('vegBush', tier, opts)
export const floweringBushGeo = (tier = 0, opts = {}) => plantGeo('vegFlowerBush', tier, opts)
// petals are white and take the instance colour (pass petals = true to plantMaterial); stem, leaves and eye keep theirs
export const flowerGeo = (tier = 0, opts = {}) => plantGeo('vegFlower', tier, opts)

// The world's wind (same maths as windify in world.js): sway grows with height above the root, per-instance phase.
export const windGLSL = (sway) => `
  #ifdef USE_INSTANCING
    vec4 wp = instanceMatrix * vec4(0., 0., 0., 1.);
  #else
    vec4 wp = vec4(0.);
  #endif
  float ww = max(position.y, 0.);
  float gust=uBank.w*(1.-smoothstep(3.75,4.15,distance(wp.xyz,uBank.xyz)));
  float wg = ${forestGain('wp')} * 1.35 + sin(uTime*1.6 + wp.x*0.9 + wp.z*0.7) * 0.6 + sin(uTime*3.1 + wp.y*1.7) * 0.4 + gust*(1.5+.38*sin(wp.y*5.+uTime*4.));
  transformed.x += ww*ww*${sway.toFixed(3)}*wg; transformed.z += ww*ww*${sway.toFixed(3)}*0.6*cos(uTime*1.3 + wp.x);`

// The props' toon look (same ramp and warm emissive as src/props/kit.js MAT) + wind. With petals, the instance colour
// tints only the petal vertices.
export function plantMaterial(sway = 1, petals = false, kind = 'grass') {
  const mat = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: RAMP, emissive: new THREE.Color('#3a2418'), emissiveIntensity: 0.18 })
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = wind.time
    sh.uniforms.uBank = wind.bank
    sh.uniforms.uForest=forestWind
    sh.vertexShader = 'uniform vec4 uBank,uForest; uniform float uTime;\n' + (petals ? 'attribute float petalTint;\n' : '') + sh.vertexShader
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + windGLSL(sway))
    if (petals) sh.vertexShader = sh.vertexShader.replace('#include <color_vertex>', `#include <color_vertex>
      #if defined(USE_COLOR) && defined(USE_INSTANCING_COLOR)
        vColor.xyz = mix(color.xyz, vColor.xyz, petalTint);
      #endif`)
  }
  mat.customProgramCacheKey = () => `plant-${kind}-${sway}-${petals}`
  return mat
}

// The props' ink outline (view-space inverted hull, thickness 0.0075, PAL.ink), instanced, with the same wind.
// Instance scale must stay uniform: the hull pushes out along mat3(instanceMatrix) * normal.
export function plantOutline(sway = 1, kind = 'grass', t = 0.0075, c = PAL.ink) {
  const mat = new THREE.ShaderMaterial({ side: THREE.BackSide, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 4,
    uniforms: { uT: { value: t }, uCol: { value: new THREE.Color(c) }, uTime: wind.time, uBank:wind.bank,uForest:forestWind },
    vertexShader: `uniform vec4 uBank,uForest; uniform float uT; uniform float uTime;
      void main() {
        vec3 transformed = position;
        ${windGLSL(sway)}
        // @season-scale
        #ifdef USE_INSTANCING
          vec4 mv = modelViewMatrix * instanceMatrix * vec4(transformed, 1.);
          vec3 n = normalize(normalMatrix * mat3(instanceMatrix) * normal);
        #else
          vec4 mv = modelViewMatrix * vec4(transformed, 1.);
          vec3 n = normalize(normalMatrix * normal);
        #endif
        mv.xyz += n * uT * (0.65 + 0.35 * clamp(-mv.z * .35, 0., 2.));
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: 'uniform vec3 uCol; void main(){ gl_FragColor = vec4(uCol,1.);\n#include <colorspace_fragment>\n}' })
  mat.customProgramCacheKey = () => `plantOutline-${kind}-${sway}`
  return mat
}

// Only the finite palette of default world plant batches uses this cache.
export function worldPlantMaterials(sway, petals, kind) {
  const key = `plant:material:${kind}|${sway}|${petals}`
  return memory.resources.acquire(memory.world, key, () => ({
    body: plantMaterial(sway, petals, kind), outline: plantOutline(sway, kind),
  }), disposePair)
}
