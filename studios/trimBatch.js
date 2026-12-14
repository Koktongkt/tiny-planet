import { SkinnedMesh, Uint16BufferAttribute, Float32BufferAttribute } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

// All tailoring accents use one vertex-colour material. Bake their rigid
// attachment into the existing skeleton, keeping each cuff on its own leg.
export function trimBatch(parts) {
  const rig = parts[0].parent
  let body = rig
  while (body && !body.isSkinnedMesh) body = body.parent
  if (!body) throw Error('Missing tailoring skeleton')
  const material = parts[0].children[0].material
  const geometries = parts.map(part => {
    const bone = part.parent
    const index = body.skeleton.bones.indexOf(bone)
    if (index < 0 || part.children.length !== 1 || part.children[0].material !== material)
      throw Error('Incompatible trim attachment')
    const g = part.children[0].geometry
    const rest = bone.userData.rest
    g.translate(rest.x + part.position.x, rest.y + part.position.y, rest.z + part.position.z)
    const count = g.attributes.position.count
    const indices = new Uint16Array(count * 4)
    const weights = new Float32Array(count * 4)
    for (let i=0; i<count; i++) {
      indices[i*4] = index
      weights[i*4] = 1
    }
    g.setAttribute('skinIndex', new Uint16BufferAttribute(indices, 4))
    g.setAttribute('skinWeight', new Float32BufferAttribute(weights, 4))
    return g
  })
  const batch = new SkinnedMesh(mergeGeometries(geometries), material)
  batch.name = 'Fitted trims'
  batch.bind(body.skeleton, body.bindMatrix)
  batch.frustumCulled = body.frustumCulled
  if (body.boundingSphere) batch.boundingSphere = body.boundingSphere.clone()
  for (const part of parts) {
    part.removeFromParent()
    part.children[0].geometry.dispose()
  }
  body.add(batch)
  return () => { batch.removeFromParent(); batch.geometry.dispose() }
}
