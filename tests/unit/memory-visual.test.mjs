import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { PNG } from 'playwright-core/lib/utilsBundle'
import { compareHome, comparePixels, compareState, createVisualCheck, sceneSignature } from '../perf/memory-visual.mjs'

function scene(shift = 0) {
  const image = new PNG({ width: 80, height: 160 })
  for (let i = 0; i < image.data.length; i += 4) {
    const g = i % 32 ? 198 : 85
    image.data.set([155 + shift, g + shift, 82 + shift, 255], i)
  }
  return image
}

const state = { inside: false, phase: .3, weather: 'clear', season: 'spring',
  camera: Array(16).fill(0), lens: Array(16).fill(0), position: [0, 0, 1], direction: [0, 1, 0] }

test('revisited views require the same camera, lens, heading, player location, lighting and weather', () => {
  compareState(state, { ...state, position: [.00001, 0, 1] })
  for (const key of ['phase', 'weather', 'season', 'inside', 'position', 'direction', 'camera', 'lens']) {
    assert.throws(() => compareState(state, { ...state, [key]: Array.isArray(state[key]) ? state[key].map(x => x + .1) : 'different' }))
  }
})

test('the visual comparison allows local motion and rejects lost scenery, changes of tint or size and empty frames', () => {
  const a = scene(), b = scene(1)
  b.data.fill(0, 0, 128)
  const { metrics, diff } = comparePixels(a, b)
  assert.ok(metrics.pass && metrics.fraction > 0 && diff.data[0] === 255)
  b.data.fill(0, 0, b.data.length / 4)
  assert.equal(comparePixels(a, b).metrics.pass, false)
  assert.equal(comparePixels(a, scene(7)).metrics.pass, false)
  assert.throws(() => comparePixels(a, new PNG({ width: 81, height: 160 })), /width changed/)
  b.data.fill(0)
  assert.equal(comparePixels(b, b).metrics.pass, false)
})

test('an independent reference detects a persistent tint or blurred outlines on both visits', () => {
  const a = scene(), reference = sceneSignature(a)
  assert.ok(compareHome(reference, sceneSignature(scene(1))).pass)
  assert.ok(!compareHome(reference, sceneSignature(scene(6))).pass)
  // Average neighbouring columns to lose some fine detail without
  // noticeably changing the palette of the whole image.
  const b = scene()
  for (let p = 4; p < a.data.length; p += 4) b.data[p+1] = (a.data[p-3] + a.data[p+1]) / 2
  const result = compareHome(reference, sceneSignature(b))
  assert.ok(result.mean <= 4 && result.edgeChange > .15 && !result.pass)
})

test('the reviewed cottage reference includes the whole frame and a measurable roof edge', () => {
  const initial = JSON.parse(readFileSync(new URL('../perf/visual/home.json', import.meta.url)))
  assert.equal(initial.colors.length, 39)
  assert.ok(initial.colors.every(row => /^[a-f0-9]{108}$/.test(row)))
  assert.ok(initial.width > 0 && initial.height > initial.width && initial.edge > 0)
  const changed = { ...initial, edge: 0 }
  assert.equal(compareHome(initial, changed).pass, false)
})

test('the player stays visible even when the rest of the image matches', () => {
  const a = scene(), b = scene()
  for (let y = 76; y < 100; y++) b.data.fill(0, 4 * (y*b.width + 34), 4 * (y*b.width + 46))
  const { metrics } = comparePixels(a, b)
  assert.ok(metrics.fraction < .03 && metrics.mean <= 5 && metrics.playerMean > 25 && !metrics.pass)
  const pinned = compareHome(sceneSignature(a), sceneSignature(b))
  assert.ok(pinned.playerMean > 25 && !pinned.pass)
})

test('artifacts persist on failure, a different frame is required and external references cannot be overwritten', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'tp-frames-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  let frame = 100, image = scene()
  const page = { evaluate: async () => ({ state: { ...state, frame }, png: PNG.sync.write(image).toString('base64') }) }
  const check = createVisualCheck(page, dir)
  assert.throws(() => createVisualCheck(page, dir, { referenceDir: dir }), /separate output/)
  await assert.rejects(check.compare('village'), /Missing reference/)
  await check.capture('village')
  await assert.rejects(check.capture('village'), /Duplicate reference/)
  await assert.rejects(check.compare('village'), /No new game frame/)
  frame++
  image = scene(1)
  assert.ok((await check.compare('village')).pass)
  const out = join(dir, 'next')
  image = scene(15)
  const next = createVisualCheck(page, out, { referenceDir: dir })
  await assert.rejects(next.capture('village'), /visual mismatch/)
  assert.equal(PNG.sync.read(readFileSync(join(dir, 'village-before.png'))).data[0], 155)
  assert.equal(JSON.parse(readFileSync(join(out, 'village-reference-diff.json'))).pass, false)
  assert.ok(readFileSync(join(out, 'village-reference-diff.png')).length)
})
