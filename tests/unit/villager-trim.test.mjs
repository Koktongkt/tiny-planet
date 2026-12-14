import test from 'node:test'
import assert from 'node:assert/strict'
import { Bone, Group, Mesh, MeshBasicMaterial, BoxGeometry, SkinnedMesh, Skeleton, Sphere, Vector3 } from 'three'
import { trimBatch } from '../../studios/trimBatch.js'

test('combined trims follow a moving hip and ankle without changing their vertices', () => {
  const body = new SkinnedMesh(), hip = new Bone(), ankle = new Bone()
  body.add(hip)
  hip.add(ankle)
  hip.position.y = .15
  ankle.position.set(.03,-.11,0)
  body.updateMatrixWorld(true)
  const mat = new MeshBasicMaterial()
  const source = [hip,ankle].map(bone => {
    bone.userData.rest = bone.getWorldPosition(new Vector3())
    const part = new Group()
    if (bone === hip) part.position.y = -.15
    bone.add(part)
    part.add(new Mesh(new BoxGeometry(.01,.01,.01),mat))
    return part
  })
  body.bind(new Skeleton([hip,ankle]))
  body.boundingSphere = new Sphere(new Vector3(0,.22,0),.55)
  const expected = source.map(part => part.children[0].geometry.attributes.position.clone())
  const undo = trimBatch(source)
  const merged = body.getObjectByName('Fitted trims')
  assert.equal(merged.skeleton, body.skeleton)
  assert.equal(merged.frustumCulled, body.frustumCulled)
  assert.ok(merged.boundingSphere.equals(body.boundingSphere))
  assert.notEqual(merged.boundingSphere, body.boundingSphere)
  assert.equal(merged.geometry.index.count,72)
  for (const angle of [-.5,0,.5]) {
    hip.rotation.y = angle / 4
    ankle.rotation.x = angle
    body.updateMatrixWorld(true)
    let i = 0
    for (const [j,bone] of [hip,ankle].entries()) {
      for (let k=0; k<expected[j].count; k++,i++) {
        const point = new Vector3().fromBufferAttribute(expected[j], k).add(source[j].position)
        const vertex = merged.getVertexPosition(i,new Vector3())
        assert.ok(vertex.distanceTo(bone.localToWorld(point)) < 1e-7)
      }
    }
  }
  undo()
  assert.equal(body.getObjectByName('Fitted trims'),undefined)
})
