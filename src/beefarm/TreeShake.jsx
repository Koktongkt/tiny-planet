// Shaking the bee farm's persimmons (the picture is world/shakeTrees.jsx). What a try gives is decided in ./work.js; ./FarmWork.jsx
// drops the fruit.
import { R, height } from '../world.js'
import { shaker } from '../world/shakeTrees.jsx'
import { TREES, pt } from './layout.js'
import { shake, triesLeft } from './work.js'
import { dropFruit } from './FarmWork.jsx'

export const FRUIT_TREES = TREES.filter(t => t.id === 'treePersimmon').map((t, i) => { const n = pt(t.x, t.y); return { ...t, i, n, pos: n.clone().multiplyScalar(R + height(n)), hold: .0875 * t.s + .092 } })
export const { start: shakeTree, Leaves: TreeShake } = shaker({
  id: 'farm-tree-', icon: 'persimmon', name: 'the persimmon tree', item: 'farm_tree', trees: FRUIT_TREES, left: triesLeft, shake,
  dropped: (got, t) => { if (got.fruit) dropFruit(t.i, got.k) },
})
