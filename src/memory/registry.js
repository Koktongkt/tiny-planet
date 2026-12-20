// Sharing is explicit. The key identifies one compatible resource and the
// owner identifies a lifetime (e.g. a region or the initial character bakes).
// Repeated reads by the same owner do not create extra references.
export function createRegistry() {
  const entries = new Map()
  function acquire(owner, key, create, dispose = value => value.dispose()) {
    if (owner == null || key == null) throw new TypeError('Resource owner and key required')
    let entry = entries.get(key)
    if (!entry) {
      entry = { value: create(), dispose, owners: new Set() }
      entries.set(key, entry)
    }
    entry.owners.add(owner)
    return entry.value
  }
  function release(owner, key) {
    const entry = entries.get(key)
    if (!entry?.owners.delete(owner) || entry.owners.size) return
    entries.delete(key)
    entry.dispose(entry.value)
  }
  function releaseOwner(owner) {
    for (const key of entries.keys()) release(owner, key)
  }
  return { acquire, release, releaseOwner, get size() { return entries.size } }
}
