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
export function advanceBucket(bucket, dt) {
  if (bucket.phase !== 'lowering' && bucket.phase !== 'raising') return false
  bucket.elapsed += dt
  const t = Math.min(1, bucket.elapsed / BUCKET_TRAVEL)
  const eased = t * t * (3 - 2 * t)
  const raising = bucket.phase === 'raising'
  bucket.depth = raising ? 1 - eased : eased
  if (t < 1) return false
  bucket.phase = raising ? 'ready' : 'full'
  return raising
}

export const millBucket = createBucket()
