import test from 'node:test'
import assert from 'node:assert/strict'
import {R} from '../../src/world.js'
import {crossesHut,hutPoint,hutSeats,farmPoint} from '../../src/world/farmHut.js'
import {takeMarketSeat,leaveMarketSeat} from '../../src/world/marketSeat.js'
import {farmRoute} from '../../src/npc/farmRoute.js'
import {SLOTS,slotPoint,crossesMarketFence} from '../../src/world/square.js'

test('hut blocks approaches from all sides, leaves its path clear, and permits escape from old saves',()=>{
  for(const [x,z] of [[0,1],[0,-1],[1,0],[-1,0]]){
    assert.ok(crossesHut(hutPoint(x,z),hutPoint(0,0),.10))
    assert.ok(!crossesHut(hutPoint(0,0),hutPoint(x,z),.10))
  }
  assert.ok(!crossesHut(hutPoint(-.9,.50),hutPoint(.9,.50),.10))
  assert.ok(crossesHut(hutPoint(-1,0),hutPoint(1,0),.10))
})

test('the player has a separate seat and stands where she entered',()=>{
  const [tetsuo,sachi,guest]=hutSeats
  assert.ok(tetsuo.n.angleTo(sachi.n)*R>.25)
  assert.ok(guest.n.angleTo(sachi.n)*R>.25)
  const p={n:guest.approach.clone(),fwd:guest.fwd.clone(),face:guest.fwd.clone()}
  takeMarketSeat(p,guest)
  assert.equal(p.marketSeat.top,guest.top)
  assert.ok(p.n.equals(guest.n))
  leaveMarketSeat(p)
  assert.ok(p.n.equals(guest.approach))
})

test('market outings use the gate both ways and resting farmers enter the open front',()=>{
  const stall=slotPoint(SLOTS.kiko,-.12,.82),row=farmPoint(.75,-.25)
  for(const [a,b] of [[row,stall],[stall,hutSeats[1].n]]){
    const path=[a,...farmRoute(a,b,(_,end)=>[end])]
    assert.ok(path.includes(SLOTS.gate.n))
    assert.equal(path.at(-1),b)
    assert.ok(path.slice(1).every((p,i)=>!crossesMarketFence(path[i],p)))
    if(b===hutSeats[1].n)assert.equal(path.at(-2),hutSeats[1].approach)
  }
})
