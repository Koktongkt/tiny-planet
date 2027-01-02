// Ren's painting of one of her photos: when it hangs, what a second one does, and how a photo becomes brushwork.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { asked, brush, crop, handed, hangs, wet } from '../../src/stories/things/painting.js'

const A = { id: 'a', url: 'A' }, B = { id: 'b', url: 'B' }, C = { id: 'c', url: 'C' }
const save = (day, given) => ({ day, taken: given == null ? {} : { painting: given }, stories: {} })

test('Ren paints once the story by the lake is over', () => {
  assert.equal(asked({ stories: {} }), false)
  assert.equal(asked({ stories: { twelfth: { ch: 2 } } }), false)
  assert.equal(asked({ stories: { twelfth: { ch: 3, done: 0 } } }), true)
})
test('a painting hangs the morning after she gave the photo', () => {
  assert.equal(hangs(save(4), {}), null)
  const first = handed(save(4), {}, A)
  assert.equal(hangs(save(4, 4), first), null); assert.equal(wet(save(4, 4), first), A)
  assert.equal(hangs(save(5, 4), first), A); assert.equal(wet(save(5, 4), first), null)
  assert.equal(hangs(save(40, 4), first), A)
})
test('the old one stays up until the new one is dry, and the last photo of the day counts', () => {
  const one = handed(save(4), {}, A), two = handed(save(6, 4), one, B)
  assert.equal(hangs(save(6, 6), two), A); assert.equal(wet(save(6, 6), two), B); assert.equal(hangs(save(7, 6), two), B)
  const again = handed(save(6, 6), two, C)
  assert.equal(hangs(save(6, 6), again), A); assert.equal(hangs(save(7, 6), again), C)
})
test('a lost picture is an empty wall, never an error', () => { assert.equal(hangs(save(9, 4), {}), null); assert.equal(wet(save(4, 4), {}), null) })
test('the middle of the photo is painted, upright or lying down', () => {
  assert.deepEqual(crop(320, 240), { size: [480, 360], from: [0, 0, 320, 240] })
  assert.deepEqual(crop(320, 180), { size: [480, 360], from: [40, 0, 240, 180] })
  assert.deepEqual(crop(300, 640), { size: [360, 480], from: [0, 120, 300, 400] })
  for (const [w, h] of [[320, 693], [320, 100], [5, 900]]) { const { size, from: [x, y, cw, ch] } = crop(w, h); assert.ok(x >= 0 && y >= 0 && x + cw <= w + 1e-6 && y + ch <= h + 1e-6); assert.ok(Math.abs(cw / ch - size[0] / size[1]) < 1e-9) }
})
test('brushwork: flat dabs where the photo was busy, hard edges kept, bare paper round it', () => {
  const w = 96, h = 72, px = new Uint8ClampedArray(w * h * 4)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, n = (x * 7 + y * 13) % 5 * 9; px.set(x < 48 ? [60 + n, 120 + n, 70 + n, 255] : [200 + n, 120 + n, 90 + n, 255], i) }
  const at = (x, y) => [...px.slice((y * w + x) * 4, (y * w + x) * 4 + 4)]
  brush(px, w, h)
  const left = at(30, 36), right = at(66, 36), corner = at(0, 0)
  assert.ok(left[1] > left[0] + 20, 'green stays green'); assert.ok(right[0] > right[1] + 40, 'and red red')
  assert.ok(at(44, 36)[1] > at(44, 36)[0] && at(52, 36)[0] > at(52, 36)[1] + 40, 'the edge is not blurred away')
  assert.ok(corner.slice(0, 3).every((v, i) => Math.abs(v - [252, 244, 228][i]) < 12), 'paper at the corner')
  for (let i = 3; i < px.length; i += 4) assert.equal(px[i], 255)
})
