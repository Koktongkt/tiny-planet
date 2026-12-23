import * as THREE from 'three'

// Partition the already-painted mesh into spatial sectors so Three.js can frustum-cull
// terrain outside the camera. Copy the original vertex attributes, not recomputed normals:
// shared edges retain identical positions, lighting and procedural paint coordinates.
export function chunkGround(g, subdivide = false) {
  const p = g.attributes.position, idx = g.index.array, buckets = new Map()
  for (let t = 0; t < idx.length; t += 3) {
    const a = idx[t], b = idx[t + 1], c = idx[t + 2]
    const x = p.getX(a) + p.getX(b) + p.getX(c), y = p.getY(a) + p.getY(b) + p.getY(c), z = p.getZ(a) + p.getZ(b) + p.getZ(c)
    const v = [x, y, z], axis = v.map(Math.abs).indexOf(Math.max(Math.abs(x), Math.abs(y), Math.abs(z)))
    const u = v[(axis + 1) % 3], w = v[(axis + 2) % 3]
    let key = axis * 8 + (v[axis] < 0 ? 4 : 0) + (u < 0 ? 2 : 0) + (w < 0 ? 1 : 0)
    // Subdivide the high-detail terrain only on desktop for tighter frustum bounds.
    if (subdivide) key = 4 * key + (Math.abs(u) * 2 > Math.abs(v[axis]) ? 2 : 0) + (Math.abs(w) * 2 > Math.abs(v[axis]) ? 1 : 0)
    if (!buckets.has(key)) buckets.set(key, [])
    buckets.get(key).push(a, b, c)
  }
  return [...buckets.values()].map(indices => {
    const out = new THREE.BufferGeometry(), remap = new Map(), original = [], local = []
    for (const i of indices) {
      if (!remap.has(i)) { remap.set(i, original.length); original.push(i) }
      local.push(remap.get(i))
    }
    for (const [name, attr] of Object.entries(g.attributes)) {
      const values = new attr.array.constructor(original.length * attr.itemSize)
      original.forEach((i, j) => values.set(attr.array.subarray(i * attr.itemSize, (i + 1) * attr.itemSize), j * attr.itemSize))
      out.setAttribute(name, new THREE.BufferAttribute(values, attr.itemSize, attr.normalized))
    }
    out.setIndex(local); out.computeBoundingSphere()
    return out
  })
}
