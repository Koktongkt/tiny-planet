import './_dom-stub.mjs'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Box3,Vector3} from 'three'
import {artBank} from '../../src/collections/fieldArt.js'
import {product} from '../../src/making/models.js'
import {finds,fieldGuide,name,relatedTo} from '../../src/ui/bag/inventory.js'
import {insects} from '../../src/collections/insects.js'
import {slot} from '../../src/ui/bag/artIndex.js'
import {FISH_IDS} from '../../src/game/fishTable.js'
import {originals,acceptOriginal,offers,handOver} from '../../src/systems/museumDesk.js'
import {fresh,migrate} from '../../src/save/schema.js'
import {filed,galleries} from '../../src/systems/exhibitions.js'
import plans from '../../src/collections/islandPlan.json' with {type:'json'}

function geometry(object,id){
 const extent=new Box3().setFromObject(object).getSize(new Vector3())
 assert.ok(extent.toArray().every(x=>Number.isFinite(x)&&x>0),id)
}
test('every find and finished product builds usable geometry and has satchel artwork',()=>{
 const bank=artBank()
 try{
  assert.equal(finds.length,124)
  for(const id of finds){
   assert.ok(slot(id)&&name(id)&&(relatedTo(id).length||id==='eggshell'),id) // the eggshell is for the museum
   geometry(bank.borrow(id).find,id)
  }
  for(const {id} of plans){
   assert.ok(slot(id),id)
   const model=product(id)
   geometry(model,id)
   model.traverse(o=>o.geometry?.dispose())
  }
 }finally{bank.dispose()}
})
test('the entire field guide preserves species and inventory through migration',()=>{
 assert.deepEqual(new Set(fieldGuide),new Set([...finds,...FISH_IDS,'butterfly','grasshopper']))
 const s=fresh()
 for(const id of fieldGuide){
  assert.ok((slot(id)||insects[id])&&name(id),id)
  s.inv[id]=2
  s.satchel.first[id]=0
 }
 const t=migrate(JSON.parse(JSON.stringify(s)))
 assert.deepEqual(t.inv,s.inv)
 assert.deepEqual(t.satchel.first,s.satchel.first)
})
test('each original survives Hoshino handover and reload, with favourites and duplicates protected',()=>{
 const s=fresh()
 for(const id of originals){
  assert.ok(galleries.some(g=>g.items.includes(id)),id)
  s.inv[id]=2
  s.satchel.favourites=[id]
  assert.ok(!offers(s).includes(id))
  s.satchel.favourites=[]
  assert.ok(offers(s).includes(id))
  assert.ok(handOver(s,id,key=>acceptOriginal(s,key)))
  assert.equal(s.inv[id],1)
 }
 const t=migrate(JSON.parse(JSON.stringify(s)))
 for(const id of originals){
  assert.ok(filed(t,id),id)
  assert.ok(!handOver(t,id,()=>assert.fail(id)))
  assert.equal(t.inv[id],1)
 }
})
test('leaving a field releases only the last copy of a shared find',()=>{
 const bank=artBank(),a=bank.borrow('wheat'),b=bank.borrow('wheat')
 const geo=a.find.children[0].geometry
 assert.equal(b.find.children[0].geometry,geo)
 let disposed=0
 geo.addEventListener('dispose',()=>disposed++)
 bank.release('wheat',a)
 bank.release('wheat',a)
 assert.equal(disposed,0)
 bank.release('wheat',b)
 assert.equal(disposed,1)
 const c=bank.borrow('wheat')
 assert.notEqual(c.find.children[0].geometry,geo)
 geometry(c.find,'wheat')
 bank.dispose()
 assert.equal(disposed,1)
})

import {attachFieldBook,newPlan,openPlan} from '../../src/collections/fieldLessons.js'
test('station registration has all plans before social loading and respects save replacement',()=>{
 const G={s:fresh()},messages=[]
 attachFieldBook(G,x=>messages.push(x))
 const first=G.fieldBook
 assert.equal(first.recipes.length,152)
 first.study('firefly')
 attachFieldBook(G,()=>assert.fail('duplicate observer'))
 assert.equal(G.fieldBook,first)
 assert.ok(first.known.has('lantern'))
 assert.ok(newPlan(G.s,'lantern'))
 openPlan(G.s,'lantern')
 first.study('firefly')
 assert.equal(newPlan(G.s,'lantern'),false)
 G.s=migrate(JSON.parse(JSON.stringify(G.s)))
 assert.notEqual(G.fieldBook,first)
 assert.ok(G.fieldBook.known.has('lantern'))
 assert.equal(newPlan(G.s,'lantern'),false)
 assert.equal(messages.length,1)
 G.s=fresh()
 assert.ok(!G.fieldBook.known.has('lantern'))
})
