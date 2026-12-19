import assert from 'node:assert/strict'
import test from 'node:test'
import { Mesh, SphereGeometry, InstancedMesh, DynamicDrawUsage } from 'three'
import { orbitDetail, orbitGeometry } from '../../src/world/orbitDetail.js'
import { meadowCrown, meadowPlant } from '../../src/world/meadowPlants.js'

test('orbit reuses the painted surface and restores the exact original on return', () => {
  const source = new SphereGeometry(.14, 64, 48).toNonIndexed()
  const mesh = new Mesh(source)
  const detail = orbitDetail()
  detail.reduce(mesh)
  const far = mesh.geometry
  assert.notEqual(far, source)
  assert.equal(far.attributes.position, source.attributes.position)
  assert.equal(far.attributes.normal, source.attributes.normal)
  assert.ok(far.index.count > 0 && far.index.count < source.attributes.position.count / 3)
  const idx = far.index.array
  for (let i = 0; i < idx.length; i += 3) {
    const ids = idx.slice(i, i+3)
    assert.equal(new Set(ids).size, 3)
    assert.ok(ids.every(v => v < source.attributes.position.count))
  }
  detail.reduce(mesh)
  detail.restore()
  assert.equal(mesh.geometry, source)
  detail.reduce(mesh)
  assert.equal(mesh.geometry, far)
  const replacement = new SphereGeometry()
  mesh.geometry = replacement
  detail.restore()
  assert.equal(mesh.geometry, replacement)
})

test('leave animated, instanced and small geometry alone', () => {
  const source = new SphereGeometry(.14, 64, 48)
  const mesh = new InstancedMesh(source, undefined, 4)
  orbitDetail().reduce(mesh)
  assert.equal(mesh.geometry, source)
  source.attributes.position.setUsage(DynamicDrawUsage)
  assert.equal(orbitGeometry(source, .04), source)
  const small = new SphereGeometry(.2, 6, 6)
  assert.equal(orbitGeometry(small, .04), small)
})

test('every flower family keeps its colour and a visible crown in orbit', () => {
  for (let i=0;i<6;i++) {
    const near = meadowPlant(i), far = meadowCrown(i)
    assert.equal(far.attributes.position.count, 15)
    assert.ok(far.attributes.position.count < near.attributes.position.count)
    assert.ok(far.attributes.color.array.every(Number.isFinite))
    assert.ok(far.attributes.position.array.every(Number.isFinite))
  }
})
