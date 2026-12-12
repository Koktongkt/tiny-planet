import test from 'node:test'
import assert from 'node:assert/strict'
import { PlaneGeometry, Vector3 } from 'three'
import { R, height } from '../../src/world.js'
import { bend, track } from '../../src/world/peakLayout.js'
import { remnants, ruinBlocks, lookoutRuins } from '../../src/world/lookoutRuins.js'
import { insideBlocker, legBlocked, pushOut } from '../../src/world/blockers.js'

test('four solid remnants leave the trail, visitor approaches and court paving clear', () => {
  assert.equal(remnants.length, 4)
  assert.equal(ruinBlocks.length, 4)
  const center = track(2.48, -4.02)
  for (const block of ruinBlocks) {
    assert.ok((center.angleTo(block.n) - block.r) * R > 1.058)
    for (const who of ['player', 'pet', 'villager']) {
      const opts = { list: ruinBlocks, who }
      const n = block.n.clone().lerp(center, 0.01).normalize()
      assert.equal(insideBlocker(n, opts), block)
      assert.ok(pushOut(n, opts))
      assert.equal(insideBlocker(n, opts), null)
    }
  }
  const free = (a, b) => assert.equal(legBlocked(a, b, { list: ruinBlocks, grow: 0.15 }), null)
  for (let d = 0; d < 8; d += 0.05) free(track(d, bend(d)), track(d + 0.05, bend(d + 0.05)))
  const window = track(2.48, -2.35)
  free(window, track(1.98, -3.55))
  free(window, center)
  const approach = track(3.18, 0.35)
  for (const [d, s] of [
    [3.91, 0.815],
    [4.46, 1.035],
    [3.82, 0.51],
    [2.58, 1.32],
  ])
    free(approach, track(d, s))
})

test('only the spring pieces use the raised shelves and the original carving stays untouched', () => {
  const disc = new PlaneGeometry(0.13, 0.13)
  const before = disc.attributes.position.array.slice()
  const samples = []
  const { body: geometry } = lookoutRuins((n) => {
    samples.push(n)
    return R + height(n) + 0.45
  }, disc)
  assert.deepEqual(
    samples,
    remnants.filter((p) => p.s > 0).map((p) => p.n),
  )
  assert.deepEqual(disc.attributes.position.array, before)
  const { position, normal, color } = geometry.attributes
  assert.equal(position.count, normal.count)
  assert.equal(position.count, color.count)
  assert.ok(position.array.every(Number.isFinite))
  assert.ok(color.array.every(Number.isFinite))
})

test('draft stone silhouettes have ink on both upright shafts and both fallen pieces', () => {
  const { ink, body } = lookoutRuins(() => R, new PlaneGeometry())
  assert.equal(ink.length, 2)
  assert.ok(ink.reduce((sum, item) => sum + item.geometry.attributes.position.count, 0) < body.attributes.position.count)
  for (const { kind, n, scale, s } of remnants) {
    const level = s > 0 ? R : R + height(n)
    const base = n.clone().multiplyScalar(level - 0.024)
    const { geometry, position } = ink[s > 0 ? 1 : 0]
    assert.ok(position.distanceTo(base) < 1.5)
    const p = geometry.attributes.position
    let top = 0
    const v = new Vector3()
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).add(position).sub(base).divideScalar(scale)
      const y = v.dot(n)
      if (v.projectOnPlane(n).length() < 0.12) top = Math.max(top, y)
    }
    const expected = { court: 0.37, spire: 0.44, fallen: 0.22, relic: 0.22 }[kind]
    assert.ok(Math.abs(top - expected) < 0.035, kind + ' height ' + top)
  }
})
