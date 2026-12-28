import test from 'node:test'
import assert from 'node:assert/strict'
import recipes from '../../src/collections/islandPlan.json' with {type:'json'}
import {sources,extraSpots,inWindow,bonus} from '../../src/collections/fieldPlus.js'
import {FORAGE_BY_ID} from '../../src/game/forageTable.js'
import {stage,forageSlot} from '../../src/collections/fieldRules.js'
import {clearApproach,freeStand,findBeds,outsidePaddies} from '../../src/collections/fieldLayout.js'
import {placeSpots} from '../../src/game/spotLayout.js'
import {VILLAGE} from '../../src/world/village.js'
import {R,ZONES,zv,waterAt,seaDepth} from '../../src/world.js'
const centres=Object.fromEntries(Object.entries(ZONES).map(([k,v])=>[k,zv(v)]))
const old=placeSpots(centres,VILLAGE,()=>false,centres.meadow)
const extra=extraSpots(centres)
const sites=old.concat(extra)
test('151 designs cover all 124 finds and all ingredients can resolve',()=>{
 const raw=new Set([...Object.values(sources).flat(),...sites.filter(s=>!s.water).map(s=>s.item),'firefly']) // fireflies are caught in the air
 assert.equal(raw.size,124)
 assert.equal(new Set(recipes.map(r=>r.name)).size,151)
 const refs=new Set(recipes.flatMap(r=>[...r.needs.flatMap(([key])=>key),r.study?.[0]]))
 assert.deepEqual([...raw].filter(id=>!refs.has(id)),['eggshell']) // for the museum only
 const have=new Set([...raw,'fish'])
 for(let i=0;i<recipes.length;i++)for(const r of recipes){
  if(r.gift&&!have.has(r.gift[1]))continue
  if(r.needs.every(([k,n])=>n>0&&[k].flat().every(id=>have.has(id))))have.add(r.id)
 }
 assert.deepEqual(recipes.filter(r=>!have.has(r.id)),[])
 for(const [key,n] of [['study',17],['gift',19],['quest',8]])assert.equal(recipes.filter(r=>r[key]).length,n)
 assert.equal(recipes.filter(r=>/bamboo|shoot/i.test(r.name)).length,0)
})
test('additional finds preserve legacy positions, clear dry stands and spacing',()=>{
 const before=findBeds(old,()=>false),after=findBeds(sites,()=>false)
 assert.equal(new Set(sites.map(s=>s.id)).size,sites.length)
 for(const [id,bed] of before)assert.deepEqual(after.get(id),bed)
 const placed=[]
 for(const s of sites.filter(s=>!s.water)){
  const b=after.get(s.id)
  assert.ok(b,s.id)
  for(const v of [b.n,b.stand,b.approach])assert.ok(outsidePaddies(v)&&!waterAt(v)&&!seaDepth(v),s.id)
  assert.ok(clearApproach(b.approach,b.stand),s.id+' player approach')
  assert.ok(b.n.distanceTo(b.stand)*R<.181 && b.standPos.length()-b.pos.length()<=.018001,s.id+' hand reach')
  if(s.zone==='coast')assert.ok(s.n.distanceTo(b.n)*R<1,s.id+' left its dune beach')
  assert.ok(placed.every(p=>p.distanceTo(b.n)*R>.389),s.id)
  placed.push(b.n)
 }
})
test('weather, tide, spring and night windows do not bypass cooldowns',()=>{
 const ok=(id,wet=false,night=false,season='summer',phase=0)=>inWindow(id,1,wet,night,season,phase)
 for(const id of ['gold_shoot','spring_tea','catkin','eggshell']){assert.ok(!ok(id));assert.ok(ok(id,false,false,'spring'))}
 for(const id of ['blue_lotus','chanterelle']){assert.ok(!ok(id));assert.ok(ok(id,true))}
 for(const id of ['pearl','message','rare_glass']){assert.ok(!ok(id));assert.ok(ok(id,false,false,'summer',Math.PI/2))}
 assert.ok(ok('moon_fungus',false,true)&&!ok('moon_fungus'))
 assert.ok(!ok('nectar',true))
 for(const sp of extra.filter(s=>s.days)){
  assert.equal(stage(sp,0,0,0,0),'cut')
  assert.equal(stage(sp,sp.days-1,0,0,0),'growing')
  assert.equal(stage(sp,sp.days,0,0,0),'ripe')
 }
})
test('native harvest bonuses are bounded and all reward types reachable',()=>{
 for(const [source,expected] of Object.entries({apiary:['wax','gold_comb','wild_honey'],dig:['ceramic','inscription'],garden:['seedpack'],remedy:['medicinal_bloom'],flock:['soft_fleece']})){
  const all=new Set()
  for(let day=0;day<10;day++){
   const gifts=[1,2,3,4].flatMap(i=>bonus(source,day,i))
   assert.equal(gifts.length,new Set(gifts).size)
   gifts.forEach(g=>all.add(g))
  }
  assert.deepEqual(all,new Set(expected))
 }
})

import {lessons} from '../../src/collections/fieldLessons.js'
import {shoreDist} from '../../src/world/shore.js'
test('only the intended villager teaches a gift lesson, once',()=>{
 const learned=[]
 const b=lessons(r=>learned.push(r.id))
 b.gift('Nagi','rice')
 assert.ok(!b.known.has('pearice'))
 b.gift('Tetsuo','rice')
 b.gift('Tetsuo','rice')
 assert.deepEqual(learned,['pearice'])
 b.find('rice');b.find('fish')
 assert.ok(b.known.has('ball'))
 b.gift('Koharu','acorn_cookie')
 assert.ok(b.known.has('bee'))
 b.study('relic_bowl')
 assert.ok(b.known.has('teaset'))
})
test('quest counters distinguish species, individual catches and paddy gates',()=>{
 const b=lessons()
 for(const i of [1,2,3])b.catchFish('minnow','lake','morning',i)
 assert.ok(b.known.has('pier'))
 b.catchFish('catfish','lake','evening',4)
 b.catchFish('mackerel','harbour','evening',5)
 assert.ok(b.known.has('hotpot'))
 for(const i of [0,1,2,2])b.progress('goldbowl',i)
 assert.ok(!b.known.has('goldbowl'))
 b.progress('goldbowl',3)
 assert.ok(b.known.has('goldbowl'))
})
test('shore additions sit beside the drawn waterline',()=>{
 const all=findBeds(sites,()=>false)
 for(const s of extra)if(s.zone==='lake'||s.zone==='harbour'){
  const d=shoreDist(all.get(s.id).n)
  assert.ok(d>.06&&d<.38,s.id)
 }
})

test('a busy stance selects a clear side without changing the saved location',()=>{
 const spot=sites.find(s=>s.id==='mushroom-show-0')
 const bed=findBeds([spot],()=>false).get(spot.id)
 const P={n:bed.approach}
 assert.equal(freeStand(bed,P,()=>true),bed.stand)
 const free=n=>n.distanceTo(bed.stand)*R>.22
 const other=freeStand(bed,P,free)
 assert.ok(other&&free(other)&&clearApproach(P.n,other))
 assert.ok(Math.abs(other.distanceTo(bed.n)*R-.18)<.001)
 assert.equal(freeStand(bed,P,()=>false),null)
})

test('all seasonal beds can appear without adding to the daily quota',()=>{
 for(const season of Object.values(FORAGE_BY_ID)){
  const beds=sites.filter(s=>s.item===season.id && s.forage!==undefined)
  const seen=new Set()
  for(let day=0;day<7;day++){
   const live=beds.filter(s=>forageSlot(s.forage,season,day)<season.n)
   assert.equal(live.length,season.n,season.id)
   for(const s of live)seen.add(s.id)
  }
  assert.equal(seen.size,beds.length,season.id)
 }
})
