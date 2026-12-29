import test from 'node:test'
import assert from 'node:assert/strict'
import { Matrix4, Euler, Vector3 } from 'three'
import { catTemplate, ellipsoid, headField, hitOf, legField, smin } from '../../src/pets/shapeSampling.js'

test('only the garden postpones the cat and both cats share one immutable template', () => {
  for (const garden of [true, false]) {
    let builds = 0
    const prepare = catTemplate(() => ({ id: ++builds }), {
      hasAttribute: name => garden && name === 'data-title-garden'
    })
    assert.equal(builds, garden ? 0 : 1)
    assert.equal(prepare(), prepare())
    assert.equal(builds, 1)
  }
})

// Original fixed-step march and bisection, including exact end-point hits.
function referenceHit(at, step) {
  let a = 0, sign = Math.sign(at(a))
  for (let t = step; t <= 3; t += step) {
    if (Math.sign(at(t)) !== sign) {
      let b = t
      for (let i = 0; i < 20; i++) {
        const mid = (a + b) / 2
        if (Math.sign(at(mid)) === sign) a = mid
        else b = mid
      }
      return (a + b) / 2
    }
    a = t
  }
  return null
}

test('empty-space skipping preserves the first hit for inside, outside, tangent and missed rays', () => {
  let samples = 0
  const field = (x, y, z) => Math.sqrt(x * x + y * y + z * z) - 1
  const hit = hitOf((...point) => { samples++; return field(...point) })
  for (const step of [.01, .008, .125]) for (const x of [0, .2, .999, 1, 1.05]) {
    for (const [z, dz] of [[0, 1], [1, -1], [2, -1], [2, -2], [2, .6]]) {
      const expected = referenceHit(t => field(x, 0, z + dz * t), step)
      assert.equal(hit([x, 0, z], [0, 0, dz], 0, 3, step), expected)
    }
  }
  samples = 0
  hit([0, 0, 2], [0, 0, -1], 0, 3)
  assert.ok(samples < 30, 'the full march would sample 120 positions')
})

test('mirrored leg roots match the full four-ellipsoid field', () => {
  const root = { y: -.8, r: [.32, .33, .235], front: [.5, .52], hind: [.54, -.5] }
  const legs = legField(root, 1.08)
  const all = [1, -1].flatMap(side => [
    ellipsoid([[side * .5, -.8, .52], root.r]),
    ellipsoid([[side * .54, -.8, -.5], [.32 * 1.08, .33, .235 * 1.08]])
  ])
  for (let i = -16; i <= 16; i++) for (let j = -10; j <= 10; j++) {
    const point = [i / 14, -.94, j / 10]
    assert.equal(legs(...point), Math.min(...all.map(sample => sample(...point))))
  }
})

test('bounded ear evaluation keeps both rounded tips and the smooth joins', () => {
  const ball = [[0, 0, 0], [.8, .8, .8]]
  const ear = { h: .64, r1: .44, r2: .12, flat: .38 }
  const shape = { skull: ball, jowl: ball, cheek: ball, muzzle: ball, chin: ball, ear,
    kJ: .28, kC: .18, kM: .14, kCh: .22, kE: .1 }
  const inverse = [-1, 1].map(s => new Matrix4().makeRotationFromEuler(new Euler(-.12, 0, -s * .3))
    .setPosition(s * .56, .5, -.14).invert())
  const field = headField(shape, inverse)
  const sample = ellipsoid(ball), b = (ear.r1 - ear.r2) / ear.h, a = Math.sqrt(1 - b * b)
  const cone = ({ x, y, z }) => {
    const q = Math.hypot(x, z / ear.flat), k = -b * q + a * y
    if (k < 0) return Math.hypot(q, y) - ear.r1
    if (k > a * ear.h) return Math.hypot(q, y - ear.h) - ear.r2
    return a * q + b * y - ear.r1
  }
  for (let i = -12; i <= 12; i++) for (let j = -6; j <= 16; j++) for (const z of [-.7, -.14, 0, .29]) {
    const x = i / 10, y = j / 10, d = sample(x, y, z)
    const head = [.28, .18, .14, .22].reduce((acc, width) => smin(acc, d, width), d)
    const ears = inverse.map(matrix => ear.flat * cone(new Vector3(x, y, z).applyMatrix4(matrix)))
    assert.equal(field(x, y, z), smin(head, Math.min(...ears), .1))
  }
})
