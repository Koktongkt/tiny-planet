import test from 'node:test'
import assert from 'node:assert/strict'
import { idleFrames } from '../../src/title/idleFrames.js'

for (const worker of [true, false]) {
  const mode = worker ? 'worker' : 'local'
  test(mode + ' garden does not mistake intentional pacing for dropped frames', () => {
    const changes = []
    const idle = idleFrames(worker, value => changes.push(value))
    for (let now = 0; now < 1000; now += 180) {
      assert.equal(idle.due(now), true)
      idle.drew(now, now, now + 33)
      // The 132 ms pause used to count towards the overload threshold.
      assert.equal(idle.due(now + 50), false)
      assert.equal(idle.due(now + 160), false)
    }
    assert.deepEqual(changes, [])
  })

  test(mode + ' garden retries without input and returns to normal on a healthy frame', () => {
    const changes = []
    const idle = idleFrames(worker, value => changes.push(value))
    for (let i = 0; i < 3; ++i) {
      const start = i * 150
      assert.equal(idle.due(start), true)
      idle.drew(start, start, start + 3)
    }
    assert.equal(idle.due(450), false)
    assert.deepEqual(changes, [true])
    assert.equal(idle.due(1000), false)
    assert.equal(idle.due(1700), true)
    idle.drew(1700, 1700, 1703)
    idle.due(1716)
    assert.deepEqual(changes, [true, false])
    assert.equal(idle.due(1780), true)
  })

  test(mode + ' garden limits expensive retries, but user input bypasses the delay', () => {
    const changes = []
    const idle = idleFrames(worker, value => changes.push(value))
    for (const start of [0, 2000, 4000]) {
      assert.ok(idle.due(start))
      idle.drew(start, start, start + 1100)
    }
    assert.equal(idle.due(5200), false)
    assert.equal(idle.due(8000), false)
    assert.equal(idle.due(13200), true)
    idle.drew(13200, 13200, 14300)
    assert.equal(idle.due(14400), false)
    idle.reset()
    assert.ok(idle.due(14401))
    assert.deepEqual(changes, [true, false])
  })
}

test('the garden never submits a second idle frame behind a busy GPU', () => {
  const pending = {}, released = []
  let busy = true
  const gl = {
    SYNC_GPU_COMMANDS_COMPLETE: 1, TIMEOUT_EXPIRED: 2,
    fenceSync: () => pending,
    clientWaitSync(sync, flags, timeout) {
      assert.equal(sync, pending)
      assert.equal(flags, 0)
      assert.equal(timeout, 0)
      return busy ? 2 : 3
    },
    deleteSync(sync) { released.push(sync) }
  }
  const idle = idleFrames(true, () => {}, gl)
  idle.drew(0, 0, 2)
  for (const t of [50, 180, 240]) assert.equal(idle.due(t), false)
  busy = false
  assert.ok(idle.due(260))
  assert.deepEqual(released, [pending])
  idle.drew(260, 260, 261)
  busy = true
  idle.reset()
  assert.ok(idle.due(280))
  assert.deepEqual(released, [pending, pending])
  idle.drew(280, 280, 320)
  assert.equal(idle.due(330, true), false)
  busy = false
  assert.ok(idle.due(350, true))
  assert.deepEqual(released, [pending, pending, pending])
})
