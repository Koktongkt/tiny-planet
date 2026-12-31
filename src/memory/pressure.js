// Soft limits on the independently managed visual buffers, not a prediction
// of an OS memory limit. The policy never changes art, camera or simulation.
const MiB = 1024 * 1024
export function createPressure(touch) {
  const high = (touch ? 64 : 192) * MiB
  let quiet = 0, busy = 0
  const policy = {
    constrained: false, pause: false, retain: touch ? 6000 : 30000,
    warm: touch ? 1 : 4, retire: touch ? 8 : 14,
  }
  function sample(bytes, frameMs, hidden) {
    // Ignore occasional stalls, background tabs and the first render after
    // focus. A slow frame is a reason to defer speculative work, not evidence
    // of an allocation failure. Touch idle pace can intentionally be 30fps.
    if (!hidden && frameMs > 0) busy = Math.min(5, Math.max(0, busy + (frameMs > 46 ? 1 : -1)))
    const pressed = hidden || bytes > high
    if (pressed) quiet = 0
    else if (bytes < high * .8) quiet++
    else quiet = 0
    policy.constrained = pressed || (policy.constrained && quiet < 8)
    policy.pause = hidden || busy >= 3 || policy.constrained
    policy.retain = policy.constrained ? (touch ? 2200 : 12000) : (touch ? 6000 : 30000)
    policy.warm = policy.pause ? 0 : (touch ? 1 : 4)
    // Under pressure pause speculative uploads and retire hidden buffers
    // in bounded batches.
    policy.retire = policy.constrained ? (touch ? 12 : 18) : (touch ? 8 : 14)
    return policy
  }
  return { policy, sample, high }
}
