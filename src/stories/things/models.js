// The little things in the square and forest stories, as shapes (world units, y up, front to +z). Used in the world, in her
// hand and on the keepsake shelf, so there is only one of each. Guide: docs/characters/village-stories.md
import * as THREE from 'three'

const PI = Math.PI, v = (x, y, z) => new THREE.Vector3(x, y, z)
export const at = (x, y, z, s = 1, turn = 0, tilt = 0, roll = 0) => new THREE.Matrix4().compose(v(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(tilt, turn, roll, 'YXZ')), v(s, s, s))
const lo = [10, 7]

/** Ishi's grandfather's duck, about .1 high: looking as if it knew something, left foot forward */
export function duck(k, c = '#6fa396', beak = '#e0a24a') {
  k.ball([.03, .025, .042], [0, .042, 0], c); k.ball([.013, .02, .017], [0, .062, .03], c, { out: false }); k.ball([.021, .02, .021], [0, .083, .036], c)
  k.cone([.013, .034], [0, .056, -.043], c, { rot: [-1.15, 0, 0], n: 10 }); k.ball([.011, .005, .015], [0, .079, .06], beak, { lo })
  for (const s of [-1, 1]) {
    k.ball([.007, .016, .026], [s * .028, .045, -.004], '#58897e', { out: false, rot: [.25, 0, 0], lo }); k.ball(.0034, [s * .0165, .088, .048], '#4a3a35', { out: false, lo: [8, 6] })
    const z = s < 0 ? .014 : -.01; k.stick([.0035, .024], [s * .012, .012, z * .6], beak, { out: false, rot: [s < 0 ? -.35 : .3, 0, 0] }); k.ball([.009, .003, .014], [s * .012, .002, z + .006], beak, { lo: [8, 6] })
  }
}
/** the duck on its pole, for the harbour roof. It points along +z and does not turn. */
export function weatherDuck(k) {
  k.stick([.007, .15], [0, .07, 0], '#6d5748'); k.ball(.013, [0, .012, 0], '#6d5748', { lo })
  k.box([.007, .007, .19], [0, .122, .008], '#6d5748', { r: .002 }); k.cone([.017, .035], [0, .122, .118], '#6d5748', { rot: [PI / 2, 0, 0], n: 8 })
  for (const s of [-1, 1]) k.box([.004, .026, .034], [s * .003, .127, -.088], '#6d5748', { r: .001, rot: [0, s * .16, 0], out: false })
  k.within(at(0, .126, 0, 1.25), () => duck(k))
}
const wedge = (() => { let g; return () => { // a slice of bread cut across, with a bite out of its long side
  if (!g) { const s = new THREE.Shape(); s.moveTo(-.05, -.028); s.lineTo(-.02, -.028); s.absarc(-.008, -.03, .0125, PI * .95, PI * .1, true); s.absarc(.0135, -.031, .0115, PI * .85, PI * .05, true); s.lineTo(.05, -.028); s.lineTo(.004, .034); s.quadraticCurveTo(0, .038, -.004, .034); s.closePath()
    g = new THREE.ExtrudeGeometry(s, { depth: .011, bevelEnabled: true, bevelSize: .003, bevelThickness: .003, bevelSegments: 2, curveSegments: 6 }) }
  return g } })()
/** half a sandwich, carved out of wood. Fuku's (`old`) has moss on it, Ishi's is new and tidier. It lies flat, about .1 wide. */
export function half(k, old = true) {
  const [crust, inside, leaf] = old ? ['#b98a5b', '#a5764a', '#8d9a5a'] : ['#dba76c', '#c98d50', '#e3c27d']
  for (const [y, c] of [[.004, crust], [.027, crust]]) k.add(wedge(), [0, y, 0], c, { rot: [-PI / 2, 0, 0] })
  k.add(wedge(), [0, .0165, .001], inside, { rot: [-PI / 2, 0, .035], scale: [1.05, 1.05, .62], out: false })
  if (old) for (const [x, z, r] of [[-.03, .012, .011], [-.02, .002, .009], [.034, .016, .008], [.004, -.018, .009]]) k.ball([r, r * .5, r], [x, .042, z], leaf, { out: false, lo })
}
/** a small wooden bear, sitting, in a coat so that he does not catch his death. About .17 high. */
export function bear(k) {
  const fur = '#a8754a', dark = '#8a5c38', coat = '#5f7f9f'
  k.ball([.047, .052, .043], [0, .05, 0], coat); k.ball([.05, .02, .046], [0, .02, .001], coat, { out: false }) // the coat, a little big for him
  k.ball([.039, .036, .035], [0, .12, .004], fur); k.ball([.018, .014, .014], [0, .112, .036], '#d3a679', { out: false }); k.ball([.0065, .005, .005], [0, .119, .048], '#4a3a35', { out: false, lo })
  for (const s of [-1, 1]) {
    k.ball([.014, .014, .009], [s * .029, .149, 0], fur); k.ball([.008, .008, .006], [s * .029, .149, .006], '#d3a679', { out: false, lo })
    k.ball([.0038, .0048, .003], [s * .014, .127, .035], '#4a3a35', { out: false, lo: [8, 6] })
    k.ball([.019, .015, .024], [s * .026, .014, .044], dark); k.ball([.0115, .009, .004], [s * .026, .015, .067], '#d3a679', { out: false, lo })
    k.ball([.015, .03, .016], [s * .046, .062, .014], coat, { rot: [-.5, 0, s * .35] }); k.ball(.0125, [s * .043, .04, .034], fur, { lo })
    k.box([.02, .03, .006], [s * .013, .088, .031], '#e9d3ac', { r: .003, rot: [.5, 0, s * -.5], out: false }) // the collar
  }
  for (const y of [.044, .064]) k.ball([.0045, .0045, .003], [0, y, .044 - (y - .044) * .1], '#f0d79a', { out: false, lo: [8, 6] })
}
/** a jar with glowing moss in it: a bit of day. `lit` puts the moss in the glow mesh. About .1 high. */
export function mossJar(k, lit = true) {
  k.pill([.03, .012], [0, .007, 0], '#b9d6cf', { bevel: .4 })
  for (const [x, y, z, r] of [[0, .026, 0, .024], [-.011, .038, .006, .015], [.012, .036, -.004, .016], [.003, .044, .008, .012], [-.004, .043, -.01, .012]]) k.ball([r, r * .8, r], [x, y, z], lit ? '#bdf2ac' : '#8fd68c', { glow: lit, out: false, lo })
  for (let i = 0; i < 4; i++) { const a = i * PI / 2 + .5; k.box([.005, .054, .0025], [Math.cos(a) * .0295, .038, Math.sin(a) * .0295], '#e4f3ee', { r: .001, rot: [0, PI / 2 - a, 0], out: false }) } // the light on the glass
  k.ring(.0285, .0035, [0, .067, 0], '#d6e9e2', { rot: [PI / 2, 0, 0] }); k.pill([.027, .014], [0, .076, 0], '#d8955a', { bevel: .3 }); k.ring(.0275, .003, [0, .0735, 0], '#c9684f', { rot: [PI / 2, 0, 0], out: false })
}
/** the hat of somebody who was going to be a sailor. Its opening is at 0; about .1 wide. */
export function sailorHat(k) {
  k.pill([.042, .022], [0, .011, 0], '#fffaf0', { bevel: .25 }); k.ball([.052, .02, .05], [0, .026, 0], '#fffaf0'); k.ring(.0425, .004, [0, .01, 0], '#3f5f86', { rot: [PI / 2, 0, 0], out: false })
  k.ball(.0085, [0, .046, 0], '#d9655b', { lo }); for (const s of [-1, 1]) k.box([.009, .036, .003], [s * .007, -.004, -.044], '#3f5f86', { r: .001, rot: [-.15, 0, s * .22], out: false })
}
/** a bowl of the harbour, with a card: his stall's new dish */
export function harbourBowl(k) {
  k.pill([.03, .024], [0, .013, 0], '#4f7f9f', { taper: -.35, bevel: .3 }); k.ring(.0345, .003, [0, .0255, 0], '#f5efe0', { rot: [PI / 2, 0, 0], out: false }); k.pill([.032, .004], [0, .0245, 0], '#f0c98a', { out: false })
  k.ball([.013, .005, .006], [-.008, .028, .006], '#f2907c', { rot: [0, .5, 0], out: false, lo }); k.ball([.008, .004, .008], [.012, .028, -.006], '#7da65a', { out: false, lo }); k.ball([.0085, .0035, .0085], [.009, .0285, .011], '#fff6e0', { out: false, lo }); k.ball(.0038, [.009, .031, .011], '#f4b13e', { out: false, lo: [8, 6] })
}
/** a slate with a picture of the bowl on it and three lines under it */
export function bowlSlate(k) {
  k.box([.112, .132, .01], [0, .066, 0], '#b07a48', { r: .004 }); k.box([.094, .114, .004], [0, .066, .005], '#4c5a58', { r: .002, out: false })
  k.within(at(0, .081, .0095, .74), () => { k.ball([.03, .024, .003], [0, 0, 0], '#f6ecd8', { out: false, lo }); k.box([.07, .03, .008], [0, .018, 0], '#4c5a58', { r: .001, out: false }); k.box([.066, .0045, .002], [0, .003, .002], '#f6ecd8', { r: .001, out: false })
    for (const [x, y] of [[-.013, .014], [.002, .018], [.016, .014]]) k.box([.003, .015, .002], [x, y + .004, .005], '#f6ecd8', { r: .001, rot: [0, 0, Math.sin(x * 90) * .25], out: false }) })
  for (const [y, w] of [[.047, .062], [.036, .046], [.025, .054]]) k.box([w, .0034, .002], [0, y, .0075], '#cfd6cb', { r: .001, out: false })
}
/** her own cup, with the chip in it, on a hook with her name tied to it. It hangs from 0. */
export function hookCup(k) {
  k.box([.05, .016, .008], [0, -.004, -.004], '#8a5f3f', { r: .003 }); k.ring(.008, .0022, [0, -.012, .006], '#c79a4c', { rot: [0, PI / 2, 0], out: false })
  k.within(at(0, -.043, .012, 1, 0, 0, .16), () => {
    k.pill([.021, .034], [0, 0, 0], '#f3e4cb', { taper: -.18, bevel: .3 }); k.pill([.02, .003], [0, .0165, 0], '#8a5a44', { out: false }); k.ring(.0125, .0032, [0, .022, .002], '#f3e4cb', { rot: [0, PI / 2, 0] })
    k.ball([.0062, .006, .004], [.011, .0165, .0175], '#b98a70', { out: false, lo: [8, 6] }); k.ring(.0212, .0022, [0, -.004, 0], '#7f9fc4', { rot: [PI / 2, 0, 0], out: false }) })
  k.box([.03, .017, .002], [.029, -.036, .012], '#fffaf0', { r: .001, rot: [0, 0, -.12] }); for (const [y, w] of [[-.033, .02], [-.038, .014]]) k.box([w, .0018, .001], [.029, y, .0135], '#7a5a48', { r: .0004, rot: [0, 0, -.12], out: false })
}
/** a jar of marmalade. She tells everybody exactly what it is. */
export function marmalade(k) {
  k.pill([.02, .036], [0, .019, 0], '#f0953a', { bevel: .28 }); k.pill([.0205, .008], [0, .034, 0], '#f7e3c0', { out: false, bevel: .4 }); k.pill([.0245, .009], [0, .0425, 0], '#fff3df', { bevel: .45, taper: .16 })
  k.ring(.0185, .0024, [0, .0375, 0], '#d9655b', { rot: [PI / 2, 0, 0], out: false }); k.box([.024, .015, .002], [0, .018, .0205], '#fffaf0', { r: .001, out: false }); k.box([.015, .0018, .001], [0, .02, .022], '#7a5a48', { r: .0004, out: false }); k.box([.01, .0018, .001], [0, .016, .022], '#7a5a48', { r: .0004, out: false })
}
/** the tea she named, chalked on a slate: a sun in a doorway, a letter, or snow at a window */
export function teaSlate(k, tea = 'warm') {
  k.box([.092, .108, .009], [0, .054, 0], '#8a5f3f', { r: .004 }); k.box([.077, .092, .004], [0, .054, .0045], '#53605a', { r: .002, out: false })
  const chalk = '#f7eeda', b = (w, h, x, y, c = chalk, rot = 0) => k.box([w, h, .002], [x, y, .0072], c, { r: .0006, rot: [0, 0, rot], out: false })
  if (tea === 'letter') { b(.044, .0024, 0, .078); b(.044, .0024, 0, .05); b(.0024, .03, -.021, .064); b(.0024, .03, .021, .064); b(.028, .0024, -.0105, .07, chalk, -.55); b(.028, .0024, .0105, .07, chalk, .55); k.ball([.005, .005, .002], [0, .0605, .0085], '#e0675f', { out: false, lo }) }
  else if (tea === 'snow') { for (const x of [-.021, 0, .021]) b(.0024, .036, x, .066); for (const y of [.084, .066, .048]) b(.044, .0024, 0, y); for (const [x, y] of [[-.012, .076], [.008, .079], [.013, .058], [-.008, .056], [-.015, .062], [.006, .071]]) k.ball([.0026, .0026, .0015], [x, y, .008], chalk, { out: false, lo: [8, 6] }) }
  else { b(.0024, .04, -.012, .066); b(.0024, .04, .016, .066); b(.03, .0024, .002, .086); b(.0024, .038, -.006, .066, '#d9a868', .12); k.ball([.007, .007, .002], [.007, .062, .0075], '#f6cd5c', { out: false, lo }); for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; b(.0055, .002, .007 + Math.cos(a) * .011, .062 + Math.sin(a) * .011, '#f6cd5c', a) } }
  for (const [y, w] of [[.034, .05], [.025, .036]]) b(w, .003, 0, y, '#cfd6cb')
}
/** the oldest spoon on the planet, with a very small duck on its handle. It lies along x. */
export function duckSpoon(k, c = '#c9ab7c') { k.ball([.021, .006, .0145], [-.034, .004, 0], c); k.ball([.0155, .003, .0095], [-.034, .0085, 0], '#a88a5e', { out: false, lo }); k.stick([.0038, .062], [.008, .0055, 0], c, { rot: [0, 0, PI / 2] }); k.within(at(.043, .002, 0, .3, PI / 2), () => duck(k, '#b99768', '#b99768')) }
/** a snail, who was asleep */
export function snail(k) { k.ball([.024, .007, .009], [0, .006, 0], '#e8cfa4'); k.ball(.0155, [-.005, .019, 0], '#c98a5c'); k.ring(.009, .0024, [-.005, .019, .0125], '#a86c44', { out: false }); k.ball(.004, [-.005, .019, .0145], '#a86c44', { out: false, lo: [8, 6] }); for (const s of [-1, 1]) k.stick([.0014, .009], [.02, .012, s * .004], '#e8cfa4', { rot: [0, 0, -.5], out: false }) }
/** a beetle, standing very straight */
export function beetle(k) { k.ball([.011, .017, .008], [0, .02, 0], '#4f7f6a'); k.box([.0012, .026, .002], [0, .021, .0078], '#35584b', { r: .0004, out: false }); k.ball([.007, .006, .006], [0, .0385, .001], '#4a3a35', { lo }); for (const s of [-1, 1]) { k.stick([.001, .011], [s * .005, .047, .002], '#4a3a35', { rot: [0, 0, -s * .5], out: false }); for (const y of [.012, .02, .028]) k.stick([.0012, .012], [s * .012, y, .001], '#4a3a35', { rot: [0, 0, s * 1.1], out: false }) } }
/** forty-one acorns, in rows: nine, nine, eight, eight, seven */
export function acorns(k) { [9, 9, 8, 8, 7].forEach((n, r) => { for (let i = 0; i < n; i++) { const x = (i - 4) * .0148 + (r % 2) * .003, z = (r - 2) * .0165, w = Math.sin(i * 7.3 + r * 3.1); k.ball([.0056, .0078, .0056], [x, .008, z], '#c98d50', { lo: [8, 6], rot: [w * .16, 0, w * .12] }); k.ball([.0062, .0036, .0062], [x + w * .001, .0145, z], '#8a5c38', { out: false, lo: [8, 6], rot: [w * .16, 0, w * .12] }) } }) }
/** a moth at rest: its wings hang shut from the shoulders like a folded shawl. Its head is at +y, its back to +z; about .036 long. */
export function mothAtRest(k, c = '#e6d3b1', mark = '#a9835c') {
  for (const s of [-1, 1]) {
    k.cone([.0125, .029], [s * .0062, .0145, 0], c, { n: 3, rot: [0, 0, s * .2], scale: [.0125, .029, .0026] })
    k.box([.0135, .0022, .0016], [s * .0078, .0052, .0022], mark, { r: .0006, rot: [0, 0, s * .2], out: false }); k.ball([.0019, .0019, .0008], [s * .0068, .0118, .0024], mark, { out: false, lo: [8, 6] })
    k.stick([.0007, .0095], [s * .0042, .0375, .001], '#4a3a35', { rot: [0, 0, -s * .75], out: false })
  }
  k.ball([.0052, .0044, .0036], [0, .0285, .0014], '#fff6e2', { lo }); k.ball([.0032, .003, .003], [0, .0332, .0016], mark, { out: false, lo: [8, 6] })
}
/** a leaf big enough to sleep under, lying down: its stalk is at 0 and it reaches along +z, about .26 long */
export function bigLeaf(k) {
  k.ball([.115, .014, .125], [0, .022, .14], '#7fa84f', { rot: [.05, 0, 0] }); for (const s of [-1, 1]) k.ball([.05, .012, .05], [s * .052, .022, .035], '#7fa84f', { out: false })
  k.stick([.0045, .22], [0, .0355, .13], '#c5d58f', { rot: [PI / 2 - .05, 0, 0], out: false }); for (const s of [-1, 1]) for (const [z, l] of [[.06, .075], [.115, .085], [.17, .07]]) k.stick([.0028, l], [s * l * .42, .0345, z + l * .28], '#c5d58f', { rot: [PI / 2 - .05, s * .95, 0], order: 'YXZ', out: false })
  k.stick([.006, .06], [0, .016, -.02], '#9aa95c', { rot: [PI / 2, 0, 0] })
}
/** a slab of loose bark, standing. Its foot is at 0, its back is hollow; it leans over to be looked behind. */
export function looseBark(k) {
  for (const [x, w, h, z, c] of [[-.036, .042, .15, -.006, '#7d5138'], [0, .05, .185, .004, '#8a5c40'], [.037, .04, .158, -.007, '#7d5138']]) k.box([w, h, .018], [x, h / 2, z], c, { r: .006, rot: [0, x * 9, 0] })
  for (const [x, y, h] of [[-.018, .08, .1], [.016, .1, .12], [.04, .07, .07]]) k.box([.004, h, .004], [x, y, .0135 - Math.abs(x) * .16], '#5f3b29', { r: .001, out: false })
  k.ball([.024, .009, .01], [-.02, .176, .004], '#8fae58', { out: false, lo })
}
/** the hollow end of a log that lies along z: it opens at +z, `r` wide. The acorns are inside, in their rows. */
export function hollowLog(k, r = .094) {
  const wall = new THREE.LatheGeometry([[r * .8, -.05], [r * .8, .05], [r * .93, .055], [r, .045], [r * 1.02, -.05]].map(p => new THREE.Vector2(...p)), 18)
  k.add(wall, [0, 0, 0], '#7d5138', { rot: [PI / 2, 0, 0] }); k.ring(r * .88, r * .085, [0, 0, .051], '#d9b07c', { out: false }); k.pill([r * .82, .006], [0, 0, -.047], '#3d2a22', { rot: [PI / 2, 0, 0], out: false })
  k.within(at(0, -r * .62, .012, .8), () => acorns(k))
}
/** a pot of tea in her hands */
export function teapot(k) {
  k.ball([.034, .028, .034], [0, .028, 0], '#8cc084'); k.pill([.018, .008], [0, .054, 0], '#a7d39c', { bevel: .4 }); k.ball(.0062, [0, .061, 0], '#8a5634', { lo })
  k.stick([.0065, .046], [0, .036, .042], '#8cc084', { rot: [.75, 0, 0] }); k.ring(.021, .0048, [0, .034, -.038], '#8a5634', { rot: [0, PI / 2, 0] })
}
