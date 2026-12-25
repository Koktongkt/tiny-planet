// One prop drawn many times: each of its baked meshes becomes one instanced mesh, so eight lamps cost what one does.
import * as THREE from 'three'
import { makeProp } from './kit.js'

/** a group drawing prop `id` at every matrix. cull: let the camera skip the set when its bounds are out of view */
export function propInstances(id, opts, at, { cull = false } = {}) {
  const g = makeProp(id, opts), m = new THREE.Matrix4(), out = new THREE.Group()
  g.updateMatrixWorld(true)
  for (const c of g.children) {
    if (c.isSprite) for (const transform of at) { const halo = c.clone(); halo.applyMatrix4(transform); out.add(halo) }
    if (!c.isMesh) continue
    const im = new THREE.InstancedMesh(c.geometry, instancedOutline(c.material), at.length)
    im.renderOrder = c.renderOrder
    at.forEach((a, i) => im.setMatrixAt(i, m.multiplyMatrices(a, c.matrix)))
    im.frustumCulled = cull
    if (cull) im.computeBoundingSphere()
    out.add(im)
  }
  return out
}
// the kit's ink outline shader knows nothing of instances: a copy that applies each instance's matrix first
const OUTLINES = new Map()
function instancedOutline(mat) {
  const from = 'vec4 mv = modelViewMatrix*vec4(position,1.); vec3 n = normalize(normalMatrix*normal);'
  if (!mat.isShaderMaterial || !mat.vertexShader.includes(from)) return mat
  if (!OUTLINES.has(mat)) { const m = mat.clone()
    m.vertexShader = mat.vertexShader.replace(from, 'vec4 p0 = vec4(position,1.); vec3 n0 = normal;\n#ifdef USE_INSTANCING\n p0 = instanceMatrix*p0; n0 = mat3(instanceMatrix)*n0;\n#endif\n vec4 mv = modelViewMatrix*p0; vec3 n = normalize(normalMatrix*n0);')
    OUTLINES.set(mat, m) }
  return OUTLINES.get(mat)
}
