// All detail tiers (including the ink) can share one attribute. Keep one
// reusable range per attribute, so the renderer still makes one transfer.
const updates = new WeakMap()

// Inclusive instance indices. The medium pool can extend the same write as
// successive clusters append instances, before control returns to the renderer.
export function updateInstances(attribute, first, last = first, extend = false) {
  const { itemSize, updateRanges, version } = attribute
  let start = first * itemSize, end = (last + 1) * itemSize
  if (extend && updateRanges.length === 1) {
    const range = updateRanges[0]
    range.count = Math.max(range.count, end - range.start)
    return
  }
  let state = updates.get(attribute)
  if (!state) {
    state = { range: { start: 0, count: 0 }, version: 0 }
    updates.set(attribute, state)
  }
  // Initial placement can have a full upload pending. Never narrow an
  // untracked write, even if the mesh was culled for several frames.
  if (version !== state.version && (!updateRanges.length || updateRanges[0] === state.range)) {
    start = 0
    end = attribute.array.length
  }
  // Three clears these ranges after bufferSubData. Until then, include every
  // changed slot, even when a camera turn or a lean moves a tree twice.
  for (let i = 0; i < updateRanges.length; i++) {
    const range = updateRanges[i]
    start = Math.min(start, range.start)
    end = Math.max(end, range.start + range.count)
  }
  state.range.start = start
  state.range.count = end - start
  updateRanges[0] = state.range
  updateRanges.length = 1
  attribute.needsUpdate = true
  state.version = attribute.version
}
