// The small signs over a neighbour: an exclamation bubble for a story she has not begun, a cloud of thought for one she is in
// the middle of (KT, 31 December 2026). Made with the prop kit: two draw calls each.
import { compose } from '../../props/kit.js'

const pal = { paper: '#fff6e0', mark: '#e0675f', dot: '#e9a53f', drop: '#ffcf4d' }
export const looks = {
  // something new: a round bubble with an exclamation mark
  fresh: k => { k.ball([.076, .068, .036], [0, .068, 0], 'paper'); k.cone([.021, .062], [-.02, -.008, 0], 'paper', { n: 16, rot: [Math.PI, 0, -.32] })
    k.pill([.0135, .056], [0, .082, .035], 'mark', { taper: .42, bevel: .4, out: false }); k.ball(.0125, [0, .036, .033], 'mark', { out: false, lo: [14, 10] }) },
  // a small cloud of thought
  cloud: k => { for (const [x, y, r] of [[0, .058, .05], [-.048, .05, .036], [.05, .052, .038], [-.018, .082, .034], [.026, .08, .032]]) k.ball([r, r * .92, r * .7], [x, y, 0], 'paper'); k.ball(.013, [-.03, -.002, 0], 'paper'); k.ball(.0075, [-.043, -.026, 0], 'paper')
    for (const x of [-.032, 0, .032]) k.ball(.0095, [x, .055, .036], 'dot', { out: false, lo: [12, 8] }) },
  // a drop that points down at what she can do here
  here: k => { k.ball(.046, [0, .05, 0], 'drop', { hi: .3 }); k.cone([.0405, .078], [0, -.009, 0], 'drop', { rot: [Math.PI, 0, 0], n: 20 }); k.ball(.017, [0, .053, .036], 'paper', { out: false }); k.ball(.017, [0, .053, -.036], 'paper', { out: false }) },
}
export const makeSign = look => compose(looks[look], pal)
