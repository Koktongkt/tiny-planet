// What she sees through the cottage windows: a small landscape modelled behind the wall (garden fence, trees, a path to
// the village, the windmill, hills and drifting clouds). It sits at real depth, so near things slide past far ones as the
// camera moves. Each fragment is kept only where the line from the camera to it passes through the window's opening, so
// nothing shows over the cut-away wall. Unlit apart from one fixed sun step, tinted by the time of day and the rain.
import * as THREE from 'three'
import React, { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { HOME } from './state.js'
import { T, CC } from '../common.jsx'
import { Builder } from '../props/kit.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { indexPaintedBatch } from '../memory/paintedBatch.js'
import { memory } from '../memory/index.js'

// Window space: x right, y up from the opening's middle, z toward the room (the view is at negative z). `at` puts a thing
// `d` behind the wall where it appears at (px, py) in the opening for a viewer EYE high and REF away.
const REF = 2.6, EYE = 0.1
const at = (d, px, py) => [px * (REF + d) / REF, (py * (REF + d) - EYE * d) / REF, -d], big = d => (REF + d) / REF
const LO = [10, 7]
const tree = (k, d, px, py, s, a = '#8fc455', b = '#a8d568', c = '#77b148') => { const [x, y, z] = at(d, px, py), S = s * big(d)
  k.pill([0.055 * S, 0.34 * S], [x, y + 0.15 * S, z], '#b27a4c', { bevel: 0.2, seg: 8 })
  for (const [dx, dy, dz, r, col] of [[0, 0.52, 0, 0.25, a], [-0.19, 0.4, 0.03, 0.17, c], [0.19, 0.42, 0.02, 0.18, b], [0.03, 0.72, 0.02, 0.17, b]]) k.ball(r * S, [x + dx * S, y + dy * S, z + dz * S], col, { lo: LO, hi: 0.2, shade: 0.2 }) }
const hill = (k, d, px, py, rx, ry, c) => { const [x, y, z] = at(d, px, py), S = big(d); k.ball([rx * S, ry * S, rx * S * 0.6], [x, y - ry * S, z], c, { lo: [28, 12], hi: 0.18, shade: 0 }) }
const bush = (k, d, px, py, s, c, petals) => { const [x, y, z] = at(d, px, py), S = s * big(d)
  for (const [dx, dy, r] of [[0, 0.05, 0.09], [-0.09, 0.03, 0.065], [0.09, 0.035, 0.07]]) k.ball(r * S, [x + dx * S, y + dy * S, z], c, { lo: LO, hi: 0.22 })
  if (petals) for (const [dx, dy] of [[-0.06, 0.08], [0.03, 0.12], [0.1, 0.07], [-0.12, 0.04], [0.02, 0.05]]) k.ball(0.019 * S, [x + dx * S, y + dy * S, z + 0.075 * S], petals, { lo: [6, 5], out: false, hi: 0 }) }
const cottage = (k, d, px, py, s, roof, wall = '#fff0da') => { const [x, y, z] = at(d, px, py), S = s * big(d)
  k.box([0.3 * S, 0.22 * S, 0.26 * S], [x, y + 0.11 * S, z], wall, { r: 0.03 * S, seg: 1 }); k.add(ROOF, [x, y + 0.2 * S, z], roof, { scale: [0.42 * S, 0.24 * S, 0.36 * S] })
  k.box([0.07 * S, 0.13 * S, 0.01 * S], [x - 0.05 * S, y + 0.07 * S, z + 0.132 * S], '#a8683c', { seg: 1, out: false }); k.box([0.07 * S, 0.07 * S, 0.01 * S], [x + 0.07 * S, y + 0.12 * S, z + 0.132 * S], '#ffd98a', { seg: 1, out: false }); k.box([0.045 * S, 0.12 * S, 0.045 * S], [x + 0.1 * S, y + 0.4 * S, z], '#c98a6a', { seg: 1 }) }
const ROOF = (() => { const s = new THREE.Shape(); s.moveTo(-0.5, 0); s.quadraticCurveTo(-0.3, 0.55, 0, 1); s.quadraticCurveTo(0.3, 0.55, 0.5, 0); s.lineTo(-0.5, 0); const g = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false, curveSegments: 5 }); g.translate(0, 0, -0.5); return g })()
const mill = (k, d, px, py, s) => { const [x, y, z] = at(d, px, py), S = s * big(d)
  k.pill([0.13 * S, 0.5 * S], [x, y + 0.25 * S, z], '#fff0da', { bevel: 0.08, taper: -0.22, seg: 12 }); k.cone([0.13 * S, 0.16 * S], [x, y + 0.57 * S, z], '#e07a5a', { n: 12 }); k.box([0.06 * S, 0.12 * S, 0.02 * S], [x, y + 0.08 * S, z + 0.13 * S], '#a8683c', { seg: 1, out: false })
  for (let i = 0; i < 4; i++) { const a = 0.45 + i * Math.PI / 2; k.box([0.07 * S, 0.3 * S, 0.012 * S], [x + Math.sin(a) * 0.19 * S, y + 0.5 * S + Math.cos(a) * 0.19 * S, z + 0.15 * S], '#ffe7bd', { rot: [0, 0, -a], seg: 1 }) } k.ball(0.028 * S, [x, y + 0.5 * S, z + 0.16 * S], '#a8683c', { lo: LO, out: false }) }
// a winding cream path: flat blobs shrinking into the distance
const path = (k, pts) => { for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < 4; j++) { const t = j / 4, l = n => pts[i][n] + (pts[i + 1][n] - pts[i][n]) * t, d = l(0), [x, y, z] = at(d, l(1), l(2)), S = big(d) * l(3); k.ball([S, S * 0.1, S * 0.5], [x, y, z], '#f6dfb2', { lo: [12, 6], out: false, hi: 0, shade: 0 }) } }
const fence = (k, d, py, x0, x1) => { const S = big(d); for (let x = x0; x <= x1 + 1e-6; x += 0.062) { const [a, b, c] = at(d, x, py); k.box([0.024 * S, 0.1 * S, 0.02 * S], [a, b + 0.05 * S, c], '#fff3df', { r: 0.009 * S, seg: 1 }) }
  for (const h of [0.032, 0.07]) { const [a, b, c] = at(d, (x0 + x1) / 2, py); k.box([(x1 - x0 + 0.05) * S, 0.014 * S, 0.01 * S], [a, b + h * S, c - 0.008 * S], '#f3dcbc', { r: 0.004, seg: 1 }) } }

const lawn = k => { for (let i = 0; i < 26; i++) { const u = (i * 0.618034) % 1, v = (i * 0.754878) % 1, [x, y, z] = at(0.55 + v * 0.42, (u - 0.5) * 0.62, -0.31 + v * 0.085), c = ['#fff8ea', '#ffe07a', '#f7b5c8'][i % 3]
  if (i % 2) for (const s of [-1, 0, 1]) k.cone([0.0035, 0.024 + (s ? 0 : 0.01)], [x + s * 0.006, y + 0.012, z], '#6fae48', { n: 4, rot: [0, 0, -s * 0.35], out: false }); else k.ball([0.0085, 0.006, 0.0085], [x, y + 0.01, z], c, { lo: [6, 5], out: false, hi: 0 }) } }

const VIEWS = {
  // toward the village: red and blue roofs beyond the garden fence
  village(k) {
    hill(k, 9, -0.22, 0.02, 0.34, 0.2, '#b9dcae'); hill(k, 9.5, 0.2, 0.045, 0.36, 0.22, '#a9d4a6'); hill(k, 6, 0.1, -0.035, 0.5, 0.2, '#a3d274'); hill(k, 4, -0.16, -0.075, 0.5, 0.2, '#93c95f'); hill(k, 2.2, 0.06, -0.125, 0.6, 0.24, '#86bf52')
    cottage(k, 5, 0.075, -0.05, 0.3, '#e07a5a'); cottage(k, 5.5, -0.03, -0.045, 0.23, '#7fa9d0'); cottage(k, 6, 0.14, -0.035, 0.2, '#e8a24a')
    path(k, [[5, 0.06, -0.055, 0.012], [3.8, 0.02, -0.085, 0.018], [2.4, 0.05, -0.118, 0.028], [1.5, 0.0, -0.17, 0.045]])
    tree(k, 3.4, -0.115, -0.1, 0.3); tree(k, 4.4, -0.17, -0.075, 0.24, '#7fb84c', '#97c95e', '#6ca642'); tree(k, 2.4, 0.18, -0.13, 0.36, '#9ccb5a', '#b4dc70', '#83b84c'); tree(k, 6.4, 0.02, -0.035, 0.11); tree(k, 6.4, 0.2, -0.03, 0.12)
    fence(k, 1.1, -0.215, -0.434, 0.434); lawn(k); bush(k, 1.25, -0.13, -0.18, 0.55, '#86b545', '#f7b5c8'); bush(k, 1.3, 0.11, -0.185, 0.5, '#9cc952', '#fff6e4')
  },
  // toward the meadow: the windmill on its hill
  meadow(k) {
    hill(k, 9, 0.2, 0.03, 0.4, 0.2, '#b9dcae'); hill(k, 9.5, -0.16, 0.0, 0.36, 0.2, '#a9d4a6'); hill(k, 6, -0.06, 0.0, 0.3, 0.16, '#a3d274'); hill(k, 4, 0.18, -0.07, 0.5, 0.2, '#93c95f'); hill(k, 2.2, -0.05, -0.125, 0.6, 0.24, '#86bf52')
    mill(k, 5.8, -0.06, -0.004, 0.27); path(k, [[5.4, -0.05, -0.03, 0.01], [3.9, 0.02, -0.08, 0.018], [2.4, -0.02, -0.12, 0.028], [1.5, 0.04, -0.17, 0.045]])
    tree(k, 3.2, 0.12, -0.1, 0.32); tree(k, 4.2, 0.18, -0.08, 0.22, '#7fb84c', '#97c95e', '#6ca642'); tree(k, 2.5, -0.17, -0.135, 0.36, '#9ccb5a', '#b4dc70', '#83b84c'); tree(k, 6.2, 0.05, -0.04, 0.12); tree(k, 5.6, -0.13, -0.03, 0.12)
    fence(k, 1.1, -0.215, -0.434, 0.434); lawn(k); bush(k, 1.25, 0.12, -0.18, 0.55, '#86b545', '#ffe07a'); bush(k, 1.3, -0.12, -0.185, 0.5, '#9cc952', '#f7b5c8')
  },
}
function sky() { // a big gradient sheet at the back; a zero normal tells the shader not to shade it
  const g = new THREE.PlaneGeometry(26, 14, 1, 8), p = g.attributes.position, c = new Float32Array(p.count * 3), lo = new THREE.Color('#eaf7f0'), hi = new THREE.Color('#8ccaf0'), v = new THREE.Color()
  for (let i = 0; i < p.count; i++) v.copy(lo).lerp(hi, Math.min(1, Math.max(0, (p.getY(i) + 0.4) / 3))).toArray(c, i * 3)
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.attributes.normal.array.fill(0); g.deleteAttribute('uv'); return g.translate(0, 0.4, -13).toNonIndexed()
}
function clouds() { const k = new Builder({})
  for (const [d, px, py, s] of [[11, -0.13, 0.13, 1], [11.5, 0.12, 0.17, 0.8], [11.2, 0.36, 0.11, 0.95], [11.6, -0.36, 0.17, 0.75]]) { const [x, y, z] = at(d, px, py), S = big(d) * s
    for (const [dx, dy, r] of [[0, 0, 0.034], [-0.036, -0.008, 0.024], [0.036, -0.007, 0.026], [0.066, -0.014, 0.016], [-0.062, -0.015, 0.015]]) k.ball([r * S, r * S * 0.86, r * S * 0.5], [x + dx * S, y + dy * S, z], '#ffffff', { lo: [14, 10], hi: 0.3, shade: 0.1 }) }
  return indexPaintedBatch(mergeGeometries(k.parts.map(p => p.geo))) }
const bare = ({ geo }) => new THREE.BufferGeometry().setAttribute('position', geo.attributes.position).setAttribute('normal', geo.attributes.normal)
function build() { const out = { clouds: clouds() }
  for (const id in VIEWS) { const k = new Builder({}); VIEWS[id](k); out[id] = [indexPaintedBatch(mergeGeometries([sky(), ...k.parts.map(p => p.geo)])), indexPaintedBatch(mergeGeometries(k.parts.filter(p => p.out).map(bare)))] }
  return out }
const free = o => { for (const v of Object.values(o)) for (const g of [v].flat()) g.dispose() }

// ---------- the shaders: shared by all three layers ----------
const VERT = `uniform vec3 uEye; uniform vec2 uLean; uniform float uSlide, uInk; attribute vec3 color; varying vec3 vP, vC, vN;
  void main(){ vec3 p = position; p.x += uSlide; vN = normal; vC = color;
    if (uInk > 0.) p += normalize(normal) * uInk * (2.6 - p.z) * .4;
    p.xy += uLean * p.z; vP = p; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`
// uWin: half width, bottom, spring of the arch, and the plane of the glass. The three-step sun matches the props' ramp.
const FRAG = `uniform vec3 uEye, uTint, uInkCol; uniform vec4 uWin; uniform float uInk; varying vec3 vP, vC, vN;
  void main(){ vec2 h = mix(uEye, vP, (uWin.w - uEye.z) / (vP.z - uEye.z)).xy;
    float top = uWin.z + sqrt(max(0., uWin.x * uWin.x - h.x * h.x)); if (abs(h.x) > uWin.x || h.y < uWin.y || h.y > top) discard;
    vec3 c = vC;
    if (uInk > 0.) c = mix(uInkCol, vec3(.62, .74, .72), smoothstep(2., 9., -vP.z) * .75);
    else if (dot(vN, vN) > .1) { float l = dot(normalize(vN), normalize(vec3(-.45, .75, .5))); c *= l > .28 ? vec3(1.) : l > -.15 ? vec3(.93, .9, .87) : vec3(.8, .74, .74); c = mix(c, vec3(.86, .95, .93), smoothstep(3., 12., -vP.z) * .42); }
    gl_FragColor = vec4(c * uTint, 1.);
    #include <colorspace_fragment>
  }`
const _eye = new THREE.Vector3(), _c = new THREE.Vector3(), _box = new THREE.Sphere(), _fr = new THREE.Frustum(), _m = new THREE.Matrix4(), TINT = new THREE.Color()
const layer = (win, o = {}) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, side: o.ink ? THREE.BackSide : THREE.FrontSide, toneMapped: false,
  uniforms: { uEye: { value: win.eye }, uLean: { value: win.lean }, uWin: { value: win.hole }, uTint: { value: TINT }, uSlide: o.slide || { value: 0 }, uInk: { value: o.ink || 0 }, uInkCol: { value: new THREE.Color('#4a3a35') } } })
const SLIDE = { value: 0 }

/** the view behind one opening: pl the wall spot at floor level, o the opening ({ w, y0, ys, round }) */
export function Outlook({ pl, o, view }) {
  const ref = useRef(), cy = o.round ? (o.y0 + o.ys) / 2 : o.y0 + (o.ys + o.w / 2 - o.y0) / 2
  const [win, geo, mats] = useMemo(() => {
    const win = { eye: new THREE.Vector3(), lean: new THREE.Vector2(), hole: new THREE.Vector4(o.w / 2 + 0.004, o.round ? -9 : o.y0 - cy - 0.004, o.round ? 0 : o.ys - cy, -0.05) }
    return [win, memory.active ? memory.resources.acquire(memory.world, 'cottage:outlook', build, free) : build(), [layer(win), layer(win, { ink: 0.0022 }), layer(win, { slide: SLIDE })]] }, [])
  React.useEffect(() => () => mats.forEach(m => m.dispose()), [mats])
  useFrame(({ camera }) => {
    const g = ref.current; if (!HOME.inside || !g) return
    // draw it only while its opening is on screen and seen from the room side
    camera.updateMatrixWorld(); g.updateWorldMatrix(true, false); _fr.setFromProjectionMatrix(_m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
    _box.center.copy(_c.set(0, 0, 0).applyMatrix4(g.matrixWorld)); _box.radius = 0.45
    g.worldToLocal(_eye.setFromMatrixPosition(camera.matrixWorld)); const show = _eye.z > 0.05 && _fr.intersectsSphere(_box)
    for (const m of g.children) m.visible = show
    if (!show) return
    win.eye.copy(_eye)
    // The camera looks down into the room, which would leave only lawn in the window. Lean the landscape back so the
    // horizon stays in view, keeping a fifth of the real tilt and half the turn as parallax.
    const D = _eye.z; win.lean.set(-(_eye.x * 0.55 - _eye.x) / D, -((EYE + (_eye.y - EYE) * 0.1) - _eye.y) / D)
    SLIDE.value = Math.sin(performance.now() * 0.00004) * 1.1
    TINT.setRGB(1, 1, 1).lerp(CC('#879eb6'), (T.rain || 0) * .74).lerp(CC('#ffc49a'), T.dusk * 0.6).lerp(CC('#2a3366'), T.night * 0.85)
  })
  const [fill, ink] = geo[view]
  return <group ref={ref} position={[pl.x, cy, pl.z]} rotation-y={pl.yaw}>
    <mesh geometry={fill} material={mats[0]} frustumCulled={false} /><mesh geometry={ink} material={mats[1]} frustumCulled={false} /><mesh geometry={geo.clouds} material={mats[2]} frustumCulled={false} />
  </group>
}
