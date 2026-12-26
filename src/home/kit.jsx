import { animalVertex, petOutline } from '../animals/ink.js'
// Tiny toolkit for the interior + pets: the characters' cel shader (so pets match her), the toon materials of the
// world, and a view-space inverted-hull outline that works on any mesh.
import * as THREE from 'three'
import React from 'react'
import { cel } from '../GhibliPerson.jsx'
import { MAT, OUTLINE, SHADOW, GLOW } from '../props/kit.js'
import { mergeWithInk } from '../memory/paintedBatch.js'
import { toon, paint } from '../common.jsx'
export { cel }
const mkOut = (t, c = '#3b2621') => new THREE.ShaderMaterial({ side: THREE.BackSide, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 4, uniforms: { uT: { value: t }, uCol: { value: new THREE.Color(c) } },
  vertexShader: animalVertex, fragmentShader: `uniform vec3 uCol; void main(){ gl_FragColor = vec4(uCol,1.);
    #include <colorspace_fragment>
  }` })
export const OUT = { petProp: mkOut(.0036), pet: petOutline(mkOut), petHead: petOutline(mkOut, 'head'), room: mkOut(0.006, '#4a3a35'), fine: mkOut(0.0028, '#4a3a35') }
const tc = new Map()
export const tm = (c, painted = 0) => { const k = c + painted; if (!tc.has(k)) tc.set(k, painted ? paint(toon(c), painted, false, 7) : toon(c)); return tc.get(k) }
// mesh + outline
export function O({ geo, mat, out = OUT.room, children, ...p }) { return <group {...p}><mesh geometry={geo} material={mat} />{out && <mesh geometry={geo} material={out} />}{children}</group> }
export const GEO = (() => {
  const g = {}
  g.sph = new THREE.SphereGeometry(1, 20, 14); g.sphL = new THREE.SphereGeometry(1, 12, 8)
  g.box = new THREE.BoxGeometry(1, 1, 1); g.cyl = new THREE.CylinderGeometry(1, 1, 1, 16); g.cyl6 = new THREE.CylinderGeometry(1, 1, 1, 8)
  g.cone = new THREE.ConeGeometry(1, 1, 14); g.cone4 = new THREE.ConeGeometry(1, 1, 4); g.cap = new THREE.CapsuleGeometry(1, 1, 4, 10)
  g.half = new THREE.SphereGeometry(1, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2); g.tor = new THREE.TorusGeometry(1, 0.25, 8, 22)
  g.plane = new THREE.PlaneGeometry(1, 1); g.circ = new THREE.CircleGeometry(1, 28)
  const rb = new THREE.BoxGeometry(1, 1, 1, 3, 3, 3), p = rb.attributes.position, v = new THREE.Vector3() // soft "pillow" box
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = 1 - 0.18 * (Math.abs(v.x * 2) * Math.abs(v.y * 2) + Math.abs(v.y * 2) * Math.abs(v.z * 2) + Math.abs(v.x * 2) * Math.abs(v.z * 2)) / 3; p.setXYZ(i, v.x * k, v.y * (0.85 + 0.15 * k), v.z * k) }
  rb.computeVertexNormals(); g.pillow = rb
  const hs = new THREE.Shape(); hs.moveTo(0, -0.5); hs.bezierCurveTo(-0.15, -0.3, -0.55, -0.05, -0.5, 0.25); hs.bezierCurveTo(-0.45, 0.55, -0.05, 0.6, 0, 0.3); hs.bezierCurveTo(0.05, 0.6, 0.45, 0.55, 0.5, 0.25); hs.bezierCurveTo(0.55, -0.05, 0.15, -0.3, 0, -0.5)
  g.heart = new THREE.ShapeGeometry(hs, 10)
  return g
})()
// canvas texture helper (bubbles, signs)
export function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t }
// Static batching for the room: after mount, opaque meshes under this group whose material doesn't depend on
// object-space position (plain toon + the view-space outline hulls; painted materials use object-space noise, so
// they are left alone) are baked into one merged mesh per material. Originals are hidden, not removed, so React
// keeps owning them. Same materials, same programs, same pixels; far fewer draw calls.
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
const _inv = new THREE.Matrix4(), _rel = new THREE.Matrix4()
export function Merge({ children }) {
  const ref = React.useRef()
  React.useLayoutEffect(() => {
    const root = ref.current; if (!root || new URLSearchParams(location.search).has('nomerge')) return
    root.updateWorldMatrix(true, true); _inv.copy(root.matrixWorld).invert()
    const groups = new Map()
    root.traverse(o => {
      if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || o.userData.merged) return
      const m = o.material; if (Array.isArray(m) || (m.transparent && m !== SHADOW) || m === GLOW || m.userData.painted || o.morphTargetInfluences) return
      const plain = (m.isMeshToonMaterial || m.isMeshBasicMaterial) && m.onBeforeCompile === THREE.Material.prototype.onBeforeCompile; if (!plain && m !== OUTLINE && !(m.isShaderMaterial && m.vertexShader === animalVertex)) return
      let v = true; for (let x = o; x && x !== root; x = x.parent) if (!x.visible) { v = false; break } if (!v) return
      const g = o.geometry, key = m.uuid + '|' + (g.index ? 'i' : 'n') + '|' + Object.keys(g.attributes).sort().join(',')
      if (!groups.has(key)) groups.set(key, { m, list: [] }); groups.get(key).list.push(o)
    })
    // Static prop ink uses view-space widths. Contact shadows share one
    // colour, blend mode and depth policy. Lamp glow must stay addressable.
    const made = []
    const add = (list, geometry, m) => {
      const mesh = new THREE.Mesh(geometry, m); mesh.userData.merged = true; mesh.renderOrder = list[0].renderOrder
      mesh.layers.mask = list[0].layers.mask; root.add(mesh); made.push({ mesh, list }); list.forEach(o => { o.visible = false })
    }
    const copy = o => { const c = o.geometry.clone(); c.applyMatrix4(_rel.multiplyMatrices(_inv, o.matrixWorld)); return c }
    const batches = [...groups.values()].filter(({ list }) => list.length > 1), ink = batches.find(({ m, list }) => m === OUTLINE && list[0].geometry.index), body = ink && batches.find(({ m, list }) => m === MAT && list[0].geometry.index)
    // the props' ink walks their own vertices (memory/paintedBatch.js), so the big batch holds them once
    if (body) { const both = mergeWithInk(body.list, ink.list, copy); if (both) { add(body.list, both.body, MAT); add(ink.list, both.ink, OUTLINE); batches.splice(batches.indexOf(body), 1); batches.splice(batches.indexOf(ink), 1) } }
    for (const { m, list } of batches) {
      const geos = list.map(copy), merged = mergeGeometries(geos, false); geos.forEach(g => g.dispose()); if (merged) add(list, merged, m)
    }
    return () => made.forEach(({ mesh, list }) => { root.remove(mesh); mesh.geometry.dispose(); list.forEach(o => { o.visible = true }) })
  }, [])
  return <group ref={ref}>{children}</group>
}
