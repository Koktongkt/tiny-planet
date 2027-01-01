import { Vector2, Vector3 } from 'three'

// Keep the grid aligned to the last local patch. With a fixed world up, a
// near-vertical sun can spin the grid several degrees in a single refresh.
// Reproject the previous up vector onto the new light plane, then move in
// whole texels relative to the previous centre. Reset on a cut or a new view.
export function createSunGrid() {
  const x = new Vector3(), y = new Vector3()
  return function snap(shadow, center, direction, previous) {
    const { camera, mapSize } = shadow
    const up = camera.up
    if (!previous) up.set(0, 1, 0)
    x.crossVectors(up, direction)
    if (x.lengthSq() < 1e-6) {
      if (Math.abs(direction.y) > .9) up.set(0, 0, 1)
      else up.set(0, 1, 0)
      x.crossVectors(up, direction)
    }
    x.normalize()
    y.crossVectors(direction, x)
    up.copy(y)
    const texel = (camera.right - camera.left) / mapSize.width
    const dx = center.dot(x) - (previous ? previous.dot(x) : 0)
    const dy = center.dot(y) - (previous ? previous.dot(y) : 0)
    center.addScaledVector(x, Math.round(dx / texel) * texel - dx)
    center.addScaledVector(y, Math.round(dy / texel) * texel - dy)
  }
}

// Ground and paving receive long shadows without casting their own. Keep
// self-shadowing roofs, branches and rails on the unshifted depth map.
export const groundShift = { value: new Vector2() }

export function groundShadowShader(shader) {
  shader.uniforms.uGroundShift = groundShift
  shader.vertexShader = 'uniform vec2 uGroundShift;\n' + shader.vertexShader.replace(
    '#include <shadowmap_vertex>', `#include <shadowmap_vertex>
    #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
      vDirectionalShadowCoord[0].xy += uGroundShift;
    #endif`)
}

export function groundShadows(material) {
  const compile = material.onBeforeCompile, key = material.customProgramCacheKey()
  material.onBeforeCompile = (shader, renderer) => {
    compile.call(material, shader, renderer)
    groundShadowShader(shader)
  }
  material.customProgramCacheKey = () => key + '|ground-shadow'
  return material
}

// A blocker L units up the new ray projects to M(P) + L * M(direction)
// in the cached orthographic map. Estimate L for low scenery and bound
// the adjustment to one texel to keep contact edges grounded.
export function trackSun(shadow, direction, elevation) {
  const m = shadow.matrix.elements
  const x = m[0] * direction.x + m[4] * direction.y + m[8] * direction.z
  const y = m[1] * direction.x + m[5] * direction.y + m[9] * direction.z
  const distance = .4 / Math.max(.35, elevation)
  groundShift.value.set(x, y).multiplyScalar(distance).clampLength(0, 1 / shadow.mapSize.x)
}
