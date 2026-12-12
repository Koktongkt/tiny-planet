// Her meadow tools (KT, Dec 2026: the kite and the critter net), after watering.js.
// Kite ('kite', a long hold): braced, leaning back a touch, both hands on a wooden spool at her chest, little tugs on
// the line, looking up at the kite. The kite and its line are drawn by world/MeadowLife.jsx from the spool's position
// (window.__herKiteHand, world space, written here each frame).
// Net ('net', ~1 s): wind up with the net raised, a quick sweep down in front, then scoop it up to peek inside.
// Both tools hang from her right fist through the shared ext.HandR hook and are oriented in her root frame each
// frame (pitch only), like the watering can, so their motion stays clean whatever the arm does.
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

const sst = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
const lerp = (a, b, k) => a + (b - a) * k
function arm(B, mix, s, x, z, f) { const sd = s === 'R' ? 1 : -1; mix(B['up' + s], 'x', x); mix(B['up' + s], 'z', sd * z); mix(B['fo' + s], 'x', f) }

/** the kite hold; L (her life state) keeps the tool angles for the post step */
export function kitePose(B, mix, st, t, w, L) {
  const W = typeof window !== 'undefined' ? window : {}, pull = W.__kitePull || 0, loop = W.__kiteLoop || 0 // world/MeadowLife.jsx: backing away (+) / slack (-), the loop trick (0..1..0)
  const tug = Math.sin(t * 1.7) * 0.5 + Math.sin(t * 3.1 + 1) * 0.25 + 0.6 * Math.max(0, pull) * Math.sin(t * 7) // the line pulls now and then; harder while she hauls it up
  const lift = 0.55 * loop // the loop: both arms sweep up and round with the spool
  arm(B, mix, 'R', -1.0 + 0.1 * tug - lift, 0.08, -0.75 + 0.3 * lift); arm(B, mix, 'L', -0.85 + 0.06 * tug - lift, 0.28, -0.95 + 0.3 * lift)
  mix(B.chest, 'x', -0.08 - 0.03 * tug - 0.12 * Math.max(0, pull) + 0.08 * Math.max(0, -pull)); mix(B.chest, 'z', 0.1 * loop * Math.sin(t * 4))
  mix(B.head, 'x', -0.3 - 0.12 * loop); mix(B.head, 'y', 0.08 * Math.sin(t * 0.4))
  if ((st.move || 0) < 0.1) { mix(B.root, 'x', -0.05); mix(B.thL, 'x', -0.12); mix(B.thR, 'x', 0.1) } // standing: one foot a little ahead, braced (walking keeps its own legs)
  if (L) { L.kiteW = w; L.spoolP = 0.45 + 0.08 * tug }
  st.actMood = 'wow'
}

/** the net swing (k: 0..1 through the action) */
export function netPose(B, mix, st, k, w, L) {
  const up = sst(0, 0.22, k) * (1 - sst(0.28, 0.42, k)), sw = sst(0.28, 0.46, k) * (1 - sst(0.62, 0.8, k)), look = sst(0.62, 0.84, k)
  const c = 0.55 * sw; B.root.position.y -= 0.05 * c * w // dip into the sweep
  mix(B.thL, 'x', -0.9 * c); mix(B.shLn, 'x', 1.1 * c); mix(B.thR, 'x', -0.35 * c); mix(B.shRn, 'x', 0.7 * c)
  arm(B, mix, 'R', -1.85 * up - 0.85 * sw - 1.05 * look, lerp(0.35 * up + 0.05 * sw, -0.12, look), lerp(-0.35 * up - 0.1 * sw, -1.15, look))
  arm(B, mix, 'L', -0.5 * up - 0.55 * sw - 0.7 * look, 0.25, -0.7 - 0.2 * look)
  mix(B.chest, 'x', 0.25 * sw + 0.06 * look - 0.06 * up); mix(B.root, 'x', 0.12 * sw); mix(B.head, 'x', 0.2 * sw + 0.14 * look - 0.1 * up)
  if (L) { L.netW = w; L.netP = -0.25 * up + 1.85 * sw + 0.85 * look }
  st.actMood = look > 0.4 ? 'wow' : sw > 0.3 ? 'strain' : null
}

// ---- the tools (vertex-coloured, one cel mesh + one ink hull each) ----
const col = (g, hex) => { const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); if (g.attributes.uv) g.deleteAttribute('uv'); return g.index ? g.toNonIndexed() : g }
let SPOOL = null, NET = null
function spoolGeo() { // a wooden spool held crosswise in her fist, red line wound on it
  if (SPOOL) return SPOOL
  const bar = new THREE.CylinderGeometry(0.006, 0.006, 0.07, 8); bar.rotateZ(Math.PI / 2)
  const core = new THREE.CylinderGeometry(0.011, 0.011, 0.034, 12); core.rotateZ(Math.PI / 2)
  const d1 = new THREE.CylinderGeometry(0.019, 0.019, 0.005, 14); d1.rotateZ(Math.PI / 2); d1.translate(0.019, 0, 0)
  const d2 = d1.clone(); d2.translate(-0.038, 0, 0)
  SPOOL = mergeGeometries([col(bar, '#8a5a3c'), col(core, '#d9503f'), col(d1, '#c98a5a'), col(d2, '#c98a5a')]); SPOOL.computeVertexNormals(); return SPOOL
}
function netGeo() { // a short stick, a hoop at its end and a pale mesh bag hanging from the hoop
  if (NET) return NET
  const stick = new THREE.CylinderGeometry(0.0045, 0.005, 0.2, 8); stick.translate(0, 0.07, 0)
  const hoop = new THREE.TorusGeometry(0.045, 0.004, 6, 20); hoop.rotateX(Math.PI / 2); hoop.translate(0, 0.17, 0.045)
  const bag = new THREE.ConeGeometry(0.043, 0.075, 12, 1, true); bag.rotateX(Math.PI); bag.translate(0, 0.17 - 0.0375, 0.045)
  NET = mergeGeometries([col(stick, '#a8744c'), col(hoop, '#8a5a3c'), col(bag, '#fff4e2')]); NET.computeVertexNormals(); return NET
}
export function makeMeadowTools(celMat, inkMat) {
  const mk = (g) => { const o = new THREE.Group(); o.add(new THREE.Mesh(g, celMat), new THREE.Mesh(g, inkMat)); o.visible = false; return o }
  return { spool: mk(spoolGeo()), net: mk(netGeo()) }
}

const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _e = new THREE.Euler()
const HAND = typeof window !== 'undefined' ? (window.__herKiteHand = new THREE.Vector3()) : new THREE.Vector3()
function orient(tool, B, root, pitch) {
  root.getWorldQuaternion(_q); _e.set(pitch, 0, 0, 'YXZ'); _q2.setFromEuler(_e); _q.multiply(_q2)
  B.foR.getWorldQuaternion(_q2).invert(); tool.quaternion.copy(_q2.multiply(_q)); tool.updateWorldMatrix(true, false)
}
export function meadowToolsPost(K, B, st, L, root) {
  const kite = st.act === 'kite' && (L.kiteW ?? 0) > 0.05, net = st.act === 'net' && (L.netW ?? 0) > 0.05
  K.spool.visible = kite; K.net.visible = net
  if (!kite && !net) { if (typeof window !== 'undefined') window.__herKiteOn = false; return }
  root.updateWorldMatrix(true, false); B.foR.updateWorldMatrix(true, false)
  if (kite) { orient(K.spool, B, root, L.spoolP ?? 0.45); K.spool.getWorldPosition(HAND); if (typeof window !== 'undefined') window.__herKiteOn = true }
  else if (typeof window !== 'undefined') window.__herKiteOn = false
  if (net) orient(K.net, B, root, L.netP ?? 0)
}
