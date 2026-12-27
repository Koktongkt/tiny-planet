// The apple orchard's own pieces (docs/orchard.md): the split-rail fence, a basket and a crate of apples, a
// picking ladder and windfalls. Room units, front = +z, base on y = 0.
import * as THREE from 'three'
import { defineProp } from '../kit.js'
import { appleFruit } from '../../art/trees/apple.js'

const PI = Math.PI, TAGS = ['outdoor']
const APPLE = { apple: '#e2554a', blush: '#ee8557', stem: '#7a5236', sprig: '#a5cf5c' }
const WOOD = { wood: '#b98a63', wood2: '#a97a55', cut: '#ebcf9f' }
const prop = (id, name, size, pal, build) => defineProp(id, { name, size, tags: TAGS, pal, fit: true, opts: { shadow: false } }, build)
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
