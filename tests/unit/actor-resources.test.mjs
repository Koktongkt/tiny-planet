import test from 'node:test'
import assert from 'node:assert/strict'
import { Bone, BoxGeometry, BufferAttribute, Group, Mesh, MeshBasicMaterial, PlaneGeometry, Skeleton, SkinnedMesh, SphereGeometry, Vector3 } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { accessoryBall, costumeBatch, mergeAccessory } from '../../src/characters/rig/costume.js'
import { trimBatch } from '../../src/characters/rig/trimBatch.js'
import { drape, ease, seatedPoint } from '../../src/characters/villagers/millPose.js'
import { visualRecord } from '../../src/memory/visual.js'
import { memory } from '../../src/memory/index.js'

test('mixed rigid accessories preserve the expanded draw stream, orbit cutoff and all custom attributes', () => {
  const parts = [new SphereGeometry(1, 44, 28), new BoxGeometry().toNonIndexed()]
  for (const g of parts) {
    const values = Float32Array.from({ length: g.attributes.position.count }, (_, i) => i / 3)
    g.setAttribute('aInk', new BufferAttribute(values, 1))
  }
  const expected = mergeGeometries(parts.map(g => (g.index ? g.toNonIndexed() : g.clone()).deleteAttribute('uv')))
  const merged = mergeAccessory(parts)
  const record = visualRecord(merged)
  assert.equal(merged.userData.flatVertexCount, expected.attributes.position.count)
  assert.ok(record.bytes < expected.attributes.position.array.byteLength)
  assert.equal(parts[1].index, null)
  assert.ok(parts[0].hasAttribute('uv'))
  parts[0].translate(10, 10, 10)
  merged.attributes.position.onUploadCallback()
  assert.equal(record.uploaded, true)
  merged.dispose()
  assert.equal(record.uploaded, false)
  const actual = merged.toNonIndexed()
  for (const [key, attr] of Object.entries(expected.attributes)) assert.deepEqual(actual.attributes[key].array, attr.array)
})

test('only matching colour and ink draws share a complete costume geometry, within one attachment', () => {
  const ball = accessoryBall(24, 16), panel = new BoxGeometry().toNonIndexed()
  assert.equal(accessoryBall(24, 16), ball)
  assert.notEqual(ball, accessoryBall())
  const material = new MeshBasicMaterial(), ink = new MeshBasicMaterial()
  const build = entries => costumeBatch(entries, material, ink).children
  const entries = [[ball, '#d4a253'], [ball, '#5c9010']]
  const [a, b] = build(entries)
  assert.equal(a.geometry, b.geometry)
  assert.equal(a.material, material)
  assert.equal(b.material, ink)
  assert.notEqual(a.geometry, build(entries)[0].geometry)
  for (const parts of [[[ball, 0], [ball, 0, false]], [[panel, 0]]]) {
    const [x, y] = build(parts)
    assert.notEqual(x.geometry, y.geometry)
  }
  memory.disposeWorld()
})

test('rigid trim weights are exact and indices widen for large rigs', () => {
  for (const count of [256, 257]) {
    const body = new SkinnedMesh()
    const bones = Array.from({ length: count }, () => new Bone())
    body.add(...bones)
    body.bind(new Skeleton(bones))
    const part = new Group().add(new Mesh(new BoxGeometry()))
    bones.at(-1).userData.rest = new Vector3()
    bones.at(-1).add(part)
    const release = trimBatch([part])
    const { skinIndex, skinWeight } = body.getObjectByName('Fitted trims').geometry.attributes
    assert.equal(skinIndex.array.BYTES_PER_ELEMENT, count === 256 ? 1 : 2)
    assert.equal(skinIndex.getX(0), count - 1)
    assert.equal(skinWeight.array.BYTES_PER_ELEMENT, 1)
    assert.equal(skinWeight.getX(0), 1)
    assert.equal(skinWeight.getY(0), 0)
    release()
  }
})

test('indexed miller patterns reproduce the original flat seated normals throughout a sit and stand', () => {
  const S = { bellyY: .22, knY: .076 }
  const pattern = new Mesh(new PlaneGeometry(.12, .15, 8, 18).translate(0, .17, .075))
  const rest = pattern.geometry.toNonIndexed(), seated = rest.clone(), active = new Mesh(rest.clone())
  const pos = seated.attributes.position
  for (let i = 0; i < pos.count; i++) pos.setXYZ(i, ...seatedPoint(pos.getX(i), pos.getY(i), pos.getZ(i), S, false))
  seated.computeVertexNormals()
  const update = drape([active], S, false, new Group(), [pattern])
  for (const actW of [.18, .51, 1, .37, 0]) {
    update({ act: 'sit', actW })
    const amount = ease(actW, 0, .85)
    for (const key of ['position', 'normal']) {
      const a = rest.attributes[key].array, b = seated.attributes[key].array
      const expected = a.map((v, i) => v + amount * (b[i] - v))
      assert.deepEqual(active.geometry.attributes[key].array, expected)
    }
  }
  assert.deepEqual(pattern.geometry.toNonIndexed().attributes.position.array, rest.attributes.position.array)
})
