import test from 'node:test'
import assert from 'node:assert/strict'
import { DirectionalLight, MeshToonMaterial, ShaderLib, Vector3 } from 'three'
import { createSunGrid, groundShift, groundShadows, groundShadowShader, trackSun } from '../../src/world/shadowMotion.js'

function lighting() {
  const light = new DirectionalLight()
  const { shadow } = light, camera = shadow.camera
  Object.assign(camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 40 })
  camera.updateProjectionMatrix()
  shadow.mapSize.set(1024, 1024)
  light.target.position.set(2, 9, -4)
  light.target.updateMatrixWorld()
  function draw(angle) {
    light.position.copy(light.target.position).addScaledVector(sun(angle), 20)
    light.updateMatrixWorld()
    shadow.updateMatrices(light)
  }
  draw(0)
  return { shadow, draw, receiver: light.target.position }
}

// Walking toward the morning sun around the curved world. Keep the local
// elevation at 30 degrees, with a vertical 0.4-unit post over the receiver.
function sun(angle) {
  return new Vector3(Math.cos(Math.PI / 6 + angle), Math.sin(Math.PI / 6 + angle), 0)
}

test('cached morning shadows follow the ray on each intervening frame, with no change to depth or frustum', () => {
  const { shadow, receiver } = lighting()
  const base = shadow.matrix.clone(), view = shadow.camera.matrixWorldInverse.clone()
  const post = receiver.clone().addScaledVector(sun(0), .8)
  const uv = post.clone().applyMatrix4(base)
  for (const angle of [.002, .004, .006, .008, .004, -.002, 0]) {
    const direction = sun(angle)
    trackSun(shadow, direction, .5)
    const point = post.clone().addScaledVector(direction, -.8)
    const projected = point.clone().applyMatrix4(shadow.matrix)
    assert.ok(Math.hypot(projected.x + groundShift.value.x - uv.x, projected.y + groundShift.value.y - uv.y) < 1e-12)
    assert.ok(shadow.matrix.equals(base))
    assert.ok(shadow.camera.matrixWorldInverse.equals(view))
    assert.equal(shadow.needsUpdate, false)
  }
})

test('a large change is bounded in two dimensions and the next real pass replaces the correction', () => {
  const { shadow, draw } = lighting()
  const direction = new Vector3(-1, .03, .6).normalize()
  for (let i = 0; i < 4; i++) {
    trackSun(shadow, direction, .03)
    const pixels = groundShift.value.length() * shadow.mapSize.x
    assert.ok(Math.abs(pixels - 1) < 1e-10)
  }
  draw(.25)
  trackSun(shadow, sun(.25), .5)
  assert.ok(groundShift.value.length() < 1e-12)
})

test('the light grid stays level through world down and moves by whole local texels', () => {
  const { shadow } = lighting()
  const snap = createSunGrid(), up = shadow.camera.up
  const previous = new Vector3(2, 9, -4)
  const ray = new Vector3(.003, -1, .001).normalize()
  snap(shadow, previous, ray, null)
  const first = up.clone()
  for (const i of [1, 0, -1, -2]) {
    ray.set(.001 * i, -1, .0005 * i).normalize()
    const center = previous.clone().add(new Vector3(.035, .02, -.012))
    snap(shadow, center, ray, previous)
    assert.ok(up.dot(first) > .9999)
    assert.ok(Math.abs(up.dot(ray)) < 1e-12)
    const step = center.clone().sub(previous)
    for (const axis of [up, up.clone().cross(ray)]) {
      const pixels = step.dot(axis) * shadow.mapSize.x / 12
      assert.ok(Math.abs(pixels - Math.round(pixels)) < 1e-10)
    }
    previous.copy(center)
  }
  // Starting directly above a pole has no previous basis to transport.
  snap(shadow, previous, ray.set(0, -1, 0), null)
  assert.equal(up.length(), 1)
  assert.equal(up.dot(ray), 0)
})

test('resetting the grid returns to the original orientation and centre', () => {
  const { shadow, receiver } = lighting()
  const snap = createSunGrid()
  const center = receiver.clone()
  snap(shadow, center, sun(.2), null)
  const up = shadow.camera.up.clone()
  snap(shadow, receiver.clone(), new Vector3(0, 0, 1), center)
  const returned = receiver.clone()
  snap(shadow, returned, sun(.2), null)
  assert.ok(returned.equals(center))
  assert.ok(shadow.camera.up.equals(up))
})

test('only opted-in receivers use the shared vertex offset and preserve their paint shader', () => {
  const mat = new MeshToonMaterial()
  mat.customProgramCacheKey = () => 'paint'
  mat.onBeforeCompile = shader => { shader.uniforms.paint = { value: 1 } }
  groundShadows(mat)
  const shader = { ...ShaderLib.toon, uniforms: {} }
  mat.onBeforeCompile(shader)
  assert.equal(shader.uniforms.paint.value, 1)
  assert.equal(shader.uniforms.uGroundShift, groundShift)
  assert.match(shader.vertexShader, /vDirectionalShadowCoord\[0\]\.xy \+= uGroundShift/)
  assert.equal(shader.fragmentShader, ShaderLib.toon.fragmentShader)
  assert.notEqual(mat.customProgramCacheKey(), 'paint')
  assert.ok(!ShaderLib.toon.vertexShader.includes('uGroundShift'))
})

test('the market shadow overlay follows the terrain without another texture lookup', () => {
  const shader = { ...ShaderLib.shadow, uniforms: {} }
  groundShadowShader(shader)
  assert.equal(shader.uniforms.uGroundShift, groundShift)
  assert.match(shader.vertexShader, /#include <shadowmap_vertex>[\s\S]*vDirectionalShadowCoord\[0\]\.xy \+= uGroundShift/)
  assert.equal(shader.fragmentShader, ShaderLib.shadow.fragmentShader)
  assert.ok(!ShaderLib.shadow.vertexShader.includes('uGroundShift'))
})
