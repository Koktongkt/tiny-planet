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
      if(slot('scholar'))assert.equal(slot('old lady').stage,'compare')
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
