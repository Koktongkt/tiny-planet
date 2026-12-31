import { BufferGeometry, Matrix4, Mesh, MeshBasicMaterial, Vector3 } from 'three'
import { visualRecord, checkAliases } from './visual.js'
import { createRegions, nearDestination } from './regions.js'
import { createPressure } from './pressure.js'

const cold = 0, keep = 1, prepare = 2, protect = 3
// A stock Three render uploads attributes during projection before testing
// material.visible. These proxies submit no draws. Index buffers are bound
// on the real draw. If warm-up is skipped, the ordinary draw still uploads
// the original arrays synchronously. No model ever waits on this queue.
function warmSlots(scene, count) {
  const empty = new BufferGeometry(), material = new MeshBasicMaterial({ visible: false })
  const slots = []
  for (let i = 0; i < count; i++) {
    const mesh = new Mesh(empty, material)
    mesh.visible = mesh.frustumCulled = mesh.matrixAutoUpdate = false
    mesh.layers.enableAll() // both the room camera and the outdoor camera
    mesh.raycast = () => {}
    slots.push(mesh)
    scene.add(mesh)
  }
  let used = 0
  function clear() {
    let completed = 0
    while (used) {
      const proxy = slots[--used]
      if (visualRecord(proxy.geometry)?.uploaded) completed++
      proxy.visible = false
      proxy.geometry = empty
    }
    return completed
  }
  return {
    offer(geometry, limit) {
      if (used >= limit) return false
      const proxy = slots[used++]
      proxy.geometry = geometry
      proxy.visible = true
      return true
    },
    clear,
    dispose() {
      clear()
      for (const mesh of slots) mesh.removeFromParent()
      material.dispose()
      empty.dispose()
    },
  }
}

// Logical regions overlap. Only explicitly opted-in geometry underneath a
// known visibility gate can be retired. Unmanaged copies pin the entire
// geometry, including a borrowed attachment on the player or a live prop.
export function createResidency(scene, memory, touch) {
  const regions = createRegions(), pressure = createPressure(touch)
  const slots = warmSlots(scene, touch ? 1 : 4)
  const inverse = new Matrix4(), cameraN = new Vector3(), actorN = new Vector3(), point = new Vector3()
  const live = [], records = new WeakMap()
  const stats = { scans: 0, tracked: 0, trackedBytes: 0, uploadedBytes: 0, trims: 0, trimmedBytes: 0,
    releases: 0, releasedBytes: 0, actorReleases: 0, queued: 0, warmups: 0 }
  let scanAt = 0, lastTrim = -Infinity, camera, eye, trainTo, lastInput, hidden = false
  let disposed = false, worstFrame = 0, resetTimers = false
  const interval = touch ? 500 : 750
  function trim(now) {
    stats.trimmedBytes += memory.trim('scratch', now)
    stats.trimmedBytes += memory.trim('expired', now)
    stats.trims++
    lastTrim = now
  }
  function visibility(background, now) {
    hidden = background
    if (background) {
      trim(now)
      pressure.sample(stats.uploadedBytes, 0, true)
    }
    resetTimers = true
    scanAt = 0
    worstFrame = 0
  }
  function actorBand(obj) {
    // Walker positions are local to the planet. Use actual moving feet
    // instead of a villager's home district. Never unload the simulation.
    actorN.copy(obj.position).normalize()
    point.setFromMatrixPosition(obj.matrixWorld)
    const distance = point.distanceTo(camera.position)
    if (obj.visible) return keep
    if (distance < (touch ? 9 : 12) || actorN.dot(eye) > .82 || actorN.dot(regions.look) > .74 || nearDestination(actorN, trainTo)) return prepare
    return cold
  }
  // All placements of a geometry share the same index and attributes during
  // this synchronous walk. Check those once, including for unmanaged geometry.
  // Recheck on the next scan for replacements and newly registered owners.
  function scanGeometry(geometry) {
    let r = records.get(geometry)
    if (!r) {
      r = { epoch: 0, since: -1 }
      records.set(geometry, r)
    }
    if (r.epoch !== stats.scans) {
      r.epoch = stats.scans
      const state = visualRecord(geometry)
      checkAliases(geometry, state)
      if (!state) return
      r.geometry = geometry
      r.state = state
      r.priority = cold
      r.actor = false
      r.distant = false
      live.push(r)
      stats.trackedBytes += state.bytes
      if (state.uploaded) stats.uploadedBytes += state.bytes
    }
    return r.state && r
  }
  // Visibility and retirement vetoes still depend on every placement.
  function visit(obj, region, actor, visible) {
    const data = obj.userData
    if (data.memoryRegion) region = data.memoryRegion
    if (data.memoryActor) actor = actorBand(obj)
    visible = visible && obj.visible
    const geometry = obj.geometry
    const r = geometry && scanGeometry(geometry)
    if (r) {
      // All owners must be hidden. A shadow caster on an active layer is
      // protected even if outside the camera frustum.
      if ((visible && obj.layers.test(camera.layers)) || obj.isInstancedMesh || (!region && actor == null)) {
        r.priority = protect
      } else if (actor != null) {
        r.actor = true
        r.priority = Math.max(r.priority, actor)
      } else {
        const band = regions.bands[region]
        if (band === 'distant') r.distant = true
        if (band !== 'dormant' && band !== 'distant') r.priority = Math.max(r.priority, band ? prepare : protect)
      }
    }
    const children = obj.children
    for (let i = 0; i < children.length; i++) visit(children[i], region, actor, visible)
  }
  function update(now, dt, input) {
    if (disposed || hidden) return
    if (!resetTimers) worstFrame = Math.max(worstFrame, dt * 1000)
    if (now < scanAt && lastInput === input.overview) return
    lastInput = input.overview
    scanAt = now + interval
    camera = input.camera
    eye = input.position
    trainTo = input.trainTo
    inverse.copy(input.planet.matrixWorld).invert()
    cameraN.copy(camera.position).applyMatrix4(inverse).normalize()
    regions.update(eye, input.heading, input.speed, input.target, cameraN, trainTo, input.sailing, input.overview)
    // Avoid interrupting the iris, an active photo, or the orbit detail swap.
    if (input.lock || input.overview) { worstFrame = 0; resetTimers = true; return }
    stats.scans++
    stats.trackedBytes = stats.uploadedBytes = 0
    visit(scene, null, null, true)
    stats.tracked = live.length
    const policy = pressure.sample(stats.uploadedBytes, worstFrame, hidden)
    worstFrame = 0
    if (now - lastTrim >= (policy.constrained ? 5000 : touch ? 15000 : 60000)) trim(now)
    let retired = 0
    for (const r of live) {
      const { state, geometry } = r
      if (resetTimers) r.since = -1
      if (state.borrowed) continue
      if (r.priority !== cold) {
        r.since = -1
        if (r.priority === prepare && !state.uploaded && state.releases &&
            slots.offer(geometry, policy.warm)) stats.queued++
      } else if (state.uploaded) {
        if (r.since < 0) r.since = now
        if (now - r.since < policy.retain * (r.distant ? 2 : 1) || retired >= policy.retire) continue
        // Only the driver allocation is released. Keep the original index,
        // colour, skinning, normals, UVs and all animation state on the CPU.
        geometry.dispose()
        state.releases++
        r.since = -1
        retired++
        stats.releases++
        stats.releasedBytes += state.bytes
        stats.uploadedBytes -= state.bytes
        if (r.actor) stats.actorReleases++
      }
    }
    resetTimers = false
    live.length = 0
  }
  return {
    update, afterFrame() { stats.warmups += slots.clear() }, visibility,
    snapshot: () => ({ ...stats, regions: { ...regions.bands }, policy: { ...pressure.policy } }),
    dispose() {
      if (disposed) return
      disposed = true
      slots.dispose()
      camera = eye = null
    },
  }
}
