import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { sleeveParts } from '../../src/art/chibi/sleeveParts.js'

function arm(size) {
  const S = { armA: 0.31, ar: [0.021, 0.019, 0.016] }
  for (const k of ['L', 'R']) {
    const dir = new Vector3((k === 'L' ? -1 : 1) * Math.sin(S.armA), -Math.cos(S.armA), 0)
    S['sh' + k] = new Vector3()
    S['el' + k] = dir.clone().multiplyScalar(size)
    S['wr' + k] = dir
      .clone()
      .multiplyScalar(1.87 * size)
      .add(new Vector3(0, 0, 0.004))
  }
  return S
}

for (const cut of [
  { length: 0.83, ease: 1.32, tilt: 0.08, trim: '#ccbbaa' },
  { long: true, cuff: '#225577', trim: '#ffffff' },
]) {
  const label = cut.long ? 'wrist cuff' : 'short sleeve'
  test(label + ' mirrors the cut, keeps trim in the colour batch and follows limb length', () => {
    let last = 0
    for (const size of [0.05, 0.08]) {
      const S = arm(size)
      const [left, right] = ['L', 'R'].map((k) => sleeveParts(S, k, cut, '#ffffff', 1))
      assert.equal(left.length, cut.long ? 3 : 2)
      assert.equal(left.at(-1)[2], false)
      for (const [i, [g]] of left.entries()) {
        const other = right[i][0]
        for (const part of [g, other]) {
          part.computeBoundingBox()
          for (const key of ['position', 'normal']) assert.ok(part.attributes[key].array.every(Number.isFinite))
        }
        assert.ok(Math.abs(g.boundingBox.min.x + other.boundingBox.max.x) < 1e-6)
        assert.ok(Math.abs(g.boundingBox.min.y - other.boundingBox.min.y) < 1e-6)
      }
      const drop = -left.at(-1)[0].boundingBox.min.y
      assert.ok(drop > last)
      last = drop
      for (const [g] of [...left, ...right]) g.dispose()
    }
  })
  test(label + ' trim options leave the sleeve shell identical', () => {
    const [a, b] = [1, 2].map((n) => sleeveParts(arm(0.065), 'R', cut, '#ffffff', n))
    assert.deepEqual(a[0][0].attributes.position.array, b[0][0].attributes.position.array)
    assert.notDeepEqual(a.at(-1)[0].attributes.position.array, b.at(-1)[0].attributes.position.array)
    for (const [g] of [...a, ...b]) g.dispose()
  })
}
