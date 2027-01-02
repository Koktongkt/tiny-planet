// The shapes of the lake and harbour stories: the Mayor and the flies he has opinions about, the bow of Gonta's boat with what is
// under the paint, Margaret three times and her bucket, the small sign, Mina's bottle, list and buoy, the floats and their hooks,
// the heron on his reel, and a herring that looks smug. World units, y up, front to +z. Words: letters.js
import { at } from './models.js'
import { letters } from './letters.js'

const PI = Math.PI, lo = [10, 7], tiny = [8, 6], flat = { out: false }
const DARK = '#4a3a35'

// ---------- Jiro ----------
export const THREAD = { red: '#d9655b', cream: '#f5e6c4', blue: '#6fa8dc', yellow: '#f4c64a', green: '#7fb069', brown: '#8a6a50' }
/** a fly, as tied by somebody: two wings and a tail. Jiro's first has one of them on backwards. About .035 long */
export function fly(k, c, { backwards = false, neat = true } = {}) {
  k.ball([.0055, .0055, .0125], [0, 0, 0], c, { lo }); k.ball([.0048, .0048, .0045], [0, .0005, .0125], DARK, { ...flat, lo: tiny })
  for (const s of [-1, 1]) k.ball([.0052, .0016, .0145], [s * .0085, .0062, backwards && s > 0 ? .009 : -.006], neat ? '#fff8e6' : '#e9dcc0', { lo: tiny, rot: [.25, s * (backwards && s > 0 ? 2.5 : -.45), s * .35] })
  for (const r of [-.5, 0, .5]) k.stick([.0009, .016], [r * .006, .001, -.018], c, { rot: [PI / 2, 0, r], ...flat })
  if (!neat) for (const [x, y, r] of [[.004, .006, .9], [-.005, .004, -1.3], [.001, .009, .2]]) k.stick([.0008, .013], [x, y, .002], c, { rot: [.6, 0, r], ...flat }) // ends that should have been cut off
}
/** the Mayor, about .7 from his whiskers to his tail. Nobody has measured him. */
export function mayor(k) {
  const back = '#5f7468', side = '#8aa08c', belly = '#e6dcb8'
  k.ball([.088, .062, .2], [0, 0, -.02], back, { lo: [18, 12] }); k.ball([.078, .05, .19], [0, -.016, -.015], side, { ...flat, lo: [16, 10] }); k.ball([.064, .04, .17], [0, -.032, .005], belly, { ...flat, lo: [16, 10] })
  k.ball([.099, .058, .088], [0, -.002, .145], back, { lo: [18, 12] }); k.ball([.088, .036, .07], [0, -.028, .163], belly, { ...flat, lo: [16, 10] }) // a broad, patient face
  k.ball([.082, .008, .03], [0, -.018, .212], DARK, { ...flat, lo }); k.ball([.084, .014, .03], [0, -.007, .206], back, { ...flat, lo }); k.ball([.08, .013, .028], [0, -.031, .204], belly, { ...flat, lo })
  for (const s of [-1, 1]) {
    k.ball([.014, .014, .012], [s * .07, .03, .17], '#f5e9c0', { lo }); k.ball([.0085, .009, .006], [s * .075, .033, .178], DARK, { ...flat, lo: tiny }); k.ball([.0025, .0025, .002], [s * .0755, .037, .183], '#fffdf6', { ...flat, lo: tiny })
    k.ball([.016, .006, .012], [s * .068, .043, .166], back, { ...flat, lo: tiny, rot: [0, 0, s * -.35] }) // heavy lids: he has seen it all
    for (const [x, z, a, l] of [[.075, .2, .75, .15], [.045, .212, .32, .1]]) for (let i = 0; i < 3; i++) { const u = (i + .5) / 3; k.stick([.0042 - i * .0011, l / 3 + .008], [s * (x + Math.sin(a + i * .28) * l * u), -.014 - .02 * u * u, z + Math.cos(a + i * .28) * l * u], '#e9dcb4', { rot: [PI / 2, s * -(a + i * .28), 0], order: 'YXZ', ...flat }) }
    k.ball([.052, .007, .034], [s * .105, -.03, .075], side, { lo, rot: [0, s * .55, s * -.3] })
  }
  k.ball([.007, .04, .045], [0, .062, -.01], side, { lo, rot: [-.35, 0, 0] })
  for (const [x, z, r] of [[-.03, .05, .013], [.034, -.01, .016], [-.02, -.09, .012], [.018, .11, .01], [.012, -.15, .01]]) k.ball([r, .004, r * 1.3], [x, .0605 - Math.abs(x) * .18 - Math.max(0, -z - .08) * .2, z], '#4f6359', { ...flat, lo: tiny })
  k.within(at(.08, -.012, .2, 1.05, -1.1), () => fly(k, THREAD.brown, { backwards: true }))
}
/** the rest of him, from where it joins on at 0. It's in no hurry */
export function mayorTail(k) {
  const back = '#5f7468', side = '#8aa08c'
  k.ball([.034, .036, .08], [0, .002, -.05], back, { lo: [14, 9] }); for (const s of [-1, 1]) k.ball([.01, .03, .07], [0, s * .022 + .004, -.135], side, { lo, rot: [s * .45, 0, 0] })
}
/** the other fly, at the other corner of his mouth, once somebody has tied it */
export const MOUTH = [-.08, -.012, .2, 1.05, 1.1]
export const mine = (k, c) => fly(k, THREAD[c] || THREAD.red, { neat: false })
/** the tin. `open`: with the three that are left in it */
export function tin(k, left) {
  k.box([.056, .02, .038], [0, .011, 0], '#7fa39b', { r: .005 })
  if (!left) { k.box([.058, .008, .04], [0, .0245, 0], '#96b8b0', { r: .004 }); k.box([.03, .0016, .018], [0, .0292, 0], '#f5e6c4', { r: .003, ...flat }); k.within(at(0, .0325, 0, .62, 1.2), () => fly(k, THREAD.red)); return }
  k.box([.05, .004, .032], [0, .0205, 0], '#f5e6c4', { r: .002, ...flat }); k.box([.058, .04, .006], [0, .036, -.022], '#96b8b0', { r: .003, rot: [-.3, 0, 0] })
  left.forEach((c, i) => k.within(at((i - (left.length - 1) / 2) * .016, .025, .002, .85, 0), () => fly(k, THREAD[c])))
}

// ---------- Gonta ----------
/** the coats on the bow, the newest first; once they are rubbed through, the first word he ever painted */
export const COATS = ['#c8503c', '#6d9a5f', '#4f83a8', '#f4ead2']
export const NAME = { rust: '#b5533c', teal: '#2f8f8a', cream: '#f0dcae' }
/** the board at the bow, .2 by .125: `rubbed` coats gone in the middle; `word`: how many letters of OHARU there are; `under`: the
 *  colour of the other name; `gull`: Gerald has walked across it */
export function bow(k, { rubbed = 0, word = 0, under, gull } = {}) {
  k.box([.204, .128, .008], [0, 0, 0], COATS[0], { r: .004 })
  for (let i = 1; i <= Math.min(rubbed, 3); i++) { const w = .19 - i * .012, h = .112 - i * .011; k.ball([w / 2, h / 2, .0035], [Math.sin(i * 2) * .004, Math.cos(i * 3) * .003, .0025 + i * .0009], COATS[i], { ...flat, lo: [22, 8] }); k.ball([w * .36, h * .36, .0035], [w * .16 * (i % 2 ? 1 : -1), h * .15, .0025 + i * .0009], COATS[i], { ...flat, lo }) }
  if (rubbed >= 4) k.box([.19, .114, .004], [0, 0, .0038], COATS[3], { r: .012, ...flat })
  if (word) letters(k, 'OHARU'.slice(0, word).padEnd(5, ' '), { x: word < 5 ? (word - 5) * .008 : 0, y: under ? .002 : -.02, z: .0075, h: .042, c: '#37566b', thick: .2 })
  if (under) letters(k, 'BISCUIT', { y: -.046, z: .0075, h: .03, c: under === 'cream' ? '#c9a45c' : NAME[under], thick: .2 })
  if (gull) for (let i = 0; i < 6; i++) k.within(at(-.075 + i * .029, -.014 + (i % 2) * .018, .0082, 1, 0, 0, -1.25 + (i % 2) * .15), () => { for (const a of [-.55, 0, .55]) k.box([.0016, .0115, .0012], [Math.sin(a) * .005, Math.cos(a) * .005, 0], '#e9b45a', { r: 0, ...flat, rot: [0, 0, -a] }) })
}
/** the last of thirty tins */
export function paintTin(k) {
  k.pill([.0195, .034], [0, .018, 0], '#cfd4cf', { bevel: .1 }); k.ring(.0195, .0022, [0, .0345, 0], '#aeb5b0', { rot: [PI / 2, 0, 0], ...flat }); k.pill([.0165, .002], [0, .0345, 0], '#8b938e', flat)
  for (const [a, h] of [[.3, .018], [.9, .011], [1.6, .022], [-.5, .009]]) k.ball([.0042, h * .6, .002], [Math.sin(a) * .0195, .034 - h * .5, Math.cos(a) * .0195], COATS[0], { ...flat, lo: tiny, rot: [0, a, 0] })
  k.stick([.0026, .05], [.006, .037, .002], '#d8a262', { rot: [0, 0, -.55] }); k.ball([.006, .009, .004], [-.008, .0225, .002], COATS[0], { ...flat, lo: tiny, rot: [0, 0, -.55] })
}

// ---------- Oharu ----------
/** Margaret, lying along x and looking up. She's a mackerel, a flounder, and something with spikes */
export function margaret(k, kind) {
  if (kind === 'flounder') {
    k.ball([.05, .0095, .034], [0, .01, 0], '#a98660', { lo: [16, 9] }); k.ball([.058, .0035, .041], [-.002, .0085, 0], '#c4a27a', { ...flat, lo: [16, 8] }); k.cone([.022, .026], [-.062, .0095, 0], '#c4a27a', { n: 4, rot: [0, 0, -PI / 2], scale: [.022, .026, .005] })
    for (const [x, z, r] of [[-.02, .012, .006], [.004, -.014, .005], [-.03, -.008, .004], [.012, .012, .0045]]) k.ball([r, .0015, r], [x, .0188, z], '#7e6144', { ...flat, lo: tiny })
    for (const z of [-.007, .0075]) { k.ball([.0068, .0068, .0062], [.032, .0205, z], '#fffaf0', { lo }); k.ball([.0036, .003, .0036], [.033, .0265, z], DARK, { ...flat, lo: tiny }) } // both on the same side
    return
  }
  if (kind === 'puffer') {
    k.ball([.036, .034, .034], [0, .035, 0], '#e9c877', { lo: [16, 12] }); k.ball([.033, .025, .031], [0, .025, 0], '#fff3d6', { ...flat, lo: [14, 10] })
    for (let i = 0; i < 26; i++) { const y = 1 - (i + .5) / 13 * .78, a = i * 2.4, r = Math.sqrt(1 - y * y); k.cone([.0028, .013], [Math.cos(a) * r * .039, .035 + y * .037, Math.sin(a) * r * .037], '#c99a4c', { n: 5, rot: [Math.sin(a) * Math.acos(y), 0, -Math.cos(a) * Math.acos(y)], out: false }) }
    for (const s of [-1, 1]) { k.ball([.0085, .0085, .0075], [.021, .053, s * .0145], '#fffaf0', { lo }); k.ball([.0045, .004, .0045], [.023, .0605, s * .0155], DARK, { ...flat, lo: tiny }); k.stick([.0016, .012], [.021, .064, s * .012], '#8a6a3c', { rot: [PI / 2, 0, s * .5], ...flat }); k.ball([.011, .003, .008], [-.004, .034, s * .037], '#f0b45e', { ...flat, lo: tiny, rot: [s * .5, 0, 0] }) }
    k.ring(.0045, .002, [.035, .037, 0], '#d98b6a', { rot: [0, PI / 2, 0], ...flat }); k.cone([.014, .018], [-.041, .036, 0], '#f0b45e', { n: 4, rot: [0, 0, -PI / 2], scale: [.014, .018, .004] }); return
  }
  k.ball([.05, .0165, .0135], [0, .0165, 0], '#5c87a0', { lo: [16, 10] }); k.ball([.047, .0125, .013], [.001, .0115, 0], '#eef1e6', { ...flat, lo: [14, 9] })
  for (let i = 0; i < 6; i++) k.ball([.0024, .0075, .0108], [-.03 + i * .0105, .0265 - Math.abs(i - 3) * .0009, 0], '#37566b', { ...flat, lo: tiny, rot: [0, 0, .25] })
  for (const s of [-1, 1]) { k.ball([.0062, .0062, .004], [.034, .0205, s * .0098], '#fffaf0', { lo: tiny }); k.ball([.0032, .0034, .002], [.0345, .0232, s * .013], DARK, { ...flat, lo: tiny }); k.cone([.008, .02], [-.0585, .0165 + s * .007, 0], '#5c87a0', { n: 4, rot: [0, 0, PI / 2 + s * .5], scale: [.008, .02, .003] }) }
  k.cone([.0065, .012], [-.004, .034, 0], '#37566b', { n: 4, rot: [0, 0, .6], scale: [.0065, .012, .002] })
}
/** a small bucket with somebody looking out of it */
export function bucket(k, who) {
  k.pill([.034, .052], [0, .027, 0], '#a9c6c9', { bevel: .1, taper: -.18 }); k.ring(.0385, .0032, [0, .053, 0], '#7fa3a8', { rot: [PI / 2, 0, 0] }); k.ring(.036, .002, [0, .02, 0], '#7fa3a8', { rot: [PI / 2, 0, 0], ...flat })
  k.pill([.0345, .003], [0, .0485, 0], '#8fd0cf', flat)
  for (let i = 0; i < 7; i++) { const a = PI * (i + .5) / 7; k.stick([.0017, .0205], [Math.cos(a) * .04, .053 + Math.sin(a) * .037, 0], '#6d5748', { rot: [0, 0, a], ...flat }) }
  k.stick([.0038, .026], [0, .0905, 0], '#d8955a', { rot: [0, 0, PI / 2] })
  if (who) k.within(at(0, .034, 0, who === 'flounder' ? .62 : .72, 0, 0, who === 'puffer' ? .2 : .62), () => margaret(k, who))
}
/** the sign by the end tray. It leans, as if it would rather be behind the scales */
export function goesHome(k) {
  k.within(at(0, .002, 0, 1, .18, -.12, -.09), () => {
    k.stick([.0035, .03], [-.04, .012, -.004], '#a9774b'); k.stick([.0035, .03], [.04, .012, -.004], '#a9774b')
    k.box([.128, .07, .007], [0, .055, 0], '#c99a5f', { r: .004 }); k.box([.118, .06, .003], [0, .055, .004], '#fff6e0', { r: .002, ...flat })
    letters(k, 'ONE GOES', { y: .067, z: .0062, h: .0125, c: '#37566b', gap: 1.3 }); letters(k, 'HOME', { y: .0505, z: .0062, h: .0125, c: '#c2563f', gap: 1.3 }); letters(k, 'EVERY DAY', { y: .0335, z: .0062, h: .0115, c: '#37566b', gap: 1.3 })
    k.within(at(.043, .056, .0075, .22, 0, 0, .5), () => margaret(k, 'mackerel'))
  })
}

// ---------- Mina ----------
/** the bottle, lying on its side, its neck to +x. `note`: with a letter in it */
export function bottle(k, note = true) {
  const glass = '#9fd0c0'
  k.pill([.0185, .058], [-.01, .0185, 0], glass, { rot: [0, 0, PI / 2], bevel: .35 }); k.stick([.0085, .026], [.03, .0185, 0], glass, { rot: [0, 0, PI / 2] }); k.ring(.0092, .0026, [.041, .0185, 0], '#7fb5a5', { rot: [0, PI / 2, 0], ...flat }); k.pill([.0072, .014], [.048, .0185, 0], '#c99a6a', { rot: [0, 0, PI / 2], bevel: .3 })
  k.box([.034, .0035, .0035], [-.008, .0325, .009], '#e4f6ee', { r: .0015, ...flat })
  if (note) { k.pill([.0088, .04], [-.01, .0195, .0102], '#fff3d6', { rot: [0, 0, PI / 2], bevel: .1, ...flat }); k.ring(.0092, .0016, [-.008, .0195, .0102], '#d9655b', { rot: [0, PI / 2, 0], ...flat }) }
}
/** the third buoy: Nagi's float, and a bell on it */
export function bellBuoy(k) {
  k.ball([.1, .075, .1], [0, .035, 0], '#f4c64a', { lo: [18, 12] }); k.ring(.099, .011, [0, .045, 0], '#fff3d6', { rot: [PI / 2, 0, 0] }); k.pill([.05, .02], [0, .104, 0], '#d8955a', { bevel: .3 })
  for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4; k.stick([.0068, .17], [Math.cos(a) * .034, .188, Math.sin(a) * .034], '#a9774b', { rot: [-Math.sin(a) * .13, 0, Math.cos(a) * .13] }) }
  k.cone([.042, .035], [0, .292, 0], '#d9655b', { n: 14 }); k.ball(.0085, [0, .314, 0], '#fff3d6', { lo: tiny }); k.ring(.027, .004, [0, .2, 0], '#a9774b', { rot: [PI / 2, 0, 0], ...flat })
}
/** it hangs in the buoy's frame, from its top at 0 */
export function bell(k) { k.pill([.016, .01], [0, -.012, 0], '#e2b659', { bevel: .6 }); k.pill([.0205, .026], [0, -.026, 0], '#e9c267', { bevel: .5, taper: -.25 }); k.ring(.0235, .0032, [0, -.039, 0], '#c9953f', { rot: [PI / 2, 0, 0], ...flat }); k.ball(.0062, [0, -.044, 0], '#8a6a3c', { ...flat, lo: tiny }) }
/** Mina's list, on a board by the pier, and the two letters with the same T. About .5 high */
export function list(k, sound) {
  for (const s of [-1, 1]) k.stick([.0125, .5], [s * .142, .25, -.012], '#8b6646')
  k.box([.33, .25, .016], [0, .345, 0], '#b08758', { r: .006 }); for (const y of [.27, .345, .42]) k.box([.326, .003, .002], [0, y, .0085], '#8b6646', { r: 0, ...flat }); k.box([.35, .018, .05], [0, .48, .004], '#64513d', { r: .005 })
  k.within(at(-.045, .345, .011, 1, 0, 0, .02), () => {
    k.box([.2, .205, .003], [0, 0, 0], '#fff8e6', { r: .002 })
    letters(k, '1. THE OTHER SIDE.', { y: .07, z: .0028, h: .0145, c: '#37566b', gap: 1.1, deep: .001 }); letters(k, '(TAKE SOMEBODY.)', { y: .049, z: .0028, h: .0128, c: '#c2563f', gap: 1.1, deep: .001 })
    for (const [y, w, x] of [[.026, .13, -.02], [.008, .15, -.01], [-.01, .11, -.03]]) { k.box([w, .0035, .001], [x, y, .0024], '#9a8a7a', { r: 0, ...flat }); k.box([.009, .009, .001], [-.089, y, .0024], '#7fb069', { r: 0, ...flat, rot: [0, 0, .1] }) }
    letters(k, '2. PAST THE BUOY:', { y: -.04, z: .0028, h: .0125, c: '#37566b', gap: 1.1, deep: .001 }); letters(k, { party: 'AFTER A PARTY', snow: 'LIKE SNOW', listening: 'SOMEBODY LISTENS' }[sound] || 'LIKE SNOW', { y: -.061, z: .0028, h: .0125, c: '#c2563f', gap: 1.1, deep: .001 })
  })
  for (const [y, r, heart] of [[.39, -.09, true], [.297, .07, false]]) k.within(at(.112, y, .012, 1, 0, 0, r), () => { k.box([.075, .056, .003], [0, 0, 0], '#f7ead2', { r: .002 }); letters(k, 'T', { x: -.02, y: .002, z: .0028, h: .018, c: DARK, thick: .26, deep: .0016 }); for (const [dy, w] of [[.009, .034], [-.007, .055], [-.016, .04]]) k.box([w, .0025, .001], [dy > 0 ? .014 : 0, dy, .0024], '#9a8a7a', { r: 0, ...flat }); if (heart) k.within(at(.023, -.016, .0026, .5), () => { for (const s of [-1, 1]) k.ball([.006, .006, .0015], [s * .0045, .003, 0], '#d9655b', { ...flat, lo: tiny }); k.cone([.0095, .012], [0, -.0055, 0], '#d9655b', { n: 3, rot: [0, 0, PI], scale: [.0095, .012, .0015], out: false }) }); k.ball([.0045, .0045, .004], [0, .023, .003], '#d9655b', { ...flat, lo: tiny }) })
}

// ---------- Nagi ----------
const GROOVE = '#f2c33d'
/** a float, hanging by its line from 0. `plain`: brown cork with a row of scratches, and yellow down in the groove */
export function float(k, [top, band, foot] = ['#d9655b', '#fff3d6', '#37566b'], { plain = false, front = true } = {}) {
  k.stick([.0011, .024], [0, -.01, 0], '#e7bf80', flat); k.stick([.003, .078], [0, -.056, 0], '#a9774b')
  k.ball([.0205, .03, .0205], [0, -.055, 0], top, { lo: [14, 11] }); if (!plain) { k.pill([.0208, .014], [0, -.055, 0], band, { bevel: .2, ...flat }); k.ball([.0165, .0155, .0165], [0, -.0712, 0], foot, { ...flat, lo }) }
  k.ring(.0125, .0022, [0, -.031, 0], plain ? GROOVE : band, { rot: [PI / 2, 0, 0], ...flat })
  if (plain) for (let r = 0; r < 3; r++) for (let i = 0; i < 9 - r * 2; i++) { const a = -.9 + i * .225 + r * .2, y = -.061 - r * .0075, w = .0208 * Math.sqrt(1 - ((y + .055) / .031) ** 2); k.box([.0009, .0052, .0012], [Math.sin(a) * w, y, Math.cos(a) * w], '#6f4f37', { r: 0, ...flat, rot: [0, a, 0] }) }
  else if (front) for (const s of [-1, 1]) k.ball([.0019, .0024, .0012], [s * .0062, -.053, .0202], DARK, { ...flat, lo: tiny }) // every float has got a front
}
export const CORK = ['#b98a5b', '#b98a5b', '#b98a5b']
/** the rail of hooks by the tackle stall, .5 long: `full`: the old one is home; `mine`: the colours of hers, and a tag by it */
export const HOOKS = [-.21, -.14, -.07, 0, .07, .14, .21]
export function hooks(k, { full = false, mine = null, heron = true } = {}) {
  k.box([.5, .05, .016], [0, 0, 0], '#8b6646', { r: .006 }); k.box([.49, .006, .003], [0, .018, .0085], '#b08758', { r: .001, ...flat })
  const paint = [['#d9655b', '#fff3d6', '#37566b'], ['#7fb069', '#fff3d6', '#d8955a'], null, ['#6fa8dc', '#f4c64a', '#37566b'], ['#e9a35c', '#fff3d6', '#4f8f8a']]
  HOOKS.forEach((x, i) => {
    k.stick([.0032, .02], [x, -.006, .014], '#5f5a55', { rot: [PI / 2, 0, 0], ...flat }); k.ball(.0042, [x, -.006, .025], '#5f5a55', { ...flat, lo: tiny })
    const p = i < 5 ? paint[i] : i === 5 ? mine : null; if (i < 5 && !p && !heron) return
    if (p) k.within(at(x, -.006, .024, .92, Math.sin(i * 3) * .3), () => float(k, p)); if (i === 6 && full) k.within(at(x, -.006, .024, .92, .15), () => float(k, CORK, { plain: true }))
  })
  if (mine) { k.box([.046, .02, .003], [HOOKS[5], .0375, .006], '#fff3d6', { r: .002 }); k.ball([.0045, .0045, .0015], [HOOKS[5], .0375, .0082], '#d9655b', { ...flat, lo: tiny }) }
  if (!full) k.within(at(HOOKS[6], -.006, .027, 1), () => tag(k))
}
/** it says LOOSE. It never was. It hangs from 0 */
export function tag(k) {
  k.stick([.0009, .012], [0, -.005, 0], '#e7bf80', flat); k.box([.05, .026, .0035], [0, -.0235, 0], '#f0dcae', { r: .003 }); k.ring(.0032, .0012, [0, -.0135, .002], '#b5793a', flat); letters(k, 'LOOSE', { y: -.0315, z: .0024, h: .0115, c: '#7a4a38', gap: 1.2, deep: .001 })
}
/** the heron who was lent one, and won't discuss it. He stands on a reel; `foot`: on the float too. About .5 high */
export function heron(k) {
  const grey = '#8fa3b0', pale = '#e9ecea', dark = '#4f5f70', leg = '#d9b060'
  k.pill([.052, .03], [0, .016, 0], '#a9774b', { bevel: .15 }); k.pill([.034, .05], [0, .03, 0], '#d8a262', { bevel: .1, ...flat }); k.pill([.052, .012], [0, .052, 0], '#a9774b', { bevel: .15 }); k.stick([.004, .03], [.052, .034, 0], '#5f5a55', { rot: [0, 0, PI / 2], ...flat })
  k.stick([.0055, .17], [-.014, .14, 0], leg); k.ball([.018, .005, .024], [-.014, .061, .008], leg, { ...flat, lo: tiny })
  k.ball([.056, .052, .095], [0, .262, -.02], grey, { lo: [16, 11], rot: [-.35, 0, 0] }); k.ball([.036, .04, .05], [0, .262, .045], pale, { ...flat, lo }); for (const s of [-1, 1]) k.ball([.014, .038, .085], [s * .048, .262, -.035], dark, { lo, rot: [-.4, s * .12, 0] })
  k.cone([.026, .06], [0, .215, -.118], dark, { rot: [-2.1, 0, 0], n: 8 })
}
/** his neck and head on their own, from the root of the neck at 0, so that he can look at things */
export function heronHead(k) {
  const pale = '#eef0ec', pts = [[0, 0], [.03, .035], [.034, .07], [.012, .1], [-.004, .13], [.004, .16], [.022, .178]]
  for (let i = 1; i < pts.length; i++) { const [z0, y0] = pts[i - 1], [z1, y1] = pts[i], l = Math.hypot(z1 - z0, y1 - y0); k.stick([.0165 - i * .0011, l + .012], [0, (y0 + y1) / 2, (z0 + z1) / 2], pale, { rot: [Math.atan2(z1 - z0, y1 - y0), 0, 0] }) }
  k.ball([.019, .0175, .029], [0, .186, .034], pale, { lo }); k.ball([.0135, .008, .027], [0, .2, .024], '#3f4a5a', { ...flat, lo }); k.cone([.0105, .085], [0, .183, .098], '#e9b04f', { rot: [PI / 2, 0, 0], n: 8 })
  for (const s of [-1, 1]) { k.ball([.0045, .0045, .0028], [s * .0172, .19, .044], '#f4d98a', { ...flat, lo: tiny }); k.ball([.0024, .0026, .002], [s * .0192, .19, .0455], DARK, { ...flat, lo: tiny }); k.stick([.0022, .06], [s * .006, .196, -.022], '#3f4a5a', { rot: [PI / 2 - .25, 0, s * .12], ...flat }) }
}
/** the leg he isn't using, from his knee at 0 */
export function heronFoot(k) { k.stick([.0055, .075], [0, -.03, .012], '#d9b060', { rot: [-.35, 0, 0] }); k.ball([.016, .005, .022], [0, -.066, .032], '#d9b060', { ...flat, lo: tiny }) }

// ---------- Mio ----------
/** a note, as it floats along behind her. `soup`: it went past Sachi's */
export function note(k, c = '#5f8fb5', two = false) {
  k.ball([.013, .0098, .0055], [0, 0, 0], c, { lo, rot: [0, 0, .4] }); k.stick([.0024, .045], [.0108, .024, 0], c)
  if (!two) { k.ball([.009, .0042, .002], [.0175, .041, 0], c, { ...flat, lo: tiny, rot: [0, 0, -.7] }); return }
  k.ball([.013, .0098, .0055], [.034, .002, 0], c, { lo, rot: [0, 0, .4] }); k.stick([.0024, .045], [.0448, .026, 0], c); k.box([.037, .0075, .0035], [.0278, .0475, 0], c, { r: .001, rot: [0, 0, .06] })
}
/** the herring that Jiro was asked about. Made of tin, and pleased with itself. It stands on its dish */
export function herring(k) {
  k.pill([.024, .005], [0, .003, 0], '#a9774b', { bevel: .4 }); k.stick([.0024, .016], [0, .012, 0], '#8b938e', flat)
  k.within(at(0, .0305, 0, 1, 0, 0, .12), () => {
    k.ball([.0265, .0125, .0078], [0, 0, 0], '#8fb0c4', { lo: [14, 9] }); k.ball([.024, .0085, .0074], [.001, -.0035, 0], '#e9eef0', { ...flat, lo }); for (const s of [-1, 1]) k.cone([.0052, .0135], [-.0305, s * .0058, 0], '#8fb0c4', { n: 4, rot: [0, 0, PI / 2 + s * .6], scale: [.0052, .0135, .002] })
    k.ball([.0038, .0038, .002], [.0155, .0026, .0062], '#fffaf0', { ...flat, lo: tiny }); k.ball([.002, .0021, .0012], [.0162, .0021, .0078], DARK, { ...flat, lo: tiny }); k.box([.0075, .0016, .0016], [.0156, .0056, .0074], '#5f7f94', { r: 0, ...flat, rot: [0, 0, -.18] }) // one eyelid, half down
    k.box([.0078, .0013, .0015], [.0205, -.0044, .006], DARK, { r: 0, ...flat, rot: [0, .35, .5] }); k.cone([.0045, .0075], [-.002, .0135, 0], '#6f93a8', { n: 4, rot: [0, 0, .5], scale: [.0045, .0075, .0015] })
  })
}
