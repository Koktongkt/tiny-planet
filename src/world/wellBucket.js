// The square and the interaction prompt share one bucket. Only a completed lift pays out.
export const BUCKET_TRAVEL = 1.45
export function createBucket() {
  return { phase: 'ready', depth: 0, elapsed: 0 }
}
export const wellBucket = createBucket()
export function pullBucket(bucket) {
  if (bucket.phase !== 'ready' && bucket.phase !== 'full') return false
  bucket.phase = bucket.phase === 'ready' ? 'lowering' : 'raising'
  bucket.elapsed = 0
  return true
}
// Both the miller and the player drive this same travel clock. A short
// pause before the pulley takes the slack separates it from the previous dip.
export function advanceBucket(bucket, dt, source) {
  if (bucket.phase !== 'lowering' && bucket.phase !== 'raising') return false
  const previous = bucket.elapsed
  bucket.elapsed += dt
  const t = Math.min(1, bucket.elapsed / BUCKET_TRAVEL)
  const eased = t * t * (3 - 2 * t)
  const raising = bucket.phase === 'raising'
  bucket.depth = raising ? 1 - eased : eased
  if (source && dt > 0 && dt < .25) {
    const audio = globalThis.window?.__tpAudio
    if (previous < .22 && bucket.elapsed >= .22)
      audio?.fx?.('pulley', {source, range: 2.7, rate: raising ? .91 : 1.03})
    if (!raising && t === 1) audio?.fx?.('dip', {source, range: 2.3})
    // The player already pours the water into her can on reaching the rim.
    if (raising && bucket.miller && t === 1) audio?.fx?.('drip', {source, range: 1.9})
  }
  if (t < 1) return false
  bucket.phase = raising ? 'ready' : 'full'
  return raising
}

export const millBucket = createBucket()
