// Each callback owns one attachment. The wardrobe can replace a bone portal
// without unmounting the Character that owns this registry.
export function createLods() {
  const entries = new Map()
  let level
  return {
    ref(limit) {
      let current
      return node => {
        if (current) entries.delete(current)
        current = node
        if (node) {
          entries.set(node, limit)
          if (level !== undefined) node.visible = level < limit
        }
      }
    },
    update(next) {
      if (next === level) return
      level = next
      for (const [node, limit] of entries) node.visible = level < limit
    }
  }
}
