import test from 'node:test'
import assert from 'node:assert/strict'
import {stage,canStand,growDays} from '../../src/collections/fieldRules.js'

const at=(item,day,wet=0,phase=0,index=0)=>stage({item,id:item+'-zone-'+index},day,0,wet,phase)
test('first-day timestamps survive and repeated harvest is blocked',()=>{
 for(const item of ['wood','flower','berries','mushroom','rice','stone','crystal']){
  assert.equal(stage({item,id:item},0,undefined,0,0),'ripe')
  assert.equal(at(item,0),'cut')
  assert.equal(at(item,growDays(item)),'ripe')
 }
})
test('berries and minerals show intermediate recovery before the original spot returns',()=>{
 assert.equal(at('berries',1),'growing')
 assert.equal(at('rice',2),'growing')
 assert.equal(at('crystal',4),'growing')
 assert.equal(at('crystal',5),'ripe')
})
test('wet days accelerate mushrooms but never give a second same-day reward',()=>{
 assert.equal(at('mushroom',0,1),'cut')
 assert.equal(at('mushroom',1,0),'growing')
 assert.equal(at('mushroom',1,1),'ripe')
})
test('the low tide pair cannot be farmed twice by changing tide',()=>{
 for(const phase of [0,Math.PI])assert.equal(at('shell',1,0,phase,4),'covered')
 for(const phase of [Math.PI/2,Math.PI*1.5])assert.equal(at('shell',1,0,phase,5),'ripe')
 assert.equal(at('shell',0,0,Math.PI/2,4),'cut')
 assert.equal(at('shell',1,0,0,3),'ripe')
})
test('standing offsets reject cliffs and the centre of the item',()=>{
 assert.equal(canStand(.205,.02),true)
 for(const [d,h] of [[0,0],[.4,0],[.2,.07],[.24,-.07]])assert.equal(canStand(d,h),false)
})

test('world beds retain IDs, leave fishing stations alone and allow a dry approach',async()=>{
 const {R,ZONES,zv,waterAt,seaDepth,onBridge}=await import('../../src/world.js')
 const {VILLAGE}=await import('../../src/world/village.js')
 const {placeSpots}=await import('../../src/game/spotLayout.js')
 const {findBeds,outsidePaddies}=await import('../../src/collections/fieldLayout.js')
 const {deckLevel}=await import('../../src/world/harbourPlan.js')
 const centres=Object.fromEntries(Object.entries(ZONES).map(([k,z])=>[k,zv(z)]))
 const spots=placeSpots(centres,VILLAGE,()=>false,centres.meadow)
 const beds=findBeds(spots,()=>false),repeat=findBeds(spots,()=>false)
 assert.ok(beds.size>150)
 for(const s of spots){
  if(s.water){assert.ok(!beds.has(s.id));continue}
  const b=beds.get(s.id)
  assert.ok(b,s.id)
  assert.deepEqual(b,repeat.get(s.id))
  for(const n of [b.n,b.stand,b.approach]){
   assert.ok(outsidePaddies(n),s.id)
   assert.ok(!waterAt(n)&&!onBridge(n)&&!seaDepth(n),s.id)
   assert.equal(deckLevel(n,-.12),null)
  }
  assert.ok(canStand(b.n.angleTo(b.stand)*R,b.pos.length()-b.standPos.length()),s.id)
 }
})
