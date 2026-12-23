// The bee farm's art budget, planting rules and loading (docs/bee-farm.md).
import './_dom-stub.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { BLOCKERS, addBlockers, insideBlocker } from '../../src/world/blockers.js'
import { R, pathDir, distToCurve } from '../../src/world.js'
import { makeProp } from '../../src/props/kit.js'
import '../../src/props/items/exterior.js'
import '../../src/props/houses/honeyCottage.js'
import { FARM_BLOCKERS, HIVES, NESTS, SHRUBS, pt, xy, room } from '../../src/beefarm/layout.js'
import { farmFlowers, farmTufts, meadowEdge } from '../../src/beefarm/planting.js'

const src = (p) => fs.readFileSync(new URL('../../src/' + p, import.meta.url), 'utf8')
const count = (id, o) => { let tris = 0, draws = 0; makeProp(id, o).traverse(m => { if (!m.isMesh) return; draws++; const g = m.geometry; tris += (g.index ? g.index.count : g.attributes.position.count) / 3 }); return { tris, draws } }
addBlockers('beeFarm', FARM_BLOCKERS)

test('the honey cottage keeps the village house budget', () => { const c = count('house-honey-cottage'); assert.ok(c.tris <= 15000, String(c.tris)); assert.equal(c.draws, 3) })
test('each farm prop is light', () => { for (const id of ['bee-hive-box', 'bee-tree-wild', 'bee-ladder', 'bee-arch', 'honey-table', 'fruit-basket', 'fallen-persimmon', 'honey-bee']) { const c = count(id); assert.ok(c.tris <= (id === 'bee-arch' ? 12000 : 6500), `${id} ${c.tris}`); assert.ok(c.draws <= 3, id) } })
test('flowers stand on open lawn, off the trail, the path and everything solid', () => {
  const flowers = farmFlowers(); assert.ok(flowers.length > 1400 && flowers.length < 2600, String(flowers.length))
  for (const f of flowers) { const n = f.pos.clone().normalize(), [x, y] = xy(n); assert.ok(f.family >= 0 && f.family < 6); assert.ok(room(x, y) >= .1); assert.ok(distToCurve(n, pathDir, 400) * R >= .23)
    const hit = insideBlocker(n, { list: BLOCKERS.filter(b => !['beeHive', 'honeyNest', 'farmLadder', 'farmBench'].includes(b.what)), grow: -.02 }); assert.equal(hit, null, hit?.what) } // they may grow under a hive's stool, a nest or a ladder
})
test('no farm flowers out in the meadow, no tall grass on the farm', () => {
  for (const f of farmFlowers()) assert.ok(xy(f.pos.clone().normalize())[0] > -2.6)
  for (const g of meadowEdge()) if (g.family < 0) assert.ok(xy(g.pos.clone().normalize())[0] < -.9)
})
test('the meadow keeps its own bounds: it only gets grass from the farm', () => {
  assert.ok(meadowEdge().every(g => g.family < 0 && g.edge))
  assert.match(src('world/MeadowField.jsx'), /under = items\.filter\(it => !it\.edge\)/)
})
test('bees and fireflies stay inside the sphere they are culled by', () => {
  const m = /new THREE\.Sphere\(pt\(([\d.]+), (-?[\d.]+)\)\.multiplyScalar\(R \+ 1\), ([\d.]+)\)/.exec(src('beefarm/BeeLife.jsx')), c = pt(+m[1], +m[2]).multiplyScalar(R + 1)
  for (const s of [...HIVES, ...NESTS]) assert.ok(pt(s.x, s.y).multiplyScalar(R + 1).distanceTo(c) + .95 < +m[3], `${s.x},${s.y}`) // a bee strays up to .68 out, .4 aside
  for (const [x, y] of [[-1.1, -2.2], [3.1, -2.2], [-1.1, .9], [3.1, .9]]) assert.ok(pt(x, y).multiplyScalar(R + 1).distanceTo(c) + .4 < +m[3])
})
test('shrubs and tufts are the approved vegetation kit, clear of solid things', () => {
  const ok = new Set(['vegBush', 'vegFlowerBush', 'vegGrass', 'vegTallGrass'])
  for (const p of [...SHRUBS, ...farmTufts()]) assert.ok(ok.has(p.id), p.id)
  for (const f of farmFlowers()) { const [x, y] = xy(f.pos.clone().normalize()); for (const b of SHRUBS) assert.ok(Math.hypot(b.x - x, b.y - y) > .12 * b.s, 'a flower grows through a shrub') }
  for (const s of SHRUBS) { const hit = insideBlocker(pt(s.x, s.y), { list: BLOCKERS }); assert.equal(hit, null, `${s.id} ${s.x},${s.y} in ${hit?.what}`) }
})
test('the farm art stays out of the startup chunk', () => {
  const app = src('App.jsx'); assert.match(app, /lazy\(\(\) => import\('\.\/beefarm\/BeeFarm\.jsx'\)\)/)
  for (const f of ['App.jsx', 'zones.jsx']) assert.equal(/from '\.\/beefarm\/(?!layout)/.test(src(f)), false, f)
  assert.equal(/props\/|art\//.test(src('beefarm/layout.js').replace(/\/\/.*$/gm, '')), false)
})
test('farm and meadow flowers share one detail rule, with no distance switch', () => {
  const farm = src('beefarm/BeeFarm.jsx'), meadow = src('world/MeadowField.jsx')
  for (const s of [farm, meadow]) assert.match(s, /flowerDetail\(blooms\)/)
  assert.match(meadow, /export function flowerDetail\(blooms\) \{\n {2}const far = VIEW\.mode === 'orbit'\n/)
})
