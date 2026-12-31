import test from 'node:test'
import assert from 'node:assert/strict'
import {
  BackSide, BoxGeometry, Group, Matrix4, Mesh, MeshBasicMaterial, MeshToonMaterial, ShaderMaterial,
} from 'three'
import { keeperBatches } from '../../src/world/keeperBatches.js'
import { horizonLists } from '../../src/hull.js'

test('Keeper timber preserves local transforms, light response and independent ink through camera changes', () => {
  const scene = new Group(), outer = new Group(), planet = new Group(), prop = new Group()
  scene.add(outer)
  outer.add(planet)
  planet.add(prop)
  prop.position.set(1, 10, 2)
  prop.rotation.x = .65
  prop.scale.setScalar(1.58)
  const box = new BoxGeometry(), wood = new MeshToonMaterial({ color:'#86452f' })
  const ink = new ShaderMaterial({ side:BackSide, uniforms:{ uT:{value:.0075} } })
  const bodies = [], outlines = []
  for (const s of [-1, 1]) {
    const rail = new Group()
    rail.position.set(s * .072, .308, .006)
    rail.rotation.z = -s * .43
    const body = new Mesh(box, wood), line = new Mesh(box, ink)
    body.scale.set(.165, .006, .005)
    line.scale.copy(body.scale)
    rail.add(body, line)
    prop.add(rail)
    bodies.push(body)
    outlines.push(line)
  }
  const state = keeperBatches(prop)
  state.update()
  scene.updateMatrixWorld(true)
  const [batch] = prop.children.filter(o => o.isInstancedMesh)
  assert.equal(batch.count, 2)
  assert.equal(batch.material, wood)
  assert.equal(batch.geometry, box)
  assert.equal(batch.visible, true)
  assert.equal(batch.castShadow, false)
  assert.equal(batch.receiveShadow, false)
  for (let i = 0; i < bodies.length; i++) {
    const m = new Matrix4()
    batch.getMatrixAt(i, m)
    m.premultiply(batch.matrixWorld)
    m.elements.forEach((v, j) => assert.ok(Math.abs(v - bodies[i].matrixWorld.elements[j]) < 1e-7))
    assert.equal(bodies[i].visible, false)
  }
  const lists = horizonLists()
  lists.refresh(planet)
  assert.deepEqual(lists.ink.map(o => o.o.id), outlines.map(o => o.id))
  assert.ok(bodies.every(m => lists.meshes.includes(m)))
  outlines[0].layers.disable(0)
  bodies[0].layers.disable(0)
  state.update()
  assert.equal(batch.visible, false)
  assert.ok(bodies.every(m => m.visible))
  assert.equal(bodies[0].layers.mask, 0)
  assert.equal(bodies[1].layers.mask, 1)
  bodies[0].layers.enable(0)
  state.update()
  assert.equal(batch.visible, true)
  assert.equal(outlines[0].layers.mask, 0)
  assert.equal(outlines[1].layers.mask, 1)
  state.dispose()
  assert.equal(batch.parent, null)
  assert.ok(bodies.every(m => m.visible))
})

test('Keeper batches respect glow, order, independent shadow flags and resource ownership', () => {
  const prop = new Group(), shape = new BoxGeometry(), glow = new MeshBasicMaterial()
  const parts = Array.from({ length:6 }, () => new Mesh(shape, glow))
  parts[2].renderOrder = 2
  parts[3].castShadow = true
  parts[4].receiveShadow = true
  parts[5].material = glow.clone()
  prop.add(...parts)
  const state = keeperBatches(prop)
  state.update()
  const batches = prop.children.filter(m => m.isInstancedMesh)
  assert.equal(batches.length, 1)
  const [batch] = batches
  assert.equal(batch.count, 2)
  glow.color.set('#ffd496')
  assert.equal(batch.material.color.getHex(), 0xffd496)
  assert.ok(parts.slice(2).every(o => o.visible))
  parts[0].receiveShadow = true
  state.update()
  assert.ok(parts.every(o => o.visible))
  assert.equal(batch.visible, false)
  parts[0].receiveShadow = false
  parts[0].geometry = new BoxGeometry()
  state.update()
  assert.equal(batch.visible, false)
  parts[0].geometry.dispose()
  parts[0].geometry = shape
  state.update()
  assert.equal(batch.visible, true)
  const disposed = []
  for (const resource of [batch, shape, glow]) resource.addEventListener('dispose', () => disposed.push(resource))
  state.dispose()
  assert.equal(disposed.length, 1)
  assert.equal(disposed[0], batch)
  assert.equal(prop.children.length, parts.length)
})
