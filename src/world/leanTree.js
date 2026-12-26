// Leaning one tree of an instanced set (TreeSet.jsx) about its foot: shaking a persimmon (beefarm/TreeShake.jsx), chopping a birch (BirchChop.jsx).
import * as THREE from 'three'

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3()
/** every instance buffer that holds the tree at pos (the close tier shares its buffer with the far ones; the orbit twin has its own) */
export function treeInstances(root, pos) {
  const seen = new Set(), hits = []
  root.traverse(o => { if (!o.isInstancedMesh || seen.has(o.instanceMatrix)) return; seen.add(o.instanceMatrix)
    for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, _m); if (_p.setFromMatrixPosition(_m).distanceToSquared(pos) < .002) hits.push({ buf: o.instanceMatrix, i, rest: _m.clone() }) } })
  return hits
}
/** lean it by angle (radians) about axis; 0 puts it back */
export function leanTree(instances, axis, angle) {
  _q.setFromAxisAngle(axis, angle)
  for (const { buf, i, rest } of instances) { _m.makeRotationFromQuaternion(_q).multiply(rest).setPosition(_p.setFromMatrixPosition(rest)); _m.toArray(buf.array, i * 16); buf.needsUpdate = true }
}
