import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fits, studyBody, fitBody, approvedBody } from '../../studios/bodyProfiles.js'

const body = Object.freeze({
  head: 1.2,
  headUp: 0.004,
  leg: 1.12,
  torso: 1.11,
  neckY: 0.005,
  arm: 1.36,
  armA: 0.32,
  armR: Object.freeze([1.12, 1.35, 1.46]),
  hand: 1.05,
  foot: 1.21,
  handL: 1.14,
  handMask: 1.1,
  chestW: 0.95,
})
for (const [name, fit] of Object.entries(fits)) {
  test(
    name + ' study preserves landmarks and interpolates in equal steps',
    () => {
      assert.equal(studyBody(body, fit, 0), body)
      const a = studyBody(body, fit, 1),
        b = studyBody(body, fit, 2)
      for (const key of ['head', 'headUp', 'leg', 'torso', 'neckY', 'foot']) {
        assert.equal(a[key], body[key])
        assert.equal(b[key], body[key])
      }
      for (const key of [
        'arm',
        'armA',
        'hand',
        'handL',
        'handMask',
        'chestW',
      ]) {
        assert.ok(Math.abs(a[key] - (body[key] + b[key]) / 2) < 1e-10)
      }
      if (fit.wideSleeves) {
        assert.equal(b.arm, body.arm)
        assert.equal(b.armA, body.armA)
        assert.equal(b.armR, body.armR)
      } else {
        const [upper, elbow, wrist] = b.armR.map(
          (k, i) => k * [0.017, 0.0145, 0.0115][i],
        )
        assert.ok(upper > elbow && elbow > wrist)
        assert.ok(Math.abs(wrist / upper - 0.72) < 1e-10)
        assert.ok(Math.abs((0.013 * b.hand * b.foot) / wrist - 1.22) < 0.025)
      }
    },
  )
}

test('both sturdy drafts give the forearm control of the palm without extending the skin mask onto shorts', () => {
  for (const step of [1, 2]) {
    const draft = studyBody(body, fits.Jiro, step)
    assert.equal(draft.armStrict, 'surface')
    assert.equal(draft.handStrict, 1.13)
    assert.equal(draft.handMask, body.handMask)
    assert.ok(draft.shX > 1)
  }
})

test('the full palm width is independent of the shoe scale', () => {
  for (const fit of Object.values(fits)) {
    const small = studyBody({ ...body, foot: 1 }, fit, 2)
    const big = studyBody({ ...body, foot: 1.6 }, fit, 2)
    assert.ok(Math.abs(small.hand * small.foot - big.hand * big.foot) < 1e-10)
  }
})

for (const name of Object.keys(fits)) {
  test(name + ' tailoring keeps the approved joints and head while grading the cut', () => {
    const base = Object.freeze(approvedBody(name, body))
    assert.equal(fitBody(base, name, 0), base)
    const a = fitBody(base, name, 1)
    const b = fitBody(base, name, 2)
    for (const key of ['head', 'headUp', 'neckY', 'torso', 'leg', 'foot', 'arm', 'armA', 'hand']) {
      assert.equal(a[key], base[key])
      assert.equal(b[key], base[key])
    }
    for (const key of ['chestW', 'bellyZ']) {
      assert.ok(Math.abs(a[key] - ((base[key] ?? 1) + b[key]) / 2) < 1e-10)
    }
    assert.equal(!!a.shoeStrict, name === 'Ren')
    if (b.legRs) {
      assert.equal(b.legRs.length, 3)
      assert.ok(b.legRs.every((r) => r > 0))
    }
  })
}
