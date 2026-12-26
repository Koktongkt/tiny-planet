import {test} from 'node:test'
import assert from 'node:assert/strict'
import {fresh,migrate} from '../../src/save/schema.js'
import {galleries,exhibit,total,filed,digTrail} from '../../src/systems/exhibitions.js'
import {DONATABLE,caseCount,donate,dig} from '../../src/systems/collection.js'
import {FISH_IDS} from '../../src/game/fishTable.js'
import {slot} from '../../src/ui/bag/artIndex.js'
const restore=s=>migrate(JSON.parse(JSON.stringify(s)))
test('all cases and named fish appear exactly once, with art for every specimen',()=>{
 const ids=galleries.flatMap(g=>g.items)
 assert.equal(galleries.length,7)
 assert.equal(new Set(ids).size,ids.length)
 for(const id of [...DONATABLE,...FISH_IDS])assert.ok(ids.includes(id))
 for(const g of galleries){
  assert.ok(slot(g.art))
  if(g.id!=='life')for(const id of g.items)assert.ok(slot(id),id)
 }
})
test('a released fish and a day-zero sketch count without creating or consuming stock',()=>{
 const s=fresh()
 assert.ok(!exhibit(s,'koi'))
 assert.ok(!exhibit(s,'unknown'))
 s.fish.koi={count:1,best:42,firstDay:0}
 s.satchel.first.lotus=0
 s.inv.relic_mask=1
 s.satchel.favourites.push('relic_mask')
 assert.ok(filed(s,'koi'))
 assert.ok(!exhibit(s,'koi'))
 for(const id of ['lotus','relic_mask'])assert.ok(!exhibit(s,id))
 assert.deepEqual(s.inv,{relic_mask:1})
 assert.equal(caseCount(s).n,0)
 assert.ok(donate(s.museum,'relic_mask',s.inv,0))
 assert.equal(caseCount(s).n,1)
 assert.equal(total(s,galleries[0]),1)
 assert.ok(!exhibit(s,'relic_mask'))
})
test('wildlife uses checked notes or an existing album photo, with no image copy',()=>{
 const s=fresh()
 s.satchel.notes['Duck family']=0
 assert.ok(exhibit(s,'duck_family'))
 assert.ok(!exhibit(s,'silver_monkey','ph4'))
 s.photos.list.push({id:'ph4',day:0})
 assert.ok(!exhibit(s,'flower','ph4'))
 assert.ok(exhibit(s,'silver_monkey','ph4'))
 s.photos.list=[]
 assert.ok(claimPrize(s,'picnic'))
 const t=restore(s)
 assert.ok(filed(t,'silver_monkey'))
 assert.ok(!claimPrize(t,'picnic'))
 assert.equal(total(t,galleries[5]),2)
})
test('excavation trail respects retirement, site keys and day rollover',()=>{
 const s=fresh()
 assert.deepEqual(digTrail(s).map(x=>x.i),[0,2,3,4,5])
 const find=dig(s.dig,5,s.day)
 assert.ok(find)
 assert.equal(dig(s.dig,5,s.day),null)
 assert.equal(digTrail(s).filter(x=>x.open).length,4)
 s.day++
 assert.equal(digTrail(s).filter(x=>x.open).length,5)
})
import {claimPrize,prizes,earned,makePrize,wearPrize,availablePrize,collected,collectionSize,readyPrizes,nextPrize} from '../../src/systems/museumRewards.js'
import {offers,giveAll,handOver,acceptOriginal,exchange} from '../../src/systems/museumDesk.js'
test('all thresholds round up, 24 prizes survive reload, claims cannot be repeated',()=>{
 const s=fresh()
 assert.equal(collectionSize,77)
 assert.equal(prizes.length,24)
 for(const g of galleries){
  for(const id of g.items){
   if(g.id==='life')s.satchel.notes={'Silver monkey':1,'Moonlit rabbits':1,'Duck family':0}
   if(g.id==='water')s.fish[id]={count:1}
   if(g.id==='life')assert.ok(exhibit(s,id))
   else if(g.id==='water')assert.ok(filed(s,id))
   else {s.inv[id]=1;assert.ok(acceptOriginal(s,id));assert.ok(!s.inv[id])}
   for(const p of prizes.filter(x=>x.gallery===g.id)){
    assert.equal(availablePrize(s,p),total(s,g)*100>=g.items.length*p.percent)
   }
   assert.equal(availablePrize(s,prizes.at(-1)),collected(s)===77)
  }
 }
 for(const p of prizes){
  assert.ok(slot(p.art))
  assert.ok(claimPrize(s,p.id))
  assert.ok(!claimPrize(s,p.id))
  if(p.needs){
   Object.assign(s.inv,p.needs)
   assert.ok(makePrize(s,p.id))
   assert.ok(!makePrize(s,p.id))
  }
  if(p.type==='decor')assert.equal(s.inv['museum_'+p.id],1)
  else if(p.type!=='plaque')assert.ok(wearPrize(s,p.id))
 }
 const t=restore(s)
 assert.ok(prizes.every(p=>earned(t,p)))
 assert.equal(collected(t),77)
 assert.equal(t.personal.outfit,'curator')
 assert.equal(t.unlocked['wear:rod'],'goldrod')
 assert.equal(t.inv.museum_globe,1)
})
test('exchange protects favourites and never invents sightings or fish',()=>{
 const s=fresh()
 s.inv.flower=2
 s.satchel.favourites.push('flower')
 assert.ok(!exchange(s,'snowdrop'))
 s.satchel.favourites=[]
 assert.ok(!exchange(s,'koi')&&!exchange(s,'duck_family'))
 assert.ok(exchange(s,'snowdrop'))
 assert.deepEqual(s.inv,{snowdrop:1})
 assert.ok(acceptOriginal(s,'snowdrop'))
 assert.equal(caseCount(s).n,0)
})
test('Hoshino only takes one eligible original and protects favourites',()=>{
 const s=fresh()
 s.inv={koi:1,relic_lens:2,crystal:1,flower:3,shard:1}
 s.museum.donated.shard=0
 s.satchel.favourites.push('crystal')
 const give=id=>acceptOriginal(s,id)
 assert.deepEqual(offers(s),['relic_lens','koi','flower'])
 assert.ok(handOver(s,'relic_lens',give))
 assert.ok(!handOver(s,'relic_lens',give))
 assert.equal(s.inv.relic_lens,1)
 assert.ok(!handOver(s,'crystal',give))
 assert.ok(!handOver(s,'shard',give))
 assert.ok(handOver(s,'flower',give))
 s.satchel.favourites.push('koi')
 assert.ok(!handOver(s,'koi',give))
 assert.deepEqual(offers(s),[])
 assert.equal(s.inv.koi,1)
})
test('lost stock and failed handovers leave the record unchanged',()=>{
 const s=fresh()
 s.inv.coin=1
 assert.ok(!handOver(s,'coin',()=>false))
 delete s.inv.coin
 assert.ok(!handOver(s,'coin',()=>assert.fail('missing item')))
 assert.deepEqual(s.museum.donated,{})
})

import {habitats,candidates} from '../../src/systems/fish.js'
test('the summer museum can document all named fish with their habitat and weather restrictions',()=>{
 const fish=new Set()
 for(const habitat of habitats)for(const period of ['morning','day','evening','night'])for(const kind of ['clear','rain']){
  const pool=candidates(habitat,{period,kind,season:'summer',summerArchive:true})
  for(const [id] of pool)fish.add(id)
  if(habitat!=='falls'||kind==='rain'||period!=='morning')assert.ok(!pool.some(([k])=>k==='golden_char'))
 }
 assert.deepEqual(fish,new Set(FISH_IDS))
})

test('give all hands over one of each, leaves favourites and reports what was taken',()=>{
 const s=fresh()
 s.inv={shard:3,coin:1,stone:2,wood:9}
 s.satchel.favourites.push('coin')
 assert.deepEqual(giveAll(s,id=>acceptOriginal(s,id)),['shard','stone'])
 assert.deepEqual(s.inv,{shard:2,coin:1,stone:1,wood:9})
 assert.deepEqual(giveAll(s,id=>acceptOriginal(s,id)),[])
})
test('a reward is flagged from the moment it is reached until it is claimed',()=>{
 const s=fresh(),coast=galleries.find(g=>g.id==='shore')
 for(const id of coast.items.slice(0,2))s.museum.donated[id]=0
 assert.deepEqual(readyPrizes(s),[])
 assert.equal(nextPrize(s,coast).id,'chimes')
 s.museum.donated[coast.items[2]]=0
 assert.deepEqual(readyPrizes(s).map(p=>p.id),['chimes'])
 assert.deepEqual(readyPrizes(s,'ruins'),[])
 assert.equal(nextPrize(s,coast).id,'rocker')
 assert.ok(claimPrize(s,'chimes'))
 assert.deepEqual(readyPrizes(s),[])
})
