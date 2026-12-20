import { StaticDrawUsage } from 'three'

// Only opt in complete, independently owned attribute sets. Multiple meshes
// may use one geometry. A second geometry borrowing an attribute pins both,
// because Three deletes the attribute when either geometry is disposed.
const visuals = new WeakMap(), owners = new WeakMap()
export const visualRecord = geometry => visuals.get(geometry)

function borrow(attr, state) {
  const other = owners.get(attr)
  if (other && other !== state) {
    other.borrowed = true
    if (state) state.borrowed = true
  }
}

// Also consider unregistered meshes. No scene objects are retained here.
export function checkAliases(geometry, state) {
  if (geometry.index) borrow(geometry.index, state)
  for (const name in geometry.attributes) borrow(geometry.attributes[name], state)
}

export function visualGeometry(geometry) {
  const pos = geometry?.attributes?.position
  if (!pos || visuals.has(geometry)) return geometry
  checkAliases(geometry)
  if (geometry.isInstancedBufferGeometry || Object.keys(geometry.morphAttributes).length ||
      !pos.onUpload || Object.hasOwn(pos, 'onUploadCallback') ||
      (geometry.index && geometry.index.usage !== StaticDrawUsage)) return geometry
  let bytes = geometry.index?.array.byteLength || 0
  for (const key in geometry.attributes) {
    const attr = geometry.attributes[key]
    if (!attr.array || attr.usage !== StaticDrawUsage ||
        attr.isInterleavedBufferAttribute || attr.isInstancedBufferAttribute) return geometry
    bytes += attr.array.byteLength
  }
  if (bytes < 24 * 1024) return geometry
  const state = { bytes, uploaded: false, releases: 0, borrowed: false }
  checkAliases(geometry, state)
  visuals.set(geometry, state)
  if (geometry.index) owners.set(geometry.index, state)
  for (const key in geometry.attributes) owners.set(geometry.attributes[key], state)
  pos.onUpload(() => { state.uploaded = true })
  geometry.addEventListener('dispose', () => { state.uploaded = false })
  return geometry
}
