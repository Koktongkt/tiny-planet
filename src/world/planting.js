// Shared by the small planting sites. All distances are in each site's tangent frame.
// A feathered edge lets two species overlap without a straight line between them.
export function blendEdge(start, end, distance) {
  const t = Math.max(0, Math.min(1, (distance - start) / (end - start)))
  return t * t * (3 - 2 * t)
}

// A curved bed, measured from the middle of its chord. Length and width are half
// extents. Positive bow bends to the left of the bearing (radians from +x).
// Keep the positions independent of mesh detail. The caller owns any local seed.
export function drift(x, y, angle, length, width, bow, t, offset) {
  const full = 1 - t * t
  const along = t * length, across = bow * full + width * offset * (.25 + .75 * full)
  const c = Math.cos(angle), s = Math.sin(angle)
  return [x + along * c - across * s, y + along * s + across * c]
}
