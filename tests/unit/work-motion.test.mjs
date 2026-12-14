import test from 'node:test'
import assert from 'node:assert/strict'
import { workTime, workPose, installWork } from '../../src/animation/work.js'

for (const [action, period, anchors] of [
  ['hoe', 2.6, [0, .94, 1.404, 2.24, 2.6]],
  ['plant', 5.6, [.5, 1.2, 1.6, 1.75, 1.9, 3.4, 3.55, 3.7, 5.6]],
  ['teaPour', 0, [0, 1.45, 2.25, 3.05, 4.4, 5, 6]],
]) {
  test(action + ' advances smoothly through fixed contacts', () => {
    for (const t of anchors) assert.equal(workTime(action, t), t)
    let previous = 0, changed = false
    for (let i = 1; i <= 600; i++) {
      const t = i / 100
      const sampled = workTime(action, t)
      assert.ok(sampled > previous)
      assert.equal(workTime(action, t, 0), t)
      if (period) assert.ok(Math.abs(workTime(action, t + period) - sampled - period) < 1e-10)
      if (sampled !== t) changed = true
      previous = sampled
    }
    assert.ok(changed)
  })
}

test('work accents yield to movement and conversation and scale for reduced motion', () => {
  function pitch(settings) {
    const body = { head: { rotation: { x: 0, y: 0 } }, chest: { rotation: { z: 0 } } }
    workPose(body, { act: 'hoe', workTime: 1.07, actW: 1, ...settings })
    return body.head.rotation.x
  }
  assert.ok(pitch() > 0)
  assert.equal(pitch({ workStrength: .5 }), pitch() / 2)
  assert.equal(pitch({ lessMotion: true }), pitch() / 4)
  for (const state of [{ move: 1 }, { talking: true }, { actW: 0 }, { act: 'wave' }]) {
    assert.equal(pitch(state), 0)
  }
})

test('live work uses approved strengths without retiming the simulation or unrelated tasks', () => {
  for (const [name, act, strength] of [['Tetsuo', 'hoe', 1], ['Sachi', 'plant', .75], ['Shizuka', 'teaPour', .75]]) {
    const st = { contextual: true, act, actW: 1, teaTime: 1, farmTime: 1 }
    const remove = installWork(st, name, false)
    const body = { head: { rotation: { x: 0, y: 0 } }, chest: { rotation: { z: 0 } } }
    st.workPose(body, st)
    assert.ok(body.head.rotation.x > 0)
    assert.equal(st.workStrength, strength)
    assert.equal(st.sampleWork(act, 1), workTime(act, 1, strength))
    assert.equal(st.sampleWork('repairScarecrow', 1), 1)
    assert.equal(st.teaTime, 1)
    assert.equal(st.farmTime, 1)
    remove()
    assert.equal(st.workPose, undefined)
    assert.equal(st.sampleWork, undefined)
  }
  assert.equal(installWork({}, 'Tetsuo', false), undefined)
  assert.equal(installWork({ contextual: true }, 'Yui', false), undefined)
})
