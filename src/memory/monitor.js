// A bounded, opt-in record of completed stages. No per-frame timers, no
// scene references. Safari may expose no JS heap counter.
export function createMonitor(read, limit = 96) {
  const rows = []
  return {
    record(stage, ms, resources) {
      if (rows.length === limit) rows.shift()
      rows.push({ stage, ms, resources, heapBytes: read()?.usedJSHeapSize ?? null })
    },
    snapshot: () => rows.map(row => ({ ...row }))
  }
}
