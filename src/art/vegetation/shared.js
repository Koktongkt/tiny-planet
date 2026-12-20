// The kits cache these meshes as one immutable pair. Keep two geometry objects
// because callers use their identity to select ink or color. Recipes can omit
// parts from the ink (fruit, petals), so compare the actual welded streams.
function identical(a, b) {
  if (!a || !b || a.array.constructor !== b.array.constructor ||
      a.itemSize !== b.itemSize || a.normalized !== b.normalized || a.count !== b.count) return false
  for (let i = 0; i < a.array.length; i++) if (!Object.is(a.array[i], b.array[i])) return false
  return true
}

export function shareOutlineBuffers(body, outline) {
  if (identical(body.index, outline.index)) outline.setIndex(body.index)
  for (const [key, attr] of Object.entries(outline.attributes)) {
    if (identical(body.attributes[key], attr)) outline.setAttribute(key, body.attributes[key])
  }
}

export function disposePair({ body, outline }) {
  body.dispose()
  outline?.dispose()
}
