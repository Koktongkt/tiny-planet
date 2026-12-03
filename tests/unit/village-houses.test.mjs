// The new village houses (KT's draft row: teal flower-box, terracotta lantern, dusty-rose laundry) are dev-only: the
// default game path never imports their art chunk, never places, collides with or smokes them, and the shipped trees /
// vegetation are untouched. ?dev=village-houses turns them on (world/villageHouses.js + the lazy world/VillageHouses.jsx).
// Every style in the house framework (props/houses) builds within the per-house triangle and draw-call budget.
import './_dom-stub.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { R, waterAt, seaDepth, onBridge, distToCurve, pathDir } from '../../src/world.js'
import { HOUSES, onHouse } from '../../src/world/village.js'
import { YARD } from '../../src/home/yard.js'
import { villageHousesEnabled, villageHouseSpots, villageHouseViews, villageHouseChimneys, VILLAGE_HOUSE_SPOTS, VILLAGE_HOUSE_R, VILLAGE_HOUSE_CHIMNEY, spotFrame } from '../../src/world/villageHouses.js'
import { HOUSE_STYLES } from '../../src/props/houses/styles.js'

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
  assert.deepEqual(Object.keys(villageHouseViews('?dev=village-houses')).sort(), ['vh-front', 'vh-pair', 'vh-row', 'vh-side', ...VILLAGE_HOUSE_SPOTS.map(s => 'vh-' + s.kind)].sort())
  assert.equal(villageHouseChimneys(villageHouseSpots('?dev=village-houses')).length, VILLAGE_HOUSE_SPOTS.length)
})

test('the default game path never loads the house art (lazy chunk, guarded by the flag)', () => {
  const app = src('App.jsx')
  assert.match(app, /const VH_SPOTS = villageHouseSpots\(location\.search\)/)
  assert.match(app, /const VillageHousesLazy = lazy\(\(\) => import\('\.\/world\/VillageHouses\.jsx'\)\)/)
  assert.match(app, /\{k >= 2 && VH_SPOTS\.length > 0 && <Suspense fallback=\{null\}><VillageHousesLazy spots=\{VH_SPOTS\} \/><\/Suspense>\}/)
  assert.equal(/^import .*VillageHouses\.jsx/m.test(app), false) // never a static import
  for (const art of ['tealHouse', 'buildHouse']) { // the house geometry is only reached through the lazy chunk
    assert.equal(new RegExp(art).test(app), false, art)
    assert.equal(new RegExp(art).test(src('props/index.js')), false, art) // nor through the prop kit's startup imports
    assert.equal(new RegExp(art).test(src('world/villageHouses.js')), false, art) // the data side reads plain style data only
  }
  assert.match(src('world/VillageHouses.jsx'), /props\/houses\/buildHouse\.js/)
  assert.equal(/import .*(three|kit)/.test(src('props/houses/styles.js')), false) // styles are data, no geometry
  // everything else the flag touches is a no-op on an empty list
  assert.match(app, /\.concat\(villageHouseChimneys\(VH_SPOTS\)\)/)
  assert.match(app, /if \(WILD && VH_NS\.length\)/)
  assert.match(app, /\.\.\.VH_SPOTS\.map\(\(sp, i\) => \(\{ n: VH_NS\[i\]/)
})

test('every house style builds as one light baked prop (3 draw calls, under the triangle budget)', async () => {
  const { buildHouse, houseStats } = await import('../../src/props/houses/buildHouse.js')
  assert.ok(Object.keys(HOUSE_STYLES).length >= 3)
  for (const id of Object.keys(HOUSE_STYLES)) {
    const { tris, calls } = houseStats(id)
    assert.ok(calls <= 3, `${id} draw calls ${calls}`) // toon body + outline hull + contact shadow
    assert.ok(tris <= 15000, `${id} triangles ${tris}`) // the first teal build was ~23k
    assert.ok(VILLAGE_HOUSE_R[id] > 0.4 && VILLAGE_HOUSE_R[id] < 1, id)
    assert.equal(VILLAGE_HOUSE_CHIMNEY[id].length, 3, id)
    const a = buildHouse(id), b = buildHouse(id, { position: [1, 0, 2], rotation: 0.5, scale: 1.25 }) // placeable, geometry shared
    assert.equal(a.children[0].geometry, b.children[0].geometry); assert.equal(b.position.z, 2); assert.equal(b.rotation.y, 0.5); assert.equal(b.scale.x, 1.25)
  }
  // chibi proportions: the dusty rose stays a small tall-ish box under a hip roof (KT: it was too wide), and the chibi finish is config
  const dr = HOUSE_STYLES['dustyrose-laundry']; assert.ok(dr.body.w <= 0.75 && dr.body.h / dr.body.w >= 0.6 && dr.roof.type === 'hip')
  const { CHIBI } = await import('../../src/props/houses/buildHouse.js')
  const flat = houseStats({ ...HOUSE_STYLES['teal-flowerbox'], id: 'test-flat', chibi: { scallop: false, caps: false, kick: 0 } }); delete HOUSE_STYLES['test-flat']
  assert.ok(CHIBI.scallop && CHIBI.kick > 0 && CHIBI.ao > 0 && flat.tris < houseStats('teal-flowerbox').tris && flat.calls === 3)
  // a new house is one config entry: a style object builds without new geometry code
  const custom = { ...HOUSE_STYLES['teal-flowerbox'], id: 'test-navy', colors: { roof: '#4b4f8a', roof2: '#5a5f9c', roof3: '#3f4378' }, roof: { type: 'hip' }, extras: [{ type: 'weathervane', x: 0 }] }
  assert.ok(houseStats(custom).tris <= 15000)
  delete HOUSE_STYLES['test-navy']
  const { buildTealHouse } = await import('../../src/props/items/tealHouse.js') // the named draft builder still works
  assert.equal(buildTealHouse().userData.houseStyle, 'teal-flowerbox')
})

test('every draft spot stands clear: dry, off the path, outside her yard, apart from the square and each other', () => {
  for (const s of VILLAGE_HOUSE_SPOTS) {
    const n = onHouse(s.near, s.x, s.z), f = spotFrame(s)
    assert.ok(n.angleTo(f.n) < 1e-9)
    for (const [dx, dz] of [[0, 0], [0.6, 0.5], [-0.6, 0.5], [0.6, -0.5], [-0.6, -0.5]]) { const p = onHouse(s.near, s.x + dx, s.z + dz); assert.ok(!waterAt(p) && seaDepth(p) === 0 && !onBridge(p), 'wet / on a bridge') }
    assert.ok(distToCurve(n, pathDir, 300) * R > 1.2, 'on the path')
    assert.ok(Math.min(...HOUSES.slice(1).map(h => h.angleTo(n) * R)) > 1.9, 'into a village house')
    const f0 = YARD.fence, ox = (s.x - f0.cx) / (f0.rx + VILLAGE_HOUSE_R[s.kind]), oz = (s.z - f0.cz) / (f0.rz + VILLAGE_HOUSE_R[s.kind])
    assert.ok(ox * ox + oz * oz > 1, 'inside her yard fence')
  }
  VILLAGE_HOUSE_SPOTS.forEach((a, i) => VILLAGE_HOUSE_SPOTS.slice(i + 1).forEach(b =>
    assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > VILLAGE_HOUSE_R[a.kind] + VILLAGE_HOUSE_R[b.kind] + 0.3, a.kind + ' / ' + b.kind)))
})
