import test from 'node:test'
import assert from 'node:assert/strict'
import { requestCapture, readCapture, cancelCapture, releaseCanvas, downloadPhoto } from '../../src/ui/photo/capture.js'
import { gradeCanvas, photoThumb } from '../../src/ui/photo/filters.js'

function canvasFixture(t) {
  const previous = globalThis.document, canvases = []
  t.after(() => { if (previous === undefined) delete globalThis.document; else globalThis.document = previous })
  globalThis.document = {
    createElement(tag) {
      assert.equal(tag, 'canvas')
      const canvas = {
        getContext() {
          return {
            drawImage(src) { assert.ok(src.width > 0 && src.height > 0) },
            createLinearGradient() { return { addColorStop() {} } },
            fillRect() {}, strokeRect() {}, fillText() {},
          }
        },
        toDataURL(type, quality) { return 'data:' + type + ';' + quality },
      }
      canvases.push(canvas)
      return canvas
    }
  }
  return canvases
}

test('superseded and closed shutters settle without replaying on reopen', async t => {
  const state = { on: true }, canvases = canvasFixture(t)
  const first = requestCapture(state), second = requestCapture(state)
  cancelCapture(state)
  state.on = false
  assert.deepEqual(await Promise.all([first, second, requestCapture(state)]), [null, null, null])
  state.on = true
  readCapture(state, { width: 800, height: 600 })
  assert.equal(canvases.length, 0)
  assert.equal(state.pending, null)
})

test('framing and thumbnail encoding free scratch bitmaps without clearing the source', async t => {
  const canvases = canvasFixture(t), state = { on: true }, source = { width: 800, height: 600 }
  const next = requestCapture(state)
  readCapture(state, source)
  const raw = await next
  assert.equal(raw, canvases[0])
  const framed = gradeCanvas(raw, 'none', { frame: true, caption: 'Day 1' })
  releaseCanvas(raw)
  assert.equal(photoThumb(framed, 320, 0.7), 'data:image/webp;0.7')
  assert.deepEqual(canvases.map(c => [c.width, c.height]), [[0, 0], [0, 0], [854, 697], [0, 0]])
  releaseCanvas(framed)
  assert.deepEqual(source, { width: 800, height: 600 })
})

test('failed encodes and lost contexts release their backing stores', async t => {
  const canvases = canvasFixture(t), state = { on: true }
  const previous = document.createElement
  document.createElement = tag => Object.assign(previous(tag), { toDataURL() { throw Error('encode') } })
  assert.throws(() => photoThumb({ width: 800, height: 600 }), /encode/)
  document.createElement = tag => Object.assign(previous(tag), { getContext: () => null })
  const shot = requestCapture(state)
  readCapture(state, { width: 640, height: 480 })
  assert.equal(await shot, null)
  assert.equal(state.pending, null)
  assert.deepEqual(canvases.map(c => [c.width, c.height]), [[0, 0], [0, 0]])
})

test('a failed download still revokes the PNG URL after the existing delay', t => {
  canvasFixture(t)
  let name, callback, revoked
  document.createElement = () => ({ click() { name = this.download; throw Error('blocked') } })
  t.mock.method(URL, 'createObjectURL', () => 'blob:test')
  t.mock.method(URL, 'revokeObjectURL', url => { revoked = url })
  t.mock.method(globalThis, 'setTimeout', (fn, ms) => { assert.equal(ms, 4000); callback = fn })
  const canvas = { toBlob(fn, type) { assert.equal(type, 'image/png'); fn({}) } }
  assert.throws(() => downloadPhoto(canvas, 'original.png'), /blocked/)
  assert.equal(name, 'original.png')
  callback()
  assert.equal(revoked, 'blob:test')
})
