// The tea house (world/teaSeats.js): a yunomi of green tea in her right hand while she drinks the cup Shizuka poured.
// It rides the right hand like the watering can (watering.js) and stays upright in her body frame, tipping a little
// toward her at each sip. The pose that holds it is art/chibi/acts.js teaSip.
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

export const SIP = { take: .55, back: 3.95 } // seconds into the drink: the cup is in her hand between these
let CUP = null
function cupGeo() {
  if (CUP) return CUP
  const col = (g, hex) => { const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.setAttribute('aKind', new THREE.BufferAttribute(new Float32Array(n), 1)); g.deleteAttribute('uv'); return g.toNonIndexed() }
  // a straight-sided cup, a little wider at the lip, open at the top with the tea a little below the rim
  const wall = new THREE.LatheGeometry([[0, -.012], [.0135, -.012], [.0145, -.010], [.0165, .012], [.0150, .012], [.0132, -.008], [0, -.008]].map(([r, y]) => new THREE.Vector2(r, y)), 16)
  const tea = new THREE.CircleGeometry(.0148, 16); tea.rotateX(-Math.PI / 2); tea.translate(0, .008, 0)
  const foot = new THREE.TorusGeometry(.0125, .0016, 5, 16); foot.rotateX(Math.PI / 2); foot.translate(0, -.0115, 0)
  const band = new THREE.TorusGeometry(.0158, .0012, 5, 16); band.rotateX(Math.PI / 2); band.translate(0, .006, 0)
  const g = mergeGeometries([col(wall, '#efe6d2'), col(tea, '#a9c35f'), col(foot, '#b98d5f'), col(band, '#6f93b8')])
  g.computeVertexNormals(); g.computeBoundingSphere(); CUP = g; return g
}
export function makeTeaCup(celMat, inkMat) {
  const cup = new THREE.Group(); cup.name = 'tea-cup'
  const body = new THREE.Group(); body.position.set(-.004, .004, .016) // in the cupped hands, in front of the palm
  body.add(new THREE.Mesh(cupGeo(), celMat), new THREE.Mesh(cupGeo(), inkMat))
  cup.add(body); cup.visible = false
  return cup
}
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _e = new THREE.Euler()
const sst = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
/** each frame (her post layer): show it while she holds it, upright in her body frame, tipped toward her to sip */
export function teaCupPost(cup, B, st, root) {
  const u = st.teaSip, vis = u != null && u > SIP.take && u < SIP.back && st.act === 'sit'
  cup.visible = vis
  if (!vis) return
  const tip = .5 * (sst(1.3, 1.7, u) * (1 - sst(2.0, 2.3, u)) + sst(2.5, 2.8, u) * (1 - sst(3.0, 3.3, u)))
  root.updateWorldMatrix(true, false); B.foR.updateWorldMatrix(true, false)
  root.getWorldQuaternion(_q); _q.multiply(_q2.setFromEuler(_e.set(-tip, 0, 0)))
  B.foR.getWorldQuaternion(_q2).invert(); cup.quaternion.copy(_q2.multiply(_q))
}
