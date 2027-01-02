// The little things on the keepsake shelf, one from each finished story: what they look like in the cottage. Each is drawn round
// 0,0 standing on its board, at most .06 wide and .062 high, in room units. `set` is what she chose in that story.
// She sees these very things when she looks at the shelf (ShelfCard.jsx). Guide: docs/characters/village-stories.md
import * as THREE from 'three'
import { at, duck, half, mossJar } from './models.js'
import { crown, goro, jar, sealed, sock, starButton } from './children.js'
import { PETALS, buckle, doorSign, honey, petal, pot, sheet } from './farm.js'
import { bottle, bucket, herring, paintTin, tag, tin } from './coast.js'

const PI = Math.PI
export const things = {
  // the grey loaf, with the mark she chose
  loaf(k, set) {
    k.puff([.061, .029, .043], [0, .0145, 0], '#bdb7b0', { bulge: .75, belly: .1 }); k.ball([.02, .006, .012], [0, .029, -.002], '#d5d0c8', { out: false })
    if (set.mark === 'thumb') { k.ball([.0085, .0075, .003], [0, .018, .0225], '#7f7974', { out: false, rot: [-.5, 0, 0] }); return }
    const n = set.mark === 'star' ? 5 : 4, dark = '#7f7974'
    k.within(new THREE.Matrix4().makeRotationX(-.5).setPosition(0, .0185, .0215), () => {
      for (let i = 0; i < n; i++) { const a = i / n * PI * 2 + PI / 2; k.ball([.0042, .0062, .0022], [Math.cos(a) * .0066, Math.sin(a) * .0066, 0], dark, { out: false, rot: [0, 0, a - PI / 2], lo: [8, 6] }) }
      k.ball([.0034, .0034, .003], [0, 0, .001], set.mark === 'star' ? dark : '#efd08a', { out: false, lo: [8, 6] }) })
  },
  // Suzu's ribbon, in the colour she chose
  ribbon(k, set) {
    const c = { red: '#e0574f', blue: '#6fa8dc', yellow: '#f4c64a' }[set.colour] || '#e0574f'
    for (const s of [-1, 1]) { k.ball([.0165, .0115, .008], [s * .0165, .037, 0], c, { rot: [0, 0, s * .35] }); k.box([.011, .03, .005], [s * .0095, .017, .001], c, { r: .002, rot: [0, 0, s * .3] }) }
    k.ball(.0068, [0, .036, .004], c)
  },
  // the old peg from her own gate
  peg(k) { k.pill([.0085, .04], [0, .0215, 0], '#d89a5c', { taper: .3, bevel: .2 }); k.pill([.0165, .013], [0, .046, 0], '#c07f43', { bevel: .3 }); k.ball([.004, .009, .003], [.003, .024, .0085], '#a9733f', { out: false, lo: [8, 6] }) },
  // what is left of the candle they lit together, on its saucer
  candle(k) { k.pill([.024, .006], [0, .004, 0], '#f3e4cb', { bevel: .4 }); k.pill([.0125, .024], [0, .018, 0], '#fff3d6', { bevel: .25 }); k.ball([.0042, .0075, .0035], [.0105, .02, .005], '#fff3d6', { out: false, lo: [8, 6] }); k.stick([.0013, .009], [0, .0335, 0], '#4a3a35', { out: false }) },
  // the end of Fuku's wool, in the colour of the edge
  wool(k, set) {
    const c = { sunpetal: '#f3c14e', lavender: '#b9a0dc', moonleaf: '#a9d3cf' }[set.stripe] || '#f3c14e'
    k.ball(.0235, [0, .0235, 0], c)
    for (const [r, x, z] of [[.0195, .5, 0], [.0215, -.4, .5], [.0205, 1.2, -.5]]) k.ring(r, .0024, [0, .0235, 0], '#fff3d6', { rot: [x, z, 0], out: false, scale: [r * 1.13, r * 1.13, r * 1.13] })
    k.stick([.0022, .026], [.022, .0025, .012], c, { rot: [0, .5, PI / 2], out: false })
  },
  // a little dish of sea salt, from the harbour rocks
  salt(k) {
    k.pill([.025, .008], [0, .005, 0], '#4f7f9f', { taper: -.2, bevel: .35 }); k.ring(.0255, .0024, [0, .009, 0], '#f5efe0', { rot: [PI / 2, 0, 0], out: false }); k.ball([.018, .014, .018], [0, .0095, 0], '#fffdf6')
    for (const [x, y, z, s, r] of [[-.006, .021, .008, .0075, .5], [.008, .0195, .006, .0065, 1.1], [.001, .0245, -.002, .007, .2], [-.012, .0155, -.002, .006, .8], [.011, .0145, -.007, .0055, 1.4]]) k.box([s, s, s], [x, y, z], '#ffffff', { r: .0008, rot: [r, r * 1.7, .4], out: false })
  },
  // a bit of day, in a jar that once had plums in it
  mossjar(k) { k.within(at(0, 0, 0, .7), () => mossJar(k, false)) },
  // a moth folded out of paper, with its wings shut like a shawl
  moth(k) {
    const wing = (s, w, c, r) => k.cone([w, .046], [s * .0105, .0255, 0], c, { n: 3, rot: [0, s * .5 + PI, s * r], scale: [w, .046, w * .16] })
    for (const s of [-1, 1]) { wing(s, .021, '#f6ead0', -.3); k.ball([.0038, .0045, .0016], [s * .013, .019, .0042], '#c98d6a', { out: false, lo: [8, 6] }) }
    k.stick([.0042, .034], [0, .028, .003], '#d9b98c'); for (const s of [-1, 1]) k.stick([.0011, .015], [s * .0045, .05, .003], '#8a6a50', { rot: [0, 0, -s * .5], out: false })
  },
  // the jar that never had any marmalade in it
  buttons(k) {
    k.pill([.0195, .036], [0, .019, 0], '#dfe9e4', { bevel: .28 })
    const c = ['#e0675f', '#f4c64a', '#7fa8d6', '#fffaf0', '#8fb76a', '#b9a0dc', '#e9a35c']
    for (let i = 0; i < 15; i++) { const a = i * 2.4, y = .009 + Math.floor(i / 5) * .0095; k.pill([.0062, .0028], [Math.cos(a) * .0178, y, Math.sin(a) * .0178], c[i % 7], { rot: [PI / 2, 0, PI / 2 - a], order: 'ZYX', out: false }) }
    k.pill([.0185, .009], [0, .0415, 0], '#c79a4c', { bevel: .3 })
  },
  // Ishi's half. It doesn't fit the other one; somebody's had a bite
  half(k) { k.within(at(0, .021, -.004, .56, 0, 1.2), () => half(k, false)) },
  // a small tin duck, left foot forward
  duck(k) { k.within(at(0, 0, -.004, .6, -.5), () => duck(k)) },
  // the crown that isn't one, leaning against the back, for when she isn't wearing it
  crown(k) { k.within(at(0, .03, -.004, .4, 0, 1.18), () => crown(k)) },
  // a smaller rock with a belt
  goro(k) { k.within(at(0, 0, 0, .86, -.15), () => goro(k)) },
  // the left one
  sock(k) { k.within(at(0, 0, -.006, .8, -.6), () => sock(k)) },
  // somebody's room, with the door open
  jar(k) { k.within(at(0, 0, 0, .82), () => jar(k, { lid: false })) },
  // from one queen or the other
  seal(k) { k.within(at(0, .002, 0, 1.06, 0, -.16), () => sealed(k)) },
  // a blue button with a star on it, standing up
  star(k) { k.pill([.02, .006], [0, .004, 0], '#d8b07a', { bevel: .4 }); k.within(at(0, .0285, 0, 1, 0, -.12), () => starButton(k, .0205)) },
  // from the boot on the outside of the heel
  buckle(k) { buckle(k) },
  // it has been round at least twice
  petal(k, set) { k.pill([.021, .005], [0, .003, 0], '#6fa39a', { bevel: .4 }); k.ball([.0175, .002, .0175], [0, .0062, 0], '#a9d3cf', { out: false }); k.within(at(0, .017, .002, 1, .5, -1.05), () => petal(k, PETALS[set.petal], 1.02)) },
  // it was good advice
  push(k) { k.within(at(0, .017, 0, .5, 0, -.14), () => doorSign(k)); k.box([.044, .005, .014], [0, .003, .001], '#a9774b', { r: .0015 }) },
  // one line, and it doesn't say who sings it
  song(k) { k.within(at(0, .021, 0, 1, 0, -.2), () => sheet(k, false)); k.stick([.002, .02], [0, .008, -.011], '#a9774b', { rot: [.7, 0, 0], out: false }) },
  // it tastes of clover, and right at the end of her
  honey(k) { honey(k) },
  // empty, and meant to be
  pot(k) { k.within(at(0, 0, -.006, .95), () => pot(k)) },
  // shut: he's got nothing left to ask
  tin(k) { k.within(at(0, 0, 0, 1, .2), () => tin(k)) },
  // used up, being careful
  paint(k) { paintTin(k) },
  // it's carried a mackerel, a flounder and something with spikes
  bucket(k) { k.within(at(0, 0, 0, .64, .3), () => bucket(k)) },
  // it has been all the way round, and it may lie down now
  bottle(k) { k.box([.05, .005, .022], [0, .003, 0], '#a9774b', { r: .002 }); k.within(at(-.001, .0045, 0, .56), () => bottle(k, false)) },
  // the hook was never loose
  tag(k) { k.stick([.0022, .05], [-.021, .025, -.006], '#a9774b'); k.stick([.0022, .03], [-.007, .049, -.006], '#a9774b', { rot: [0, 0, PI / 2] }); k.pill([.014, .005], [-.021, .003, -.006], '#a9774b', { bevel: .4 }); k.within(at(.004, .048, -.003, .98), () => tag(k)) },
  // about the herring, strictly
  herring(k) { herring(k) },
}
/** where its foot hangs on the bath's side wall, and where she stands to look at it: [x, z]. It faces the kitchen side of the room */
export const AT = [.728, .4, -.64], TURN = -PI / 2, STAND = [.55, -.64]
/** a point of the shelf, in the room */
export const inRoom = ([x, y, z]) => [AT[0] - z, AT[1] + y, AT[2] + x]
const T = .009
/** the shelf: 29 places, filled from the top left; `kept` = [[thing, set]…] from the first on. Its foot is at 0, its back at z 0. */
export const SHAPE = { places: 29, cols: 8, rows: 4, w: .068, h: .073, d: .055 }
export const sizeOf = ({ cols, rows, w, h }) => [cols * w + T * 2, rows * h + T * 2]
/** where place i is: the middle of its board */
export const placeAt = (i, { cols, rows, w, h, d } = SHAPE) => [(i % cols - (cols - 1) / 2) * w, rows * h + T - (Math.floor(i / cols) + 1) * h + T / 2, d / 2 + .008]
export function buildShelf(k, kept, shape = SHAPE) {
  const { places, cols, rows, w, h, d } = shape, [W, H] = sizeOf(shape), left = cols * rows - places
  k.box([W, H, .01], [0, H / 2, .005], 'back', { r: .004 })
  for (let r = 0; r <= rows; r++) k.box([W - T, T, d], [0, T / 2 + r * h + (r === rows ? T / 2 : 0), d / 2], 'board', { r: .003 })
  for (const s of [-1, 1]) k.box([T, H, d + .002], [s * (W - T) / 2, H / 2, d / 2], 'side', { r: .003 })
  for (let r = 0; r < rows; r++) for (let c = 1; c < cols; c++) if (r * cols + c <= places) k.box([T * .62, h - T, d - .008], [(c - cols / 2) * w, H - T - (r + .5) * h + T / 2, d / 2 - .003], 'board', { r: .0015, out: false })
  // a jar of dried flowers in the space at the end, so it never looks unfinished
  const x = (cols - left) * w / 2, y = T * 1.1
  k.pill([.013, .022], [x, y + .011, d / 2 + .01], 'jar', { belly: .15, bevel: .3 })
  for (const [dx, r, c] of [[-.012, .42, '#e7a9b5'], [.001, -.04, '#f3d27a'], [.013, -.42, '#c9b3e0']]) { k.stick([.0016, .02], [x + dx * .6, y + .027, d / 2 + .01], '#a8a06a', { rot: [0, 0, r], out: false }); k.ball([.0078, .0068, .0078], [x + dx * 1.25, y + .038, d / 2 + .01], c, { lo: [10, 7] }) }
  kept.slice(0, places).forEach(([thing, set], i) => k.within(new THREE.Matrix4().makeTranslation(...placeAt(i, shape)), () => things[thing]?.(k, set || {})))
}
