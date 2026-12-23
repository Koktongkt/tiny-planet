import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { catalogue, species, references, inputs } from '../../src/collections/catalogue.js'
import { planPickup, samplePickup, pickupAttempt } from '../../src/collections/contact.js'
import { collectionSnapshot } from '../../src/collections/save.js'
import { report } from '../../tools/collection-audit.mjs'
import { ITEMS } from '../../src/game/items.js'
import { RECIPES, SPAWNS } from '../../src/game/recipes.js'
import { FORAGE } from '../../src/game/forageTable.js'
import { fresh, SAVE_VERSION } from '../../src/save/schema.js'
import { GESTURE_DUR, ITEM_GESTURE } from '../../src/game/actItems.js'

test('published audit matches registered items, spawn paths and recipe alternatives',()=>{
  assert.equal(report(),readFileSync(new URL('../../docs/collection-audit.md',import.meta.url),'utf8'))
  assert.deepEqual(Object.keys(catalogue),Object.keys(ITEMS))
  for(const row of Object.values(catalogue))assert.ok(row.from.length || row.recipes.length,row.id)
  for(const [zone,id,count] of SPAWNS)assert.ok(catalogue[id].from.some(s=>s.location===zone && s.count===count))
  for(const f of FORAGE)assert.ok(catalogue[f.id].from.some(s=>s.kind==='seasonal'))
  for(const r of RECIPES){
    assert.ok(catalogue[r.makes].recipes.includes(r.id))
    for(const id of inputs(r))assert.ok(catalogue[id].uses.includes(r.id))
  }
  assert.equal(catalogue.bike.storage,'tools')
  assert.equal(catalogue.bridgekit.storage,'unlocked.bridge')
  assert.ok(catalogue.soup_perfect.actions.includes('eat'))
  assert.ok(!catalogue.soup_perfect.actions.includes('drawer'))
  assert.equal(catalogue.honey.gesture,'bush')
  assert.equal(catalogue.water.tool,'can')
})
test('journal species stay distinct from spendable inventory',()=>{
  assert.equal(species.length,12)
  assert.deepEqual(species.filter(f=>!f.hasHabitat).map(f=>f.id),['ayu','char'])
  assert.deepEqual(species.find(f=>f.id==='koi').awards,['fish','koi'])
  assert.deepEqual(species.find(f=>f.id==='minnow').awards,['fish'])
})
test('legacy stock survives import and historical catches never mint inventory',()=>{
  const raw={day:6,inv:{fish:7,koi:1,unknown:2},seen:{fish:true},tools:{can:true},unlocked:{bridge:true}}
  const {save,stacks,genericFish}=collectionSnapshot(raw)
  assert.equal(save.v,SAVE_VERSION)
  assert.equal(genericFish,7)
  assert.deepEqual(save.inv,raw.inv)
  assert.deepEqual(save.fish,{})
  assert.equal(stacks.find(s=>s.id==='unknown').count,2)
  assert.deepEqual(collectionSnapshot(save).save,save)
})
test('complete save imports without aliasing or writing to player data',()=>{
  const raw=fresh()
  Object.assign(raw,{inv:Object.fromEntries(Object.keys(catalogue).filter(k=>catalogue[k].storage==='inv').map(k=>[k,2])),
    fish:{koi:{count:17,best:44,firstDay:0}},placed:[{uid:18,item:'chime',n:[0,1,0],rot:1}],
    taken:{'wood-forest-0':0},tools:{rod:true,bike:true},unlocked:{bridge:true},museum:{donated:{koi:0}}})
  raw.friends.list.baker={hearts:3,hit:{3:0}}
  raw.errands.list.push({id:'e0',accepted:true})
  const snap=collectionSnapshot(raw)
  assert.deepEqual(snap.save,raw)
  snap.save.fish.koi.count=0
  assert.equal(raw.fish.koi.count,17)
  assert.equal(snap.genericFish,2)
})
test('all authored gestures use ordered markers, including overrides',()=>{
  for(const id of new Set([...Object.keys(ITEM_GESTURE),...references])){
    const plan=planPickup(id)
    assert.equal(plan.duration,GESTURE_DUR[plan.gesture])
    assert.ok(plan.contact<plan.carry && plan.carry<plan.stow && plan.stow<plan.deposit)
    assert.equal(samplePickup(plan,-1).phase,'reach')
    assert.equal(samplePickup(plan,10).phase,'recover')
  }
  assert.equal(planPickup('wood',{wood:'scoop'}).gesture,'scoop')
})
for(const id of references)test(id+' deposits exactly once after confirmed grip and storage',()=>{
  const plan=planPickup(id)
  for(const hz of [12,30,60,120]){
    const events=[]
    const a=pickupAttempt(plan,k=>events.push('grip '+k),k=>events.push('store '+k))
    for(let n=0;n<2*hz;n++)a.step(samplePickup(plan,n/hz),true,true)
    assert.deepEqual(events,['grip '+id,'store '+id])
  }
})
test('misses, dropped contact window, cancellation and failed storage never award',()=>{
  for(const mode of ['miss','skip','cancel','no bag']){
    const p=planPickup('flower')
    const a=pickupAttempt(p,()=>{},()=>assert.fail(mode))
    if(mode!=='skip')a.step(samplePickup(p,.42),mode!=='miss',false)
    if(mode==='cancel')a.cancel()
    a.step(samplePickup(p,2),true,mode!=='no bag')
  }
})

import { Group, Vector3 } from 'three'
import { makeGrip } from '../../src/collections/grip.js'

test('two-handed attachment tracks a turned actor and reports unreachable targets',()=>{
  const parent=new Group(), B={root:new Group()}, S={}
  parent.position.set(4,1,-6)
  parent.rotation.set(.3,1,.25)
  parent.add(B.root)
  for (const side of ['R','L']){
    const up=B['up'+side]=new Group(), fo=B['fo'+side]=new Group()
    B.root.add(up)
    up.position.x=side==='R'?.045:-.045
    up.add(fo)
    fo.position.y=-.08
    S['el'+side]=new Vector3(0,-.08,0)
    S['hd'+side]=new Vector3(0,-.16,0)
  }
  const solve=makeGrip(),plan=planPickup('wood'),out=new Vector3()
  const point=parent.localToWorld(new Vector3(0,-.10,.075))
  const bag=parent.localToWorld(new Vector3(.01,-.10,.062))
  const contact=samplePickup(plan,plan.duration*plan.contact)
  assert.ok(solve(B,S,plan,contact,point,bag,.045,out)<.001)
  assert.ok(out.distanceTo(point)<.001)
  const storage=samplePickup(plan,plan.duration*plan.deposit)
  assert.ok(solve(B,S,plan,storage,point,bag,.045,out)<.001)
  assert.ok(out.distanceTo(bag)<.001)
  assert.ok(solve(B,S,plan,contact,new Vector3(90,0,0),bag,.045,out)>1)
})
