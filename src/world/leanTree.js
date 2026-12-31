// Leaning one tree of an instanced set (TreeSet.jsx) about its foot: shaking a persimmon (beefarm/TreeShake.jsx), chopping a birch (BirchChop.jsx).
import * as THREE from 'three'
import { updateInstances } from './vegetationUpdates.js'

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3()
/** every instance buffer that holds the tree at pos (the close tier shares its buffer with the far ones; the orbit twin has its own) */
export function treeInstances(root, pos) {
  const seen = new Set(), hits = []
  root.traverse(o => { if (!o.isInstancedMesh || seen.has(o.instanceMatrix)) return; seen.add(o.instanceMatrix)
    for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, _m); if (_p.setFromMatrixPosition(_m).distanceToSquared(pos) < .002) hits.push({ buf: o.instanceMatrix, i, rest: _m.clone() }) } })
  return hits
}
// the forest moves trees within their buffer as the camera turns (forestVisibility.js), so check it is still the same one
const standsAt = (a, i, r) => Math.abs(a[i * 16 + 12] - r[12]) + Math.abs(a[i * 16 + 13] - r[13]) + Math.abs(a[i * 16 + 14] - r[14]) < 1e-4
/** lean it by angle (radians) about axis; 0 puts it back */
export function leanTree(instances, axis, angle) {
  _q.setFromAxisAngle(axis, angle)
  for (const hit of instances) {
    const { buf, rest } = hit, r = rest.elements
    for (let i = 0; !standsAt(buf.array, hit.i, r) && i < buf.count; i++) if (standsAt(buf.array, i, r)) hit.i = i
    _m.makeRotationFromQuaternion(_q).multiply(rest).setPosition(_p.setFromMatrixPosition(rest)); _m.toArray(buf.array, hit.i * 16)
    updateInstances(buf, hit.i)
  }
}
