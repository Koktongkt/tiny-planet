// OffscreenCanvas can accept many draws before showing one. During world
// construction, keep at most one idle draw outstanding. Poll without waiting.
export function idleFrames(worker, float, gl) {
  let next = 0, slow = 0, floating = false, submitted = false, start, cost
  let sync = null
  function release() {
    if (sync) gl.deleteSync(sync)
    sync = null
  }
  function setFloating(value) {
    if (floating === value) return
    floating = value
    float(value)
  }
  return {
    drew(frame, before, end) {
      start = frame
      cost = end - before
      submitted = true
      sync = gl?.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
      next = end + (worker && cost < 32 ? cost * 1.3 : Math.max(64, Math.min(500, cost * 4)))
    },
    due(now, reacting = false) {
      if (submitted) {
        if (sync && gl.clientWaitSync(sync, 0, 0) === gl.TIMEOUT_EXPIRED) return false
        release()
        submitted = false
        // A tap already cleared the idle delay. Run its animation as fast as
        // frames complete, without queuing a burst behind the first reaction.
        if (reacting) return true
        const latency = now - start
        slow = latency > 120 || cost > 90 ? slow + 1 : 0
        setFloating(slow >= 3)
        // Probe sparingly when even a single draw took a long time.
        // A healthy probe restores the usual cadence on its next callback.
        if (floating) next = now + Math.min(8000, Math.max(latency, cost) * 8)
      }
      return reacting || now >= next
    },
    reset() {
      release()
      submitted = false
      slow = next = 0
      setFloating(false)
    }
  }
}
