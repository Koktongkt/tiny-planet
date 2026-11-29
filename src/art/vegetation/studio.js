// Dev-only vegetation studio (vegstudio.html; not a build input). Modes:
//   lineup   the six plants side by side (&tier=0|1|2)
//   flowers  the wildflower in its six colours
//   meadow   a few hundred mixed plants in the wind (&wind=<sway multiplier>), drawn as the game would (instanced)
//   tiers    each plant at tiers 0, 1, 2 (left to right)
//   yard     the cottage yard's own props (bush, flowering bush, sprout) beside the kit's versions
//   trees    the yard's puffTree, then every house-style tree kind (&tier=0|1|2)
import * as THREE from 'three'
import { grassGeo, tallGrassGeo, fernGeo, bushGeo, floweringBushGeo, flowerGeo, plantMaterial, plantOutline, PLANT_PALETTE } from './kit.js'
import { makeProp } from '../../props/kit.js'
import '../../props/items/exterior.js'
import { wind } from '../../world/wind.js'
import { TREE_IDS, treeGeo, treeMaterial, treeOutline } from '../trees/kit.js'
import { HOME_S } from '../../home/yard.js'

const q = new URLSearchParams(location.search), MODE = q.get('mode') || 'lineup', WIND = +(q.get('wind') ?? 1), TIER = +(q.get('tier') ?? 0)
const r = new THREE.WebGLRenderer({ antialias: true }); r.setPixelRatio(Math.min(2, devicePixelRatio)); r.setSize(innerWidth, innerHeight)
r.outputColorSpace = THREE.SRGBColorSpace; document.body.appendChild(r.domElement); r.info.autoReset = false
const scene = new THREE.Scene(); scene.background = new THREE.Color('#cfe6f2')
scene.add(new THREE.HemisphereLight('#fff4e8', '#f0d6c8', 1.25)); const sun = new THREE.DirectionalLight('#fff1da', 2.0); sun.position.set(-2, 4, 3); scene.add(sun)
scene.add(new THREE.Mesh(new THREE.CircleGeometry(6, 64).rotateX(-Math.PI / 2), new THREE.MeshToonMaterial({ color: '#82c34a' })))
const cam = new THREE.PerspectiveCamera(24, innerWidth / innerHeight, 0.01, 60)

const KINDS = [
  ['Short grass', grassGeo, 1.4, false, ['#ffffff']], ['Tall grass', tallGrassGeo, 1.4, false, ['#ffffff']], ['Fern', fernGeo, 1, false, ['#ffffff']],
  ['Bush', bushGeo, 0.35, false, ['#ffffff']], ['Flowering bush', floweringBushGeo, 0.35, false, ['#ffffff']], ['Wildflower', flowerGeo, 1.6, true, PLANT_PALETTE.flower]]
// one plant type as the game would draw it: an instanced body (+ an instanced outline up close). list: [x, z, scale, yaw, colour]
function plants(f, tier, sway, petals, list) {
  const { body, outline } = f(tier), o = new THREE.Object3D(), c = new THREE.Color()
  const meshes = [new THREE.InstancedMesh(body, plantMaterial(sway * WIND, petals), list.length)]
  if (outline) meshes.push(new THREE.InstancedMesh(outline, plantOutline(sway * WIND), list.length))
  list.forEach(([x, z, s, yaw, col], i) => { o.position.set(x, 0, z); o.rotation.set(0, yaw, 0); o.scale.setScalar(s); o.updateMatrix()
    for (const m of meshes) m.setMatrixAt(i, o.matrix); meshes[0].setColorAt(i, c.set(col)) })
  for (const m of meshes) { m.frustumCulled = false; scene.add(m) }
}
const labels = []
const label = (text, x, y, z) => labels.push([text, new THREE.Vector3(x, y, z)])
const look = (p, t) => { cam.position.set(...p); cam.lookAt(...t); cam.updateMatrixWorld() }

if (MODE === 'lineup') {
  KINDS.forEach(([n, f, sw, pet, pal], k) => { const x = (k - 2.5) * 0.36; plants(f, TIER, sw, pet, [[x, 0, 1, 0.5, pal[2] || pal[0]]]); label(n, x, -0.03, 0.12) })
  look([0, 0.5, 3.4], [0, 0.07, 0])
} else if (MODE === 'flowers') {
  plants(flowerGeo, 0, 1.6, true, PLANT_PALETTE.flower.map((c, i) => [(i - 2.5) * 0.11, 0, 1, 0.3, c]))
  look([0, 0.22, 0.85], [0, 0.05, 0])
} else if (MODE === 'tiers') {
  KINDS.forEach(([n, f, sw, pet, pal], k) => [0, 1, 2].forEach(t => plants(f, t, sw, pet, [[(t - 1) * 0.36, (k - 2.5) * 0.34, 1, 0.5, pal[2] || pal[0]]])))
  ;[0, 1, 2].forEach(t => label('tier ' + t, (t - 1) * 0.36, 0, 1.05))
  look([0, 1.9, 2.3], [0, 0, 0.1])
} else if (MODE === 'trees') {
  const ids = TREE_IDS.filter(id => id !== 'treeGiant'), o = new THREE.Object3D()
  const p = makeProp('puffTree'); p.scale.setScalar(HOME_S); p.position.set(-(ids.length) * 1.05 / 2 - 0.1, 0, 0); scene.add(p); label('yard puffTree', p.position.x, -0.05, 0.4)
  ids.forEach((id, i) => { const x = (i - (ids.length - 1) / 2) * 1.05 + 0.5, { body, outline } = treeGeo(id, TIER)
    for (const [g, m] of [[body, treeMaterial(id)], [outline, outline && treeOutline(id)]]) { if (!g) continue; const im = new THREE.InstancedMesh(g, m, 1); o.position.set(x, 0, 0); o.rotation.y = 0.4; o.updateMatrix(); im.setMatrixAt(0, o.matrix); scene.add(im) }
    label(id.replace('tree', ''), x, -0.05, 0.4) })
  look([-0.5, 1.4, 11.5], [-0.5, 0.55, 0])
} else if (MODE === 'yard') {
  const S = HOME_S
  ;[['bush', bushGeo, 0.35], ['flowerBush', floweringBushGeo, 0.35], ['sprout', grassGeo, 1.4]].forEach(([id, f, sw], k) => {
    const x = (k - 1) * 0.6, p = makeProp(id); p.scale.setScalar(S); p.position.set(x - 0.15, 0, 0); p.rotation.y = 0.5; scene.add(p)
    plants(f, 0, sw, false, [[x + 0.15, 0, 1, 0.5, '#ffffff']]); label('yard ' + id, x - 0.15, -0.03, 0.15); label('kit', x + 0.15, -0.03, 0.15) })
  look([0, 0.55, 3.3], [0, 0.08, 0])
} else {
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
  KINDS.forEach(([n, f, sw, pet, pal], k) => { const cnt = [260, 90, 40, 14, 8, 90][k], near = [], far = []
    for (let i = 0; i < cnt; i++) { const a = rnd() * 6.28, d = Math.sqrt(rnd()) * 2.2; (d < 1.3 ? near : far).push([Math.cos(a) * d, Math.sin(a) * d, 0.8 + rnd() * 0.5, rnd() * 6.28, pal[Math.floor(rnd() * pal.length)]]) }
    if (near.length) plants(f, 0, sw, pet, near); if (far.length) plants(f, 1, sw, pet, far) })
  look([0, 0.75, 2.4], [0, 0, 0.2])
}
for (const [text, p] of labels) { const v = p.clone().project(cam), d = document.createElement('div'); d.className = 'lb'; d.textContent = text
  d.style.left = (v.x + 1) / 2 * innerWidth + 'px'; d.style.top = (1 - v.y) / 2 * innerHeight + 'px'; document.body.appendChild(d) }
let frames = 0
r.setAnimationLoop((t) => { wind.time.value = t / 1000; r.info.reset(); r.render(scene, cam); window.__calls = r.info.render.calls; if (++frames === 2) window.__ready = true })
