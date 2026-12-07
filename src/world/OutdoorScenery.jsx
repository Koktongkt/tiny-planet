import React, { useLayoutEffect, useRef } from 'react'
import { enableOutdoorMesh } from './outdoorLight.js'

// Lazy zone art and seasonal replacements can attach after the original group has mounted.
export function OutdoorScenery({ children }) {
  const root = useRef()
  useLayoutEffect(() => {
    const group = root.current
    function added(event) { watch(event.child) }
    function removed(event) { unwatch(event.child) }
    function watch(node) {
      node.updateWorldMatrix(true, true)
      node.traverse(child => {
        // Instanced foliage uses its own LOD policy. TreeSet opts its body meshes in.
        if (!child.isInstancedMesh) enableOutdoorMesh(child)
        child.addEventListener('childadded', added)
        child.addEventListener('childremoved', removed)
      })
    }
    function unwatch(node) {
      node.traverse(child => {
        child.removeEventListener('childadded', added)
        child.removeEventListener('childremoved', removed)
      })
    }
    watch(group)
    return () => unwatch(group)
  }, [])
  return <group ref={root}>{children}</group>
}
