import assert from 'node:assert/strict'
import test from 'node:test'
import { BufferGeometry, Float32BufferAttribute, Mesh, SphereGeometry, InstancedMesh, DynamicDrawUsage } from 'three'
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

// A merged triangle that borrows the (0,0,0) normal of a zero-area sliver shades to NaN. The bloom blur then
// spreads that one pixel over the whole screen, and desktop planet view turns white.
test('the orbit mesh never borrows a normal from a zero-area sliver', () => {
  const ball = new SphereGeometry(.4, 72, 48).toNonIndexed()
  const p = ball.attributes.position.array, n = ball.attributes.normal.array, pos = [], nor = []
  for (let i = 0; i < p.length; i += 9) { // a sliver in front of every real face, so it is met first in its cell
    const a = [p[i], p[i+1], p[i+2]]
    pos.push(...a, ...a, ...a); nor.push(0,0,0, 0,0,0, 0,0,0)
    pos.push(...p.slice(i, i+9)); nor.push(...n.slice(i, i+9))
  }
  const source = new BufferGeometry()
  source.setAttribute('position', new Float32BufferAttribute(pos, 3))
  source.setAttribute('normal', new Float32BufferAttribute(nor, 3))
  const far = orbitGeometry(source, .038), N = far.attributes.normal
  assert.notEqual(far, source)
  assert.ok(far.index.count > 600)
  for (const i of far.index.array) assert.ok(Math.hypot(N.getX(i), N.getY(i), N.getZ(i)) > .5)
})
