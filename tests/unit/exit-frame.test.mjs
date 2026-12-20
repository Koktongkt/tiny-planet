import test from 'node:test'
import assert from 'node:assert/strict'
import { Group, PerspectiveCamera } from 'three'
import { outdoorFrameComplete, visibleWalkersReady } from '../../src/home/exitFrame.js'

function context() {
  return {
    TIMEOUT_EXPIRED: 1, WAIT_FAILED: 2, status: 1,
    isContextLost() { return this.lost },
    fenceSync() { return {} },
    flush() { this.flushed = true },
    clientWaitSync(sync, flags, timeout) { assert.equal(timeout, 0); return this.status },
    deleteSync(sync) { this.deleted = sync }
  }
}
test('exit waits for outdoor visibility and a completed GPU frame', () => {
  const gl = context(), exit = {}
  assert.equal(outdoorFrameComplete(exit, gl), false)
  assert.ok(!gl.flushed)
  exit.culled = true
  assert.equal(outdoorFrameComplete(exit, gl), false)
  const sync = exit.sync
  assert.ok(sync && gl.flushed)
  for (let i = 0; i < 50; i++) assert.equal(outdoorFrameComplete(exit, gl), false)
  gl.status = 3
  assert.equal(outdoorFrameComplete(exit, gl), true)
  assert.equal(gl.deleted, sync)
})
test('lost context requires fresh culling and rendering', () => {
  const gl = context(), exit = { culled: true }
  outdoorFrameComplete(exit, gl)
  gl.lost = true
  assert.equal(outdoorFrameComplete(exit, gl), false)
  gl.lost = false
  assert.equal(outdoorFrameComplete(exit, gl), false)
  assert.equal(exit.culled, false)
  assert.equal(exit.sync, null)
})
test('a failed GPU fence still requires another rendered frame', () => {
  const gl = context(), exit = { culled: true }
  gl.status = gl.WAIT_FAILED
  assert.equal(outdoorFrameComplete(exit, gl), false)
  assert.equal(outdoorFrameComplete(exit, gl), false)
  assert.equal(outdoorFrameComplete(exit, gl), true)
  gl.fenceSync = () => null
  const next = { culled: true }
  assert.equal(outdoorFrameComplete(next, gl), false)
  assert.equal(outdoorFrameComplete(next, gl), true)
})
test('early exit waits only for visible villager models, using their stable boot indices', () => {
  const camera = new PerspectiveCamera(60, 1, .01, 100)
  const walker = (i, x, z, visible = true) => {
    const obj = new Group()
    obj.position.set(x, 0, z)
    obj.updateMatrixWorld()
    obj.visible = visible
    return { i, h: .5, obj }
  }
  const hidden = [walker(0, 0, 5), walker(1, 6, -4), walker(2, 0, -3, false)]
  assert.equal(visibleWalkersReady(camera, [], {}), true)
  assert.equal(visibleWalkersReady(camera, hidden, {}), true)
  // Her feet are outside the image, but her arm might reach into the frame.
  const arriving = [...hidden, walker(7, 2.5, -4)]
  assert.equal(visibleWalkersReady(camera, arriving, { 'villager-3': true }), false)
  assert.equal(visibleWalkersReady(camera, arriving, { 'villager-7': true }), true)
  assert.equal(visibleWalkersReady(camera, arriving, { villagers: true }), true)
})
test('a pending villager invalidates the old fence until a new cull and composition', () => {
  const gl = context(), exit = { culled: true, walkersReady: () => true }
  assert.equal(outdoorFrameComplete(exit, gl), false)
  const stale = exit.sync
  exit.walkersReady = () => false
  gl.status = 3
  assert.equal(outdoorFrameComplete(exit, gl), false)
  assert.equal(gl.deleted, stale)
  exit.walkersReady = () => true
  assert.equal(outdoorFrameComplete(exit, gl), false)
  exit.culled = true
  assert.equal(outdoorFrameComplete(exit, gl), false)
  assert.notEqual(exit.sync, stale)
  assert.equal(outdoorFrameComplete(exit, gl), true)
})
