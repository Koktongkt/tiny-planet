import './_dom-stub.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { Raycaster, Vector3 } from 'three'
import { CATALOG, GLOW, makeProp } from '../../src/props/kit.js'
import {HOME_S} from '../../src/home/yard.js'
import {storeTop,STORE_FLOOR,STORE_STAFF_Z} from '../../src/world/storeFit.js'
import { MARKET_IDS } from '../../src/props/items/market.js'

const LIT_IDS = new Set([
  'market-general-store',
  'market-fuku-seed-stall', 'market-shizuka-tea-house', 'market-red-bakery-stall',
  'market-teal-bakery-stall', 'market-soup-cart', 'market-indigo-kiosk',
  'market-lantern-string', 'market-streetlamp',
])

test('the market props bake within the asset budget in day and dusk', () => {
  assert.equal(new Set(MARKET_IDS).size, 14)
  for (const id of MARKET_IDS) {
    assert.ok(CATALOG[id]?.tags.includes('market'), id)
    for (const lit of [false, true]) {
      const group = makeProp(id, { lit })
      const repeat = makeProp(id, { lit })
      const triangles = group.children.reduce((sum, { geometry }) =>
        sum + (geometry.index?.count ?? geometry.attributes.position.count) / 3, 0)
      const emissiveMeshes = group.children.filter(mesh => mesh.material === GLOW)
      const hasGlow = lit && LIT_IDS.has(id)
      assert.equal(emissiveMeshes.length, Number(hasGlow), id)
      assert.equal(group.children.filter(child => child.isMesh).length, hasGlow ? 4 : 3, id)
      if (!lit) assert.ok(group.children.every(child => !child.isSprite), id)
      assert.ok(triangles > 0 && triangles <= 15000, `${id} uses ${triangles} triangles`)
      group.children.forEach((mesh, i) => assert.equal(mesh.geometry, repeat.children[i].geometry, id))
    }
  }
})

test('the General Store serving bay is open through to its back wall', () => {
  const store = makeProp('market-general-store')
  const centreOfOpening = new Raycaster(new Vector3(0, 0.462, 1), new Vector3(0, 0, -1))
  const [hit] = centreOfOpening.intersectObject(store)
  assert.ok(hit && hit.point.z < -0.2, 'the serving bay should be clear above the counter')
})

test('the same general store supports a keeper and counter stock by day and night',()=>{
  for(const lit of [true,false])for(const working of [true,false]){
    const store=makeProp('market-general-store',{lit,working})
    store.updateMatrixWorld(true)
    const top=(x,z)=>new Raycaster(new Vector3(x,.49,z),new Vector3(0,-1,0)).intersectObject(store.children.find(m=>m.material.isMeshToonMaterial))[0].point.y
    assert.ok(Math.abs(top(0,STORE_STAFF_Z)-STORE_FLOOR)<.001)
    assert.ok(Math.abs(top(.21,.436)-storeTop(HOME_S))<.001)
    assert.ok(working?Math.abs(top(0,.362)-storeTop(HOME_S))<.001:top(0,.362)>storeTop(HOME_S)+.075)
  }
})
