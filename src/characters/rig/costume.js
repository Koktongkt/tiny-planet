import { BufferAttribute, BufferGeometry, Color, Group, Mesh, SphereGeometry } from 'three'
import { mergeStaticParts } from '../../memory/staticBatch.js'
import { memory } from '../../memory/index.js'
import { visualGeometry } from '../../memory/visual.js'

// Clone before sculpting. Mesh transforms alone leave the shared ball intact.
export function accessoryBall(width = 20, height = 14) {
  return memory.resources.acquire(memory.world, `character:ball:${width}:${height}`, () => new SphereGeometry(1, width, height))
}

// For rigid pieces that previously expanded every index before merging.
// Borrow the already-computed per-vertex normals. Keep the previous orbit
// cutoff even if the compact batch falls below the vertex-count threshold.
export function mergeAccessory(parts) {
  const merged = mergeStaticParts(parts.map(source => {
    const part = new BufferGeometry().setIndex(source.index)
    for (const [name, attr] of Object.entries(source.attributes)) {
      if (name !== 'uv') part.setAttribute(name, attr)
    }
    return part
  }))
  if (merged.index) merged.userData.flatVertexCount = merged.index.count
  return visualGeometry(merged)
}

// The source parts are already in attachment space. Borrow their vertices for
// the merge, then give each actor independent arrays for tailoring and posing.
// Do not weld coincident seams or blend the colors of adjacent parts.
export function costumeBatch(entries, material, ink) {
  const group = new Group(), colors = [], lines = []
  for (const [source, tint, outlined = true] of entries) {
    const { position, normal } = source.attributes
    const part = () => {
      const geo = new BufferGeometry().setIndex(source.index).setAttribute('position', position)
      if (normal) geo.setAttribute('normal', normal)
      return geo
    }
    const color = new Color(tint)
    const rgb = new BufferAttribute(new Float32Array(position.count * 3), 3)
    for (let i = 0; i < rgb.count; i++) rgb.setXYZ(i, color.r, color.g, color.b)
    colors.push(part().setAttribute('color', rgb))
    if (outlined) lines.push(part())
  }
  const body = visualGeometry(mergeStaticParts(colors))
  group.add(new Mesh(body, material))
  if (lines.length) {
    // An all-ink pair has one lifetime. Keep the same geometry for both
    // draws, as on the body. Tailoring expands indexed pieces before editing.
    // A partial hull or a mutable flat panel still needs its own buffers.
    const outline = body.index && lines.length === colors.length
      ? body : visualGeometry(mergeStaticParts(lines))
    group.add(new Mesh(outline, ink))
  }
  return group
}
