import './_dom-stub.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {R,around} from '../../src/world.js'
import {forestNight} from '../../src/world/forestNight.js'
import {forestSeats,beds,requestFor,giantFrame,pendingRemedy} from '../../src/world/forestStops.js'
import {moments} from '../../src/world/forestMoments.js'
import {forestSlot,forestAction} from '../../src/npc/forestDays.js'
import {takeMarketSeat,leaveMarketSeat} from '../../src/world/marketSeat.js'
import {forestWildlife} from '../../src/world/forestWildlife.js'
import {groveTrees,basin,planting} from '../../src/world/forestLayout.js'
import {HOUSES} from '../../src/world/village.js'

test('night effects share one bounded point buffer with no lights, including all Keeper moments',()=>{
  const night=forestNight()
  assert.equal(night.group.children.length,3)
  const [caps,moon,lights]=night.group.children
  assert.equal(caps.count,54) // nine per colony: four in the forest, two by the north wood's logs
  assert.ok(!night.group.children.some(o=>o.isLight))
  for(const [name,n] of [['basin',basin.n],['memory',planting.n],['wander',planting.n],['flowers',beds[1].n],['roots',giantFrame.n]]){
    for(let i=0;i<60;i++){
      night.update(i/6,n,1,0,{name,u:i/60})
      assert.ok(lights.visible)
      const g=lights.geometry
      assert.ok(g.drawRange.count>12 && g.drawRange.count<=g.attributes.position.count)
      assert.ok(g.attributes.position.array.every(Number.isFinite))
    }
  }
  night.update(0,beds[0].n,0,0)
  assert.ok(!lights.visible && moon.visible)
  night.dispose()
})
test('forest encounters cancel when a condition fails, then wait before another choice',()=>{
  const next=moments()
  assert.equal(next(14,['hand'],0).name,'hand')
  assert.equal(next(.5,['hand','friend'],0).name,'hand')
  assert.equal(next(.1,['friend'],0),null)
  assert.equal(next(30,['friend'],0),null)
  assert.equal(next(60,['friend'],0).name,'friend')
})
test('one root and five logs (three in the forest, two in the north wood) preserve a safe exit and tangent seat direction',()=>{
  assert.equal(forestSeats.length,6)
  for(const seat of forestSeats){
    const start=around(seat.n,.3/R,1)
    const player={n:start.clone(),fwd:start.clone(),face:start.clone()}
    takeMarketSeat(player,seat)
    assert.equal(player.marketSeat.forest,seat.forest)
    assert.equal(typeof player.marketSeat.pose,'function')
    assert.ok(Math.abs(player.n.dot(player.face))<1e-6)
    leaveMarketSeat(player)
    assert.ok(player.n.equals(start))
  }
})
test('the workbench rotates herbs and preserves Ume’s scheduled exchanges',()=>{
  assert.deepEqual([0,1,2,3,4,5,6,7].map(requestFor),[null,'moonleaf',null,'lavender',null,'sunpetal',null,'moonleaf'])
  const saved={'ume-bench':3,'ume-mixed':1}
  assert.ok(pendingRemedy(saved))
  saved['ume-mixed']=3
  assert.ok(!pendingRemedy(saved))
  const elder=(day,period,a)=>forestSlot('old lady',day,period,a,false,true)
  assert.equal(elder(1,'day',1).stage,'mix')
  assert.equal(elder(5,'day',.7).stage,'dispense')
  assert.equal(elder(1,'evening',1.45).stage,'serve')
  assert.equal(elder(1,'morning',5.2).stage,'teach')
})
test('visitors avoid rain and Natsu waits for Momo',()=>{
  for(const [key,d,per,a,stage] of [['grandpa',2,'evening',1.44,'contemplate'],['basket girl',1,'day',.5,'admire'],['scholar',2,'day',.92,'fieldNotes']]){
    assert.equal(forestSlot(key,d,per,a,false)?.stage,stage)
    assert.equal(forestSlot(key,d,per,a,true),null)
  }
  const slot=key=>forestSlot(key,0,'day',1,false)
  assert.equal(slot('big sister').stage,'dust')
  assert.ok(slot('old lady').n.distanceTo(slot('toddler').n)*R>.4)
  assert.equal(forestAction(slot('big sister'),[],'dust'),null)
  assert.equal(forestAction(slot('big sister'),[{key:'toddler',n:slot('toddler').n,ready:true,w:{},st:{move:0}}],'dust'),'dust')
})
test('companion actors stay finite through their arrival, visit and exit',()=>{
  const life=forestWildlife(groveTrees([],HOUSES))
  for(const [name,site] of [['chirp',life.hosts[2]],['friend',life.hosts[0]],['watch',life.sites[0]],['duel',life.sites[0]]]){
    const e={name,u:0},n=around(site.tree.n,1.6/R,1)
    for(let i=0;i<160;i++){
      e.u=i/160
      life.update(1/30,i/30,n,e,'root')
      life.group.updateMatrixWorld()
      life.group.traverseVisible(obj=>assert.ok(obj.matrixWorld.elements.every(Number.isFinite)))
    }
    life.update(.03,6,n)
  }
  life.hide()
})
test('leaving the forest ends a special visit without spending its quiet interval',()=>{
  const next=moments()
  assert.equal(next(14,['watch'],0).name,'watch')
  for(let i=0;i<300;i++)assert.equal(next(0,[],0),null)
  assert.equal(next(.02,['watch'],0),null)
  assert.equal(next(88,['watch'],0).u,0)
})
