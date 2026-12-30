import test from 'node:test'
import assert from 'node:assert/strict'
import {marketVisit,counters,openCounter} from '../../src/beefarm/squareVisits.js'
import {R} from '../../src/world.js'
import {FARM_BLOCKERS} from '../../src/beefarm/layout.js'
import {actors,addBlockers,insideBlocker,clearBlockers} from '../../src/world/blockers.js'
import {slotPoint,SLOTS,spot,marketObstacles,slotColliders,crossesMarketFence} from '../../src/world/square.js'
import {entersWater} from '../../src/world/playerWater.js'
import {dailyWalker,roundOf} from '../../src/beefarm/daily.js'
import {visits,outingDay,playPartner,playSession} from '../../src/beefarm/visits.js'

test.before(()=>{
  const {fixtures,scenery}=marketObstacles()
  addBlockers('visit-test',[...FARM_BLOCKERS,...slotColliders(),...fixtures,...scenery])
})
test.after(()=>clearBlockers('visit-test'))
const momo=()=>({key:'toddler',w:{talking:false},ready:true,n:spot(.95,1.55),st:{move:0,act:'play'}})
test('days are sparse, with solo deliveries and joint visit days on Momo market days',()=>{
  const days=Array.from({length:12},(_,i)=>i)
  assert.deepEqual(days.filter(d=>outingDay(d,false)),[1,4,7,10])
  assert.deepEqual(days.filter(d=>outingDay(d,true)),[1,7])
})
test('Momo must be nearby, awake and free of player and villager interactions',()=>{
  const n=visits[1].n
  for(const patch of [{ready:false},{w:{talking:true}},{st:{act:'nap'}},{st:{act:'play',move:.7}},
    {n:visits[0].n},{familyCue:{}},{keeperCue:{}},{playCue:{until:55}},{visitHost:'masaru'}]){
    assert.equal(playPartner(n,[{...momo(),...patch}],21),null)
  }
  const m=momo(),session=playSession(n)
  assert.equal(playPartner(n,[m],21),m)
  session.begin(m,21)
  assert.equal(session.active(23),m)
  m.w.talking=true
  assert.equal(session.active(24),null)
  assert.equal(m.playCue,undefined)
  assert.equal(m.st.koharuGame,undefined)
  session.begin(m,30)
  const other=m.playCue={until:32}
  session.stop()
  assert.equal(m.playCue,other)
})
function simulate(t,records,day,friend,rainAfter=Infinity,hosts=[]){
  const pair=records.map((r,i)=>dailyWalker(!!i,r))
  const people=friend?[friend,...hosts]:hosts
  for(const host of hosts)actors.place(host,host.n,.113)
  if(friend)actors.place(friend,friend.n,.092)
  const cleanup=()=>{pair.forEach(w=>w.dispose());if(friend)actors.remove(friend);hosts.forEach(h=>actors.remove(h))}
  t.after(cleanup)
  const actions=[]
  for(let j=0;j<4600;j++){
    const now=j*.05
    pair.forEach((w,i)=>{
      const prev=w.n.clone(),before=w.mode
      const d=w.tick({pilot:{speed:i?.08863:.12174}},.05,{day,people,now,phase:0,rain:now>rainAfter?.8:0})
      if(w.mode!==before&&['perform','playing'].includes(w.mode))actions.push(w.mode==='playing'?'play':w.id)
      assert.ok(d<.02)
      if(d){
        for(const p of people)assert.ok(w.n.distanceTo(p.n)*R>=(i?.092:.113)+(p===friend?.092:.113)-1e-6,p.key)
        assert.ok(!crossesMarketFence(prev,w.n)&&!entersWater(prev,w.n))
        assert.ok(!insideBlocker(w.n)||insideBlocker(w.n).what==='farmBench')
      }
    })
    if(pair.every(w=>w.mode!=='inside'))assert.ok(pair[0].n.distanceTo(pair[1].n)*R>.204)
  }
  const states=pair.map(w=>w.mode)
  cleanup()
  return {actions,states}
}
test('one delivery and play round, then both resume work without repeats on remount',t=>{
  const records=[{},{}],friend=momo()
  const {actions}=simulate(t,records,1,friend)
  for(const id of ['delivery','outing','play'])assert.equal(actions.filter(x=>x===id).length,1,id)
  assert.equal(records[0].delivered,1)
  // Each goes on with the next job of that day's round.
  const next=i=>roundOf('day',i,1)[1].id
  assert.ok(actions.indexOf(next(0))>actions.indexOf('delivery')&&actions.indexOf(next(1))>actions.indexOf('play'))
  assert.equal(friend.playCue,undefined)
  assert.ok(!simulate(t,records,1,friend).actions.some(a=>['delivery','outing','play'].includes(a)))
})
test('the outing works without Momo, and Mitsuki can deliver on her own',t=>{
  const absent=simulate(t,[{},{}],7,null).actions
  assert.ok(absent.includes('outing')&&!absent.includes('play'))
  const solo=simulate(t,[{},{}],4,momo()).actions
  assert.ok(solo.includes('delivery')&&!solo.includes('outing'))
})
test('rain on the way out cancels the handoff and sends both home',t=>{
  const records=[{},{}]
  const {states}=simulate(t,records,1,momo(),48)
  assert.deepEqual(states,['inside','inside'])
  assert.equal(records[0].delivered,undefined)
})

const stands=()=>counters.map(({id,host},i)=>({
  key:host,ready:true,availableForChat:true,w:{},n:slotPoint(SLOTS[id],...[
    [-.467,.605],[.08,.72],[-.47,1.05],[-.08,.44]
  ][i])
}))
test('each stall can respond, yields to a customer and releases the greeting for dialogue',()=>{
  const hosts=stands()
  for(const [i,stop] of counters.entries()){
    const person=hosts[i],n=stop.n.clone(),visit=marketVisit(false,n,.113)
    assert.ok(visit.start(hosts,1,person.key),stop.id)
    assert.equal(visit.step(.1,hosts,1.1,person.key),person.n)
    person.w.talking=true
    assert.equal(visit.step(.1,hosts,1.2,person.key),null)
    assert.equal(person.beeGuest,undefined)
    actors.place(person,n,.113)
    try{assert.equal(openCounter(stop,n,.113,hosts),false)}finally{actors.remove(person)}
  }
})
test('a free visitor can greet one resident once, without taking over a tea visit or another conversation',()=>{
  const n=visits[1].n.clone(),guest={...momo(),key:'postman',availableForChat:true}
  const a=marketVisit(false,n,.113),b=marketVisit(true,n,.092)
  a.choose(1,[guest],0)
  b.choose(7,[guest],0)
  guest.visitHost='yukata lady'
  assert.equal(a.start([guest],2,null),false)
  guest.visitHost='baker'
  assert.ok(a.start([guest],3,null))
  assert.equal(b.start([guest],3,null),false)
  assert.equal(a.step(3.8,[guest],6.8,null),null)
  assert.equal(a.start([guest],7,null),false)
  assert.equal(guest.beeGuest,undefined)
})
test('full trips with occupied vendor positions and Momo keep every footprint separate',t=>{
  const seen=new Set()
  for(const day of [1,4,7,19]){
    const hosts=stands()
    const {actions}=simulate(t,[{},{}],day,momo(),Infinity,hosts)
    for(const id of actions)seen.add(id)
    // Both are back at work after the trip, whatever the order of that day's round.
    const back=actions.slice(actions.findLastIndex(id=>!/^[BC]\d/.test(id))+1)
    assert.ok(back.some(id=>id[0]==='B')&&(!outingDay(day,true)||back.some(id=>id[0]==='C')),day+' '+actions)
    assert.ok(hosts.every(h=>!h.beeGuest))
  }
  for(const stop of counters)assert.ok(seen.has(stop.id),stop.id)
})
test('Mitsuki skips an occupied stop even if a customer arrives after she sets off',t=>{
  const walker=dailyWalker(false,{}),people=stands(),customer={}
  t.after(()=>{walker.dispose();actors.remove(customer)})
  for(let j=0;j<4600;j++){
    walker.tick({pilot:{speed:.12174}},.05,{day:4,phase:0,now:j*.05,people,rain:0})
    if(customer.n){
      assert.ok(walker.n.distanceTo(customer.n)*R>=.226-1e-6)
      assert.ok(!walker.trip)
      if(walker.id==='B2'&&walker.mode==='perform')return
    }else if(walker.mode==='walk'&&walker.id==='fuku'){
      customer.n=counters.find(o=>o.id==='fuku').n.clone()
      actors.place(customer,customer.n,.113)
    }
  }
  assert.fail('expected a detour to Fuku followed by a return to work')
})
