import test from 'node:test'
import assert from 'node:assert/strict'
import { BoxGeometry, Color, Frustum, InstancedMesh, Matrix4, PerspectiveCamera } from 'three'
import { plantFilter } from '../../src/world/forestVisibility.js'

function patch(xs, shadows = false) {
  const mesh = new InstancedMesh(new BoxGeometry(.2, .2, .2), undefined, xs.length)
  mesh.castShadow = shadows
  xs.forEach((x, i) => {
    mesh.setMatrixAt(i, new Matrix4().makeTranslation(x, 0, 10))
    mesh.setColorAt(i, new Color().setRGB(i, .25, .5))
  })
  const hull = mesh.clone()
  hull.instanceMatrix = mesh.instanceMatrix
  return { mesh, hull, foliage: true }
}

function drawn(mesh) {
  mesh.onBeforeRender()
  const n = mesh.count
  mesh.onAfterRender()
  return n
}

test('a distant patch takes one broad check, with no stale result after zoom, parent movement or restore', t => {
  const original = Frustum.prototype.intersectsSphere
  const checks = t.mock.method(Frustum.prototype, 'intersectsSphere', function (sphere) {
    return original.call(this, sphere)
  })
  const camera = new PerspectiveCamera(45, 1, .01, 60), filter = plantFilter()
  const parent = new Matrix4(), b = patch(Array.from({length:32}, (_, i) => 3 + i * .01))
  const poses = b.mesh.instanceMatrix.array.slice(), colors = b.mesh.instanceColor.array.slice()
  camera.position.z = 12
  function frame() {
    filter.reset()
    filter.begin(camera, parent)
    filter.filter(b, 9.4)
    assert.equal(b.mesh.count, b.hull.count)
    return b.mesh.count
  }
  assert.equal(frame(), 0)
  assert.equal(checks.mock.callCount(), 1)
  assert.equal(frame(), 0)
  assert.equal(checks.mock.callCount(), 1)
  assert.equal(b.nearest, Infinity)
  camera.fov = 130
  camera.updateProjectionMatrix()
  assert.equal(frame(), 32)
  camera.fov = 45
  camera.updateProjectionMatrix()
  assert.equal(frame(), 0)
  parent.makeTranslation(-2, 0, 0)
  const partial = frame()
  assert.ok(partial > 0 && partial < 32)
  assert.ok(Number.isFinite(b.nearest))
  filter.filter(b, 9.4, true)
  assert.equal(b.mesh.count, 32)
  assert.deepEqual(b.mesh.instanceMatrix.array, poses)
  assert.deepEqual(b.mesh.instanceColor.array, colors)
  assert.equal(frame(), partial)
})

test('aggregate bounds retain shadow padding and the widest tier, including after a mode change', () => {
  const camera = new PerspectiveCamera(45, 1, .01, 60), filter = plantFilter()
  camera.position.z = 12
  filter.begin(camera, new Matrix4())
  const xs = Array.from({length:12}, (_, i) => 1.6 + .01 * i)
  const trees = patch(xs, true)
  filter.filter(trees, 9.4)
  assert.equal(trees.mesh.count, 12)
  assert.equal(drawn(trees.mesh), 0)
  assert.equal(drawn(trees.hull), 0)
  const plants = patch(xs)
  plants.lo2 = new InstancedMesh(new BoxGeometry(3, .2, .2), undefined, xs.length)
  filter.filter(plants, 9.4)
  assert.equal(plants.mesh.count, 12)
  const casters = patch(xs, true)
  filter.blank(casters, 9.4)
  assert.equal(drawn(casters.mesh), 0)
  assert.equal(casters.mesh.count, 12)
  filter.blank(casters, 9.4, true)
  assert.equal(drawn(casters.mesh), 12)
  filter.blank(casters, 9.4)
  assert.equal(drawn(casters.mesh), 0)
  assert.equal(casters.mesh.count, 12)
})

test('a caster swap writes both endpoints while a compacted flower patch only writes the changed slots', () => {
  const camera = new PerspectiveCamera(45, 1, .01, 60), filter = plantFilter()
  camera.position.z = 12
  filter.begin(camera, new Matrix4())
  for (const caster of [false, true]) {
    const b = patch([0,3,3,3,0,3,3,3,3,3,3,3], caster)
    if (caster) filter.blank(b, 9.4)
    else filter.filter(b, 9.4)
    for (const attr of [b.mesh.instanceMatrix, b.mesh.instanceColor]) {
      const size = attr.itemSize
      assert.deepEqual(attr.updateRanges, [{start:size, count:(caster ? 4 : 1)*size}])
      const version = attr.version
      if (caster) filter.blank(b, 9.4)
      else filter.filter(b, 9.4)
      assert.equal(attr.version, version)
    }
    assert.equal(b.mesh.instanceColor.array[3], 4)
    assert.equal(drawn(b.mesh), 2)
  }
})
