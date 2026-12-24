// node --test tests/unit — the river's mossy rocks: a few irregular groups at the foot of the banks (KT, 24 December 2026)
import './_dom-stub.mjs'
import test from 'node:test'; import assert from 'node:assert/strict'
import { R, streamNear, onBridgeDeck, distToCurve, pathDir } from '../../src/world.js'
import { shoreDist, SHORE_RUNS } from '../../src/world/shore.js'
import { bankRockSites, addBankRocks } from '../../src/world/bankRocks.js'
import { addReeds, bankPockets } from '../../src/world/bankPlants.js'
import { composeStatic } from '../../src/props/kit.js'

const sites = bankRockSites(), groups = []
for (const s of sites) (groups[s.group] ??= []).push(s)
const station = (s) => streamNear(s.n).t / (Math.PI * 2)

test('few and irregular: small groups, mixed sizes, clean bank between them', () => {
  assert.ok(groups.length >= 5 && groups.length <= 9, `${groups.length} groups`)
  assert.ok(sites.length <= 16, `${sites.length} rocks`)
  for (const g of groups) assert.ok(g.length <= 3)
  assert.ok(new Set(groups.map(g => g.length)).size > 1, 'every group the same size')
  const gaps = groups.slice(1).map((g, i) => Math.min(...g.flatMap(a => groups[i].map(b => a.n.angleTo(b.n) * R))))
  assert.ok(Math.min(...gaps) > .6, `groups ${Math.min(...gaps).toFixed(2)} apart`)
  assert.ok(Math.max(...gaps.filter(g => g < 5)) > 1.4 * Math.min(...gaps), 'evenly spaced')
})

test('at the foot of the bank, between the pool and the railway bridge, off the bridges', () => {
  for (const s of sites) {
    const d = shoreDist(s.n), u = station(s)
    assert.ok(d < 0 && d > -.2, `rock ${d.toFixed(2)} from the waterline`)
    assert.ok((u > .165 && u < .37) || (u > .655 && u < .81), `rock at station ${u.toFixed(3)}`)
    assert.ok(!onBridgeDeck(s.n, .1), 'rock under a bridge')
  }
})

test('the same rocks every time, drawn with the reeds as a handful of meshes', () => {
  assert.deepEqual(bankRockSites().map(s => s.n.toArray()), sites.map(s => s.n.toArray()))
  let meshes = 0, tris = 0; const rocks = composeStatic(k => { addBankRocks(k); addReeds(k, bankPockets().reeds) })
  rocks.traverse(o => { if (o.isMesh) { meshes++; tris += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3 } })
  assert.ok(meshes <= 3, `${meshes} meshes`); assert.ok(tris < 32000, `${tris} triangles`)
  rocks.traverse(o => o.isMesh && o.geometry.dispose())
})

test('plant pockets: spaced along the river, on dry ground, off paths and bridges', () => {
  const { plants, reeds } = bankPockets()
  assert.ok(plants.length > 250 && plants.length < 700, `${plants.length} plants`); assert.ok(reeds.length > 10 && reeds.length < 90, `${reeds.length} reeds`)
  for (const { n } of plants) {
    assert.ok(shoreDist(n) > -.03, `plant ${shoreDist(n).toFixed(2)} from the waterline`)
    assert.ok(!onBridgeDeck(n, .1), 'plant under a bridge'); assert.ok(distToCurve(n, pathDir, 360) * R > .25, 'plant on the path')
  }
  for (const { n } of reeds) assert.ok(shoreDist(n) < .06 && shoreDist(n) > -.12, 'reeds stand in the shallows')
  // clean bank between pockets: a good part of the river has no plant within reach
  const river = SHORE_RUNS.filter(r => r.kind === 'river' && r.pts[0].station > .12).flatMap(r => r.pts)
  const bare = river.filter(p => plants.every(q => q.n.angleTo(p.n) * R > .1)).length / river.length
  assert.ok(bare > .25 && bare < .75, `${(bare * 100).toFixed(0)}% of the bank is bare`)
  assert.deepEqual(bankPockets().plants.map(p => p.n.toArray()), plants.map(p => p.n.toArray()))
})
