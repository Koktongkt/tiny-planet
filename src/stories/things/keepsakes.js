// The little things on the keepsake shelf, one from each finished story: what they look like in the cottage. Each is drawn round
// 0,0 standing on its board, at most .06 wide and .062 high, in room units. `set` is what she chose in that story.
// She sees these very things when she looks at the shelf (ShelfCard.jsx). Guide: docs/characters/village-stories.md
import * as THREE from 'three'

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
