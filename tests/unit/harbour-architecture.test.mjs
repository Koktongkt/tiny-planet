import './_dom-stub.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { CATALOG, GLOW, makeProp } from '../../src/props/kit.js'
import { HOUSE_STYLES } from '../../src/props/houses/styles.js'
import { buildHouse } from '../../src/props/houses/buildHouse.js'
import '../../src/props/items/market.js'

const bases=['teal-flowerbox','terracotta-lantern','mill-cottage']
const originals=bases.map(id=>structuredClone(HOUSE_STYLES[id]))
const {harbourStyles}=await import('../../src/props/houses/harbour.js')

test('the waterfront variants keep the three original footprints and do not edit the village houses',()=>{
  assert.equal(harbourStyles.length,3)
  for(const [i,style] of harbourStyles.entries()){
    assert.deepEqual(HOUSE_STYLES[bases[i]],originals[i])
    assert.equal(style.body.w,originals[i].body.w)
    assert.equal(style.body.d,originals[i].body.d)
    assert.notEqual(style.id,bases[i])
    assert.equal(buildHouse(style).children[0].geometry,buildHouse(style).children[0].geometry)
  }
})
test('the new shop and three houses batch their fittings, with one shared glow per lit facade',()=>{
  const ids=[...harbourStyles.map(s=>'house-'+s.id),'market-harbour-supplies']
  for(const id of ids){
    const meshes=makeProp(id,{lit:true}).children
    const solid=meshes.filter(m=>m.material!==GLOW)
    assert.ok(solid.length<=3,id)
    assert.equal(meshes.length-solid.length,id.startsWith('house-')?1:0,id)
    const tris=meshes.reduce((n,m)=>n+(m.geometry.index?.count??m.geometry.attributes.position.count)/3,0)
    assert.ok(tris>0&&tris<=15000,id+' '+tris)
  }
  assert.notEqual(CATALOG['market-harbour-supplies'],CATALOG['market-oharu-fish-stall'])
  assert.ok(CATALOG['market-day-catch'])
})

test('door weathering, tackle and work yard props have finite mesh coordinates',()=>{
  for(const id of ['house-harbour-store','market-harbour-supplies','harbour-drying-rack','harbour-loading-stage']){
    const meshes=makeProp(id,{lit:true}).children
    for(const m of meshes)for(const key of ['position','normal','color']){
      const attr=m.geometry.getAttribute(key)
      if(attr)assert.ok(attr.array.every(Number.isFinite),id+' '+key)
    }
  }
})
