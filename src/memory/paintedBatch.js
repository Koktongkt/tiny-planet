import { visualGeometry } from './visual.js'
import { BufferAttribute, StaticDrawUsage } from 'three'

// Only for a newly merged, fully painted static batch, before its first upload.
// Preserve the first appearance and draw order of every triangle. Compare all
// Float32 bits (including UVs, normals and painted seams), never a tolerance.
export function indexPaintedBatch(g) {
  const count = g.attributes.position?.count
  const attrs = Object.entries(g.attributes)
  if (g.index || !count || count < 96 || g.groups.length || Object.keys(g.morphAttributes).length ||
      attrs.some(([, a]) => a.usage !== StaticDrawUsage || a.isInterleavedBufferAttribute ||
        a.isInstancedBufferAttribute || a.count !== count || !(a.array instanceof Float32Array))) return g

  const fields = attrs.map(([name, a]) => ({
    name, size: a.itemSize, bits: new Uint32Array(a.array.buffer, a.array.byteOffset, a.array.length)
  }))
  const stride = fields.reduce((n, f) => n + f.size, 0)
  const Index = count < 65536 ? Uint16Array : Uint32Array
  const order = new Index(count)
  const unique = new Index(count)
  // Open addressing keeps temporary storage linear without per-vertex keys.
  const slots = new Uint32Array(2 ** Math.ceil(Math.log2(count * 1.5)))
  const mask = slots.length - 1
  function same(i, j) {
    for (let k = 0; k < fields.length; k++) {
      const { bits, size } = fields[k]
      for (let b = 0; b < size; b++) if (bits[i * size + b] !== bits[j * size + b]) return false
    }
    return true
  }
  let used = 0
  for (let i = 0; i < count; i++) {
    let h = 0
    for (let k = 0; k < fields.length; k++) {
      const { bits, size } = fields[k]
      for (let b = 0; b < size; b++) h = Math.imul(h ^ bits[i * size + b], 16777619)
    }
    let slot = (h ^ (h >>> 16)) & mask
    while (slots[slot] && !same(i, unique[slots[slot] - 1])) slot = (slot + 1) & mask
    if (!slots[slot]) {
      unique[used] = i
      slots[slot] = ++used
    }
    order[i] = slots[slot] - 1
  }
  const index = used < 65536 && count >= 65536 ? new Uint16Array(order) : order
  if (used * stride * 4 + index.byteLength >= count * stride * 4) return g

  for (const { name, bits, size } of fields) {
    const packed = new Uint32Array(used * size)
    for (let i = 0; i < used; i++) {
      for (let b = 0; b < size; b++) packed[i * size + b] = bits[unique[i] * size + b]
    }
    g.setAttribute(name, new BufferAttribute(new Float32Array(packed.buffer), size, g.attributes[name].normalized))
  }
  // Orbit eligibility uses the original vertex count even after compaction.
  g.userData.flatVertexCount = count
  g.setIndex(new BufferAttribute(index, 1))
  return visualGeometry(g)
}
