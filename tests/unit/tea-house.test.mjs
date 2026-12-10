import test from 'node:test'
import assert from 'node:assert/strict'
import {R} from '../../src/world.js'
import {teaPlayerSeat,teaGuestSeat,teaTable} from '../../src/world/teaHouse.js'
import {takeMarketSeat,leaveMarketSeat} from '../../src/world/marketSeat.js'
import {teaHostAction,teaVisitDays} from '../../src/npc/teaHost.js'

test('parasol seats face the table independently and standing restores the approach',()=>{
  assert.ok(teaPlayerSeat.n.angleTo(teaGuestSeat.n)*R>.5)
  for(const s of [teaPlayerSeat,teaGuestSeat]){
    assert.ok(s.fwd.dot(teaTable.clone().projectOnPlane(s.n).normalize())>.99)
    const player={n:s.approach.clone(),fwd:s.fwd.clone(),face:s.fwd.clone()}
    takeMarketSeat(player,s)
    assert.ok(player.n.equals(s.n))
    assert.equal(player.marketSeat.top,s.top)
    leaveMarketSeat(player)
    assert.ok(player.n.equals(s.approach))
  }
})

test('a seated arrival gets one welcome, one pour and a laugh before idle',()=>{
  const host={},actions=[]
  for(let i=0;i<220;i++){
    const act=teaHostAction(host,.1,true,true,false,false)
    if(act!==actions.at(-1))actions.push(act)
  }
  assert.deepEqual(actions,['teaWelcome','teaPour','teaLaugh','teaIdle'])
  teaHostAction(host,.1,false,false,false,false)
  assert.equal(teaHostAction(host,.1,true,false,false,false),'teaWelcome')
})

test('a seated player is poured tea when they ask for it, not just for sitting down',()=>{
  const host={}
  teaHostAction(host,.1,true,false,false,false)
  teaHostAction(host,3,true,false,false,false)
  assert.equal(teaHostAction(host,.1,true,false,true,false),'teaIdle')
  assert.equal(teaHostAction(host,3,true,false,true,false),'teaIdle')
  assert.equal(teaHostAction(host,.1,true,false,true,false,true),'teaPour')
  for(let i=0;i<44;i++)teaHostAction(host,.1,true,false,true,false)
  assert.notEqual(teaHostAction(host,.1,true,false,true,false),'teaPour')
})

test('the two stools: a guest heads for the free one, yields an unsat stool, keeps a stool once sitting',async()=>{
  const {TEA,guestStool,guestGone,playerMaySit,setPlayerStool,orderTea}=await import('../../src/world/teaSeats.js')
  const reset=()=>{TEA.player=-1;TEA.guests.clear();TEA.order=null;TEA.sip=null}
  reset()
  // a guest prefers the right stool; the player may still take it while the guest is only on the way
  assert.equal(guestStool('grandma',false),1)
  assert.ok(playerMaySit(1))
  setPlayerStool(1)
  assert.equal(guestStool('grandma',false),0) // she goes round to the other stool
  assert.equal(guestStool('grandma',true),0)  // and sits there
  setPlayerStool(-1)
  assert.equal(playerMaySit(0),false)         // her stool is taken
  assert.ok(playerMaySit(1))
  // once sitting she keeps her stool even when the player sits beside her
  setPlayerStool(1); assert.equal(guestStool('grandma',true),0)
  // both stools taken: a second guest waits, and the player can't sit anywhere else
  assert.equal(guestStool('scholar',false),-1)
  setPlayerStool(-1)
  assert.equal(guestStool('scholar',false),1)
  assert.equal(guestStool('scholar',true),1)
  assert.equal(playerMaySit(0),false); assert.equal(playerMaySit(1),false)
  guestGone('grandma'); guestGone('scholar')
  assert.ok(playerMaySit(0) && playerMaySit(1))
  // tea: only seated, one order at a time, and standing up cancels it
  assert.equal(orderTea(),false)
  setPlayerStool(0); assert.equal(orderTea(),true); assert.equal(orderTea(),false)
  setPlayerStool(-1); assert.equal(TEA.order,null)
  reset()
})

test('both elders get a tea day without displacing either existing visitor',()=>{
  const cycle=['scholar','farm wife','grandpa','scholar','farm wife','grandma']
  for(let day=0;day<18;day++){
    const due=Object.keys(teaVisitDays).filter(key=>{
      const {visitEvery,visitOn}=teaVisitDays[key]
      return day%visitEvery===visitOn
    })
    assert.deepEqual(due,[cycle[day%cycle.length]])
  }
})

test('a nearby host yields the action to sitting and standing at the tea stool',async()=>{
  const {TALK,talkWins}=await import('../../src/talk/state.js')
  const original={...TALK}
  try {
    Object.assign(TALK,{near:{key:'yukata lady'},nearD:.1,open:null})
    assert.equal(talkWins({seatPriority:true}),false)
    assert.equal(talkWins(null),true)
  } finally {Object.assign(TALK,original)}
})
