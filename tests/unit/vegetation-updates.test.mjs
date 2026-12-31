import test from 'node:test'
import assert from 'node:assert/strict'
import { BoxGeometry, Color, Group, InstancedBufferAttribute, InstancedMesh, Matrix4, PerspectiveCamera, Vector3 } from 'three'
import { updateInstances } from '../../src/world/vegetationUpdates.js'
import { plantFilter } from '../../src/world/forestVisibility.js'
import { leanTree, treeInstances } from '../../src/world/leanTree.js'

// Apply exactly the components that WebGLAttributes would transfer to an
// existing buffer. A culled draw skips this step, including the range clear.
function upload(attribute, gpu) {
  const { array, updateRanges } = attribute
  if (!updateRanges.length) gpu.set(array)
  for (const { start, count } of updateRanges) gpu.set(array.subarray(start, start + count), start)
  attribute.clearUpdateRanges()
  assert.deepEqual(gpu, array)
}

test('a pending full placement survives filtering, culling and the first buffer upload', () => {
  const poses = new InstancedBufferAttribute(new Float32Array(8 * 16), 16)
  const gpu = poses.array.slice()
  poses.array.fill(1)
  poses.needsUpdate = true
  updateInstances(poses, 5)
  updateInstances(poses, 2)
  upload(poses, gpu)
  updateInstances(poses, 2)
  const version = poses.version
  // A newly allocated GPU buffer copies all data without clearing ranges.
  poses.array[6 * 16] = 9
  updateInstances(poses, 6)
  assert.ok(poses.version > version)
  upload(poses, gpu)
  poses.array.fill(2)
  poses.needsUpdate = true
  updateInstances(poses, 1)
  upload(poses, gpu)
})

test('unrendered writes widen one reusable range until Three consumes it', () => {
  const colors = new InstancedBufferAttribute(new Float32Array(64 * 3), 3)
  const gpu = colors.array.slice()
  colors.array[30] = 2
  colors.addUpdateRange(30, 3)
  colors.array[6] = 1
  updateInstances(colors, 2, 4)
  const range = colors.updateRanges[0]
  for (let i = 0; i < 100; i++) updateInstances(colors, 5)
  assert.deepEqual(colors.updateRanges, [{ start: 6, count: 27 }])
  upload(colors, gpu)
  updateInstances(colors, 7)
  assert.equal(colors.updateRanges[0], range)
  assert.deepEqual(colors.updateRanges, [{ start: 21, count: 3 }])
})

test('a camera turn uploads both swapped trees and a separate pending lean', () => {
  const mesh = new InstancedMesh(new BoxGeometry(.2, .2, .2), undefined, 5)
  const camera = new PerspectiveCamera(45, 1, .01, 60), plants = plantFilter()
  camera.position.z = 12
  mesh.castShadow = true
  for (const [i, x] of [-5, -3, 0, 3, 5].entries()) {
    mesh.setMatrixAt(i, new Matrix4().makeTranslation(x, 0, 10))
    mesh.setColorAt(i, new Color().setRGB(i, i, i))
  }
  const poses = mesh.instanceMatrix, colors = mesh.instanceColor
  const matrices = poses.array.slice(), tints = colors.array.slice()
  const hits = treeInstances(mesh, new Vector3(5, 0, 10))
  leanTree(hits, new Vector3(0, 0, 1), .2)
  plants.begin(camera, new Matrix4())
  plants.blank({ mesh }, 9.4)
  assert.deepEqual(poses.updateRanges, [{ start: 0, count: 80 }])
  assert.deepEqual(colors.updateRanges, [{ start: 0, count: 9 }])
  upload(poses, matrices)
  upload(colors, tints)
  leanTree(hits, new Vector3(0, 0, 1), 0)
  assert.deepEqual(poses.updateRanges, [{ start: 64, count: 16 }])
  upload(poses, matrices)
})

test('medium clusters mark one upload for the occupied part of a shared pool', () => {
  const mesh = new InstancedMesh(new BoxGeometry(.2, .2, .2), undefined, 4)
  for (let i = 0; i < 4; i++) {
    mesh.setMatrixAt(i, new Matrix4().makeTranslation(.1 * i, 0, 11))
    mesh.setColorAt(i, new Color().setRGB(i, 1, 0))
  }
  const camera = new PerspectiveCamera(45, 1, .01, 60), plants = plantFilter()
  const lo = mesh.clone(), medium = { capacity: 256 }
  new Group().add(lo)
  camera.position.z = 20
  plants.begin(camera, new Matrix4())
  plants.filter({ foliage: true, mesh, lo, medium }, 9.4, false, 7)
  const { instanceMatrix, instanceColor } = medium.mesh
  assert.equal(instanceMatrix.version, 1)
  assert.equal(instanceColor.version, 1)
  assert.deepEqual(instanceMatrix.updateRanges, [{ start: 0, count: 64 }])
  assert.deepEqual(instanceColor.updateRanges, [{ start: 0, count: 12 }])
  medium.release()
})
