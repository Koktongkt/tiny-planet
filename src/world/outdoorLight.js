import { Quaternion, Vector3 } from 'three'
import { SQUARE_C, studioFacing } from './square.js'

const across = studioFacing(0, 0, -1.12)
const along = studioFacing(0, 0, -1.12 + Math.PI / 2)
const transport = new Quaternion()
const previousNormal = SQUARE_C.clone()
export const horizonTangent = across.clone()
const seasonalTangent = along.clone()
export const lightAnchor = new Vector3()

// Transport the village's approved noon tilt to each local horizon in planet coordinates.
export function outdoorSun(out, phase, planet, normal) {
  transport.setFromUnitVectors(previousNormal, normal)
  horizonTangent.applyQuaternion(transport).normalize()
  seasonalTangent.applyQuaternion(transport).normalize()
  previousNormal.copy(normal)
  return out.copy(normal).multiplyScalar(Math.cos(phase))
    .addScaledVector(horizonTangent, .64 * Math.cos(phase))
    .addScaledVector(seasonalTangent, .95 * Math.sin(phase))
    .transformDirection(planet.matrixWorld)
}

export function enableOutdoorMesh(mesh) {
  const m = mesh.material
  if (!mesh.isMesh || !m || m.transparent || mesh.userData.outline ||
      !(m.isMeshStandardMaterial || m.isMeshLambertMaterial || m.isMeshToonMaterial || m.isMeshPhongMaterial)) return
  // castOnly: big faceted art (the cliff rocks) whose own shadow map sampling crawled across its facets as she walked
  mesh.receiveShadow = !mesh.userData.castOnly
  if (!mesh.geometry.boundingSphere) mesh.geometry.computeBoundingSphere()
  if (mesh.geometry.boundingSphere.radius * mesh.matrixWorld.getMaxScaleOnAxis() >= .12) mesh.castShadow = true
}

export function enableOutdoorShadows(group) {
  group.updateWorldMatrix(true, true)
  group.traverse(enableOutdoorMesh)
  return group
}
