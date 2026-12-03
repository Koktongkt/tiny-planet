// The new village houses (KT's teal flower-box cottage first) are dev-only: the default game path never imports
// their art chunk, never places, collides with or smokes them, and the shipped trees / vegetation are untouched.
// ?dev=village-houses turns them on (world/villageHouses.js + the lazy world/VillageHouses.jsx).
import './_dom-stub.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { R, waterAt, seaDepth, onBridge, distToCurve, pathDir } from '../../src/world.js'
import { HOUSES, onHouse } from '../../src/world/village.js'
import { YARD } from '../../src/home/yard.js'
import { villageHousesEnabled, villageHouseSpots, villageHouseViews, villageHouseChimneys, VILLAGE_HOUSE_SPOTS, VILLAGE_HOUSE_R, spotFrame } from '../../src/world/villageHouses.js'

const src = (p) => fs.readFileSync(new URL('../../src/' + p, import.meta.url), 'utf8')

test('the flag is off by default and only ?dev=village-houses turns it on', () => {
  for (const s of ['', '?t=day', '?out', '?dev=chibi-drafts', '?dev=village', '?view=zone&z=vh-pair', '?village-houses']) {
    assert.equal(villageHousesEnabled(s), false, s)
    assert.deepEqual(villageHouseSpots(s), [], s)
    assert.deepEqual(villageHouseViews(s), {}, s)
  }
  assert.deepEqual(villageHouseChimneys([]), [])
  assert.equal(villageHousesEnabled('?dev=village-houses'), true)
  assert.equal(villageHousesEnabled('?t=day&dev=chibi-drafts,village-houses'), true)
  assert.equal(villageHouseSpots('?dev=village-houses').length, VILLAGE_HOUSE_SPOTS.length)
  assert.deepEqual(Object.keys(villageHouseViews('?dev=village-houses')).sort(), ['vh-front', 'vh-pair', 'vh-side'])
})

test('the default game path never loads the house art (lazy chunk, guarded by the flag)', () => {
  const app = src('App.jsx')
  assert.match(app, /const VH_SPOTS = villageHouseSpots\(location\.search\)/)
  assert.match(app, /const VillageHousesLazy = lazy\(\(\) => import\('\.\/world\/VillageHouses\.jsx'\)\)/)
  assert.match(app, /\{k >= 2 && VH_SPOTS\.length > 0 && <Suspense fallback=\{null\}><VillageHousesLazy spots=\{VH_SPOTS\} \/><\/Suspense>\}/)
  assert.equal(/^import .*VillageHouses\.jsx/m.test(app), false) // never a static import
  assert.equal(/tealHouse/.test(app), false) // the prop module is only reached through the lazy chunk
  assert.equal(/tealHouse/.test(src('props/index.js')), false) // nor through the prop kit's startup imports
  assert.match(src('world/VillageHouses.jsx'), /props\/items\/tealHouse\.js/)
  // everything else the flag touches is a no-op on an empty list
  assert.match(app, /\.concat\(villageHouseChimneys\(VH_SPOTS\)\)/)
  assert.match(app, /if \(WILD && VH_NS\.length\)/)
  assert.match(app, /\.\.\.VH_SPOTS\.map\(\(sp, i\) => \(\{ n: VH_NS\[i\]/)
})

test('the teal house is one light baked prop (builder reusable at any position / rotation)', async () => {
  const { buildTealHouse } = await import('../../src/props/items/tealHouse.js')
  const g = buildTealHouse()
  let meshes = 0, tris = 0
  g.traverse(o => { if (o.isMesh) { meshes++; const gg = o.geometry; tris += (gg.index ? gg.index.count : gg.attributes.position.count) / 3 } })
  assert.ok(meshes <= 3, `draw calls ${meshes}`) // toon body + outline hull + contact shadow
  assert.ok(tris < 25000, `triangles ${tris}`)
  const b = buildTealHouse() // a second copy shares the geometry
  assert.equal(b.children[0].geometry, g.children[0].geometry)
})

test('the first spot stands clear: dry, off the path, outside her yard, apart from the square', () => {
  for (const s of VILLAGE_HOUSE_SPOTS) {
    const n = onHouse(s.near, s.x, s.z), f = spotFrame(s)
    assert.ok(n.angleTo(f.n) < 1e-9)
    for (const [dx, dz] of [[0, 0], [0.6, 0.5], [-0.6, 0.5], [0.6, -0.5], [-0.6, -0.5]]) { const p = onHouse(s.near, s.x + dx, s.z + dz); assert.ok(!waterAt(p) && seaDepth(p) === 0 && !onBridge(p), 'wet / on a bridge') }
    assert.ok(distToCurve(n, pathDir, 300) * R > 1.2, 'on the path')
    assert.ok(Math.min(...HOUSES.slice(1).map(h => h.angleTo(n) * R)) > 1.9, 'into a village house')
    const f0 = YARD.fence, ox = (s.x - f0.cx) / (f0.rx + VILLAGE_HOUSE_R[s.kind]), oz = (s.z - f0.cz) / (f0.rz + VILLAGE_HOUSE_R[s.kind])
    assert.ok(ox * ox + oz * oz > 1, 'inside her yard fence')
  }
})
