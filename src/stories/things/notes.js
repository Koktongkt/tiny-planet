// The small sign over a neighbour who has a chapter for her. Made with the prop kit: two draw calls each.
import { compose } from '../../props/kit.js'

const pal = { paper: '#fff6e0', back: '#f0dfbd', heart: '#e0675f', ink: '#4a3a35', dot: '#e9a53f', drop: '#ffcf4d', wing: '#fbe9c8' }
const heart = (k, x, y, z, s) => { for (const e of [-1, 1]) k.ball([s, s, s * .45], [x + e * s * .62, y + s * .42, z], 'heart', { out: false, lo: [12, 8] }); k.cone([s * 1.42, s * 1.9], [x, y - s * .62, z], 'heart', { rot: [Math.PI, 0, 0], n: 14, out: false }) }
export const looks = {
  // a letter with a heart for a seal
  note: k => { k.box([.13, .088, .014], [0, .046, 0], 'paper', { r: .006, rot: [0, 0, .06] }); for (const e of [-1, 1]) k.stick([.0024, .072], [e * .0315 - .002, .068 + e * .002, .008], 'ink', { rot: [0, 0, e * -1.06 + .06], out: false }); heart(k, -.002, .047, .012, .0135) },
  // a small cloud of thought
  cloud: k => { for (const [x, y, r] of [[0, .058, .05], [-.048, .05, .036], [.05, .052, .038], [-.018, .082, .034], [.026, .08, .032]]) k.ball([r, r * .92, r * .7], [x, y, 0], 'paper'); k.ball(.013, [-.03, -.002, 0], 'paper'); k.ball(.0075, [-.043, -.026, 0], 'paper')
    for (const x of [-.032, 0, .032]) k.ball(.0095, [x, .055, .036], 'dot', { out: false, lo: [12, 8] }) },
  // a drop that points down at what she can do here
  here: k => { k.ball(.046, [0, .05, 0], 'drop', { hi: .3 }); k.cone([.0405, .078], [0, -.009, 0], 'drop', { rot: [Math.PI, 0, 0], n: 20 }); k.ball(.017, [0, .053, .036], 'paper', { out: false }); k.ball(.017, [0, .053, -.036], 'paper', { out: false }) },
  // a folded paper bird, waiting to be asked
  bird: k => { k.cone([.03, .105], [0, .045, 0], 'paper', { n: 4, rot: [Math.PI / 2, 0, 0], scale: undefined }); for (const e of [-1, 1]) k.cone([.042, .115], [e * .058, .072, -.008], 'wing', { n: 4, rot: [.15, 0, e * -1.02] })
    k.cone([.012, .075], [0, .082, .058], 'paper', { n: 4, rot: [.5, 0, 0] }); k.cone([.0125, .04], [0, .112, .088], 'heart', { n: 4, rot: [1.9, 0, 0] }); k.cone([.012, .085], [0, .078, -.062], 'back', { n: 4, rot: [-.75, 0, 0] }) },
}
export const makeSign = look => compose(looks[look], pal)
