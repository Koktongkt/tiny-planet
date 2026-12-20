import { Frustum, Matrix4, Sphere } from 'three'

const view = new Frustum(), projection = new Matrix4(), bounds = new Sphere()

// Walker applies the same distance, horizon and schedule rules even while its
// model is queued. Its empty group already tracks the feet in world space.
export function visibleWalkersReady(camera, walkers, done) {
  if (done.villagers || !walkers.length) return true
  view.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
  for (const npc of walkers) {
    if (!npc.obj?.visible || npc.i == null || done[`villager-${npc.i}`]) continue
    bounds.center.setFromMatrixPosition(npc.obj.matrixWorld)
    bounds.radius = npc.h + .25 // Include hats, tools and poses at the edge of the screen.
    if (view.intersectsSphere(bounds)) return false
  }
  return true
}

// Poll after composition without blocking the browser. Never reveal on a timer.
export function outdoorFrameComplete(exit, gl) {
  if (gl.isContextLost()) {
    exit.sync = null
    exit.submitted = false
    exit.culled = false
    return false
  }
  if (!exit.culled) return false
  if (exit.walkersReady && !exit.walkersReady()) {
    // A walker may have entered view while the previous fence was pending.
    // Check a fresh cull and GPU submission after its lazy subtree commits.
    if (exit.sync) gl.deleteSync(exit.sync)
    exit.sync = null
    exit.culled = exit.submitted = false
    return false
  }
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
