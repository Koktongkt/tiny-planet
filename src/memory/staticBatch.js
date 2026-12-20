import { BufferAttribute, BufferGeometry } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

// Keep the original triangle stream while baking each part's transform.
// This avoids expanding indexed source meshes into repeated positions,
// normals, colors and hair flags, then copying that expansion a second time.
export function staticPart(source, compact) {
  const part = new BufferGeometry()
  const { position, normal } = source.attributes
  if (compact && source.index && !position.isInterleavedBufferAttribute && !normal?.isInterleavedBufferAttribute) {
    // mergeGeometries reads the source index and writes a fresh combined one.
    part.setIndex(source.index)
    part.setAttribute('position', position.clone())
    if (normal) part.setAttribute('normal', normal.clone())
  } else {
    const geo = source.index ? source.toNonIndexed() : source.clone()
    part.setAttribute('position', geo.attributes.position)
    if (normal) part.setAttribute('normal', geo.attributes.normal)
  }
  return part
}

export function mergeStaticParts(parts) {
  // Three requires either all indexed or all flat. Leave flat-only groups
  // alone. In a mixed batch each flat vertex already occurs in draw order.
  if (parts.some(g => g.index)) {
    for (const g of parts) if (!g.index) {
      const count = g.attributes.position.count
      const indices = count > 65535 ? new Uint32Array(count) : new Uint16Array(count)
      for (let i = 0; i < count; ++i) indices[i] = i
      g.setIndex(new BufferAttribute(indices, 1))
    }
  }
  return mergeGeometries(parts)
}
