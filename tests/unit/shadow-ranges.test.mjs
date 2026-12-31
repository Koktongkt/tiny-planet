import test from 'node:test'
import assert from 'node:assert/strict'
import {
  BoxGeometry, BufferGeometry, Float32BufferAttribute, Frustum, Group, Matrix4, Mesh,
  MeshDepthMaterial, OrthographicCamera, PerspectiveCamera, Vector3,
} from 'three'
import { composeShadowRanges } from '../../src/world/shadowRanges.js'

// Like the kit, measure after each transform, then merge in part order.
// Both flat and indexed batches must preserve the same triangle stream.
function batch(xs, { indexed = true, keep = -1, missing = false } = {}) {
  function compose(build) {
    const k = { parts: [] }
    build(k)
    const g = new BufferGeometry(), positions = [], indices = []
    for (const { geo } of k.parts) {
      const offset = positions.length / 3
      for (const index of geo.index.array) indices.push(offset + index)
      positions.push(...geo.attributes.position.array)
    }
    g.setAttribute('position', new Float32BufferAttribute(positions, 3))
    g.setIndex(indices)
    const body = new Mesh(indexed ? g : g.toNonIndexed())
    return new Group().add(body)
  }
  return composeShadowRanges(compose, k => {
    for (const x of xs) {
      const geo = new BoxGeometry(.25, .5, .375)
      if (!missing) geo.computeBoundingBox()
      geo.translate(x, 0, 0)
      k.parts.push({ geo, keepShadow: k.parts.length === keep })
    }
  }).children[0]
}

const viewer = new PerspectiveCamera(), depth = new MeshDepthMaterial()
const light = () => new OrthographicCamera(-1, 1, 1, -1, .1, 20)
function submitted(mesh, camera, g = mesh.geometry) {
  camera.updateMatrixWorld()
  mesh.updateMatrixWorld()
  mesh.modelViewMatrix.multiplyMatrices(camera.matrixWorldInverse, mesh.matrixWorld)
  const before = { ...g.drawRange }
  const args = [null, mesh, viewer, camera, g, depth, null]
  mesh.onBeforeShadow(...args)
  const { start, count } = g.drawRange
  mesh.onAfterShadow(...args)
  assert.deepEqual(g.drawRange, before)
  return [start, count]
}

test('trim only ends outside the actual light, including after a camera or model change', () => {
  const sun = light()
  sun.position.z = 5
  viewer.position.set(300, 300, 300)
  for (const indexed of [true, false]) {
    const mesh = batch([-4, 0, 7, .6, 4], { indexed })
    assert.deepEqual(submitted(mesh, sun), [36, 108]) // keep the intervening gap
    assert.deepEqual(submitted(mesh, sun), [36, 108])
    sun.position.x = 4
    assert.deepEqual(submitted(mesh, sun), [144, 36])
    mesh.position.x = 20
    assert.deepEqual(submitted(mesh, sun), [0, 0])
    sun.position.x = 0
  }
})

test('reuse only identical light-space bounds, including across a temporary geometry swap', t => {
  const mesh = batch([-4, 0, 4]), sun = light()
  sun.position.z = 5
  const calls = t.mock.method(Frustum.prototype, 'setFromProjectionMatrix').mock
  assert.deepEqual(submitted(mesh, sun), [36, 36])
  assert.deepEqual(submitted(mesh, sun, mesh.geometry.clone()), [0, Infinity])
  assert.deepEqual(submitted(mesh, sun), [36, 36])
  assert.equal(calls.callCount(), 1)
  sun.zoom = .2
  sun.updateProjectionMatrix()
  assert.deepEqual(submitted(mesh, sun), [0, Infinity])
  assert.equal(calls.callCount(), 2)
  mesh.position.x = 4
  assert.deepEqual(submitted(mesh, sun), [0, 72])
  assert.equal(calls.callCount(), 3)
  mesh.geometry.index.needsUpdate = true
  assert.deepEqual(submitted(mesh, sun), [0, Infinity])
})

test('preserve plane contact, protected parts, other draw ranges and unsupported geometry', () => {
  const sun = light()
  sun.position.z = 5
  assert.deepEqual(submitted(batch([-4, 1.125, 4]), sun), [36, 36])
  assert.deepEqual(submitted(batch([-4, 0, 4], { keep: 2 }), sun), [36, 72])
  assert.deepEqual(submitted(batch([-4, 0, 4], { missing: true }), sun), [0, Infinity])
  const mesh = batch([-4, 0, 4])
  assert.deepEqual(submitted(mesh, viewer), [0, Infinity])
  assert.deepEqual(submitted(mesh, sun, mesh.geometry.clone()), [0, Infinity])
  mesh.customDepthMaterial = depth
  assert.deepEqual(submitted(mesh, sun), [0, Infinity])
  mesh.customDepthMaterial = undefined
  mesh.geometry.setDrawRange(6, 60)
  assert.deepEqual(submitted(mesh, sun), [6, 60])
  mesh.geometry.setDrawRange(0, Infinity)
  mesh.geometry.attributes.position.needsUpdate = true
  assert.deepEqual(submitted(mesh, sun), [0, Infinity])
  const replacement = batch([-4, 0, 4])
  replacement.geometry.setIndex(replacement.geometry.index.clone())
  assert.deepEqual(submitted(replacement, sun), [0, Infinity])
})

test('every omitted triangle lies beyond a single light plane under transformed views', () => {
  const mesh = batch(Array.from({ length: 39 }, (_, i) => i * .45 - 8.55))
  const { index, attributes } = mesh.geometry
  const sun = light(), clip = new Matrix4(), v = new Vector3()
  let omitted = 0, kept = 0
  for (let i = 0; i < 96; i++) {
    mesh.rotation.set(.2, i * .05, i * -.01)
    mesh.scale.set(1.3, .9, .85)
    sun.position.set(6 * Math.sin(i), Math.cos(i / 3), 5)
    sun.lookAt(0, 0, 0)
    sun.zoom = 1 + .25 * Math.cos(i)
    sun.updateProjectionMatrix()
    const [start, count] = submitted(mesh, sun)
    clip.multiplyMatrices(sun.projectionMatrix, mesh.modelViewMatrix)
    for (let j = 0; j < index.count; j += 3) {
      if (j >= start && j < start + count) { kept++; continue }
      let planes = 63
      for (let k = j; k < j + 3; k++) {
        v.fromBufferAttribute(attributes.position, index.getX(k)).applyMatrix4(clip)
        planes &= (v.x < -1 ? 1 : v.x > 1 ? 2 : 0) |
          (v.y < -1 ? 4 : v.y > 1 ? 8 : 0) |
          (v.z < -1 ? 16 : v.z > 1 ? 32 : 0)
      }
      assert.ok(planes, 'rejected a triangle intersecting the light')
      omitted++
    }
  }
  assert.ok(omitted > 0 && kept > 0)
})
