import {test} from 'node:test'
import assert from 'node:assert/strict'
import {fresh} from '../../src/save/schema.js'
import {slot} from '../../src/ui/bag/artIndex.js'
import {group,info} from '../../src/ui/bag/inventory.js'
import {projects} from '../../src/making/projects.js'
import {meals,menu,steps,registerMeals,beginMeal,eatSample,benefit,blocked,portions} from '../../src/kitchen/meals.js'
import {RECIPES} from '../../src/game/recipes.js'
const items={}
registerMeals(items)
const sample={sample:true}
function stock(r){
  const s=fresh()
  s.inv={}
  for(const [ids,n] of r.needs)s.inv[[ids].flat()[0]]=n
  return s
}
test('128 unique plans, each ingredient and both dish grades have art',()=>{
  assert.equal(new Set([...projects,...meals].map(r=>r.id)).size,128)
  assert.equal(menu.size,44)
  for(const r of meals){
    assert.equal(steps(r).length,5)
    for(const [ids] of r.needs)for(const id of [ids].flat())assert.ok(slot(id),id)
    for(const id of [r.makes,r.makes+'_perfect']){
      assert.ok(slot(id)&&items[id]&&benefit(id).energy>0,id)
      assert.equal(group(id),'Food')
      assert.ok(info(id).actions.includes('eat'),id)
    }
  }
})
test('every dish is edible and credited exactly once for play, perfect, skip and auto',()=>{
  for(const r of meals)for(const mode of ['play','perfect','skip','auto']){
    const s=stock(r)
    s.settings.autoCook=mode==='auto'
    const job=beginMeal(s,r,sample)
    const {item}=job.finish({perfect:mode!=='play',skip:mode==='skip'})
    assert.equal(item,r.makes+(mode==='perfect'?'_perfect':''))
    assert.deepEqual(s.inv,{[item]:1})
    assert.equal(job.finish(),null)
    s.energy=1
    assert.ok(eatSample(s,item,0))
    assert.ok(s.energy>1)
    assert.equal(eatSample(s,item,0),false)
    assert.deepEqual(s.inv,{})
  }
})
test('stove access, learning, cancellation and changed stock',()=>{
  const r=meals.find(x=>x.gift),s=stock(r)
  assert.equal(blocked(s,r),'Recipe locked')
  s.unlocked['plan:'+r.id]=true
  assert.equal(beginMeal(s,r,{atStove:false}),null)
  const job=beginMeal(s,r)
  job.cancel()
  assert.equal(job.finish(),null)
  assert.deepEqual(s.inv,stock(r).inv)
  const next=beginMeal(s,r)
  delete s.inv[Object.keys(s.inv).at(-1)]
  const copy={...s.inv}
  assert.equal(next.finish(),null)
  assert.deepEqual(s.inv,copy)
})
test('tea supports mixed leaves and herbs',()=>{
  const s=fresh()
  s.inv={tea:1,herbs:1,water:1}
  beginMeal(s,menu.get('teacup'),sample).finish()
  assert.deepEqual(s.inv,{teacup:1})
})
test('bread and jam become toast',()=>{
  const s=fresh()
  s.inv={flour:2,honey:1,water:1,berries:4}
  for(const id of ['bread','jam','toast'])beginMeal(s,menu.get(id),sample).finish()
  assert.deepEqual(s.inv,{toast:1})
})
test('a batch is cooked once and pays for every portion',()=>{
  const s=fresh(),tea=menu.get('teacup')
  s.inv={tea:3,herbs:2,water:5}
  assert.equal(portions(s,tea),2)
  for(const n of [0,1.5,3])assert.equal(beginMeal(s,tea,sample,n),null)
  assert.equal(beginMeal(s,tea,sample,2).finish({perfect:true}).perfect,true)
  assert.equal(s.inv.teacup_perfect,2)
  assert.equal(s.inv.water,3)
  assert.equal((s.inv.tea||0)+(s.inv.herbs||0),1)
  assert.equal(s.crafted,2)
  for(const r of meals){const one=stock(r);assert.equal(portions(one,r),1,r.id)}
})
test('the bench cooks the simple dishes it always did, the stove cooks the rest',()=>{
  const at={sample:true,atStove:false,atBench:true}
  assert.equal(blocked(stock(menu.get('soup')),menu.get('soup'),at),'')
  assert.equal(blocked(stock(menu.get('soup')),menu.get('soup'),{sample:true,atStove:false}),'Visit the stove')
  for(const r of RECIPES.filter(r=>r.cat==='Food')){
    const m=menu.get({jam_sky:'skyjam',soup_veg:'veg'}[r.id]||r.makes)
    assert.equal(blocked(stock(m),m,at),r.at==='stove'?'Visit the stove':'',r.id)
  }
  assert.equal(blocked(stock(menu.get('bread')),menu.get('bread'),at),'Visit the stove')
})
