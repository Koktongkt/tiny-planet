// What a finished story leaves about the village, as shapes: Kiko's stone bread on the counter with its card, the loaf on her
// own step, and the candle in Masaru's shop. Where and when: Remains.jsx. The rules: after.js.
import * as THREE from 'three'
import { compose } from '../../props/kit.js'
import { things } from './keepsakes.js'

const at = (x, y, z, s = 1, turn = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), turn), new THREE.Vector3(s, s, s))
/** a loaf and the card: "Stone bread. Our mistake." */
export const breadOnCounter = set => compose(k => {
  k.box([.07, .004, .062], [0, .002, 0], '#8a5f3f', { r: .0015 })
  k.within(at(0, .004, -.014, 1.1), () => things.loaf(k, set))
  k.box([.034, .02, .003], [.02, .0135, .027], '#fffaf0', { r: .001, rot: [-.32, 0, 0] })
  for (const [y, w] of [[.0165, .022], [.0115, .016]]) k.box([w, .002, .001], [.02, y, .0293 + (.0115 - y) * .33], '#7a5a48', { r: .0004, rot: [-.32, 0, 0], out: false })
})
/** on a folded cloth, still warm */
export const breadOnStep = set => compose(k => {
  k.box([.115, .005, .085], [0, .0025, 0], '#f7ecd6', { r: .002, rot: [0, .12, 0] })
  for (const e of [-1, 1]) k.box([.108, .0015, .006], [e * .004, .0055, e * .032], '#d9655b', { r: .0005, rot: [0, .12, 0], out: false })
  k.within(at(0, .005, 0, 1.55, -.15), () => things.loaf(k, set))
})
/** the one that is always put by. Its light is only a glow: no lamp of its own. */
export const candle = () => compose(k => {
  k.pill([.034, .008], [0, .005, 0], '#c9a15f', { bevel: .4 }); k.pill([.0165, .05], [0, .033, 0], '#fff3d6', { bevel: .22 }); k.ball([.0055, .013, .0045], [.0145, .042, .006], '#fff3d6', { out: false, lo: [8, 6] })
  k.stick([.0016, .012], [0, .062, 0], '#4a3a35', { out: false }); k.fire([0, .062, 0], .02, .036); k.halo([0, .078, 0], .11, '#ffc870', { flicker: true })
})
