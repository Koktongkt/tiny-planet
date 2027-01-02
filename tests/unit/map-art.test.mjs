import './_dom-stub.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { ICONS, drawIcon, makeMarks, playerArrow } from '../../src/minimap/icons.js'

test('every landmark has distinct compact and detailed artwork with balanced canvas state', () => {
  for (const small of [true, false]) {
    const seen = new Set()
    for (const id of ICONS) {
      const path = []
      const g = new Proxy({}, {
        get: (_, op) => (...args) => {
          assert.ok(args.every(Number.isFinite), id)
          path.push([op, ...args])
        }
      })
      drawIcon(g, id, 40, 40, 64, small)
      assert.equal(path[0][0], 'save')
      assert.equal(path.at(-1)[0], 'restore')
      const key = JSON.stringify(path)
      assert.ok(!seen.has(key), id)
      seen.add(key)
    }
  }
})

test('the active map reuses one strip, softens only a mark under the player and releases its pixels', () => {
  for (const small of [true, false]) {
    const marks = makeMarks(small)
    const sources = new Set(), cells = new Set()
    let alpha
    const g = {
      globalAlpha: .8,
      drawImage(strip, sx, sy, sw, sh, x, y, w, h) {
        sources.add(strip)
        cells.add(sx)
        assert.ok(sx >= 0 && sx + sw <= strip.width && sy + sh <= strip.height)
        assert.equal(x + w / 2, 48)
        assert.equal(y + h / 2, 48)
        alpha = this.globalAlpha
      }
    }
    for (const id of ICONS) {
      marks.draw(g, id, 48, 48, 16, 48)
      assert.ok(alpha > 0 && alpha < .8)
      assert.equal(g.globalAlpha, .8)
      marks.draw(g, id, 48, 48, 16, 96)
      assert.equal(alpha, .8)
    }
    assert.equal(sources.size, 1)
    assert.equal(cells.size, ICONS.length)
    const [strip] = sources
    marks.dispose()
    assert.equal(strip.width * strip.height, 0)
  }
})

test('the player marker rotates around the centre and leaves the map transform intact', () => {
  const calls = []
  const g = new Proxy({}, { get: (_, op) => (...args) => calls.push([op, ...args]) })
  playerArrow(g, 48, Math.PI / 2)
  assert.deepEqual(calls.slice(0, 3), [['save'], ['translate', 48, 48], ['rotate', Math.PI / 2]])
  assert.deepEqual(calls.at(-1), ['restore'])
})
