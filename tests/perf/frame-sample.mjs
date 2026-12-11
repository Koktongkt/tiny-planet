// Render-budget sample. SwiftShader can sit near 0.2 fps, so a fixed 4s window is
// often one frame and one spike fails the job. Collect five rendered frames
// (a __calls/__tris write inside a timed rAF) and report the middle value.
export const FRAME_COUNT = 5
// Five frames at 0.2 fps is 25s. 90s still fails a page that never renders.
export const FRAME_TIMEOUT_MS = 90_000

export function median(values) {
  const a = []
  for (const v of values) if (typeof v === 'number' && Number.isFinite(v)) a.push(v)
  if (!a.length) return null
  a.sort((x, y) => x - y)
  return a[a.length >> 1]
}

// null when there are not enough frames to take a middle value.
export function summarizeFrames(samples, frameCount = FRAME_COUNT) {
  if (!samples || samples.length < frameCount) return null
  const calls = median(samples.map(s => s.calls))
  const tris = median(samples.map(s => s.tris))
  const js = median(samples.map(s => s.js))
  if (calls == null || tris == null || js == null) return null
  const span = samples[samples.length - 1].t - samples[0].t
  const fps = Number.isFinite(span) && span > 0 ? (samples.length - 1) / (span / 1000) : 0
  return { calls, tris, jsMs: js, fps }
}

// Page-side probe. Passed to page.evaluate, so it must not close over this module.
// A rendered frame is the useFrame that publishes __calls then __tris inside the
// rAF wrapper (that wrapper pushes the callback duration in finally, before microtasks).
// A write outside that callback, such as the cook overlay zeroing the counters, is ignored.
export function installFrameProbe(frameCount, target = globalThis) {
  const cb = target.__cb || (target.__cb = [])
  cb.length = 0
  const samples = target.__samples = []
  let calls = target.__calls
  let tris = target.__tris
  Object.defineProperty(target, '__calls', {
    configurable: true,
    get() { return calls },
    set(v) { calls = v },
  })
  Object.defineProperty(target, '__tris', {
    configurable: true,
    get() { return tris },
    set(v) {
      tris = v
      if (samples.length >= frameCount) return
      const snap = { calls, tris }
      const mark = cb.length
      queueMicrotask(() => {
        if (samples.length >= frameCount) return
        if (cb.length <= mark) return
        if (!Number.isFinite(snap.calls) || !Number.isFinite(snap.tris)) return
        const js = cb[mark]
        samples.push({
          calls: snap.calls,
          tris: snap.tris,
          js: typeof js === 'number' && Number.isFinite(js) ? js : 0,
          t: performance.now(),
        })
      })
    },
  })
}
