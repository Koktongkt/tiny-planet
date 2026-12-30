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

// Desktop outdoors passes a real frame. Indoor and touch runs use the existing poll.
export function sceneSettled(outdoor = false, page = globalThis) {
  const state = page.__settle ??= { polls: 0, readyPolls: 0, recent: [] }
  state.polls++
  state.ground = !!page.__groundReady
  state.shore = !!page.__shoreReady
  state.villagers = !!page.__loadMarks?.villagers
  state.bakes = page.__bake?.count
  if (!state.ground || !state.shore || (outdoor && !state.villagers)) {
    state.recent.length = 0
    if (outdoor) { page.__samples.length = 0; state.cycle = [] }
    return false
  }
  state.readyPolls++
  const frames = outdoor ? page.__samples.splice(0) : [{ calls: page.__calls, tris: page.__tris }]
  for (const { calls, tris } of frames) {
    if (!(calls > 0 && tris > 0)) {
      state.recent.length = 0
      state.cycle = []
      continue
    }
    if (outdoor) {
      // sky.jsx refreshes shadows every fifth frame. Compare the same
      // five-frame median used by the gate, with no dropped frames.
      const cycle = state.cycle ??= []
      cycle.push([calls, tris])
      if (cycle.length < 5) continue
      if (cycle.length > 5) cycle.shift()
      const middle = i => cycle.map(pair => pair[i]).sort((a, b) => a - b)[2]
      state.recent.push([middle(0), middle(1)])
    } else state.recent.push([calls, tris])
    if (state.recent.length > 6) state.recent.shift()
  }
  const flat = i => {
    const values = state.recent.map(pair => pair[i])
    const max = Math.max(...values)
    return max - Math.min(...values) <= max * 0.02
  }
  return state.recent.length === 6 && flat(0) && flat(1)
}

// An explicit per-view ceiling already includes all allowed headroom.
export function triangleLimit(cap, tolerance) {
  return cap.failTris ?? Math.floor(cap.tris * (1 + tolerance))
}

// Page-side, before any script. Without a real GPU the page can hand over frames far faster than SwiftShader draws them
// (30 to 60 a second against about one), then freeze for minutes while the queue empties. That froze the villager queue
// and the five-frame sample. Wait for each frame to be drawn before the next one starts, outside the timed callback.
export function drawEachFrame(target = globalThis) {
  const seen = new Set(), canvas = target.HTMLCanvasElement.prototype, get = canvas.getContext, pixel = new Uint8Array(4)
  canvas.getContext = function (type, ...rest) {
    const gl = get.call(this, type, ...rest)
    if (gl && type === 'webgl2') seen.add(gl)
    return gl
  }
  const drain = gl => {
    if (gl.isContextLost()) { seen.delete(gl); return }
    // Reading one pixel back returns only when everything before it has been drawn.
    const frame = gl.getParameter(gl.READ_FRAMEBUFFER_BINDING), pack = gl.getParameter(gl.PIXEL_PACK_BUFFER_BINDING)
    if (frame) gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null)
    if (pack) gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null)
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel)
    if (pack) gl.bindBuffer(gl.PIXEL_PACK_BUFFER, pack)
    if (frame) gl.bindFramebuffer(gl.READ_FRAMEBUFFER, frame)
  }
  const raf = target.requestAnimationFrame.bind(target), times = target.__cb = []
  target.requestAnimationFrame = f => raf(t => {
    const start = target.performance.now()
    try { f(t) } finally { times.push(target.performance.now() - start); seen.forEach(drain) }
  })
}
