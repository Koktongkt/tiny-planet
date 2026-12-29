// Chibi prop kit: a tiny framework for cozy furniture / items that can be reused anywhere (her house, the village,
// shops, decor). An item is a recipe of soft chunky parts (rounded boxes, pill cylinders, puffy cushions, blobs...)
// written against a builder `k`; bake() merges every part into ONE vertex-coloured toon mesh + ONE outline hull
// (+ one glow mesh for lamps/fire). So a prop costs 2-3 draw calls wherever it is placed, and recolouring is just
// a palette override.
//
// Units: "room units", y up, base on y = 0, front facing +z. She is ~0.41 tall in these units (her house group is
// scaled by 1.25 into planet units; see home/state.js ROOM.S).
//
//   defineProp('pouf', { size: [0.18, 0.09, 0.18], pal: { body: 'orange' } }, (k, o) => { k.pill([0.09, 0.08], [0, 0.04, 0], 'body') })
//   const group = makeProp('pouf', { pal: { body: '#8fc3e8' } })   // THREE.Group, cached per id + options
//   <Prop id="pouf" position={[x, 0, z]} />                          // React wrapper (props/Prop.jsx)
import * as THREE from 'three'
import { memory } from '../memory/index.js'
import { mergeStaticParts, staticPart } from '../memory/staticBatch.js'
import { indexPaintedBatch, pairStaticInk, weld } from '../memory/paintedBatch.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

// ---------- palette: named swatches shared by every prop (items refer to these names, or to raw hex) ----------
export const PAL = {
  wood: '#d8955a', woodLight: '#ecbb80', woodDark: '#9c6338', trim: '#7d4a2c',
  cream: '#fff4e2', linen: '#f6e6cc', white: '#fffaf2', paper: '#fbf1dc',
  quilt: '#f7c95a', quiltDark: '#eba63e', orange: '#f29a46', peach: '#f6c3a0', rose: '#f3a3a8', sky: '#9fd0ee',
  leaf: '#7fb84f', leafLight: '#a6d36a', leafDark: '#5d9a3e', pot: '#fbf6ee', potRim: '#eadfcc',
  iron: '#56505c', ironDark: '#3f3a45', brass: '#e2b65a', stone: '#efe2d0', stoneDark: '#d8c6ae',
  flame: '#ffc36a', glow: '#ffe2a0', ink: '#5a3626',
}
const col = (c) => new THREE.Color(PAL[c] || c)

// ---------- material: warm toon (shadows go peach-brown, never grey) with vertex colours ----------
// The toon gradient map is coloured: the shadow step is a warm tint, so shading reads like the painted concept.
const ramp = new Uint8Array([196, 150, 140, 255, 236, 212, 196, 255, 255, 255, 255, 255])
export const RAMP = new THREE.DataTexture(ramp, 3, 1, THREE.RGBAFormat); RAMP.minFilter = RAMP.magFilter = THREE.NearestFilter; RAMP.needsUpdate = true
export const MAT = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: RAMP, emissive: new THREE.Color('#3a2418'), emissiveIntensity: 0.18 })
export const GLOW = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })
// soft textiles: a white/grey gingham multiplied by the part's colour (quilts, cushions, tablecloths)
const canvas = (n, draw) => { const c = document.createElement('canvas'); c.width = c.height = n; draw(c.getContext('2d'), n); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t }
const gingham = canvas(64, (x, n) => { x.fillStyle = '#fff'; x.fillRect(0, 0, n, n); x.fillStyle = 'rgba(150,95,40,.22)'; x.fillRect(0, 0, n / 2, n); x.fillRect(0, 0, n, n / 2); x.fillStyle = 'rgba(150,95,40,.2)'; x.fillRect(0, 0, n / 2, n / 2); x.fillStyle = 'rgba(255,255,255,.7)'; x.fillRect(n / 2 - 1, 0, 2, n); x.fillRect(0, n / 2 - 1, n, 2) })
gingham.wrapS = gingham.wrapT = THREE.RepeatWrapping; gingham.anisotropy = 4
const grid = canvas(64, (x, n) => { x.fillStyle = '#fff'; x.fillRect(0, 0, n, n); x.strokeStyle = 'rgba(255,255,255,.0)'; x.fillStyle = 'rgba(40,70,50,.28)'; x.fillRect(0, 0, n, 3); x.fillRect(0, 0, 3, n) })
grid.wrapS = grid.wrapT = THREE.RepeatWrapping
const tiles = canvas(64, (x, n) => { x.fillStyle = '#fff'; x.fillRect(0, 0, n, n); x.fillStyle = 'rgba(60,110,70,.16)'; x.fillRect(0, 0, n / 2, n / 2); x.fillRect(n / 2, n / 2, n / 2, n / 2); x.fillStyle = 'rgba(255,255,255,.9)'; x.fillRect(0, 0, n, 2); x.fillRect(0, 0, 2, n); x.fillRect(0, n / 2 - 1, n, 2); x.fillRect(n / 2 - 1, 0, 2, n) })
tiles.wrapS = tiles.wrapT = THREE.RepeatWrapping
const planks = canvas(128, (x, n) => { x.fillStyle = '#fff'; x.fillRect(0, 0, n, n); x.fillStyle = 'rgba(120,70,40,.32)'; for (let r = 0; r < 4; r++) { x.fillRect(0, r * n / 4, n, 2); x.fillRect(((r * 53) % n), r * n / 4, 2, n / 4) } x.strokeStyle = 'rgba(150,95,55,.12)'; x.lineWidth = 2; for (let r = 0; r < 4; r++) for (let k = 0; k < 2; k++) { x.beginPath(); x.moveTo(6, r * n / 4 + 9 + k * 11); x.bezierCurveTo(n * 0.3, r * n / 4 + 6 + k * 11, n * 0.6, r * n / 4 + 14 + k * 11, n - 6, r * n / 4 + 9 + k * 11); x.stroke() } })
planks.wrapS = planks.wrapT = THREE.RepeatWrapping
const patMat = (map) => new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: RAMP, map, emissive: new THREE.Color('#3a2418'), emissiveIntensity: 0.18 })
export const PATTERNS = { gingham: patMat(gingham), grid: patMat(grid), tiles: patMat(tiles), planks: patMat(planks) }
/** a printed fabric made on demand (in the browser, at build time): key -> PATTERNS[key]; draw(ctx, n) paints one tile in
 *  full colour (give the part the colour 'white' so the print shows true). Returns the key for k.add(..., { pattern }). */
export function textile(key, n, draw) { if (!PATTERNS[key]) { const t = canvas(n, draw); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; PATTERNS[key] = patMat(t) } return key }
const radial = (stops) => canvas(128, (x, n) => { const g = x.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); stops.forEach(([o, c]) => g.addColorStop(o, c)); x.fillStyle = g; x.fillRect(0, 0, n, n) })
// grounding: a soft warm contact shadow under every prop
export const SHADOW = new THREE.MeshBasicMaterial({ map: radial([[0, 'rgba(90,50,40,.42)'], [0.55, 'rgba(90,50,40,.24)'], [1, 'rgba(90,50,40,0)']]), transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2 })
// warm halo billboard around lamps / fire (additive)
export const HALO_TEX = radial([[0, 'rgba(255,255,255,.9)'], [0.25, 'rgba(255,255,255,.35)'], [1, 'rgba(255,255,255,0)']])
const haloMats = new Map()
function flicker() { const t = performance.now() / 1000, k = 1 + Math.sin(t * 7.3 + this.id) * 0.06 + Math.sin(t * 13.1) * 0.04; this.scale.setScalar(this.userData.r * 2 * k) }
const haloMat = (c) => { if (!haloMats.has(c)) haloMats.set(c, new THREE.SpriteMaterial({ map: HALO_TEX, color: c, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, opacity: 0.55 })); return haloMats.get(c) }
// The cottage's warm brown inverted hull, shared by static props and wind-animated trees.
export function mkOutline(t = 0.0075, c = PAL.ink, { wind = '', time } = {}) {
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 4,
    uniforms: {
      uT: { value: t }, uCol: { value: new THREE.Color(c) },
      ...(wind ? { uTime: time } : {}),
    },
    vertexShader: `
      uniform float uT;
      ${wind ? 'uniform float uTime; attribute float leafMask;' : ''}
      void main() {
        vec3 transformed = position;
        // @season-scale
        ${wind}
        vec3 n = normal;
        #ifdef USE_INSTANCING
          vec4 mv = modelViewMatrix * instanceMatrix * vec4(transformed, 1.);
          n = mat3(instanceMatrix) * n;
        #else
          vec4 mv = modelViewMatrix * vec4(transformed, 1.);
        #endif
        float d = -mv.z;
        float width = uT * (0.65 + 0.35 * clamp(d * .35, 0., 2.));
        mv.xyz += normalize(normalMatrix * n) * width;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: 'uniform vec3 uCol; void main(){ gl_FragColor = vec4(uCol,1.);\n#include <colorspace_fragment>\n}',
  })
  return material
}
export const OUTLINE = mkOutline()

// ---------- soft primitives (unit-ish, cached; parts scale/position them) ----------
// Builder.add copies its inputs synchronously. Only these private sources can
// be discarded while the world is live. Templates and the two quads are
// borrowed directly by meshes, including compositions outside the cache.
const newAssets = () => ({ shapes: new Map(), recipes: new Map(), templates: new Map() })
const previews = newAssets()
function trimShapes(shapes) {
  let bytes = 0
  for (const g of shapes.values()) {
    // The constructors below each own their index and attribute arrays.
    bytes += g.index?.array.byteLength ?? 0
    for (const key in g.attributes) bytes += g.attributes[key].array.byteLength
    g.dispose()
  }
  shapes.clear()
  return bytes
}
function worldAssets() {
  const data = newAssets()
  memory.onTrim('props:shapes', phase => phase === 'scratch' ? trimShapes(data.shapes) : 0)
  return data
}
function releaseAssets({ shapes, recipes, templates, shadow, fire }) {
  trimShapes(shapes)
  recipes.clear()
  // Several copies of a prop can point at the same shadow and fire quad.
  const owned = new Set()
  if (shadow) owned.add(shadow)
  if (fire) owned.add(fire)
  for (const group of templates.values()) {
    for (const m of group.children) if (m.isMesh) owned.add(m.geometry)
  }
  for (const g of owned) g.dispose()
  templates.clear()
}
function assets() {
  return memory.active
    ? memory.resources.acquire(memory.world, 'props:assets', worldAssets, releaseAssets)
    : previews
}
// Keep the first recipe even after trimming. Some established keys round
// dimensions, so the next caller can supply a slightly different shape.
function cache(k, create) {
  const { shapes, recipes } = assets()
  if (!shapes.has(k)) {
    const build = recipes.get(k) ?? create
    shapes.set(k, build())
    if (memory.active) recipes.set(k, build)
  }
  return shapes.get(k)
}
export { cache as bakeShape }
// a "pill can": cylinder whose top and bottom edges are rounded by bevel b (as a fraction of the height)
function pillGeo(b = 0.25, seg = 24, n = 6) {
  return cache('pill' + b + seg + (n === 6 ? '' : '/' + n), () => { const p = [], r = 1, h = 1, bb = Math.min(b, 0.5) * h, br = Math.min(bb, r * 0.5)
    p.push(new THREE.Vector2(0, -h / 2))
    for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + i / n * Math.PI / 2; p.push(new THREE.Vector2(r - br + Math.cos(a) * br, -h / 2 + bb + Math.sin(a) * bb)) }
    for (let i = 0; i <= n; i++) { const a = i / n * Math.PI / 2; p.push(new THREE.Vector2(r - br + Math.cos(a) * br, h / 2 - bb + Math.sin(a) * bb)) }
    p.push(new THREE.Vector2(0, h / 2)); const g = new THREE.LatheGeometry(p, seg); g.computeVertexNormals(); return g })
}
// a rounded box of size s with edge radius r (true radius, not scaled): built per size so the corners stay round
function rbox(s, r, seg = 3) {
  const [w, h, d] = s, k = `rbx${s.map(x => x.toFixed(3))}|${r.toFixed(3)}|${seg}`
  return cache(k, () => new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2 - 1e-3, h / 2 - 1e-3, d / 2 - 1e-3)))
}
const shadowGeo = () => assets().shadow ??= new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)
// lo: false = 20x14, true = 12x8, [w, h] = that many segments (a per-item middle step)
function sph(lo) {
  if (!Array.isArray(lo)) return lo ? cache('sphLo', () => new THREE.SphereGeometry(1, 12, 8)) : cache('sph', () => new THREE.SphereGeometry(1, 20, 14))
  const [w, h] = lo
  return cache('sph' + lo.join('x'), () => new THREE.SphereGeometry(1, w, h))
}
const half = () => cache('half', () => new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2))
const tor = (t = 0.3, a = 10, b = 28) => cache('tor' + t + (a === 10 ? '' : '/' + a), () => new THREE.TorusGeometry(1, t, a, b))
const cone = (n = 16) => cache('cone' + n, () => new THREE.ConeGeometry(1, 1, n))
const capGeo = (r, h, a = 5, b = 12) => cache(`cap${r.toFixed(4)},${h.toFixed(4)}${a === 5 ? '' : '/' + a}`, () => new THREE.CapsuleGeometry(r, Math.max(1e-3, h - 2 * r), a, b))
// puffy cushion: a rounded box whose top and bottom bulge out
function puffGeo(s, bulge, seg = 4) {
  const [x, y, z] = s
  return cache(`puff${s.map(v => v.toFixed(3))}|${bulge}${seg === 4 ? '' : '/' + seg}`, () => {
    const g = new RoundedBoxGeometry(x, y, z, seg, Math.min(y * 0.48, x / 2, z / 2)), p = g.attributes.position, v = new THREE.Vector3()
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i)
      const u = 1 - Math.min(1, (v.x / (x / 2)) ** 2), w = 1 - Math.min(1, (v.z / (z / 2)) ** 2)
      p.setY(i, v.y * (1 + bulge * u * w))
    }
    g.computeVertexNormals()
    return g
  })
}
// a flat arch outline (rect + half circle), extruded with a soft bevel: doors, headboards, mirrors
function archGeo(w, hr, d, bevel) { return cache(`arch${w},${hr},${d},${bevel}`, () => { const s = new THREE.Shape(), r = w / 2; s.moveTo(-r, 0); s.lineTo(r, 0); s.lineTo(r, hr); s.absarc(0, hr, r, 0, Math.PI, false); s.lineTo(-r, 0)
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments: 20 }); g.translate(0, 0, -d / 2); g.computeVertexNormals(); return g }) }

// a pothos-style heart leaf: base (stem end) at the origin, tip at +y (length 1), face toward +z, gently cupped
// and curling back at the tip. Smooth normals so it shades like a soft cushion of a leaf.
function leafGeo() { return cache('leaf', () => { const s = new THREE.Shape(); s.moveTo(0, 0.12); s.bezierCurveTo(-0.2, -0.06, -0.62, 0.02, -0.55, 0.4); s.bezierCurveTo(-0.5, 0.72, -0.2, 0.9, 0, 1); s.bezierCurveTo(0.2, 0.9, 0.5, 0.72, 0.55, 0.4); s.bezierCurveTo(0.62, 0.02, 0.2, -0.06, 0, 0.12)
  let g = new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.04, bevelSegments: 2, curveSegments: 10 }); g.deleteAttribute('uv'); g.deleteAttribute('normal'); g = mergeVertices(g, 1e-4)
  const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, p.getZ(i) - 0.015 - 0.22 * x * x + 0.12 * y * y) }
  g.computeVertexNormals(); return g }) }
// an arched frame (ring), w wide inside, hr to the spring of the arch, frame f thick, depth d, centred on z
function archFrameGeo(w, hr, f, d) { return cache(`archf${w},${hr},${f},${d}`, () => { const o = new THREE.Shape(), r = w / 2 + f; o.moveTo(-r, -f); o.lineTo(r, -f); o.lineTo(r, hr); o.absarc(0, hr, r, 0, Math.PI, false); o.lineTo(-r, -f)
  const h = new THREE.Path(), ri = w / 2; h.moveTo(-ri, 0); h.lineTo(ri, 0); h.lineTo(ri, hr); h.absarc(0, hr, ri, 0, Math.PI, false); h.lineTo(-ri, 0); o.holes.push(h)
  const g = new THREE.ExtrudeGeometry(o, { depth: d, bevelEnabled: true, bevelThickness: d * 0.3, bevelSize: f * 0.3, bevelSegments: 2, curveSegments: 20 }); g.translate(0, 0, -d / 2); g.computeVertexNormals(); return g }) }

// ---------- animated cartoon fire: posterised bands (deep orange -> amber -> butter -> cream core) that lick and sway ----------
const FIRE_T = { value: 0 }
export const FIRE_MAT = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, uniforms: { uT: FIRE_T },
  vertexShader: 'varying vec2 vUv; varying float vS; void main(){ vUv = uv; vS = modelMatrix[3].x * 7.1 + modelMatrix[3].z * 3.7 + position.x * 2.3; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `uniform float uT; varying vec2 vUv; varying float vS;
    float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1., 0.)), f.x), mix(h(i + vec2(0., 1.)), h(i + vec2(1., 1.)), f.x), f.y); }
    void main(){
      float t = uT + vS, y = vUv.y, x = (vUv.x - .5) * 2.;
      float nz = n(vec2(vUv.x * 3.5 + vS, y * 2.6 - t * 2.3)) * .6 + n(vec2(vUv.x * 8. - vS, y * 5.5 - t * 3.6)) * .4;
      x += (nz - .5) * .55 * y + sin(t * 2.1 + y * 3.) * .06 * y;
      float tongues = .5 + .5 * cos(x * 3.4 + sin(t * 1.3) * .5);
      float f = (1. - y) * (1. - x * x) * (.72 + .55 * tongues) - (nz - .5) * .4 * y - y * .12;
      float a = smoothstep(.07, .12, f); if (a < .01) discard;
      vec3 c = vec3(.92, .3, .1);
      c = mix(c, vec3(1., .56, .16), smoothstep(.24, .29, f));
      c = mix(c, vec3(1., .84, .4), smoothstep(.43, .48, f));
      c = mix(c, vec3(1., .97, .82), smoothstep(.62, .67, f));
      gl_FragColor = vec4(c, a);
      #include <colorspace_fragment>
    }` })
const fireGeo = () => assets().fire ??= new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0)
const tickFire = () => { FIRE_T.value = performance.now() / 1000 }

// ---------- the builder ----------
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3()
// Items marked `fit` give each round part only the facets its size can show: a 3 mm stem or a petal gets a light shape,
// a table top keeps the full one. Parts that name their own detail (lo, seg) are left alone. See docs/home-furniture.md.
const fitBall = r => r < 0.012 ? [8, 6] : r < 0.022 ? [12, 8] : r < 0.04 ? [16, 11] : false
const fitPill = r => r < 0.02 ? [12, 3] : r < 0.045 ? [18, 4] : [24, 6]
const fitStick = r => r < 0.0075 ? [2, 6] : r < 0.014 ? [3, 9] : [5, 12]
const fitBox = s => { const m = Math.min(...s); return m < 0.012 ? 1 : m < 0.03 ? 2 : 3 }
class Builder {
  constructor(pal, o = {}) { this.keepIndices = !!o.keepIndices; this.fit = !!o.fit; this.lo = !!o.lo; this.pal = pal; this.parts = []; this.glow = []; this.pattern = {}; this.halos = []; this.fires = []; this.shadows = []; this.xf = null; this.hinge = null /* [x, z, give]: which way the next parts hang, for plants that bend (home/leafBend.js) */ }
  c(name) { return col(this.pal[name] ?? name) }
  // composition: run fn with every part it adds moved by matrix m (stacks), so many items bake into ONE prop
  within(m, fn) { const prev = this.xf; this.xf = prev ? prev.clone().multiply(m) : m.clone(); try { fn() } finally { this.xf = prev } return this }
  // another catalog item, built in place under matrix m with its own palette (+ its contact shadow, merged)
  use(id, m, o = {}) { const def = CATALOG[id]; if (!def) throw new Error('unknown prop ' + id); const pal = this.pal, lo0 = this.lo, fit0 = this.fit, oo = { ...def.opts, ...o }
    this.pal = { ...def.pal, ...(o.pal || {}) }; this.fit = def.fit
    if (o.lo !== undefined) this.lo = Array.isArray(o.lo) ? o.lo : !!o.lo // `lo`: this item's round parts use a lighter sphere (true = 12x8, [w, h] = custom; default 20x14)
    this.within(m, () => { def.build(this, oo); if (oo.shadow !== false && !def.tags.includes('wall') && !def.tags.includes('structure')) this.shadow(def.size[0] * 1.25 + 0.04, def.size[2] * 1.25 + 0.04) })
    this.pal = pal; this.lo = lo0; this.fit = fit0; return this }
  // a soft contact shadow (w x d) on the ground at the current transform
  shadow(w, d, pos = [0, 0.003, 0]) { const g = shadowGeo().clone(); g.applyMatrix4(_m.compose(_v.set(...pos), _q.identity(), _s.set(w, 1, d))); if (this.xf) g.applyMatrix4(this.xf); this.shadows.push(g); return this }
  // add geometry g with transform; o: { rot, scale, out (outline? default true), glow, shade (0..1 bottom darkening),
  //   hi (0..1 sheen on up-facing surfaces), pattern ('gingham'), tile (pattern repeats across the part) }
  add(g, pos = [0, 0, 0], name = 'wood', o = {}) {
    const keepUV = !!o.pattern
    // Only static compositions opt in. Flat normals need the original faces,
    // and patterned parts need the UVs that staticPart deliberately leaves out.
    const compact = this.keepIndices && g.index && g.attributes.normal && !keepUV
    const geo = compact ? staticPart(g, true) : g.index ? g.toNonIndexed() : g.clone()
    for (const a of Object.keys(geo.attributes)) if (a !== 'position' && a !== 'normal' && !(keepUV && a === 'uv')) geo.deleteAttribute(a)
    if (!geo.attributes.normal) geo.computeVertexNormals()
    if (keepUV) { const uv = geo.attributes.uv; if (!uv) throw new Error('pattern part needs uvs'); const t = o.tile ?? 6; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * t, uv.getY(i) * t) }
    // The unused red channel keeps each original, Float32-rounded height
    // through shaping and transforms. Painting then replaces it in place.
    geo.computeBoundingBox(); const bb = geo.boundingBox, p = geo.attributes.position, cols = new Float32Array(p.count * 3)
    for (let i = 0; i < p.count; i++) cols[3 * i] = (p.getY(i) - bb.min.y) / Math.max(1e-6, bb.max.y - bb.min.y)
    // chibi shaping in the part's own space: belly (bulges out at mid height), taper (+ wider at the top, - at the bottom)
    if (o.belly || o.taper) { const cx = (bb.min.x + bb.max.x) / 2, cz = (bb.min.z + bb.max.z) / 2
      for (let i = 0; i < p.count; i++) { const t = cols[3 * i], f = (1 + (o.taper || 0) * (t - 0.5) * 2) * (1 + (o.belly || 0) * Math.sin(Math.PI * Math.min(1, Math.max(0, t)))); p.setX(i, cx + (p.getX(i) - cx) * f); p.setZ(i, cz + (p.getZ(i) - cz) * f) } }
    _e.set(...(o.rot || [0, 0, 0]), o.order || 'XYZ'); _q.setFromEuler(_e); const s = o.scale ?? 1; _s.set(...(Array.isArray(s) ? s : [s, s, s]))
    geo.applyMatrix4(_m.compose(_v.set(...pos), _q, _s)); if (this.xf) geo.applyMatrix4(this.xf)
    // painted colour: a touch darker toward the part's own base (soft occlusion) and a creamy sheen where it faces up
    const c = o.tint ? new THREE.Color(1, 1, 1) : this.c(name), sh = o.shade ?? 0.14, hi = o.glow ? 0 : (o.hi ?? 0.16), n = geo.attributes.normal
    for (let i = 0; i < p.count; i++) { const k = 1 - sh * (1 - cols[3 * i]) ** 1.5, up = Math.max(0, Math.min(1, (n.getY(i) - 0.45) / 0.5)), h = hi * up * up
      // the sheen brightens toward a warm cream but never to white (white tops would trip the bloom pass and haze the room)
      const m = 1 + h * 1.1
      // tinted parts (instance-coloured petals) stay neutral grey-white so the instance colour shows true
      if (o.tint) { const v = Math.min(1, k * m); cols[i * 3] = cols[i * 3 + 1] = cols[i * 3 + 2] = v } else { cols[i * 3] = Math.min(0.94, c.r * k * m); cols[i * 3 + 1] = Math.min(0.9, c.g * k * m); cols[i * 3 + 2] = Math.min(0.84, c.b * k * m) } }
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3))
    if (this.hinge) { const h = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) h.set(this.hinge, i * 3); geo.setAttribute('hinge', new THREE.BufferAttribute(h, 3)) }
    const item = { geo, out: o.out !== false && !o.glow, tint: !!o.tint, leaf: !!o.leaf }
    if (o.glow) this.glow.push(item); else if (o.pattern) (this.pattern[o.pattern] = this.pattern[o.pattern] || []).push(item); else this.parts.push(item)
    return this
  }
  archFrame(w, hr, f, d, pos, name, o = {}) { return this.add(archFrameGeo(w, hr, f, d), pos, name, o) }
  // one heart leaf: base at pos, length l, pointing along azimuth a (0 = +z) with elevation e (radians above horizontal), roll r
  leaf(pos, l, a, e, name = 'leaf', o = {}) { return this.add(leafGeo(), pos, name, { out: true, ...o, scale: [l * (o.w ?? 1), l, l], rot: [Math.PI / 2 - e, a, o.roll || 0], order: 'YXZ' }) }
  // a pothos clump: n leaves on a mound, pointing up and out
  clump(pos, n, l, o = {}) { for (let i = 0; i < n; i++) { const a = i * 2.39996 + (o.phase || 0), e = (o.e ?? 0.75) + (i % 3) * 0.18 - (i / n) * 0.25, ll = l * (0.8 + (i % 4) * 0.08)
      this.leaf([pos[0] + Math.sin(a) * l * 0.12, pos[1] + (i % 2) * l * 0.12, pos[2] + Math.cos(a) * l * 0.12], ll, a, e, i % 3 === 0 ? (o.alt || 'leafLight') : (o.name || 'leaf'), { roll: Math.sin(i * 1.7) * 0.3 }) } return this }
  // a trailing vine over the pot rim: leaves along a drooping curve that get smaller toward the tip
  vine(pos, a, len, n, l, o = {}) { for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, out = Math.sin(t * 1.3) * len * 0.45, dn = t * t * len
      const p = [pos[0] + Math.sin(a) * out, pos[1] - dn, pos[2] + Math.cos(a) * out], side = i % 2 ? 0.75 : -0.75
      this.stick([0.0035, len / n * 1.25], [p[0], p[1] + len / n * 0.4, p[2]], o.stem || 'leafDark', { rot: [Math.cos(a) * -0.5, 0, Math.sin(a) * 0.5], out: false })
      this.leaf(p, l * (1 - t * 0.4), a + side * 0.8, -0.1 - t * 0.5, i % 3 === 1 ? (o.alt || 'leafLight') : (o.name || 'leaf'), { roll: side * 0.4, w: 1, out: o.out ?? false }) } return this }
  // an animated flame sheet (base at pos, facing +z; cross for a free-standing fire seen from any side)
  fire(pos, w, h, o = {}) { const k = this.xfScale(); this.fires.push({ pos: this.xfPos(pos), w: w * k, h: h * k, cross: !!o.cross }); return this }
  // a soft additive glow around a light source (a camera-facing sprite; one draw call)
  halo(pos, r, color = '#ffc870', o = {}) { this.halos.push({ pos: this.xfPos(pos), r: r * this.xfScale(), color, flicker: !!o.flicker }); return this }
  xfPos(pos) { return this.xf ? _v.set(...pos).applyMatrix4(this.xf).toArray() : pos }
  xfScale() { return this.xf ? _s.setFromMatrixScale(this.xf).x : 1 }
  // ---- shorthands (sizes are full sizes unless noted) ----
  box(size, pos, name, o = {}) { return this.add(rbox(size, o.r ?? Math.min(...size) * 0.22, o.seg ?? (this.fit ? fitBox(size) : 3)), pos, name, o) } // rounded box, edge radius r
  puff(size, pos, name, o = {}) { return this.add(puffGeo(size, o.bulge ?? 0.35, this.fit && Math.max(...size) < 0.06 ? 2 : 4), pos, name, o) } // cushion / mattress / pouf top
  pill([r, h], pos, name, o = {}) { const [seg, n] = this.fit ? fitPill(r) : [24, 6]; return this.add(pillGeo(o.bevel ?? 0.22, o.seg ?? seg, n), pos, name, { ...o, scale: o.scale ?? [r, h, r] }) } // rounded cylinder (radius, height; o.scale overrides, e.g. for an oval)
  ball(r, pos, name, o = {}) { return this.add(sph(o.lo || this.lo || (this.fit && fitBall(Array.isArray(r) ? Math.max(...r) : r))), pos, name, { ...o, scale: Array.isArray(r) ? r : [r, r, r] }) }
  dome(r, pos, name, o = {}) { return this.add(half(), pos, name, { ...o, scale: Array.isArray(r) ? r : [r, r, r] }) }
  ring(r, t, pos, name, o = {}) { return this.add(this.fit && t < 0.006 ? tor(t / r, 6, 20) : tor(t / r), pos, name, { ...o, scale: o.scale ?? [r, r, r] }) } // torus in the xy plane (rot it; o.scale overrides)
  cone([r, h], pos, name, o = {}) { return this.add(cone(o.n ?? 16), pos, name, { ...o, scale: [r, h, r] }) }
  stick([r, h], pos, name, o = {}) { return this.add(capGeo(r, h, ...(this.fit ? fitStick(r) : [])), pos, name, o) } // capsule: legs, rods, handles (h = full length, ends included)
  arch(w, hr, d, pos, name, o = {}) { return this.add(archGeo(w, hr, d, o.bevel ?? Math.min(0.012, d / 3)), pos, name, o) }
  knob(pos, name = 'brass', r = 0.012) { return this.ball(r, pos, name, { out: false }) }
  // a bunch of leaves around a stem tip: n leaves of length l, each a plump almond shape leaning outward
  leaves(pos, n, l, name = 'leaf', o = {}) { for (let i = 0; i < n; i++) { const a = i * 2.39996 + (o.phase || 0), tilt = (o.tilt ?? 0.9) + (i % 3) * 0.15, rr = l * 0.5 * Math.sin(tilt)
      this.ball([l * 0.26, l * 0.5, l * 0.11], [pos[0] + Math.sin(a) * rr, pos[1] + (o.up ?? 0) + Math.cos(tilt) * l * 0.5 + (i % 2) * l * 0.08, pos[2] + Math.cos(a) * rr], i % 3 === 0 ? (o.alt || 'leafLight') : name, { rot: [tilt, a, 0], order: 'YXZ', out: o.out ?? true }) } return this }
  // a daisy (white petals + yellow eye) facing up; lo as for ball()
  daisy(pos, r = 0.02, petal = 'white', eye = 'quilt', lo = this.fit && [8, 6]) { for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; this.ball([r * 0.46, r * 0.16, r * 0.26], [pos[0] + Math.sin(a) * r * 0.55, pos[1], pos[2] + Math.cos(a) * r * 0.55], petal, { rot: [0, a, 0], out: false, lo }) } return this.ball([r * 0.36, r * 0.22, r * 0.36], [pos[0], pos[1] + r * 0.08, pos[2]], eye, { out: false, lo }) }
  // for instancing: the merged toon body (+ petalTint: 1 on parts added with tint; leafMask: 1 on parts added with leaf,
  // which take the season tint and the crown wind) and the outline hull (or null)
  geos() {
    // mergeGeometries copies all attributes. Borrow these arrays temporarily
    // for both passes, including the matching wind mask, without cloning them.
    const outl = []
    const body = mergeGeometries(this.parts.map(p => {
      const g = new THREE.BufferGeometry(), { position, normal } = p.geo.attributes
      const mask = new THREE.BufferAttribute(new Float32Array(position.count).fill(p.leaf ? 1 : 0), 1)
      g.attributes = { ...p.geo.attributes }
      g.setAttribute('petalTint', new THREE.BufferAttribute(new Float32Array(position.count).fill(p.tint ? 1 : 0), 1))
      g.setAttribute('leafMask', mask)
      if (p.out) outl.push(new THREE.BufferGeometry().setAttribute('position', position).setAttribute('normal', normal).setAttribute('leafMask', mask))
      return g
    }))
    // welded: Builder parts are non-indexed, and merging shared vertices makes each plant ~6x lighter on the GPU
    return { body: weld(body), outline: outl.length ? weld(mergeGeometries(outl)) : null }
  }
  bake(size, o = {}) {
    const g = new THREE.Group()
    const batch = parts => {
      if (this.keepIndices) return mergeStaticParts(parts)
      const merged = mergeGeometries(parts)
      return memory.active ? indexPaintedBatch(merged) : merged
    }
    if (o.shadow !== false && size) { const sm = new THREE.Mesh(shadowGeo(), SHADOW); sm.scale.set(size[0] * 1.25 + 0.04, 1, size[2] * 1.25 + 0.04); sm.position.y = 0.003; sm.renderOrder = -1; g.add(sm) }
    if (this.parts.length) g.add(new THREE.Mesh(batch(this.parts.map(p => p.geo)), MAT))
    for (const [k, list] of Object.entries(this.pattern)) g.add(new THREE.Mesh(batch(list.map(p => p.geo)), PATTERNS[k]))
    // Default ink uses a uniform colour. Keep painted RGB for custom shaders
    // only, and let the merge copy the borrowed attributes without textile UVs.
    const ink = o.outlineMaterial ?? OUTLINE
    const paired = !this.keepIndices && memory.active && o.pairedInk && ink === OUTLINE && !Object.keys(this.pattern).length
    const outl = paired ? null : [...this.parts, ...Object.values(this.pattern).flat()].filter(p => p.out).map(({geo}) => {
      if (ink !== OUTLINE && !geo.attributes.uv) return geo
      const part = new THREE.BufferGeometry()
      if (geo.index) part.setIndex(geo.index)
      part.setAttribute('position', geo.attributes.position)
      part.setAttribute('normal', geo.attributes.normal)
      if (geo.attributes.hinge) part.setAttribute('hinge', geo.attributes.hinge)
      if (ink !== OUTLINE) part.setAttribute('color', geo.attributes.color)
      return part
    })
    if (paired ? this.parts.some(part=>part.out) : outl.length) {
      const hull = paired ? pairStaticInk(g.children.find(m => m.material === MAT).geometry, this.parts) : batch(outl)
      const om = new THREE.Mesh(hull, ink); om.userData.outline = true; g.add(om) }
    if (this.glow.length) g.add(new THREE.Mesh(batch(this.glow.map(p => p.geo)), GLOW))
    for (const f of this.fires) for (const ry of f.cross ? [0, Math.PI / 2] : [0]) { const m = new THREE.Mesh(fireGeo(), FIRE_MAT); m.position.set(...f.pos); m.scale.set(f.w, f.h, 1); m.rotation.y = ry; m.renderOrder = 4; m.onBeforeRender = tickFire; g.add(m) }
    for (const h of this.halos) { const sp = new THREE.Sprite(haloMat(h.color)); sp.position.set(...h.pos); sp.scale.setScalar(h.r * 2); sp.renderOrder = 5; if (h.flicker) { sp.userData.r = h.r; sp.onBeforeRender = flicker } g.add(sp) }
    if (this.shadows.length) { const sm = new THREE.Mesh(mergeGeometries(this.shadows), SHADOW); sm.renderOrder = -1; g.add(sm) }
    g.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false } })
    return g
  }
}

// ---------- registry ----------
export { Builder }
export const CATALOG = {} // id -> { id, name, size: [w, h, d], footprint, pal, build, tags }
export function defineProp(id, meta, build) { CATALOG[id] = { id, name: meta.name || id, size: meta.size || [0.3, 0.3, 0.3], pal: meta.pal || {}, tags: meta.tags || [], opts: meta.opts || {}, fit: !!meta.fit, build }; return CATALOG[id] }
// outdoor set pieces whose body and ink are only ever drawn, moved and freed together: the ink borrows the body's vertices
// (the second list is the cottage's still furniture: the room batch copies it, and nothing edits one layer alone)
const PAIRED = /^(house|market|letterbox|washing|windmill)(-|[A-Z])|^(bed|archWindow|archWall|alcoveWall|flowerPot|plant|bigPlant|toilet|tub|towelRail|woodStove|counter|jarShelf|bookShelf|coatStand|petBowls|pegboard|wardrobe|doorFrame)$/
// a baked THREE.Group for an item; geometry is shared between copies with the same id + options
export function makeProp(id, o = {}) {
  const def = CATALOG[id]; if (!def) throw new Error('unknown prop ' + id)
  const made = assets().templates
  const key = id + JSON.stringify(o)
  if (!made.has(key)) { const k = new Builder({ ...def.pal, ...(o.pal || {}) }, { fit: def.fit }); def.build(k, { ...def.opts, ...o }); made.set(key, k.bake(def.size, { pairedInk:PAIRED.test(id), ...(def.tags.includes('wall') || def.tags.includes('structure') ? { shadow: false } : {}), ...def.opts, ...o })) }
  const src = made.get(key), g = new THREE.Group(); src.children.forEach(m => { const c = m.clone(); c.onBeforeRender = m.onBeforeRender; g.add(c) }); g.userData.prop = id; return g
}
// a one-off composition (a whole yard, a house): fn(k) places parts and catalog items (k.use / k.within), baked into
// ONE toon mesh + ONE outline + one glow + one merged contact-shadow mesh. Not cached: the caller keeps the group.
export function compose(fn, pal = {}) { const k = new Builder({ ...pal }); fn(k); return k.bake(null, { shadow: false }) }
// floor footprint (x/z box around the origin, after a yaw of 0 / 90 / 180 / 270 deg) for collision lists like home BLOCKS
export function footprint(id, x, z, yaw = 0, pad = 0) { const [w, , d] = CATALOG[id].size, q = Math.round(yaw / (Math.PI / 2)) & 1, hw = (q ? d : w) / 2 + pad, hd = (q ? w : d) / 2 + pad; return { id, x0: x - hw, x1: x + hw, z0: z - hd, z1: z + hd } }

// For scenery with no independent edits, transforms or disposal of either layer.
export function composeStatic(fn, pal = {}) {
  const k = new Builder({ ...pal })
  fn(k)
  return k.bake(null, {shadow:false, pairedInk:true})
}
