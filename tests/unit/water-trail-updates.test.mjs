import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { field, surface, track } from '../../src/world/waterTrail.js'
import { waveHeight } from '../../src/world/harbourSwell.js'

const north = new Vector3(0, 1, 0), east = new Vector3(1, 0, 0)

test('expanding, fading and displaced strips keep the original winding through skipped uploads', () => {
  const water = field(10), batch = surface(water, 512)
  const { index, attributes } = batch.geo
  const gpu = index.array.slice()
  function check(...strips) {
    const expected = []
    let k = 0
    for (const points of strips) {
      for (let i = 1; i < points; i++) {
        expected.push(k, k + 1, k + 2, k + 2, k + 1, k + 3)
        k += 2
      }
      k += 2
    }
    for (const { start, count } of index.updateRanges) gpu.set(index.array.subarray(start, start + count), start)
    index.clearUpdateRanges()
    assert.equal(batch.geo.drawRange.count, expected.length)
    assert.deepEqual([...gpu.subarray(0, expected.length)], expected)
  }
  water.impact(north, 0, .2)
  batch.draw(.25)
  check(25, 25)
  const version = index.version, pos = attributes.position.array.slice()
  batch.draw(.32)
  assert.equal(index.version, version)
  assert.notDeepEqual(attributes.position.array, pos)
  water.sweep(north, east, 1, .4, .16, .7, 1, .04)
  batch.draw(.45)
  assert.deepEqual(index.updateRanges, [{ start: 288, count: 84 }])
  batch.draw(.65) // no draw consumed the first arc
  check(25, 25, 15, 15)
  batch.draw(1.05)
  check(15, 15)
  batch.draw(1.45)
  check()
  batch.geo.dispose()
})

test('both wake sides and their echoes match independent samples at lake and sea level', () => {
  const sea = { x: 1.2, y: .026, z: .003 }
  for (const level of [null, n => waveHeight(n, sea)]) {
    const water = field(10.4, level), batch = surface(water, 512)
    const { position, color } = batch.geo.attributes
    for (const width of [.18, .082]) {
      const trail = track(width, .4, 2, .6)
      water.trails.add(trail)
      water.move(trail, north, east, 0)
      water.move(trail, new Vector3(.007, 1, .002).normalize(), east, .1)
    }
    for (const t of [.12, .8, 1.9]) {
      batch.draw(t)
      const xyz = [], rgba = []
      for (const a of water.trails) for (const sign of [-1, 1]) {
        for (const echo of a.width > .12 ? [false, true] : [false]) {
          for (const p of [a.tip, a.history[a.head], a.history[a.head - 1]]) {
            const u = (t - p.t) / a.life, pulse = Math.sin(14 * p.t + sign * 1.4)
            const grain = Math.sin(p.t * 11 + sign * 2 + u * 3) * .29 + Math.sin(p.t * 6.2 - sign + u * 5) * .34
            const wash = echo ? Math.max(0, .33 + grain) : Math.min(1, Math.max(0, .88 + grain * (.4 + u * 1.7)))
            const opacity = p.power * (1 - u) ** 1.45 * (echo ? .45 : .75) * wash * (.88 + .12 * pulse)
            const along = p.side.clone().cross(p.n)
            const base = p.n.clone().multiplyScalar(water.radius).addScaledVector(along, a.length * (echo ? -.84 : .21)).normalize()
            const r = a.width * (echo ? .58 : 1) + a.spread * (echo ? .66 : 1) * u + a.width * (.029 * pulse + .19 * grain * u)
            const edge = sign * (.006 + a.width * (echo ? .22 : .099)) * (1 - .52 * u) * (.9 + .4 * grain)
            for (let j = 0; j < 2; j++) {
              const v = base.clone().multiplyScalar(water.radius).addScaledVector(p.side, sign * r + j * edge).normalize()
              v.multiplyScalar(water.radius + .005 + (level ? level(v) : 0))
              xyz.push(v.x, v.y, v.z)
              rgba.push(level ? .68 : .98, .98, level ? 1 : .81, opacity * (j ? .28 : 1))
            }
          }
        }
      }
      assert.deepEqual(position.array.slice(0, xyz.length), new Float32Array(xyz))
      assert.deepEqual(color.array.slice(0, rgba.length), new Float32Array(rgba))
    }
    batch.geo.dispose()
  }
})
