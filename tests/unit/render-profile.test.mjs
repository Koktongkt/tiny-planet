import test from 'node:test'
import assert from 'node:assert/strict'
import { category, startCapture, reconcile } from '../perf/render-profile.mjs'

test('reports actual instances, ink and shadow work and restores the renderer', () => {
  const render = { calls: 0, triangles: 0 }
  function reset() { render.calls = render.triangles = 0 }
  function draw(cam, scene, geo, mat, obj) { render.calls++; render.triangles += obj.count * 10 }
  const gl = { info: { render, reset }, renderBufferDirect: draw }
  const tree = { id: 1, count: 3, isInstancedMesh: true, isObject3D: true }
  const villager = { id: 2, count: 1, isSkinnedMesh: true, isObject3D: true }
  const host = { __camera: {}, __profileScene: { gl, batches: [{mesh: tree, foliage: true}], villagers: [{obj: villager, key: 'ume'}] },
    __profileRoots: [{current:{type:function Tree(){},stateNode:tree}}] }
  startCapture(1, host)
  gl.info.reset()
  gl.renderBufferDirect(host.__camera, {}, {}, {}, tree)
  gl.renderBufferDirect(host.__camera, {}, {}, {side: 1, uniforms: {uT: {}}}, villager)
  tree.count = 5
  gl.renderBufferDirect({}, {}, {}, {isMeshDepthMaterial: true}, tree)
  host.__calls = 3
  host.__tris = 90
  gl.info.reset()
  const frame = host.__profileFrames[0]
  assert.equal(frame.rows[0].path, 'Tree')
  assert.equal(frame.rows[0].instances, 3)
  assert.deepEqual(reconcile(frame), {
    Vegetation: {colour: 30, outline: 0, shadow: 50, calls: 2},
    Villagers: {colour: 0, outline: 10, shadow: 0, calls: 1},
  })
  assert.equal(gl.info.reset, reset)
  assert.equal(gl.renderBufferDirect, draw)
  assert.throws(() => reconcile({...frame, tris: 89}), /do not match/)
  assert.throws(() => reconcile({...frame, calls: 2}), /do not match/)
})
test('keeps unknown draws separate and distinguishes people, animals, plants and buildings', () => {
  for (const [path, expected] of [['Planet/Walker/Chibi', 'Villagers'], ['Planet/Monkey', 'Animals'],
    ['Planet/Tree', 'Vegetation'], ['Planet/House', 'Buildings'], ['Planet', 'Other / mixed']]) {
    assert.equal(category({path}), expected)
  }
})
