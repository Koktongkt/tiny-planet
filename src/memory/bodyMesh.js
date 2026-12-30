import { BufferAttribute, BufferGeometry, MeshBasicMaterial } from 'three'
import { MarchingCubes } from 'three/examples/jsm/objects/MarchingCubes.js'
import { weld } from './paintedBatch.js'

// Only the temporary output space depends on this estimate. The field
// resolution, isolation and final positions stay at the requested precision.
export function bodyWorkspace(resolution, capacity = resolution <= 44 ? 12288 : resolution <= 80 ? 32768 : 90000) {
  return new MarchingCubes(resolution, new MeshBasicMaterial(), false, false, capacity)
}

export function releaseBodyWorkspace(mc) {
  mc.geometry.dispose()
  mc.material.dispose()
}

export function bodyMesh(mc, size, centerY) {
  mc.update()
  // Three counts every generated vertex, even if its output arrays fill.
  // Retry from the same field so a larger future costume cannot lose faces.
  if (mc.count * 3 > mc.positionArray.length) {
    const larger = bodyWorkspace(mc.size, mc.count / 3)
    try {
      larger.isolation = mc.isolation
      larger.field.set(mc.field)
      return bodyMesh(larger, size, centerY)
    } finally {
      releaseBodyWorkspace(larger)
    }
  }

  // The next update overwrites these samples. Weld copies the first occurrence
  // of each position into independent storage before returning the mesh.
  const pos = mc.positionArray.subarray(0, mc.count * 3)
  for (let i = 0; i < pos.length; i += 3) {
    pos[i] *= size
    pos[i + 1] = pos[i + 1] * size + centerY
    pos[i + 2] *= size
  }
  const input = new BufferGeometry().setAttribute('position', new BufferAttribute(pos, 3))
  return weld(input, 1e-6)
}
