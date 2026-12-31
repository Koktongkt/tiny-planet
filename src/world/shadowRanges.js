import { Frustum, Matrix4, Object3D, StaticDrawUsage } from 'three'

// Builder.add already measured each part in the batch's local coordinates.
// Its merged body (including indexPaintedBatch) keeps the exact triangle order.
// Collect neighbouring parts together before the temporary parts go away.
function spatialRanges(parts) {
  const runs = []
  let last, start = 0
  for (const part of parts) {
    const g = part.geo, box = g.boundingBox
    const count = g.index?.count ?? g.attributes.position.count
    if (!box || box.isEmpty() || !count || count % 3) return null
    if (part.keepShadow) {
      last = { box: null, start }
      runs.push(last)
    } else if (last?.box && last.box.distanceToPoint(box.min) < .35 && last.box.distanceToPoint(box.max) < .35 &&
               start - last.start < 4096 * 3) {
      last.box.union(box)
    } else {
      last = { box: box.clone(), start }
      runs.push(last)
    }
    start += count
    last.end = start
  }
  // Keep contact with a plane, including Float32 projection roundoff.
  for (const run of runs) run.box?.expandByScalar(.001)
  return runs
}

// Only the original, rigid, single-material body opts in. Its hooks and small
// bounds live with that mesh. No copy of the geometry or extra graphics buffer.
function install(mesh, runs) {
  if (!mesh?.isMesh || !runs?.length || mesh.isInstancedMesh || mesh.isSkinnedMesh ||
      mesh.onBeforeShadow !== Object3D.prototype.onBeforeShadow ||
      mesh.onAfterShadow !== Object3D.prototype.onAfterShadow) return
  const source = mesh.geometry, pos = source.attributes.position, index = source.index
  const count = index?.count ?? pos.count
  if (runs.at(-1).end !== count || pos.usage !== StaticDrawUsage || (index && index.usage !== StaticDrawUsage)) return
  const pv = pos.version, iv = index?.version
  const clip = new Matrix4(), previous = new Matrix4(), frustum = new Frustum()
  let start, end, trimmed = false
  mesh.onBeforeShadow = (renderer, object, camera, lightCamera, g, depth, group) => {
    if (g !== source || group || !lightCamera.isOrthographicCamera || !depth.isMeshDepthMaterial ||
        object.customDepthMaterial || depth.displacementMap || depth.wireframe || source.morphAttributes.position ||
        source.groups.length || g.drawRange.start !== 0 || g.drawRange.count !== Infinity ||
        g.attributes.position !== pos || g.index !== index || pos.version !== pv || index?.version !== iv) return

    // Three has already set modelViewMatrix from the shadow camera. Camera
    // visibility is irrelevant here: an off-screen object can cast into view.
    clip.multiplyMatrices(lightCamera.projectionMatrix, object.modelViewMatrix)
    if (start === undefined || !clip.equals(previous)) {
      previous.copy(clip)
      frustum.setFromProjectionMatrix(clip)
      let first = 0, last = runs.length - 1
      while (first <= last && runs[first].box && !frustum.intersectsBox(runs[first].box)) first++
      while (last >= first && runs[last].box && !frustum.intersectsBox(runs[last].box)) last--
      // Keep gaps between survivors. This is still one draw in source order.
      start = first <= last ? runs[first].start : 0
      end = first <= last ? runs[last].end : 0
    }
    if (start || end !== count) {
      g.setDrawRange(start, end - start)
      trimmed = true
    }
  }
  mesh.onAfterShadow = () => {
    if (trimmed) source.setDrawRange(0, Infinity)
    trimmed = false
  }
}

export function composeShadowRanges(compose, build) {
  let runs
  const group = compose(k => {
    build(k)
    runs = spatialRanges(k.parts)
  })
  install(group.children[0], runs)
  return group
}
