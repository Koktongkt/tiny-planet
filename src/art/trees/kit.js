// House-style trees for THREE.InstancedMesh (see ./recipes.js for the shapes). Like the vegetation kit: cached geometry
// per id + tier + opts in world units, a toon body material and an instanced ink-outline hull, both with the same crown
// wind. Wind and season tint act only where leafMask is 1 (crown puffs); bark and fruit stay put and keep their colour.
//   const { body, outline } = treeGeo('treePuffy', tier)   // tier 0 close, 1 medium, 2 far (outline null at tier 2)
import * as THREE from 'three'
import { Builder, CATALOG, RAMP, PAL } from '../../props/kit.js'
import { wind } from '../../world/wind.js'
import { TREE_IDS } from './recipes.js'
export { TREE_IDS }

const HOME_S = 1.25 // room units -> world units (her house scale)
const SCALE = new THREE.Matrix4().makeScale(HOME_S, HOME_S, HOME_S)
// season patch kind per tree (src/art/season/patch.js): leaf = deciduous, sakura = blossoms every spring, ever = evergreen
export const TREE_KIND = { treePuffy: 'leaf', treeSakura: 'sakura', treeMaple: 'leaf', treeChestnut: 'leaf', treePersimmon: 'leaf', treeFir: 'ever', treePine: 'ever', treeCamphor: 'ever', treeGiant: 'ever' }
// crown sway (world units: displacement ~ sway * (height above `base`)^2, crown puffs only)
const SWAY = { treeGiant: 0.012 }, BASE = { treeGiant: 2.4, treeCamphor: 0.9 }
const swayOf = (id) => SWAY[id] ?? 0.05, baseOf = (id) => BASE[id] ?? 0.45

const CACHE = new Map()
// shared and memoised per id + tier + opts: do not dispose
export function treeGeo(id, tier = 0, opts = {}) {
  const key = `${id}|${tier}|${JSON.stringify(opts)}`
  if (!CACHE.has(key)) {
    const d = CATALOG[id], k = new Builder({ ...d.pal })
    d.build(k, { ...d.opts, ...opts, tier })
    const { body, outline } = k.geos()
    body.applyMatrix4(SCALE); body.computeBoundingSphere()
    if (tier === 2 || !outline) { outline?.dispose(); CACHE.set(key, { body, outline: null }) } else { outline.applyMatrix4(SCALE); outline.computeBoundingSphere(); CACHE.set(key, { body, outline }) }
  }
  return CACHE.get(key)
}

export const treeWindGLSL = (sway, base) => `
  #ifdef USE_INSTANCING
    vec4 twp = instanceMatrix * vec4(0., 0., 0., 1.);
  #else
    vec4 twp = vec4(0.);
  #endif
  float tw = max(position.y - ${base.toFixed(3)}, 0.) * leafMask;
  float tg = sin(uTime*1.1 + twp.x*0.7 + twp.z*0.5) * 0.6 + sin(uTime*2.3 + twp.y*1.3) * 0.4;
  transformed.x += tw*tw*${sway.toFixed(4)}*tg; transformed.z += tw*tw*${sway.toFixed(4)}*0.6*cos(uTime*0.9 + twp.x);`

export const crownWindShader = id => treeWindGLSL(swayOf(id), baseOf(id))

// the props' toon look (RAMP, warm emissive) + crown wind
export function treeMaterial(id) {
  const kind = TREE_KIND[id], sway = swayOf(id), base = baseOf(id)
  const mat = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: RAMP, emissive: new THREE.Color('#3a2418'), emissiveIntensity: 0.18 })
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = wind.time
    sh.vertexShader = 'uniform float uTime;\nattribute float leafMask;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + treeWindGLSL(sway, base))
  }
  mat.customProgramCacheKey = () => `tree-${kind}-${sway}-${base}`
  return mat
}
// the props' ink outline (thickness 0.0075, PAL.ink), instanced, same crown wind. Keep instance scale uniform.
export function treeOutline(id, t = 0.0075, c = PAL.ink) {
  const kind = TREE_KIND[id], sway = swayOf(id), base = baseOf(id)
  const mat = new THREE.ShaderMaterial({ side: THREE.BackSide, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 4,
    uniforms: { uT: { value: t }, uCol: { value: new THREE.Color(c) }, uTime: wind.time },
    vertexShader: `uniform float uT; uniform float uTime; attribute float leafMask;
      void main() {
        vec3 transformed = position;
        // @season-scale
        ${crownWindShader(id)}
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
  mat.customProgramCacheKey = () => `treeOutline-${kind}-${sway}-${base}`
  return mat
}
