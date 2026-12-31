import { InstancedMesh, Matrix4 } from 'three'

// Each dressing has a fixed, local frame. Its original meshes remain in the
// horizon list. If their layers ever differ, draw the parts individually.
// Keep ink separate: it uses each origin and the inverse-transpose normal
// matrix of each part, including the carved stone's non-uniform scales.
export function keeperBatches(root) {
  const groups = new Map()
  root.traverse(part => {
    const mat = part.material
    if (!part.isMesh || part.isInstancedMesh || part.isSkinnedMesh || part.children.length ||
        part.castShadow || part.receiveShadow || !part.visible || part.morphTargetInfluences ||
        !(mat.isMeshToonMaterial || mat.isMeshBasicMaterial) || mat.transparent) return
    const key = [part.geometry.id, mat.id, part.renderOrder].join('/')
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(part)
  })
  const batches = [], local = new Matrix4()
  for (const parts of groups.values()) {
    if (parts.length < 2) continue
    const first = parts[0]
    const mesh = new InstancedMesh(first.geometry, first.material, parts.length)
    mesh.renderOrder = first.renderOrder
    for (let i = 0; i < parts.length; i++) {
      local.identity()
      for (let p = parts[i]; p !== root; p = p.parent) {
        if (p.matrixAutoUpdate) p.updateMatrix()
        local.premultiply(p.matrix)
      }
      mesh.setMatrixAt(i, local)
    }
    mesh.computeBoundingSphere()
    mesh.visible = false
    root.add(mesh)
    batches.push({ mesh, parts })
  }
  return {
    update() {
      for (const { mesh, parts } of batches) {
        let together = true
        for (const part of parts) {
          if (part.layers.mask !== 1 || part.geometry !== mesh.geometry || part.material !== mesh.material ||
              part.castShadow || part.receiveShadow) {
            together = false
            break
          }
        }
        if (mesh.visible === together) continue
        mesh.visible = together
        for (const part of parts) part.visible = !together
      }
    },
    dispose() {
      for (const { mesh, parts } of batches) {
        for (const part of parts) part.visible = true
        mesh.removeFromParent()
        mesh.dispose() // source geometry, toon finishes and lantern glass are borrowed
      }
    },
  }
}
