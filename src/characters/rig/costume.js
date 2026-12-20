import { BufferAttribute, BufferGeometry, Color, Group, Mesh, SphereGeometry } from 'three'
import { mergeStaticParts } from '../../memory/staticBatch.js'
import { memory } from '../../memory/index.js'

// Clone before sculpting. Mesh transforms alone leave the shared ball intact.
export function accessoryBall() {
  return memory.resources.acquire(memory.world, 'character:ball:20:14', () => new SphereGeometry(1, 20, 14))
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
  group.add(new Mesh(mergeStaticParts(colors), material))
  if (lines.length) group.add(new Mesh(mergeStaticParts(lines), ink))
  return group
}
