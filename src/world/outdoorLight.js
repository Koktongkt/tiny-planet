import { DataTexture, LinearFilter, Quaternion, RGBAFormat, ShaderChunk, Vector3 } from 'three'
import { SQUARE_C, studioFacing } from './square.js'

const across = studioFacing(0, 0, -1.12)
const along = studioFacing(0, 0, -1.12 + Math.PI / 2)
const transport = new Quaternion()
const previousNormal = SQUARE_C.clone()
export const horizonTangent = across.clone()
const seasonalTangent = along.clone()
export const lightAnchor = new Vector3()
// local: the outdoor sun is anchored to her horizon (false in orbit view and indoors, where T.sun is global)
export const sunState = { local: false, phase: 0, planet: null }

// Transport the village's approved noon tilt to each local horizon in planet coordinates.
export function outdoorSun(out, phase, planet, normal) {
  transport.setFromUnitVectors(previousNormal, normal)
  horizonTangent.applyQuaternion(transport).normalize()
  seasonalTangent.applyQuaternion(transport).normalize()
  previousNormal.copy(normal)
  sunState.local = true; sunState.phase = phase; sunState.planet = planet
  return out.copy(normal).multiplyScalar(Math.cos(phase))
    .addScaledVector(horizonTangent, .64 * Math.cos(phase))
    .addScaledVector(seasonalTangent, .95 * Math.sin(phase))
    .transformDirection(planet.matrixWorld)
}

export function enableOutdoorMesh(mesh) {
  const m = mesh.material
  if (!mesh.isMesh || !m || m.transparent || mesh.userData.outline ||
      !(m.isMeshStandardMaterial || m.isMeshLambertMaterial || m.isMeshToonMaterial || m.isMeshPhongMaterial)) return
  // castOnly: big faceted art (the cliff rocks) whose own shadow map sampling crawled across its facets as she walked
  mesh.receiveShadow = !mesh.userData.castOnly
  if (!mesh.geometry.boundingSphere) mesh.geometry.computeBoundingSphere()
  if (mesh.geometry.boundingSphere.radius * mesh.matrixWorld.getMaxScaleOnAxis() >= .12) mesh.castShadow = true
}

export function enableOutdoorShadows(group) {
  group.updateWorldMatrix(true, true)
  group.traverse(enableOutdoorMesh)
  return group
}

// Pinned sun for big faceted rock art (the Keeper's Peak cliffs, the waterfall shoulders).
// The outdoor sun is re-anchored to her horizon every frame, so walking 1 unit swings it ~5.5 degrees across
// fixed rock. With the hard three-step toon ramp, dozens of small facets near a band edge popped light/dark as she
// walked. These materials take the sun as it stands over the rock itself: her sun carried across to the rock's own
// horizon, which barely moves as she walks and matches her light when she stands beside it.
const pinTransport = new Quaternion(), pinAcross = new Vector3(), pinAlong = new Vector3(), pinAt = new Vector3()
export function pinnedSun(out, normal) {
  const phase = sunState.phase
  pinTransport.setFromUnitVectors(previousNormal, normal)
  pinAcross.copy(horizonTangent).applyQuaternion(pinTransport)
  pinAlong.copy(seasonalTangent).applyQuaternion(pinTransport)
  return out.copy(normal).multiplyScalar(Math.cos(phase))
    .addScaledVector(pinAcross, .64 * Math.cos(phase))
    .addScaledVector(pinAlong, .95 * Math.sin(phase))
    .transformDirection(sunState.planet.matrixWorld)
}
// The same three tones as the world's toon ramp, with each band edge eased over ~3 degrees of sun so the slow
// time-of-day sweep fades a facet across rather than popping it.
export const softRamp = (() => {
  const n = 256, data = new Uint8Array(n * 4), ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
  for (let i = 0; i < n; i++) {
    const c = (i + .5) / n, v = 90 + 85 * ss(1 / 3 - .012, 1 / 3 + .012, c) + 80 * ss(2 / 3 - .012, 2 / 3 + .012, c)
    data.set([v, v, v, 255], i * 4)
  }
  const t = new DataTexture(data, n, 1, RGBAFormat)
  t.minFilter = t.magFilter = LinearFilter; t.needsUpdate = true
  return t
})()
const SUN_LOOP = 'getDirectionalLightInfo( directionalLight, directLight );'
// The sun casts the only shadow, so three.js sorts it to directional light 0, ahead of the moon.
const pinnedLights = ShaderChunk.lights_fragment_begin.replace(SUN_LOOP,
  SUN_LOOP + '\n\t\tif ( UNROLLED_LOOP_INDEX == 0 && pinSunOn > .5 ) directLight.direction = pinSunDir;')
export function pinSunlight(material) {
  if (!ShaderChunk.lights_fragment_begin.includes(SUN_LOOP)) return material // unknown three.js chunk: keep the stock light
  const uniforms = { pinSunDir: { value: new Vector3() }, pinSunOn: { value: 0 } }
  material.gradientMap = softRamp; material.userData.pinSun = uniforms
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, uniforms)
    shader.fragmentShader = 'uniform vec3 pinSunDir;\nuniform float pinSunOn;\n' +
      shader.fragmentShader.replace('#include <lights_fragment_begin>', pinnedLights)
  }
  material.customProgramCacheKey = () => 'pinned-sun'
  material.onBeforeRender = (renderer, scene, camera, geometry, object) => {
    const planet = sunState.planet
    uniforms.pinSunOn.value = sunState.local && planet ? 1 : 0
    if (!uniforms.pinSunOn.value) return
    // the rock's own horizon: where its mesh stands on the planet
    planet.worldToLocal(object.getWorldPosition(pinAt)).normalize()
    pinnedSun(uniforms.pinSunDir.value, pinAt).transformDirection(camera.matrixWorldInverse)
  }
  return material
}
