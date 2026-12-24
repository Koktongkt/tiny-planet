import { BufferGeometry, BufferAttribute, StaticDrawUsage } from 'three'

// In planet view a world unit covers about 25 pixels. Collapse vertices in
// the same small cell to an existing painted vertex. No duplicate position,
// normal or colour buffers, and the close mesh stays untouched.
// Zero-area slivers in the props carry a (0,0,0) normal. They never draw up
// close, but a merged triangle that borrowed one would shade to NaN, and the
// bloom blur spreads a single NaN pixel over the whole screen. Skip them.
export function orbitGeometry(source, cell) {
  const pos = source.attributes.position
  const count = source.index?.count ?? pos?.count
  if (!pos || count < 6000 || source.groups.length || source.drawRange.count !== Infinity ||
      pos.usage !== StaticDrawUsage || pos.isInterleavedBufferAttribute || source.morphAttributes.position) return source
  const normal = source.attributes.normal
  const usable = i => !normal || normal.getX(i) ** 2 + normal.getY(i) ** 2 + normal.getZ(i) ** 2 > 1e-6
  const cells = new Map()
  const ids = new Uint32Array(pos.count)
  const a = pos.array
  for (let i = 0; i < pos.count; i++) {
    const x = Math.round(a[i*3] / cell), y = Math.round(a[i*3+1] / cell), z = Math.round(a[i*3+2] / cell)
    if (Math.max(Math.abs(x), Math.abs(y), Math.abs(z)) >= 32768) return source
    const key = (x * 65536 + y) * 65536 + z
    const first = cells.get(key)
    if (first === undefined && usable(i)) cells.set(key, i)
    ids[i] = first ?? i
  }
  const index = source.index?.array
  const out = []
  for (let i = 0; i < count; i += 3) {
    const x = ids[index ? index[i] : i], y = ids[index ? index[i+1] : i+1], z = ids[index ? index[i+2] : i+2]
    if (x !== y && y !== z && x !== z && usable(x) && usable(y) && usable(z)) out.push(x,y,z)
  }
  if (!out.length || out.length > count * .85) return source
  const far = new BufferGeometry()
  far.attributes = { ...source.attributes }
  far.setIndex(new BufferAttribute(new Uint32Array(out), 1))
  far.boundingSphere = source.boundingSphere
  far.boundingBox = source.boundingBox
  return far
}

export function orbitDetail() {
  const cache = new WeakMap(), active = new Map()
  const parked = new Set()
  let restored = -Infinity
  function restore(now = performance.now()) {
    if (active.size) restored = now
    for (const [mesh, { source, far }] of active) {
      if (mesh.geometry === far) mesh.geometry = source
    }
    for (const pair of active.values()) parked.add(pair)
    active.clear()
  }
  function trim(now, retain) {
    if (active.size || now - restored < retain) return 0
    let bytes = 0
    for (const pair of parked) {
      bytes += pair.far.index.array.byteLength
      pair.drop()
    }
    return bytes
  }
  function reduce(mesh) {
    const source = mesh.geometry
    if (active.get(mesh)?.far === source || mesh.isSkinnedMesh || mesh.isInstancedMesh ||
        !mesh.isMesh || mesh.morphTargetInfluences || !source || (source.userData.flatVertexCount ?? source.attributes.position?.count) < 2000) return
    let pair = cache.get(source)
    if (!pair) {
      const scale = mesh.matrixWorld.getMaxScaleOnAxis()
      if (!scale) return
      const far = orbitGeometry(source, .038 / scale)
      pair = { source, far }
      cache.set(source, pair)
      if (far !== source) {
        pair.drop = () => {
          source.removeEventListener('dispose', pair.drop)
          cache.delete(source)
          parked.delete(pair)
          // Only the orbit index belongs to this geometry. Never invalidate
          // the close mesh's still-bound vertex attributes when it expires.
          far.attributes = {}
          far.dispose()
        }
        source.addEventListener('dispose', pair.drop)
      }
    }
    if (pair.far !== source) {
      parked.delete(pair)
      active.set(mesh, pair)
      mesh.geometry = pair.far
    }
  }
  return { restore, reduce, trim }
}
