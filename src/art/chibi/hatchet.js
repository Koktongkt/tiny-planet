// Her axe, for the birches (KT, 26 December 2026: "use two hands, and create a few angle swings"). It hangs from her fist
// through the shared ext.HandR hook. Each stroke is two poses of the axe in her root frame, drawn back and in the wood; both hands are
// then reached onto the handle, so they never leave it, and her body turns with the stroke. The strokes keep clear of her big hair.
// The timing is world/birchWork.js, shared with the tree and the sound.
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { reachHand } from './cartGrip.js'
import { swingAt } from '../../world/birchWork.js'

const lerp = (a, b, k) => a + (b - a) * k, S = {}, V = (...p) => new THREE.Vector3(...p)
// a pose: where her upper hand holds the handle, which way the handle points, which way the edge faces (+x is the side her satchel hangs on, +z ahead)
const pose = (at, handle, edge) => { const u = V(...handle).normalize(), x = u.clone().cross(V(...edge)).normalize(); return { at: V(...at), q: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, u, x.clone().cross(u))) } }
// back / cut: the axe. body: [drawn back, in the wood] for the chest's turn, lean and tilt, and her head's turn and tilt
const STROKES = {
  slant: { back: pose([.096, .268, .068], [.56, .76, -.3], [-.5, .5, .6]), cut: pose([.012, .226, .132], [.22, 0, .97], [-.72, -.55, .42]), turn: [.66, -.42], lean: [-.08, .24], tilt: [-.1, .06], look: [-.52, .3], nod: [.02, .14] },
  flat: { back: pose([.1, .222, .062], [.88, .2, -.42], [.3, .1, .95]), cut: pose([.012, .224, .132], [.36, .04, .93], [-.93, 0, .36]), turn: [.84, -.5], lean: [.02, .2], tilt: [0, 0], look: [-.68, .38], nod: [.04, .1] },
  high: { back: pose([.08, .296, .09], [.58, .8, -.04], [-.6, .45, .66]), cut: pose([.006, .216, .13], [.1, .1, .98], [-.16, -.9, .4]), turn: [.42, -.22], lean: [-.2, .34], tilt: [-.16, .02], look: [-.36, .16], nod: [-.12, .2] },
  left: { back: pose([-.066, .25, .092], [-.86, .42, -.28], [-.2, .4, .9]), cut: pose([-.004, .226, .132], [-.26, 0, .96], [.76, -.46, .46]), turn: [-.74, .3], lean: [-.02, .22], tilt: [.08, -.05], look: [.6, -.22], nod: [.02, .12] },
}
/** the three strokes of one chop: down from one shoulder, back from the other, and a tall one to finish */
export const SWINGS = ['slant', 'left', 'high']
const strokes = SWINGS.map(k => STROKES[k])
/** her body for the swing; L (her life state) carries the stroke to the post step, where the axe and her hands are placed */
export function chopPose(B, mix, w, t, L) {
  const s = swingAt(t, S), on = s.raise * (1 - s.rest), a = strokes[s.back], b = strokes[s.cut], k = s.swing
  const at = (key, rest = 0) => lerp(0, lerp(a[key][0], b[key][1], k), on) + rest * s.rest
  // feet planted, one forward; her weight goes back with the axe and drops into the cut
  mix(B.thL, 'x', on * lerp(-.24, -.38, k)); mix(B.shLn, 'x', on * lerp(.2, .46, k)); mix(B.thR, 'x', on * lerp(.2, .16, k)); mix(B.shRn, 'x', on * lerp(.12, .32, k))
  B.root.position.y -= .018 * w * on * k
  mix(B.root, 'x', on * lerp(-.05, .1, k)); mix(B.root, 'y', .3 * at('turn')); mix(B.chest, 'x', at('lean', -.04)); mix(B.chest, 'y', .7 * at('turn')); mix(B.chest, 'z', at('tilt'))
  mix(B.head, 'y', at('look')); mix(B.head, 'x', at('nod', -.3)); mix(B.head, 'z', -.7 * at('tilt'))
  for (const [side, sd] of [['R', 1], ['L', -1]]) { mix(B['up' + side], 'x', -.3 * s.rest); mix(B['up' + side], 'z', .06 * sd * s.rest); mix(B['fo' + side], 'x', -.55 * s.rest) } // lowered; the reach in hatchetPost does the rest
  if (L) { const x = L.axe ??= { at: V(), q: new THREE.Quaternion() }
    x.w = w; x.on = on; x.at.lerpVectors(a.back.at, b.cut.at, k); x.at.z += .02 * Math.sin(Math.PI * k); x.q.copy(a.back.q).slerp(b.cut.q, k); x.q.slerp(DOWN, 1 - on) }
  return s.rest > .5 ? 'wow' : on > .5 ? 'strain' : null
}
const DOWN = new THREE.Quaternion().setFromEuler(new THREE.Euler(1.5, .1, 0, 'YXZ')) // carried low beside her

const paint = (g, hex) => { const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g.index ? g.toNonIndexed() : g }
function axeGeo() { // a curved ash handle, a rounded steel head with a bright edge (the edge faces +z), a leather wrap
  const curve = new THREE.CatmullRomCurve3([[0, -.082, -.008], [0, -.03, -.001], [0, .05, .004], [0, .166, -.002]].map(p => new THREE.Vector3(...p)))
  const handle = new THREE.TubeGeometry(curve, 12, .0066, 8), end = new THREE.SphereGeometry(.0085, 8, 6).translate(0, -.083, -.008)
  const wrap = new THREE.CylinderGeometry(.0076, .0076, .026, 8).translate(0, .112, .002)
  const side = new THREE.Shape(); side.moveTo(-.016, .012); side.quadraticCurveTo(.012, .011, .04, .027); side.quadraticCurveTo(.054, 0, .04, -.03); side.quadraticCurveTo(.014, -.012, -.016, -.012); side.closePath()
  const head = new THREE.ExtrudeGeometry(side, { depth: .009, bevelSize: .002, bevelThickness: .002, bevelSegments: 2, curveSegments: 6 }).translate(0, 0, -.0045).rotateY(-Math.PI / 2).translate(0, .147, 0)
  const edge = new THREE.Shape(); edge.moveTo(.037, .028); edge.quadraticCurveTo(.0575, 0, .037, -.031); edge.quadraticCurveTo(.045, 0, .037, .028)
  const bright = new THREE.ExtrudeGeometry(edge, { depth: .0142, bevelEnabled: false, curveSegments: 6 }).translate(0, 0, -.0071).rotateY(-Math.PI / 2).translate(0, .147, 0)
  const g = mergeGeometries([paint(handle, '#b9794a'), paint(end, '#965833'), paint(wrap, '#7a4a34'), paint(head, '#849ba0'), paint(bright, '#d9e6dc')]); g.computeVertexNormals(); return g
}
export function makeHatchet(cel, ink) {
  const g = axeGeo(), o = new THREE.Group(); o.add(new THREE.Mesh(g, cel), new THREE.Mesh(g, ink)); o.visible = false; return o
}
const LOW = -.05, REACH = .094, STRETCH = .5 // her lower hand along the handle; how far a hand gets from its shoulder; her short upper arms give a little inside the puffed sleeves
const arms = (B, k) => { for (const fo of [B.foR, B.foL]) fo.position.copy(fo.userData.axeRest ??= fo.position.clone()).multiplyScalar(1 + STRETCH * k) }
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _at = V(), _low = V(), _sh = V(), _up = V(), _was = [new THREE.Quaternion(), new THREE.Quaternion()]
function reach(B, rig, side, target, weight) {
  const up = B['up' + side], fo = B['fo' + side]; _was[0].copy(up.quaternion); _was[1].copy(fo.quaternion)
  reachHand(B, rig, side, target)
  up.quaternion.copy(_was[0].slerp(up.quaternion, weight)); fo.quaternion.copy(_was[1].slerp(fo.quaternion, weight)); up.updateWorldMatrix(true, true)
}
export function hatchetPost(axe, B, st, L, root) {
  const x = L.axe; axe.visible = st.act === 'pick' && st.actItem === 'birch' && !!x && x.w > .05
  if (!axe.visible) { if (x?.reached) { arms(B, 0); x.reached = false } return }
  const weight = x.w * x.on; arms(B, weight); x.reached = true
  const far = REACH + B.foR.position.length() - B.foR.userData.axeRest.length(); root.updateWorldMatrix(true, true)
  // the handle, kept where both short arms can hold it
  _up.set(0, 1, 0).applyQuaternion(x.q); _at.copy(x.at)
  for (let i = 0; i < 4; i++) for (const [side, along] of [['R', 0], ['L', LOW]]) {
    root.worldToLocal(B['up' + side].getWorldPosition(_sh)); _low.copy(_at).addScaledVector(_up, along).sub(_sh)
    const over = _low.length() - far; if (over > 0) _at.addScaledVector(_low.normalize(), -over)
  }
  _low.copy(_at).addScaledVector(_up, LOW); root.localToWorld(_at); root.localToWorld(_low)
  reach(B, L.rig, 'R', _at, weight); reach(B, L.rig, 'L', _low, weight)
  root.getWorldQuaternion(_q).multiply(x.q); B.foR.getWorldQuaternion(_q2).invert(); axe.quaternion.copy(_q2.multiply(_q)); axe.updateWorldMatrix(true, false)
}
