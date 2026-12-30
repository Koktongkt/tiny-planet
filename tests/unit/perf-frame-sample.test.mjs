// The perf gate used to wait 4s after settle and median whatever arrived.
// At ~0.2 fps that is one frame, so a single spike fails the job. These tests
// lock the replacement: five rendered frames, median of each series.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { FRAME_COUNT, FRAME_TIMEOUT_MS, drawEachFrame, installFrameProbe, sceneSettled, median, summarizeFrames, triangleLimit } from '../perf/frame-sample.mjs'

test('median is the middle value after sorting', () => {
  assert.equal(median([651, 500, 498, 505, 502]), 502)
  assert.equal(median([3_688_000, 1_400_000, 1_390_000, 1_410_000, 1_405_000]), 1_405_000)
  assert.equal(median([400, 16, 15, 17, 16]), 16)
  assert.equal(median([0, 0, 0]), 0)
  assert.equal(median([]), null)
  assert.equal(median([null, undefined, NaN]), null)
})

test('one spiked frame does not decide calls, tris or js time', () => {
  // The #171 miss: 651 calls / 3,688k tris on a single unsettled frame.
  const stats = summarizeFrames([
    { calls: 651, tris: 3_688_000, js: 400, t: 0 },
    { calls: 500, tris: 1_400_000, js: 16, t: 5000 },
    { calls: 498, tris: 1_390_000, js: 15, t: 10000 },
    { calls: 505, tris: 1_410_000, js: 17, t: 15000 },
    { calls: 502, tris: 1_405_000, js: 16, t: 20000 },
  ], FRAME_COUNT)
  assert.equal(stats.calls, 502)
  assert.equal(stats.tris, 1_405_000)
  assert.equal(stats.jsMs, 16)
  assert.equal(stats.fps, 0.2)
})

test('fewer than five rendered frames is not a measurement', () => {
  assert.equal(summarizeFrames([
    { calls: 651, tris: 3_688_000, js: 400, t: 0 },
  ], FRAME_COUNT), null)
  assert.equal(FRAME_COUNT, 5)
  assert.equal(FRAME_TIMEOUT_MS, 90_000)
})

test('a stats write counts only inside a timed frame callback', async () => {
  const target = { __calls: 10, __tris: 20, __cb: [] }
  installFrameProbe(FRAME_COUNT, target)
  const frame = (calls, tris, js) => {
    target.__calls = calls
    target.__tris = tris
    target.__cb.push(js)
  }
  frame(500, 1_400_000, 16)
  frame(498, 1_390_000, 15)
  await Promise.resolve()
  assert.equal(target.__samples.length, 2)
  // Cook pauses the loop by writing zeros outside a frame callback.
  target.__calls = 0
  target.__tris = 0
  await Promise.resolve()
  assert.equal(target.__samples.length, 2)
  frame(505, 1_410_000, 17)
  frame(502, 1_405_000, 16)
  frame(490, 1_380_000, 14)
  frame(900, 9_000_000, 50) // past the five-frame sample
  await Promise.resolve()
  assert.equal(target.__samples.length, 5)
  assert.equal(target.__samples[0].calls, 500)
  assert.equal(target.__samples[4].calls, 490)
  assert.equal(target.__samples[0].js, 16)
  assert.ok(target.__samples.every(s => s.calls !== 0))
})

test('the budget harness waits for the frame probe instead of a 4s window', () => {
  const src = fs.readFileSync(new URL('../perf/budget.mjs', import.meta.url), 'utf8')
  assert.match(src, /installFrameProbe/)
  assert.match(src, /summarizeFrames/)
  assert.doesNotMatch(src, /waitForTimeout\(4000\)/)
})

test('I needs six loaded polls within 2% on both counters and records unstable samples', () => {
  const page = { __calls: 100, __tris: 1000, __groundReady: true }
  for (let i = 0; i < 6; i++) assert.equal(sceneSettled(false, page), false)
  page.__shoreReady = true
  for (let i = 0; i < 5; i++) assert.equal(sceneSettled(false, page), false)
  assert.equal(sceneSettled(false, page), true)
  for (const key of ['__calls', '__tris']) {
    page[key] *= 1.1
    assert.equal(sceneSettled(false, page), false)
    for (let i = 0; i < 4; i++) assert.equal(sceneSettled(false, page), false)
    assert.equal(sceneSettled(false, page), true)
  }
  assert.equal(page.__settle.recent.length, 6)
  assert.equal(page.__settle.readyPolls, 18)
  page.__groundReady = false
  assert.equal(sceneSettled(false, page), false)
  assert.equal(page.__settle.recent.length, 0)
})

test('mobile Village warns above 1.5M and fails only above the final 1.6M limit', () => {
  const { overrides, tolerance } = JSON.parse(fs.readFileSync(new URL('../perf/budget.json', import.meta.url)))
  const cap = overrides['mobile.village']
  assert.equal(cap.tris, 1_500_000)
  const limit = triangleLimit(cap, tolerance.tris)
  assert.equal(limit, 1_600_000)
  assert.ok(1_575_768 > cap.tris && 1_575_768 <= limit)
  assert.ok(1_600_000 <= limit && 1_600_001 > limit)
  assert.equal(triangleLimit(overrides['desktop.orbit'], tolerance.tris), 2_520_000)
})

test('desktop outdoor stability waits for loaded frames, includes shadow refreshes and rejects drift', () => {
  const page = { __groundReady: true, __shoreReady: true, __loadMarks: {}, __samples: [] }
  const render = (i, drift = 0) => {
    const shadow = i % 5 === 0
    page.__samples.push({ calls: (shadow ? 580 : 440) + drift, tris: shadow ? 4400000 : 2500000 })
    return sceneSettled(true, page)
  }
  for (let i = 0; i < 12; i++) assert.equal(render(i), false)
  page.__loadMarks.villagers = 1
  for (let i = 0; i < 9; i++) assert.equal(render(i), false)
  for (let i = 0; i < 6; i++) assert.equal(sceneSettled(true, page), false)
  assert.equal(render(9), true)
  assert.equal(page.__settle.cycle.length, 5)
  for (let i = 10; i < 25; i++) {
    const stable = render(i, (i - 9) * 30)
    if (i >= 13) assert.equal(stable, false)
  }
  assert.equal(page.__settle.recent.length, 6)
})

test('a delayed first shadow cycle counts once and cannot establish stability alone', () => {
  const page = { __groundReady: true, __shoreReady: true, __loadMarks: { villagers: 1 }, __samples: [] }
  const cycle = () => Array.from({ length: FRAME_COUNT }, (_, i) => ({ calls: 450, tris: i ? 1500000 : 2800000 }))
  page.__samples.push(...cycle())
  assert.equal(sceneSettled(true, page), false)
  assert.deepEqual(page.__settle.recent, [[450, 1500000]])
  for (let i = 0; i < 10; i++) assert.equal(sceneSettled(true, page), false)
  page.__samples.push(...cycle())
  assert.equal(sceneSettled(true, page), true)
})

test('each frame is drawn before the next one starts, and the wait is not counted as script time', () => {
  const log = [], frames = []
  let now = 0, bound = 'shadow'
  const gl = {
    READ_FRAMEBUFFER: 1, READ_FRAMEBUFFER_BINDING: 2, PIXEL_PACK_BUFFER_BINDING: 3, PIXEL_PACK_BUFFER: 4,
    isContextLost: () => false, getParameter: k => k === 2 ? bound : null,
    bindFramebuffer: (_, f) => { bound = f }, bindBuffer() {}, readPixels() { log.push(`drawn from ${bound}`); now += 900 },
  }
  class HTMLCanvasElement { getContext(type) { return type === 'webgl2' ? gl : null } }
  const page = { HTMLCanvasElement, performance: { now: () => now }, requestAnimationFrame: f => frames.push(f) }
  drawEachFrame(page)
  assert.equal(new HTMLCanvasElement().getContext('2d'), null)
  assert.equal(new HTMLCanvasElement().getContext('webgl2'), gl)
  page.requestAnimationFrame(() => { log.push('frame'); now += 16 })
  page.requestAnimationFrame(() => { log.push('broken'); throw new Error('no') })
  frames[0](0)
  assert.throws(() => frames[1](1), /no/)
  assert.deepEqual(log, ['frame', 'drawn from null', 'broken', 'drawn from null'])
  assert.deepEqual(page.__cb, [16, 0])
  assert.equal(bound, 'shadow', 'the page gets its own framebuffer back')
})
