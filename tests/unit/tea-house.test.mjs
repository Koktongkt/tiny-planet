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

test('a player can request tea by sitting after an earlier greeting',()=>{
  const host={}
  teaHostAction(host,.1,true,false,false,false)
  teaHostAction(host,3,true,false,false,false)
  assert.equal(teaHostAction(host,.1,true,false,true,false),'teaPour')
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
