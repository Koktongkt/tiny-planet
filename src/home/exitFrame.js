// Poll after composition without blocking the browser. Never reveal on a timer.
export function outdoorFrameComplete(exit, gl) {
  if (gl.isContextLost()) {
    exit.sync = null
    exit.submitted = false
    exit.culled = false
    return false
  }
  if (!exit.culled) return false
  // If fences fail, require an additional complete render pass.
  if (exit.submitted) return true
  if (!exit.sync) {
    exit.sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
    if (exit.sync) gl.flush()
    else exit.submitted = true
    return false
  }
  const status = gl.clientWaitSync(exit.sync, 0, 0)
  if (status === gl.TIMEOUT_EXPIRED) return false
  gl.deleteSync(exit.sync)
  exit.sync = null
  if (status === gl.WAIT_FAILED) {
    exit.submitted = true
    return false
  }
  return !gl.isContextLost()
}
