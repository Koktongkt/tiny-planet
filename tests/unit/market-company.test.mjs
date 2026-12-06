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

test('Momo (toddler) on his square trip pairs with the stall he visits and can meet other visitors',()=>{
  const person=(key,x,visitHost)=>({key,n:new Vector3(x,0,0),visitHost,availableForChat:true})
  const kiko=person('baker',0), momo=person('toddler',.1,'baker'), hana=person('basket girl',.5)
  assert.equal(marketPartner(kiko,[kiko,momo,hana],1),momo)
  assert.equal(marketPartner(momo,[kiko,momo,hana],1),kiko)
  kiko.availableForChat=false
  assert.equal(marketPartner(momo,[kiko,momo,hana],1),hana)
  const natsu=person('big sister',.05)
  assert.equal(marketPartner(natsu,[natsu,momo],1),null) // his sister only watches him; she is not a market visitor
})
