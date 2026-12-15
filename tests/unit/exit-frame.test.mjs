import test from 'node:test'
import assert from 'node:assert/strict'
import { outdoorFrameComplete } from '../../src/home/exitFrame.js'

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
