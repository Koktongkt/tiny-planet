// The apple orchard's own pieces (docs/orchard.md): round and square hay bales, the split-rail fence, a basket and a crate of apples, a
// picking ladder and windfalls. Room units, front = +z, base on y = 0.
import * as THREE from 'three'
import { defineProp } from '../kit.js'
import { appleFruit } from '../../art/trees/apple.js'

const PI = Math.PI, TAGS = ['outdoor']
const HAY = { hay: '#ecca72', hay2: '#d9ae52', swirl: '#c79a45', twine: '#a9794a' }
const APPLE = { apple: '#e2554a', blush: '#ee8557', stem: '#7a5236', sprig: '#a5cf5c' }
const WOOD = { wood: '#b98a63', wood2: '#a97a55', cut: '#ebcf9f' }
const prop = (id, name, size, pal, build) => defineProp(id, { name, size, tags: TAGS, pal, fit: true, opts: { shadow: false } }, build)
// a straw or a length of the rolled end: too thin to need the round ends of a stick, which cost ten times as much
const STRAW = new THREE.CylinderGeometry(1, 1, 1, 5, 1)
const straw = (k, r, h, pos, name, o) => k.add(STRAW, pos, name, { ...o, scale: [r, h, r], out: false })
const DRUM = new THREE.LatheGeometry([[0, -.5], [.8, -.5], [.95, -.46], [1, -.36], [1, .36], [.95, .46], [.8, .5], [0, .5]].map(p => new THREE.Vector2(...p)), 22)
// loose straws poking out round the foot
const straws = (k, w, d, n = 14) => { for (let i = 0; i < n; i++) { const a = i * 2.4; straw(k, .0042, .07 + .03 * Math.sin(i * 5), [Math.sin(a) * w, .012, Math.cos(a) * d], i % 2 ? 'hay' : 'hay2', { rot: [PI / 2 - .12, a + Math.sin(i * 3), 0], order: 'YXZ' }) } }

prop('hayRound', 'Round hay bale', [.4, .42, .42], HAY, k => {
  const r = .2, w = .27
  k.add(DRUM, [0, r * .97, 0], 'hay', { scale: [r, w, r], rot: [0, 0, PI / 2], hi: .14, shade: .2 })
  for (const s of [1, -1]) { let px, py // the rolled end: one spiral of short straws
    for (let i = 0; i <= 44; i++) { const a = i * .44, q = .01 + i * .0037, x = Math.sin(a) * q, y = Math.cos(a) * q
      if (i) { const L = Math.hypot(x - px, y - py); straw(k, .0042, L + .004, [s * w * .503, r * .97 + (y + py) / 2, (x + px) / 2], 'swirl', { rot: [Math.atan2(x - px, y - py), 0, 0] }) }
      px = x; py = y } }
  for (const x of [-.07, .07]) k.ring(r * 1.005, .006, [x, r * .97, 0], 'twine', { rot: [0, PI / 2, 0], out: false })
  for (let i = 0; i < 16; i++) { const a = i * 1.9; straw(k, .004, .06, [((i * .37) % 1 - .5) * w * .8, r * .97 + Math.cos(a) * r, Math.sin(a) * r], 'hay2', { rot: [a, 0, 1.1 + Math.sin(i)] }) }
  straws(k, .19, .15)
})
prop('haySquare', 'Hay bale', [.34, .18, .2], HAY, k => {
  k.box([.32, .165, .19], [0, .085, 0], 'hay', { r: .035, hi: .14, shade: .16 })
  for (const x of [-.08, .08]) k.box([.011, .172, .197], [x, .085, 0], 'twine', { r: .005, seg: 1, out: false })
  for (let i = 0; i < 18; i++) straw(k, .0038, .055, [((i * .37) % 1 - .5) * .27, .03 + ((i * .61) % 1) * .12, (i % 2 ? 1 : -1) * .096], 'hay2', { rot: [0, 0, PI / 2 + Math.sin(i * 3) * .5] })
  straws(k, .18, .11, 10)
})
/** one bay of split rails, from post to post along x; `end` adds the closing post */
prop('railBay', 'Split-rail fence', [.66, .3, .08], WOOD, (k, o) => {
  const post = x => { k.pill([.028, .29], [x, .14, 0], 'wood2', { bevel: .2, seg: 10 }); k.dome([.026, .02, .026], [x, .28, 0], 'cut', { out: false }) }
  post(-.31); if (o.end) post(.31)
  for (const [y, tilt] of [[.105, .035], [.205, -.03]]) k.stick([.0185, .66], [0, y, .018], 'wood', { rot: [0, 0, PI / 2 + tilt] })
})
prop('appleBasket', 'Basket of apples', [.22, .2, .22], { ...APPLE, weave: '#d3a05f', weave2: '#b98348' }, k => {
  for (let i = 0; i < 4; i++) k.ring(.074 + i * .0075, .0135, [0, .02 + i * .024, 0], i % 2 ? 'weave2' : 'weave', { rot: [PI / 2, 0, 0] })
  k.pill([.078, .08], [0, .045, 0], 'weave', { bevel: .1, seg: 14, out: false }); k.ring(.103, .013, [0, .115, 0], 'weave', { rot: [PI / 2, 0, 0] })
  k.add(new THREE.TorusGeometry(1, .1, 7, 16, PI), [0, .112, 0], 'weave2', { scale: [.102, .11, .102] })
  for (let i = 0; i < 6; i++) { const a = i * 1.257, c = i === 5; appleFruit(k, [c ? 0 : Math.sin(a) * .054, c ? .155 : .124, c ? 0 : Math.cos(a) * .054], .037, { tier: 0 }, i) }
})
prop('appleCrate', 'Crate of apples', [.3, .17, .2], { ...APPLE, ...WOOD }, k => {
  for (const z of [-.085, .085]) for (const y of [.035, .095]) k.box([.27, .045, .014], [0, y, z], y < .05 ? 'wood2' : 'wood', { r: .006 })
  for (const x of [-.13, .13]) { for (const y of [.035, .095]) k.box([.014, .045, .16], [x, y, 0], 'wood', { r: .006 }) }
  k.box([.25, .012, .16], [0, .012, 0], 'wood2', { r: .004, out: false })
  let n = 0; for (const z of [-.043, .043]) for (const x of [-.09, -.03, .03, .09]) appleFruit(k, [x, .115 + .008 * Math.sin(n * 3), z], .039, { tier: 0 }, n++)
  appleFruit(k, [-.03, .165, 0], .037, { tier: 0 }, 1); appleFruit(k, [.045, .163, .005], .036, { tier: 0 }, 2)
})
prop('pickLadder', 'Picking ladder', [.26, .62, .3], WOOD, k => {
  const lean = .22, at = t => [t * .6 * Math.cos(lean), -t * .6 * Math.sin(lean)]
  for (const s of [1, -1]) k.stick([.013, .62], [s * (.1 - .02), .3 * Math.cos(lean), .06 - .3 * Math.sin(lean)], 'wood', { rot: [-lean, 0, s * .06] })
  for (let i = 0; i < 5; i++) { const t = .14 + i * .18, [y, z] = at(t); k.stick([.0095, .2 - t * .055], [0, y, .06 + z], 'cut', { rot: [0, 0, PI / 2], out: true }) }
})
prop('windfall', 'Windfall apples', [.3, .08, .3], APPLE, k => { for (const [x, z, i] of [[0, 0, 0], [.09, .05, 2], [-.05, .1, 4]]) appleFruit(k, [x, .03, z], .034, { tier: 0 }, i) })
