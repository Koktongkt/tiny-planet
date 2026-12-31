import test from 'node:test'
import assert from 'node:assert/strict'
import { R, dir } from '../../src/world.js'
import { shoreAt, SHORE_POINTS } from '../../src/world/shore.js'

// Independent exhaustive scan of the drawn shoreline. Keep the original
// expanding-shell visit order for exact ties on seams and shared vertices.
function reference(n) {
  const cell = p => p.toArray().map(x => Math.floor(x * R / .3))
  const origin = cell(n)
  const order = p => {
    const a = cell(p).map((v, i) => v - origin[i])
    return [Math.max(...a.map(Math.abs)), ...a]
  }
  const earlier = (a, b) => {
    for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] < b[i]
    return false
  }
  let best = -1, min = Infinity
  for (let i = 0; i < SHORE_POINTS.length; i++) {
    const p = SHORE_POINTS[i].n, d = p.distanceToSquared(n)
    if (d < min || (d === min && earlier(order(p), order(SHORE_POINTS[best].n)))) {
      min = d
      best = i
    }
  }
  const d = Math.sqrt(min) * R, p = SHORE_POINTS[best]
  if (d > .9) return null
  return { i: best, d: n.clone().sub(p.n).dot(p.out) >= 0 ? d : -d }
}

test('shore samples match a full search on both banks, across grid boundaries and at the poles', () => {
  function check(n) {
    const expected = reference(n), actual = shoreAt(n, {})
    if (expected) assert.deepEqual(actual, expected)
    else {
      assert.equal(actual.i, -1)
      assert.equal(Math.abs(actual.d), 1)
    }
  }
  for (let i = 0; i < SHORE_POINTS.length; i += 29) {
    const { n, out } = SHORE_POINTS[i]
    for (const x of [-.901, -.9, -.61, -.3, 0, .3, .61, .9, .901]) check(n.clone().addScaledVector(out, x / R).normalize())
  }
  for (let i = 0; i <= 256; i++) check(dir(Math.asin(i / 128 - 1), i * 2.399963))
})
