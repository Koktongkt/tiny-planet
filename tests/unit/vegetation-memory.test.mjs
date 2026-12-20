import './_dom-stub.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { BoxGeometry, InstancedMesh, Matrix4, Mesh, PerspectiveCamera, Scene } from 'three'
import { Builder, CATALOG } from '../../src/props/kit.js'
import { buildClimbers } from '../../src/art/trees/climbers.js'
import { treeGeo, treeMaterial, worldTreeMaterials } from '../../src/art/trees/kit.js'
import { plantGeo, plantMaterial, worldPlantMaterials } from '../../src/art/vegetation/kit.js'
import { seasonizeScene, patchOptions } from '../../src/art/season/patch.js'
import { memory } from '../../src/memory/index.js'

test('shared ink preserves every attribute, omitted details and triangle order', () => {
  const tier = 1
  for (const id of ['treePuffy', 'treePersimmon', 'vegGrass', 'vegFern', 'vegFlower', 'vegFlowerBush']) {
    const tree = id.startsWith('tree')
    const recipe = CATALOG[id], builder = new Builder({ ...recipe.pal }, { lo: !tree })
    recipe.build(builder, { ...recipe.opts, tier })
    const expected = builder.geos().outline.applyMatrix4(new Matrix4().makeScale(1.25, 1.25, 1.25))
    const { body, outline } = (tree ? treeGeo : plantGeo)(id, tier)
    assert.notEqual(body, outline) // mesh consumers use identity for material selection
    assert.deepEqual(outline.index.array, expected.index.array, id)
    for (const [key, a] of Object.entries(expected.attributes)) {
      assert.deepEqual(outline.attributes[key].array, a.array, id + '.' + key)
    }
    if (['treePuffy', 'vegGrass', 'vegFern'].includes(id)) {
      assert.equal(body.index, outline.index)
      for (const k of ['normal', 'position', 'leafMask']) assert.equal(body.attributes[k], outline.attributes[k])
    } else assert.notEqual(body.index, outline.index)
  }
  assert.equal(plantGeo('vegGrass', 1), plantGeo('vegGrass', 1, { leaves: 3 }))
  assert.notEqual(plantGeo('vegGrass', 1), plantGeo('vegGrass', 1, { leaves: 4 }))
})

test('shared plants survive cast completion and release both meshes at world teardown', () => {
  const near = plantGeo('vegGrass', 0), far = plantGeo('vegGrass', 2)
  const released = []
  for (const geo of [near.body, near.outline, far.body]) geo.addEventListener('dispose', () => released.push(geo))
  memory.stage('villagers', 1)
  assert.equal(near, plantGeo('vegGrass', 0))
  assert.equal(released.length, 0)
  memory.disposeWorld()
  memory.disposeWorld()
  assert.equal(released.length, 3)
  assert.equal(new Set(released).size, 3)
  assert.notEqual(near, plantGeo('vegGrass', 0))
  memory.disposeWorld()
})

test('canopy instances keep the original tree attributes with crown-only indices', () => {
  const { crown, mats } = buildClimbers(1, true)
  assert.equal(crown[1], crown[2])
  assert.equal(mats.crown, worldTreeMaterials('treeCamphor').body)
  for (const tier of [1, 2]) {
    const { body } = treeGeo('treeCamphor', tier, { grove: true })
    const g = crown[tier - 1]
    for (const [name, attr] of Object.entries(body.attributes)) assert.equal(g.attributes[name], attr)
    assert.notEqual(g.index, body.index)
    assert.ok(g.index.array.every(i => body.attributes.leafMask.getX(i) === 1))
    assert.deepEqual(g.boundingSphere, body.boundingSphere)
  }
})

test('only compatible world shaders share a lifetime, including the active season patch', async () => {
  const puff = worldTreeMaterials('treePuffy')
  assert.equal(puff, worldTreeMaterials('treeMaple'))
  assert.notEqual(puff, worldTreeMaterials('treeSakura'))
  assert.notEqual(worldTreeMaterials('treeCamphor'), worldTreeMaterials('treePine'))
  assert.notEqual(treeMaterial('treePuffy'), puff.body)
  const green = worldPlantMaterials(1, false, 'grass')
  assert.equal(green, worldPlantMaterials(1, false, 'grass'))
  assert.notEqual(green, worldPlantMaterials(.35, false, 'grass'))
  assert.notEqual(green, worldPlantMaterials(1, true, 'flower'))
  const first = new InstancedMesh(treeGeo('treePuffy', 1).body, puff.body, 1)
  const other = new InstancedMesh(treeGeo('treeMaple', 1).body, puff.body, 1)
  const scene = new Scene().add(first, other)
  const patches = await seasonizeScene(scene)
  assert.deepEqual(patches.patched, { leaf: 1 })
  other.visible = false
  scene.remove(first)
  patches.rescan()
  assert.equal(patchOptions(puff.body).masked, true)
  scene.remove(other)
  patches.rescan()
  assert.deepEqual(patches.patched, {})
  assert.equal(patchOptions(puff.body), null)
  scene.add(first)
  assert.equal(patches.rescan(), 1)
  let count = 0
  for (const item of [puff.body, puff.outline, green.body, green.outline, first.geometry]) {
    item.addEventListener('dispose', () => count++)
  }
  memory.disposeWorld()
  patches.restore()
  assert.equal(count, 5)
  assert.notEqual(worldTreeMaterials('treePuffy'), puff)
  memory.disposeWorld()
})

test('early season teardown releases warmed clones exactly once without disposing borrowed geometry', async () => {
  const mat = plantMaterial(), box = new BoxGeometry(), scene = new Scene().add(new Mesh(box, mat))
  let clones = 0, disposed = 0
  box.addEventListener('dispose', () => disposed++)
  const gl = {
    properties: { get: () => ({}) }, getRenderTarget: () => null,
    compileAsync(tmp) {
      tmp.children[0].material.addEventListener('dispose', () => clones++)
      return Promise.reject(new Error('compile-on-render fallback'))
    },
  }
  const patches = await seasonizeScene(scene, { gl, camera: new PerspectiveCamera() })
  assert.equal(clones, 0)
  patches.restore()
  patches.restore()
  assert.equal(clones, 1)
  assert.equal(disposed, 0)
  assert.equal(patchOptions(mat), null)
})
