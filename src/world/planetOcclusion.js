// Test whole bounding spheres against the tangent cone of a solid inner globe.
// Input offset is relative to the planet, axis points from planet to camera.
// Keep everything in front of the tangent plane or touching either boundary.
export function behindGlobe(offset, radius, axis, distance, core) {
  if (distance <= core) return false
  const axial = offset.dot(axis)
  if (axial + radius >= core * core / distance) return false
  const gap = (distance - axial) * core - radius * distance
  return gap > 0 && gap * gap > (offset.lengthSq() - axial * axial) * (distance * distance - core * core)
}
