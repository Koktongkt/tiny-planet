// node tools/keeper-floor-map.mjs: the Keeper's Peak walk grid as text. Flood-fills the shrine shelf from the
// court centre without the carved steps, and lists every place it leaks onto the open hillside.
import { keeperGrid, KEEPER_GRID as G, STEP, fromMap } from '../src/world/keeperFloor.js'
import { stations } from '../src/world/keeperTrail.js'
import { waterAt, height } from '../src/world.js'
const t0 = Date.now(), { floor, rock, face, ms } = keeperGrid()
console.log('bake', ms.toFixed(0) + 'ms', 'total', Date.now() - t0 + 'ms', G.NX + 'x' + G.NZ)
const { NX, NZ, X0, Z0, CELL, NONE } = G
const cx = i => X0 + (i + .5) * CELL, cz = j => Z0 + (j + .5) * CELL
const MASK = +(process.env.MASK || .5) // the treads and their stone edging
const stair = (i, j) => { const x = cx(i), z = cz(j)
  if (z > stations[0].z + .05 || z < stations.at(-1).z) return false
  const k = stations.findIndex(s => s.z <= z), a = stations[Math.max(0, k - 1)], b = stations[k] || a, t = a === b ? 0 : (z - a.z) / (b.z - a.z)
  return Math.abs(x - (a.x + (b.x - a.x) * t)) < a.w + (b.w - a.w) * t + MASK }
const wet = new Uint8Array(NX * NZ)
for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) wet[j * NX + i] = waterAt(fromMap(cx(i), cz(j)), -.055) ? 1 : 0
const label = new Uint8Array(NX * NZ), q = []
const start = Math.floor((-.1 - Z0) / CELL) * NX + Math.floor((0 - X0) / CELL)
label[start] = 1; q.push(start)
const leaks = []
while (q.length) { const k = q.pop(), i = k % NX, j = (k / NX) | 0
  for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const ni = i + di, nj = j + dj
    if (ni < 0 || nj < 0 || ni >= NX || nj >= NZ) { leaks.push([cx(i), cz(j), 'edge']); continue }
    const nk = nj * NX + ni
    if (label[nk] || wet[nk] || stair(ni, nj)) continue
    if (face[nk] || Math.abs(floor[nk] - floor[k]) > STEP) continue
    label[nk] = 1; q.push(nk)
    // leaving the rock onto bare ground that is not enclosed: the open hillside
    if (rock[nk] === NONE || rock[nk] < height(fromMap(cx(ni), cz(nj))) - .02) label[nk] = 2
  } }
// a ground cell counts as a leak only if it connects to the outer ring of the grid
let reachEdge = false
for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) if (label[j * NX + i] && (i < 2 || j < 2 || i >= NX - 2 || j >= NZ - 2)) reachEdge = true
console.log('shelf cells', label.reduce((s, v) => s + (v ? 1 : 0), 0), 'ground cells on shelf', label.reduce((s, v) => s + (v === 2 ? 1 : 0), 0), 'reaches open hillside:', reachEdge)
const out = [], S = +(process.argv[2] || 3)
for (let j = 0; j < NZ; j += S) { let row = ''
  for (let i = 0; i < NX; i += S) { const k = j * NX + i
    row += stair(i, j) ? '=' : wet[k] ? '~' : label[k] === 2 ? 'o' : label[k] ? '#' : face[k] ? '|' : rock[k] > height(fromMap(cx(i), cz(j))) + .02 ? '+' : '.' }
  out.push(row.padEnd(NX / S) + ' z=' + cz(j).toFixed(1)) }
console.log(out.join('\n'))
