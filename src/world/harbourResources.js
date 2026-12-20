import { wildlifeGeometry } from '../memory/wildlife.js'
import { FIRE_MAT } from '../props/kit.js'

// Fiber leaves <primitive> objects to their owner. Only pass fresh compose()
// batches here, never makeProp/buildHouse instances or cloned bird templates.
// Kit materials and their textures are shared. Callers list the exceptions:
// cloned shades, private particle materials and instance buffers.
export function ownHarbourModels(batches, privateResources = []) {
  const resources = new Set(privateResources)
  // Snapshot at mount so a temporary orbit geometry cannot replace the
  // original here. orbitDetail listens for disposal of that original.
  for (const root of batches) {
    root.traverse(node => {
      // Market events and rocks borrow the same crab art. The kit owns fire quads.
      if (node.isMesh && node.material !== FIRE_MAT && !wildlifeGeometry(node.geometry)) resources.add(node.geometry)
    })
  }
  return () => {
    for (const resource of resources) resource.dispose()
    resources.clear()
  }
}
