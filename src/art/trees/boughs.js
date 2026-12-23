// The boughs of a climbing camphor (KT, 23 December 2026: two levels). They grow out of the trunk with a swollen
// collar, in the tree's own bark, and are drawn for every climbing tree in one body and one ink mesh.
// Tree frame, in tree-space world units before the tree's scale: +x points at the neighbouring climbing tree, y up.
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { Builder, RAMP, mkOutline } from '../../props/kit.js'
import { wind } from '../../world/wind.js'
import { injectCamFade } from '../../world/cameraFade.js'
import { mulberry32 } from '../../world/scatter.js'

const { sin, cos, PI, max } = Math
const lerp = THREE.MathUtils.lerp, step = THREE.MathUtils.smoothstep, V = (x, y, z) => new THREE.Vector3(x, y, z)
const LEAVES = ['#779e56', '#90b368', '#a4c37f'], BALL = new THREE.SphereGeometry(1, 8, 5)
export const LANES = 16 // the bough shader bends this many: eight trees, two levels each
/** radius along a bough, u from trunk to tip */
export const boughRadius = (u, r0 = .047, r1 = .021) => lerp(r0, r1, u ** .85)
/** how far a point gives when the tip dips by 1: nothing within .16 of the trunk's axis, so the collar never moves */
export const give = d => (max(0, d - .16) / .5) ** 2
/** the two centrelines. reach: how far the main bough goes; side: which way the high bough turns (1 or -1) */
export function boughCurves(reach, side = 1) {
  return {
    main: new THREE.CatmullRomCurve3([V(.02, .60, 0), V(.17, .665, .015), V(reach * .55, .70, .04), V(reach * .84, .705, .02), V(reach, .735, -.015)]),
    high: new THREE.CatmullRomCurve3([V(-.01, .70, 0), V(-.12, .755, .10 * side), V(-.24, .785, .25 * side), V(-.29, .825, .42 * side)]),
  }
}
function limb(k, curve, r0, r1, steps = 13, sides = 7) {
  const tube = new THREE.TubeGeometry(curve, steps, 1, sides, false), p = tube.attributes.position, v = V(0, 0, 0)
  for (let i = 0; i <= steps; i++) {
    const u = i / steps, c = curve.getPointAt(u), r = boughRadius(u, r0, r1) * (1 + .5 * (1 - step(u, 0, .24))) * (1 + .055 * sin(u * 17))
    for (let j = 0; j <= sides; j++) { const q = i * (sides + 1) + j; v.fromBufferAttribute(p, q).sub(c).multiplyScalar(r); v.y *= 1 + .25 * (1 - step(u, 0, .2)); v.add(c); p.setXYZ(q, v.x, v.y, v.z) }
  }
  tube.computeVertexNormals(); k.add(tube, [0, 0, 0], 'bark', { hi: .07 }); tube.dispose()
}
// leaves sit past the tip and a little low, so they never cover a monkey on the bough
function spray(k, c, r, seed, puffs = 4) {
  const rng = mulberry32(seed)
  for (let i = 0; i < puffs; i++) { const a = i * 2.2 + seed; k.add(BALL, [c.x + cos(a) * r * (i ? .75 : 0), c.y + (rng() - .3) * r * .5, c.z + sin(a) * r * (i ? .75 : 0)], LEAVES[i % 3], { scale: [r * (i ? .72 : 1), r * (i ? .55 : .7), r * (i ? .68 : .92)], leaf: true, hi: .25, shade: .22 }) }
}
/** one tree's boughs, in its frame, with `lane` (index into the dip uniform) and `sag` (how much of the dip) */
function boughGeos({ reach, side, seed, lanes }) {
  const { main, high } = boughCurves(reach, side), k = new Builder({ bark: '#b6825c' })
  limb(k, main, .047, .021); spray(k, V(reach + .05, .722, -.03), .066, seed)
  if (lanes[1] !== undefined) { limb(k, high, .042, .017); spray(k, V(-.30, .815, .475 * side), .066, seed + 1) }
  const geos = k.geos()
  for (const g of [geos.body, geos.outline]) {
    const p = g.attributes.position, n = p.count, lane = new Float32Array(n), sag = new Float32Array(n)
    for (let i = 0; i < n; i++) { const x = p.getX(i), z = p.getZ(i), on = x > 0 || lanes[1] === undefined; lane[i] = lanes[on ? 0 : 1]; sag[i] = give(on ? x : Math.hypot(x, z)) }
    g.setAttribute('lane', new THREE.BufferAttribute(lane, 1)); g.setAttribute('sag', new THREE.BufferAttribute(sag, 1)); g.deleteAttribute('petalTint')
  }
  return geos
}
// Planet space: a dip moves toward the ground, and the sprays stir on the shared wind.
const BEND = `
  vec3 up_ = normalize(position);
  transformed -= up_ * uDip[int(lane + .5)] * sag;
  transformed += leafMask * .006 * vec3(sin(uTime * 1.3 + position.x * 3.), 0., cos(uTime * 1.1 + position.z * 3.));`
const HEAD = `uniform float uDip[${LANES}];\nattribute float lane, sag;\n`
/** specs: [{ matrix (tree frame to planet space, scaled), scale, reach, side, seed, lanes: [i, j?] }] */
export function buildBoughs(specs) {
  const dip = { value: new Float32Array(LANES) }, bodies = [], inks = []
  for (const s of specs) { const g = boughGeos(s); for (const [list, geo] of [[bodies, g.body], [inks, g.outline]]) { geo.applyMatrix4(s.matrix); const sag = geo.attributes.sag.array; for (let i = 0; i < sag.length; i++) sag[i] *= s.scale; list.push(geo) } }
  const merge = list => { const g = mergeGeometries(list); list.forEach(x => x.dispose()); g.computeBoundingSphere(); return g }
  const body = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: RAMP, emissive: new THREE.Color('#3a2418'), emissiveIntensity: .18 })
  body.onBeforeCompile = sh => { sh.uniforms.uTime = wind.time; sh.uniforms.uDip = dip
    sh.vertexShader = 'uniform float uTime;\nattribute float leafMask;\n' + HEAD + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + BEND); injectCamFade(sh) }
  body.customProgramCacheKey = () => 'tree-ever-bough-fade'
  const ink = mkOutline(undefined, undefined, { wind: BEND, time: wind.time }); ink.uniforms.uDip = dip; ink.vertexShader = HEAD + ink.vertexShader
  ink.onBeforeCompile = injectCamFade; ink.customProgramCacheKey = () => 'boughOutline-fade'
  return { body: merge(bodies), outline: merge(inks), mats: { body, ink }, dip: dip.value }
}
/** The songbirds' perches: slim boughs in planet space, each through its own perch point, merged into one body and one
 *  ink mesh in the trees' own materials. list: [{ root, perch, tip, n, seed }] */
export function perchGeos(list) {
  const k = new Builder({ bark: '#b6825c' })
  for (const { root, perch, tip, n, seed } of list) {
    const bow = root.clone().lerp(perch, .5).addScaledVector(n, .035)
    limb(k, new THREE.CatmullRomCurve3([root, bow, perch, tip]), .04, .015, 7, 6); spray(k, tip.clone().addScaledVector(tip.clone().sub(perch).normalize(), .035), .042, seed, 3)
  }
  const geos = k.geos()
  // the trees' wind reads heights in tree space, so nothing here may answer it
  for (const g of [geos.body, geos.outline]) g.attributes.leafMask.array.fill(0)
  return geos
}
export const disposeBoughs = ({ body, outline, mats }) => { body.dispose(); outline.dispose(); mats.body.dispose(); mats.ink.dispose() }
