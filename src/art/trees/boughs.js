// The boughs of a climbing camphor (KT, 23 December 2026: two levels). They grow out of the trunk with a swollen
// collar, in the tree's own bark. Two shapes serve every climbing tree, drawn as instances: the lower bough, stretched
// to its neighbour, and the higher one.
// Bough frame, in tree-space world units before the tree's scale: +x points where the bough goes, y up.
import * as THREE from 'three'
import { Builder, RAMP, mkOutline } from '../../props/kit.js'
import { wind } from '../../world/wind.js'
import { injectCamFade } from '../../world/cameraFade.js'
import { mulberry32 } from '../../world/scatter.js'

const { sin, cos, PI, max } = Math
const lerp = THREE.MathUtils.lerp, step = THREE.MathUtils.smoothstep, V = (x, y, z) => new THREE.Vector3(x, y, z)
const LEAVES = ['#779e56', '#90b368', '#a4c37f'], BALL = new THREE.SphereGeometry(1, 8, 5)
export const SOLO = .56 // how far the lower bough of a tree on its own goes
const BASE = .6, ROOT = .17 // the lower bough as modelled, and the part by the trunk that never stretches
/** radius along a bough, u from trunk to tip */
export const boughRadius = (u, r0 = .047, r1 = .021) => lerp(r0, r1, u ** .85)
/** how far a point gives when the tip dips by 1: nothing within .16 of the trunk's axis, so the collar never moves */
export const give = d => (max(0, d - .16) / .5) ** 2
const HIGH = [[-.01, .70, 0], [-.12, .755, .10], [-.24, .785, .25], [-.29, .825, .42]], TURN = Math.atan2(.42, -.29) // laid along +x
const stretch = (x, reach) => x > ROOT ? ROOT + (x - ROOT) * (reach - ROOT) / (BASE - ROOT) : x
/** a centreline. reach: how far the lower bough goes. The curve and the drawn bough stretch alike */
export function boughCurve(high, reach = BASE) {
  if (high) return new THREE.CatmullRomCurve3(HIGH.map(([x, y, z]) => V(x * cos(TURN) + z * sin(TURN), y, z * cos(TURN) - x * sin(TURN))))
  const c = new THREE.CatmullRomCurve3([V(.02, .60, 0), V(ROOT, .665, .015), V(BASE * .55, .70, .04), V(BASE * .84, .705, .02), V(BASE, .735, -.015)])
  if (reach === BASE) return c
  const get = c.getPoint.bind(c); c.getPoint = (t, out) => { const p = get(t, out); p.x = stretch(p.x, reach); return p }
  return c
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
function boughGeo(high) {
  const k = new Builder({ bark: '#b6825c' }), curve = boughCurve(high), tip = curve.getPoint(1)
  if (high) { limb(k, curve, .042, .017); spray(k, V(tip.x + .05, .815, tip.z), .066, 4) } else { limb(k, curve, .047, .021); spray(k, V(BASE + .05, .722, -.03), .066, 3) }
  const geos = k.geos(); geos.body.deleteAttribute('petalTint'); return geos
}
// fit: how far this bough stretches past the model, and how much its tip dips now. Leaves move with the tip, unstretched.
const BEND = `
  if (fit.x != 0.) transformed.x += leafMask > .5 ? fit.x : max(0., position.x - ${ROOT}) * fit.x / ${(BASE - ROOT).toFixed(3)};
  float far_ = max(0., length(transformed.xz) - .16) / .5;
  transformed.y -= fit.y * far_ * far_;
  #ifdef USE_INSTANCING
    transformed += leafMask * .006 * vec3(sin(uTime * 1.3 + instanceMatrix[3].x * 3. + position.x * 3.), 0., cos(uTime * 1.1 + instanceMatrix[3].z * 3. + position.z * 3.));
  #endif`
const SEEN = (8.5 / 10.4) ** 2 // beyond this the planet's own edge hides them
/** lanes: [{ high, reach, matrix (bough frame to planet space, scaled), dip }] (climbTrees.js) */
export function buildBoughs(lanes) {
  const body = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: RAMP, emissive: new THREE.Color('#3a2418'), emissiveIntensity: .18 })
  body.onBeforeCompile = sh => { sh.uniforms.uTime = wind.time
    sh.vertexShader = 'uniform float uTime;\nattribute float leafMask;\nattribute vec2 fit;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + BEND); injectCamFade(sh) }
  body.customProgramCacheKey = () => 'tree-ever-bough-fade'
  const ink = mkOutline(undefined, undefined, { wind: BEND, time: wind.time }); ink.vertexShader = 'attribute vec2 fit;\n' + ink.vertexShader
  ink.onBeforeCompile = injectCamFade; ink.customProgramCacheKey = () => 'boughOutline-fade'
  const meshes = [], sets = []
  for (const high of [false, true]) {
    const own = lanes.filter(l => l.high === high); if (!own.length) continue
    const geos = boughGeo(high), fit = new THREE.InstancedBufferAttribute(new Float32Array(own.length * 2), 2); fit.setUsage(THREE.DynamicDrawUsage)
    const pair = [[geos.body, body, 'boughs'], [geos.outline, ink, 'boughInk']].map(([geo, mat, name]) => { geo.setAttribute('fit', fit)
      const m = new THREE.InstancedMesh(geo, mat, own.length); m.name = name; m.frustumCulled = false; meshes.push(m); return m })
    pair[1].instanceMatrix = pair[0].instanceMatrix // one list of places for the wood and its ink
    pair[0].castShadow = pair[0].receiveShadow = true
    sets.push({ own, fit, pair, shown: null, places: own.map(l => V(0, 0, 0).setFromMatrixPosition(l.matrix).normalize()) })
  }
  // near: where she is; inView: a frustum in planet space. A margin keeps the shadows of boughs just outside it
  const ball = new THREE.Sphere(V(0, 0, 0), 1)
  function update(near = null, inView = null) {
    for (const s of sets) {
      let n = 0, moved = s.shown === null; const list = s.shown ??= []
      for (let i = 0; i < s.own.length; i++) { if (near && s.places[i].distanceToSquared(near) > SEEN) continue
        if (inView) { ball.center.setFromMatrixPosition(s.own[i].matrix).addScaledVector(s.places[i], .75); if (!inView.intersectsSphere(ball)) continue }
        if (list[n] !== i) { list[n] = i; moved = true } n++ }
      if (moved || s.pair[0].count !== n) { for (let k = 0; k < n; k++) s.pair[0].setMatrixAt(k, s.own[list[k]].matrix); s.pair[0].instanceMatrix.needsUpdate = true; for (const m of s.pair) { m.count = n; m.visible = n > 0 } }
      for (let k = 0; k < n; k++) { const l = s.own[list[k]]; s.fit.setXY(k, l.high ? 0 : l.reach - BASE, l.dip) }
      s.fit.needsUpdate = true
    }
  }
  update(); return { meshes, mats: { body, ink }, update }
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
export const disposeBoughs = ({ meshes, mats }) => { for (const m of meshes) { m.geometry.dispose(); m.dispose() } mats.body.dispose(); mats.ink.dispose() }
