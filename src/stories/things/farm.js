// The shapes of the farm, mill, bee and lake stories: a good boot, the gate at the bottom of the farm, Yui's petals and boats, the
// mill's door with its handle, the song on the hut wall, the bee with flour on her back, and a pot for the twelfth colour.
import { at } from './models.js'

const PI = Math.PI, lo = [10, 7]
export const PETALS = { yellow: '#f6cd4f', white: '#fffaf0', violet: '#a98bd6' }

/** a good boot, worn down on the outside. About .1 high, its toe along z */
export function boot(k, c = '#8a5a3a') {
  k.pill([.027, .07], [0, .062, -.012], c, { bevel: .2, taper: -.08 }); k.ring(.0265, .0055, [0, .094, -.012], '#a87650', { rot: [PI / 2, 0, 0], out: false })
  k.ball([.026, .023, .044], [0, .025, .014], c); k.box([.05, .009, .094], [0, .005, .004], '#5d4032', { r: .004, rot: [0, 0, .06] })
  k.box([.057, .01, .012], [0, .06, -.006], '#6f4830', { r: .003, out: false }); k.ring(.0075, .0022, [.0275, .06, .002], '#e2b659', { rot: [0, PI / 2, 0], out: false })
}
/** the buckle that came off when the boots went on */
export function buckle(k) {
  k.box([.02, .05, .006], [0, .027, -.003], '#8a5a3a', { r: .003, rot: [-.16, 0, 0] }); k.box([.0205, .003, .0075], [0, .0485, -.006], '#6f4830', { r: .001, rot: [-.16, 0, 0], out: false })
  k.within(at(0, .029, .003, 1, 0, -.16), () => { for (const s of [-1, 1]) { k.box([.005, .03, .005], [s * .014, 0, 0], '#e2b659', { r: .002 }); k.box([.033, .005, .005], [0, s * .0125, 0], '#e2b659', { r: .002 }) } k.stick([.0018, .026], [0, 0, .004], '#c08f3c', { out: false }) })
}
/** what the scarecrow stands on, in the scarecrow's own units (props/items/exterior.js): one boot and a stick, or two good boots */
export function legs(k, pair, denim = '#757963') {
  for (const s of [-1, 1]) {
    k.stick([.008, .14], [s * .046, .075, .006], '#a9774b', { rot: [0, 0, s * -.05] })
    if (s < 0 && !pair) { k.box([.012, .016, .012], [s * .043, .007, .006], '#8a5f3f', { r: .003 }); continue }
    k.pill([.024, .06], [s * .045, .125, .008], denim, { bevel: .2, taper: -.1 }); k.within(at(s * .048, 0, .012, .88, s * .22), () => boot(k))
  }
}
/** his father's spare hat, which has a green band */
export function hat(k) {
  k.pill([.127, .009], [0, 0, 0], '#e8c67e', { bevel: .4 }); k.pill([.07, .056], [0, .03, 0], '#efd391', { bevel: .5, taper: .1 }); k.pill([.0715, .014], [0, .0125, 0], '#7f9c5a', { bevel: .2, out: false })
  for (const r of [.092, .11]) k.ring(r, .0011, [0, .0048, 0], '#c99d54', { rot: [PI / 2, 0, 0], out: false })
}
/** the last of the four gates */
export function gate(k) {
  for (const s of [-1, 1]) k.box([.022, .17, .026], [s * .07, .045, 0], '#8b6646', { r: .005 })
  k.box([.18, .026, .043], [0, .12, 0], '#b08758', { r: .006 }); for (let i = 0; i < 2; i++) k.box([.13, .027, .019], [0, .05 + i * .03, 0], '#966d46', { r: .004 })
  k.box([.024, .105, .023], [0, .098, .004], '#b08758', { r: .005 }); k.box([.069, .014, .018], [0, .153, .004], '#64513d', { r: .004 })
}

/** a petal with a nick in one side, lying like a small boat */
export function petal(k, c = PETALS.yellow, s = 1) {
  k.within(at(0, 0, 0, s), () => { k.ball([.0155, .0052, .024], [0, .006, 0], c, { lo: [14, 8] }); k.ball([.0115, .003, .0185], [0, .0098, -.001], c, { out: false, lo }); k.ball([.0055, .006, .0055], [.0145, .0075, .006], '#e9d9b0', { out: false, lo }); k.ball([.004, .003, .0065], [0, .0095, -.02], '#cfe0a2', { out: false, lo }) })
}
/** a boat with a petal for a sail */
export function boat(k, c, hull = '#a9774b') {
  k.ball([.019, .009, .034], [0, .007, 0], hull, { lo: [14, 8] }); k.ball([.0145, .004, .027], [0, .0145, 0], '#7f5a3b', { out: false, lo }); k.stick([.0015, .044], [0, .034, 0], '#6f4c33', { out: false })
  k.ball([.0165, .0175, .003], [.001, .04, .002], c, { lo: [12, 8], rot: [0, .3, 0] })
}

const STROKES = { P: [[-.4, 0, .16, 1], [.05, .42, .8, .16], [.05, 0, .8, .16], [.38, .21, .16, .5]], U: [[-.4, .08, .16, .86], [.4, .08, .16, .86], [0, -.42, .8, .16]], S: [[0, .42, .8, .16], [0, 0, .8, .16], [0, -.42, .8, .16], [-.36, .21, .16, .5], [.36, -.21, .16, .5]],
  H: [[-.38, 0, .16, 1], [.38, 0, .16, 1], [0, 0, .7, .16]], L: [[-.38, 0, .16, 1], [.05, -.42, .8, .16]] }
const word = (k, text, y, z, h, c) => [...text].forEach((l, i) => { for (const [x, dy, w, hh] of STROKES[l]) k.box([w * h * .72, hh * h, .002], [(i - (text.length - 1) / 2) * h * 1.02 + x * h * .72, y + dy * h, z], c, { r: .0005, out: false }) })
/** Suzu's sign, and later the one with a small word under it */
export function doorSign(k, text = 'PUSH') {
  k.box([.112, .052, .007], [0, 0, 0], '#c99a5f', { r: .004 }); k.box([.1, .041, .003], [0, 0, .0038], '#fff3d6', { r: .002, out: false })
  word(k, text, text === 'PULL' ? .006 : 0, .0062, text === 'PULL' ? .019 : .022, '#c2563f')
  if (text === 'PULL') for (const [x, w] of [[-.013, .008], [-.003, .007], [.0045, .005], [.0125, .007]]) k.box([w, .0028, .001], [x, -.0125, .0058], '#7a5a48', { r: .0004, out: false }) // "please", in small writing
}
/** the mill's door in the door's own units (props/items/windmill.js): a leaf of its own once Suzu has turned the hinges, hung on
 *  its right edge, with Genji's handle on it. `doorway` is what is behind it. */
export const doorway = k => k.arch(.112, .105, .003, [0, 0, .0325], '#3b2f2c', { out: false })
export function leaf(k, w = .112, h = .105) {
  k.arch(w, h, .012, [-w / 2, 0, 0], '#3f7269', { bevel: .003 }); for (const x of [-.023, .023]) k.box([.004, .129, .003], [x - w / 2, .065, .0072], '#35605a', { r: .0005, out: false })
  k.pill([.023, .009], [-w / 2, .118, .006], '#fff4e2', { rot: [PI / 2, 0, 0] }); k.pill([.016, .01], [-w / 2, .118, .009], '#ffcf75', { rot: [PI / 2, 0, 0], glow: true })
  for (const y of [.022, .1]) { k.box([.044, .008, .003], [-.022, y, .0082], '#5f5a55', { r: .001, out: false }); k.pill([.0045, .016], [.001, y, .004], '#5f5a55', { bevel: .3 }) }
  k.stick([.0052, .046], [-w * .84, .046, .02], '#cbb79a', { rot: [0, 0, .1] }); for (const y of [.029, .063]) k.stick([.0032, .016], [-w * .84 - (y - .046) * .1, y, .013], '#b49c7a', { rot: [PI / 2, 0, 0], out: false })
}
/** a sack with its mouth open */
export function sack(k) {
  k.puff([.13, .12, .11], [0, .058, 0], '#efdcb8', { bulge: .7, belly: .2 }); k.ring(.044, .011, [0, .12, 0], '#e2c998', { rot: [PI / 2, 0, 0] }); k.ball([.04, .014, .036], [0, .118, 0], '#fffdf6', { out: false })
  k.box([.05, .03, .004], [0, .06, .056], '#c74630', { r: .002, out: false }); k.ball([.05, .003, .034], [.02, .002, .07], '#fffdf6', { out: false, lo })
}
/** a sheet with a tune on it: all of it, or the one line */
export function sheet(k, whole = true) {
  const w = whole ? .13 : .046, h = whole ? .165 : .034; k.box([w, h, .003], [0, 0, 0], '#fff6df', { r: .0015 })
  const rows = whole ? 5 : 1
  for (let r = 0; r < rows; r++) { const y = whole ? h * .32 - r * h * .165 : 0
    for (const d of [-1, 0, 1]) k.box([w * .8, .0012, .001], [0, y + d * .005 * (whole ? 1 : .9), .002], r === 3 && whole ? '#7f9c5a' : '#c9b08c', { r: .0002, out: false })
    for (let i = 0; i < (whole ? 6 : 5); i++) { const x = (i - (whole ? 2.5 : 2)) * w * .135, n = y + ((i * 7 + r * 3) % 4 - 1.5) * .0034; k.ball([.0028, .0022, .0012], [x, n, .003], '#5a4338', { out: false, lo: [8, 6] }); k.box([.0009, .0085, .0008], [x + .0024, n + .0042, .0028], '#5a4338', { r: .0002, out: false }) } }
  if (whole) k.ball(.006, [0, h * .46, .003], '#d9655b', { lo })
}
/** a very small jar of honey with a cloth over its lid. `tag`: the colour of whatever is written on it */
export function honey(k, tag = '#fffaf0') {
  k.pill([.0185, .03], [0, .016, 0], '#eda43a', { bevel: .3 }); k.pill([.0192, .006], [0, .033, 0], '#f7dfa6', { bevel: .3, out: false }); k.dome([.0215, .011, .0215], [0, .034, 0], '#f3ead6'); k.ring(.0186, .0022, [0, .0365, 0], '#d9655b', { rot: [PI / 2, 0, 0], out: false })
  k.box([.019, .013, .002], [0, .016, .0185], tag, { r: .001, out: false }); for (const y of [.0185, .0145]) k.box([.013, .0014, .001], [0, y, .0198], '#7a5a48', { r: .0003, out: false })
}
/** a paint pot with nothing in it, and a brush that has been put down */
export function pot(k) {
  k.pill([.02, .032], [0, .017, 0], '#cfd9dc', { bevel: .22, taper: -.06 }); k.ring(.0205, .003, [0, .033, 0], '#eef2f0', { rot: [PI / 2, 0, 0] }); k.pill([.0172, .002], [0, .0325, 0], '#8b979b', { bevel: .3, out: false })
  k.box([.024, .012, .002], [0, .0165, .0205], '#fffaf0', { r: .001, out: false }); k.within(at(.005, .004, .026, 1, .25), () => { k.stick([.0022, .042], [0, 0, 0], '#b98348', { rot: [0, 0, PI / 2], out: false }); k.ball([.006, .003, .003], [.023, 0, 0], '#6b5648', { out: false, lo }) })
}
/** the one who comes home last. Her wings are apart, so that they can beat. About .05 long, head along z */
export function bee(k, floury = true) {
  k.ball([.0135, .0125, .0205], [0, 0, -.004], '#f0b73c', { lo: [14, 9] }); for (const z of [-.013, -.003]) k.ring(z < -.01 ? .0105 : .0128, .003, [0, 0, z], '#5a4338', { out: false })
  k.ball(.0098, [0, .0015, .0175], '#6a4d3c', { lo }); for (const s of [-1, 1]) { k.ball(.0026, [s * .005, .0045, .0255], '#fffaf0', { out: false, lo: [8, 6] }); k.stick([.0008, .011], [s * .004, .0125, .022], '#4a3a35', { rot: [.5, 0, -s * .4], out: false }) }
  if (floury) { k.ball([.0128, .0085, .0195], [0, .0075, -.006], '#fffdf6', { out: false, lo }); k.ball([.007, .005, .006], [0, .0085, .016], '#fffdf6', { out: false, lo }); for (const [x, y, z] of [[-.0105, .006, .006], [.0112, .005, -.014], [.0112, .004, .004], [-.011, .003, -.016]]) k.ball(.0038, [x, y, z], '#fffdf6', { out: false, lo: [8, 6] }) }
}
export function wing(k, s) { k.ball([.0115, .0012, .0075], [s * .0125, 0, 0], '#fdfbf2', { lo }) }
/** a flower, open on the water */
export function bloom(k, c = '#f3a6b4') { for (let i = 0; i < 5; i++) { const a = i / 5 * 2 * PI; k.ball([.0105, .0035, .0145], [Math.sin(a) * .0145, .006, Math.cos(a) * .0145], c, { rot: [0, a, 0], lo }) } k.ball([.0075, .005, .0075], [0, .0095, 0], '#f2b83c', { out: false, lo }) }
/** a lump of mud with something pale sticking out of it */
export function dug(k) { k.ball([.05, .015, .04], [0, .004, 0], '#8c6a4c', { lo: [14, 8] }); k.ball([.03, .012, .024], [-.026, .009, .012], '#7a5b41', { out: false, lo }); k.ball([.011, .013, .009], [.012, .02, .004], '#f4ead2', { rot: [0, 0, .5], lo }) }
/** a duck on her way across */
export function drake(k) {
  k.ball([.034, .024, .05], [0, .016, 0], '#f7efdc'); k.ball([.02, .019, .02], [0, .055, .036], '#f7efdc'); k.ball([.012, .026, .012], [0, .036, .03], '#f7efdc', { out: false }); k.ball([.0085, .0035, .0125], [0, .052, .058], '#e9a13f', { lo })
  for (const s of [-1, 1]) { k.ball(.0028, [s * .0135, .0605, .047], '#4a3a35', { out: false, lo: [8, 6] }); k.ball([.009, .015, .032], [s * .029, .022, -.006], '#e9dcc0', { rot: [0, s * .1, 0] }) } k.cone([.013, .026], [0, .031, -.05], '#f7efdc', { rot: [-1, 0, 0] })
}
