import * as THREE from 'three'

// Partition the already-painted mesh into spatial sectors so Three.js can frustum-cull
// terrain outside the camera. Copy the original vertex attributes, not recomputed normals:
// shared edges retain identical positions, lighting and procedural paint coordinates.
// Sized arrays, no growing lists or per-vertex maps: this runs over the whole planet while the game loads.
export function chunkGround(g, subdivide = false) {
  const p = g.attributes.position, idx = g.index.array
  const sectors = subdivide ? 96 : 24, sectorOf = new Uint8Array(idx.length / 3), size = new Uint32Array(sectors), order = []
  for (let t = 0; t < idx.length; t += 3) {
    const a = idx[t], b = idx[t + 1], c = idx[t + 2]
    const x = p.getX(a) + p.getX(b) + p.getX(c), y = p.getY(a) + p.getY(b) + p.getY(c), z = p.getZ(a) + p.getZ(b) + p.getZ(c)
    const ax = Math.abs(x), ay = Math.abs(y), az = Math.abs(z)
    const axis = ax >= ay && ax >= az ? 0 : ay >= az ? 1 : 2
    const v = axis === 0 ? x : axis === 1 ? y : z, u = axis === 0 ? y : axis === 1 ? z : x, w = axis === 0 ? z : axis === 1 ? x : y
    let key = axis * 8 + (v < 0 ? 4 : 0) + (u < 0 ? 2 : 0) + (w < 0 ? 1 : 0)
    // Subdivide the high-detail terrain only on desktop for tighter frustum bounds.
    if (subdivide) key = 4 * key + (Math.abs(u) * 2 > Math.abs(v) ? 2 : 0) + (Math.abs(w) * 2 > Math.abs(v) ? 1 : 0)
    if (!size[key]) order.push(key)
    size[key] += 3; sectorOf[t / 3] = key
  }
  // remap holds each vertex's place in the current sector, counted from 1; it is cleared again after each one
  const remap = new Uint32Array(p.count), original = new Uint32Array(Math.min(p.count, Math.max(...size)))
  return order.map(key => {
    const local = new Uint32Array(size[key]); let used = 0, write = 0
    for (let t = 0; t < idx.length; t += 3) {
      if (sectorOf[t / 3] !== key) continue
      for (let k = 0; k < 3; k++) {
        const i = idx[t + k]
        if (!remap[i]) { original[used] = i; remap[i] = ++used }
        local[write++] = remap[i] - 1
      }
    }
    for (let j = 0; j < used; j++) remap[original[j]] = 0
    const out = new THREE.BufferGeometry()
    for (const [name, { array, itemSize, normalized }] of Object.entries(g.attributes)) {
      const values = new array.constructor(used * itemSize)
      for (let j = 0; j < used; j++) for (let k = 0; k < itemSize; k++) values[j * itemSize + k] = array[original[j] * itemSize + k]
      out.setAttribute(name, new THREE.BufferAttribute(values, itemSize, normalized))
    }
    // 65535 is the restart index, so it needs the wider type
    out.setIndex(new THREE.BufferAttribute(used > 65535 ? local : new Uint16Array(local), 1)); out.computeBoundingSphere()
    return out
  })
}
