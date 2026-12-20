import { memory } from './index.js'

// The harbour owns a mix of local scenery and shared animated crabs.
// The marker must survive parent cleanup running before child cleanup.
const borrowed = new WeakSet()
export const wildlifeGeometry = geometry => borrowed.has(geometry)

// A model is a recipe for a poseable hierarchy, never a live actor. Owners
// clone the pivots, keeping the exact same buffers for each matching part.
// Variants can borrow parts from another template in this world.
function release({ resources, models }) {
  for (const item of resources) item.dispose()
  resources.clear()
  models.clear()
}

export function wildlifeTemplate(key, build) {
  const { resources, models } = memory.resources.acquire(memory.world, 'wildlife:templates',
    () => ({ resources: new Set(), models: new Map() }), release)
  if (!models.has(key)) {
    // Only snapshot the static template, before a camera can swap in its orbit
    // geometry. The kit owns the common toon and contact-shadow materials.
    const keep = (root, ...privateMaterials) => {
      root.traverse(node => {
        if (!node.isMesh) return
        resources.add(node.geometry)
        borrowed.add(node.geometry)
      })
      for (const material of privateMaterials) resources.add(material)
      return root
    }
    models.set(key, build(keep))
  }
  return models.get(key)
}
