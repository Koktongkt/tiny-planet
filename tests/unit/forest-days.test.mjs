import { cottageWings,clearCottageForage } from '../../src/world/apothecarySite.js'
import { addBlockers,clearBlockers,insideBlocker } from '../../src/world/blockers.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { forestSlot, forestAction, installForestDays, umePlan, momoPlan } from '../../src/npc/forestDays.js'
import { HOUSES, onHouse } from '../../src/world/village.js'
import { R } from '../../src/world.js'

test('forest home assignments retain the market and the following relationship',()=>{
  const walkers=[{key:'old lady'},{key:'toddler',visitEvery:2,visitOn:1},{key:'big sister',follow:'toddler'}]
  installForestDays(walkers)
  assert.equal(walkers[0].plan,umePlan)
  assert.equal(walkers[1].plan,momoPlan)
  assert.equal(walkers[1].visitOn,1)
  assert.equal(walkers[2].follow,'toddler')
  for(const [n,i] of [[umePlan.night.n,10],[momoPlan.night.n,9],[walkers[2].n,9]]){
    const d=n.angleTo(HOUSES[i])*R
    assert.ok(d>.5 && d<.87)
  }
})
test('forest visits never double book the lake, market or tea',()=>{
  for(let d=0;d<60;d++){
    for(const a of [.1,.57,1.02]){
      const slot=key=>forestSlot(key,d,'day',a,false)
      if(d%2 || d%6===4)assert.equal(slot('toddler'),null)
      if(d%3===0)assert.equal(slot('scholar'),null)
      if(slot('scholar'))assert.equal(slot('old lady').stage,{fieldNotes:'compare',remedy:'dispense'}[slot('scholar').stage])
      if(slot('cap boy'))assert.equal(slot('toddler').stage,'bug')
      for(const key of ['scholar','cap boy'])assert.equal(forestSlot(key,d,'day',a,true),null)
    }
  }
})
test('shared gestures wait until both partners are in place',()=>{
  for(const [period,a] of [['morning',5.23],['day',.1],['evening',1.8]]){
    const spot=forestSlot('old lady',2,period,a,false)
    const child=forestSlot('toddler',2,period,a,false)
    const actor={key:'toddler',n:child.n,w:{},st:{move:1},ready:true}
    assert.equal(forestAction(spot,[actor],spot.stage),null)
    actor.st.move=0
    assert.equal(forestAction(spot,[actor],spot.stage),spot.stage)
    actor.w.talking=true
    assert.equal(forestAction(spot,[actor],spot.stage),null)
  }
})
test('only selected clear nights allow Ume a final visit',()=>{
  assert.equal(forestSlot('old lady',3,'night',2,false).stage,'listen')
  assert.equal(forestSlot('old lady',3,'night',2,true),null)
  assert.equal(forestSlot('old lady',3,'night',2.6,false),null)
  assert.equal(forestSlot('old lady',2,'night',2,false),null)
})

test('the steps and workbench leave room for Ume and displaced forage',()=>{
  addBlockers('apothecary',cottageWings)
  addBlockers('house',[{id:'house#10',n:HOUSES[10],r:.49/R}])
  try{
    const tea=umePlan.day.find(stop=>stop.stage==='tea')
    const sort=umePlan.day.find(stop=>stop.stage==='sort')
    for(const stop of [tea,sort])assert.ok(!insideBlocker(stop.n,{grow:.08}))
    assert.ok(sort.n.angleTo(onHouse(10,-.39,.48))*R<.27)
    const fixed=onHouse(9,.2,.91)
    const run=()=>{
      const spots=[{id:'leaf',n:HOUSES[10]},{id:'nut',n:fixed}]
      clearCottageForage(spots,()=>false)
      assert.equal(spots[0].id,'leaf')
      assert.equal(spots[0].stand,spots[0].n)
      assert.ok(!insideBlocker(spots[0].n,{grow:.14}))
      assert.equal(spots[1].n,fixed)
      return spots[0].n.toArray()
    }
    assert.deepEqual(run(),run())
  }finally{clearBlockers()}
})

test('morning chores and the shared trail have distinct destinations',()=>{
  assert.ok(umePlan.morning.some(s=>s.stage==='water'))
  assert.ok(umePlan.day.some(s=>s.stage==='mix'))
  const sister=forestSlot('big sister',0,'morning',4.7,false)
  assert.equal(sister.stage,'flowers')
  assert.equal(forestSlot('big sister',0,'morning',5.2,false),null)
  const carving=forestSlot('big sister',0,'day',.16,false)
  assert.equal(carving.stage,'carving')
  for(const key of ['old lady','toddler']){
    assert.ok(carving.n.angleTo(forestSlot(key,0,'day',.16,false).n)*R>.3)
  }
})

test('remedy collection and family tea avoid regular outings and rain',()=>{
  for(let d=0;d<60;d++){
    const slot=(key,period,a,wet=false)=>forestSlot(key,d,period,a,wet)?.stage
    if(d%6===5){
      assert.equal(slot('old lady','day',.61),'dispense')
      assert.equal(slot('scholar','day',.61),'remedy')
      assert.equal(slot('scholar','day',.61,true),undefined)
    }
    if(d%2 || d%6===4)assert.equal(slot('big sister','day',.16),undefined)
    if(d%3===1){
      assert.equal(slot('old lady','evening',1.45),'serve')
      assert.equal(slot('toddler','evening',1.45),'snack')
      assert.equal(slot('big sister','evening',1.45),'family')
      assert.equal(slot('toddler','evening',1.76),'gift')
    }
    for(const key of ['toddler','big sister']){
      assert.equal(slot(key,'evening',1.45,true),'shelter')
      assert.equal(slot(key,'night',2.3,true),undefined)
    }
  }
})

test('a remedy or snack waits for its partner and pauses during dialogue',()=>{
  for(const [key,partner,d,period,a] of [
    ['scholar','old lady',5,'day',.6],['old lady','scholar',5,'day',.6],
    ['toddler','old lady',1,'evening',1.45],['big sister','old lady',1,'evening',1.45],
    ['old lady','toddler',1,'evening',1.45]
  ]){
    const spot=forestSlot(key,d,period,a,false)
    const other={key:partner,n:forestSlot(partner,d,period,a,false).n,ready:true,st:{move:0},w:{}}
    assert.equal(forestAction(spot,[],spot.stage),null)
    assert.equal(forestAction(spot,[other],spot.stage),spot.stage)
    other.w.talking=true
    assert.equal(forestAction(spot,[other],spot.stage),null)
  }
})
