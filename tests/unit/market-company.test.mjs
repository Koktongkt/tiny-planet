import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {marketPartner} from '../../src/npc/marketCompany.js'

test('stall conversations select mutual partners and respect a busy host',()=>{
  const person=(key,x,visitHost)=>({key,n:new Vector3(x,0,0),visitHost,availableForChat:true})
  const kiko=person('baker',0), hana=person('basket girl',.12,'baker'), tanabe=person('postman',-.18,'baker')
  const people=[kiko,hana,tanabe]
  assert.equal(marketPartner(kiko,people,1),hana)
  assert.equal(marketPartner(hana,people,1),kiko)
  assert.equal(marketPartner(tanabe,people,1),null)
  kiko.availableForChat=false
  assert.equal(marketPartner(kiko,people,1),null)
  assert.equal(marketPartner(hana,people,1),tanabe)
  assert.equal(marketPartner(tanabe,people,.04),null)
})
