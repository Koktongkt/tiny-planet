// Village houses are catalog assets (props/houses). The game places only the market square's three cottages, through the
// lazy world/Square.jsx chunk, so the house kit never reaches the startup chunk. Review one in the dev studio at
// /propstudio.html?id=house-<id>&her=0.
import './_dom-stub.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { HOUSE_STYLES, houseRadius, houseChimneyTop } from '../../src/props/houses/styles.js'

const src = (p) => fs.readFileSync(new URL('../../src/' + p, import.meta.url), 'utf8')

test('the house kit loads only in the lazy market-square chunk', () => {
  const app = src('App.jsx')
  for (const needle of ['buildHouse', 'tealHouse', 'props/houses/buildHouse']) assert.equal(app.includes(needle), false, 'App.jsx mentions ' + needle)
  assert.match(app, /lazy\(\(\) => import\('\.\/world\/Square\.jsx'\)\)/) // the square's art is a lazy chunk
  assert.equal(/^import .*Square\.jsx/m.test(app), false)
  assert.equal(app.includes('props/houses/'), false) // not even the style data
  assert.match(src('world/Square.jsx'), /props\/houses\/buildHouse\.js/)
  assert.equal(src('props/index.js').includes('houses/'), false) // not on the prop kit's startup imports
  assert.equal(/import .*(three|kit)/.test(src('props/houses/styles.js')), false) // styles are data, no geometry
  assert.match(src('props/studio.jsx'), /houses\/buildHouse\.js/) // still reviewable in the studio
})

test('every house style builds as one light baked prop (3 draw calls, under the triangle budget)', async () => {
  const { buildHouse, houseStats } = await import('../../src/props/houses/buildHouse.js')
  assert.ok(Object.keys(HOUSE_STYLES).length >= 3)
  for (const id of Object.keys(HOUSE_STYLES)) {
    const { tris, calls } = houseStats(id)
    assert.ok(calls <= 3, `${id} draw calls ${calls}`) // toon body + outline hull + contact shadow
    assert.ok(tris <= 15000, `${id} triangles ${tris}`) // the first teal build was ~23k
    const radius = houseRadius(id) // footprint in world units at HOME_S, for a later placement pass
    assert.ok(radius > 0.4 && radius < 1, id)
    const chimneyTop = houseChimneyTop(id)
    if (HOUSE_STYLES[id].chimney) assert.equal(chimneyTop.length, 3, id)
    else assert.equal(chimneyTop, null, id)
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

test('the siblings inherit the approved cottage and leave its village colours intact',()=>{
  const base=HOUSE_STYLES['teal-flowerbox'], forest=HOUSE_STYLES['acorn-cottage']
  for(const key of ['roof','timber','door','windows','chimney'])assert.equal(forest[key],base[key])
  assert.equal(base.colors.roof,'#4f938b')
  assert.ok(forest.extras.some(e=>e.type==='acornEaves'))
  assert.ok(!base.extras.some(e=>e.type==='acornEaves'))
})
