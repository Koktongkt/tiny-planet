// Snapshot this policy once. A door transition must never change which
// readiness gates the title and the idle queue use.
export function startupPolicy({ touch, inside, oldWorld, query }) {
  const mobile = touch && inside && !oldWorld && !query.has('fastboot')
  return { mobile, compileBatch: mobile ? 32 : Infinity }
}

// Critical jobs stay in their existing order. Re-evaluate queued characters
// after each commit so the next choice follows a moving target, not a stale
// spawn location. The original index breaks ties.
export function takeJob(queue, distance) {
  let next = 0
  if (distance && queue[0].prio >= 0) {
    let nearest = Infinity
    for (let i = 0; i < queue.length; i++) {
      const d = distance(queue[i].prio)
      if (d < nearest) { nearest = d; next = i }
    }
  }
  return queue.splice(next, 1)[0]
}
