import { BackSide } from 'three'
// Outline hulls for clustered instance batches (common.jsx Instanced, prop `hull`): the hull draws only with its close
// mesh, so HorizonCull mirrors the close mesh's visibility onto it after each LOD / horizon decision.
export function hullMirror(h) { if (h.hull) h.hull.layers.mask = h.mesh.layers.mask }

// Instanced sets split into direction clusters (LOD, horizon cull, orbit twins) from this many items; `min` lets a set
// opt in below it (the vegetation layer always clusters: an unclustered set would draw its close tier everywhere).
export const CLUSTER_MIN = 160
export const wantsClusters = (count, min = CLUSTER_MIN) => count > 0 && count >= min
// HorizonCull keeps lists of the scene's meshes and rebuilds them every 240 frames. A character that rebuilds its
// meshes (new clothes) reports it here, so the lists don't hold the old set until then.
let released = 0
export const meshesReleased = () => { released++ }
export function listsStale(last, stages, frame, switched) {
  const stale = switched || last.stages !== stages || last.released !== released || frame % 240 === 1
  last.stages = stages
  last.released = released
  return stale
}
// HorizonCull's ink-fade list: the prop outline hulls (thickness uniform, under their mesh) and shared character ink
// (uT). Instanced outlines (plant hulls) are skipped: their position is the planet centre, not the plant's.
export function inkFadeEntry(o) {
  const u = o.material && o.material.uniforms
  if (!o.isMesh || !u || o.material.side !== BackSide) return null
  if (u.thickness && o.parent && o.parent.parent && o.parent.parent.isMesh && !o.parent.parent.isInstancedMesh) return { o, base: u.thickness.value, p: o.parent.parent }
  if (u.uT && !o.isInstancedMesh) return { o, base: u.uT.value, p: o, shared: true }
  return null
}
// group instances by the nearest direction (cluster centres on the sphere)
export function bucketByDir(items, dirs) {
  const b = dirs.map(() => []), n = { x: 0, y: 0, z: 0 }
  for (const it of items) { const p = it.pos, l = Math.hypot(p.x, p.y, p.z) || 1; n.x = p.x / l; n.y = p.y / l; n.z = p.z / l
    let k = 0, best = -2; for (let j = 0; j < dirs.length; j++) { const d = dirs[j].x * n.x + dirs[j].y * n.y + dirs[j].z * n.z; if (d > best) { best = d; k = j } } b[k].push(it) }
  return b
}
// a cluster's angular radius for horizon culling: its spread, widened by how far its tallest instance's top can be
// seen over the horizon (ext = furthest geometry point from the instance origin, R = planet radius)
export function clusterRad(list, c, ext, R) {
  let rad = 0, top = 0
  for (const it of list) { const l = it.pos.length(); rad = Math.max(rad, c.angleTo(it.pos.clone().divideScalar(l || 1))); top = Math.max(top, l + ext * (it.s ?? 1)) }
  return rad + Math.acos(Math.min(1, R / Math.max(R, top)))
}

// The outline study owns a separate material per character and role. Use the
// projected width of its strongest edge. Ordinary game characters keep their
// existing threshold. HorizonCull restores rigid layers, but skips skinned meshes.
export function cullCharacterInk(h, px) {
  const u = h.o.material?.uniforms
  // A cached outline can become a regular mesh between horizon rebuilds.
  if (!u) return
  const study = u.uInkStudy?.value
  let hide = px < 0.6
  if (study) {
    const boosted = px * (1 + study.x * u.uInkGain.value)
    // Keep subpixel strokes through follow-camera zooms. Still drop tiny
    // hulls at orbit distance, including when screen compensation is on.
    if (study.x || study.y) hide = boosted * (study.y ? 2.35 : 1) < 0.22
    if (h.o.isSkinnedMesh && !hide && h.o.userData.studyCulled) {
      h.o.layers.enable(0)
      h.o.userData.studyCulled = false
    }
    if (h.o.isSkinnedMesh && hide && h.o.layers.isEnabled(0)) h.o.userData.studyCulled = true
  }
  if (hide) h.o.layers.disable(0)
}

// A layer that was already off belongs to another system. Leave our marker
// in place across consecutive hidden passes instead of restoring and hiding
// the same mesh again. A newly re-enabled mesh must still be hidden.
export function setOccluded(o, owned, hidden) {
  if (!hidden) {
    if (owned.delete(o)) o.layers.enable(0)
  } else if (o.layers.isEnabled(0)) {
    owned.add(o)
    o.layers.disable(0)
  }
}

// Collect both lists in scene order. Only rigid meshes inside the planet
// take part in the horizon test, whereas ink may also be outside that group.
export function horizonLists() {
  const meshes = [], ink = [], entries = new WeakMap()
  function visit(o, planet, inside) {
    if (inside && (o.isMesh || o.isPoints) && !o.isInstancedMesh && !o.isSkinnedMesh && o.geometry) meshes.push(o)
    if (o.isMesh) {
      const entry = inkFadeEntry(o)
      if (entry) {
        // Rebuilding while faded must not become the new full line weight.
        const prior = entries.get(o)
        if (!entry.shared && prior?.cur === entry.base) entry.base = prior.base
        entries.set(o, entry)
        ink.push(entry)
      }
    }
    const children = o.children
    for (let i = 0; i < children.length; i++) visit(children[i], planet, inside || o === planet)
  }
  return { meshes, ink, refresh(planet) {
    meshes.length = ink.length = 0
    visit(planet.parent.parent, planet, false)
  } }
}
