import test from 'node:test'
import assert from 'node:assert/strict'
import {lakeGuest,approachRange,stops,sisterSpot,fieldTrip} from '../../src/npc/lakeVisits.js'
import {R,pathDir,waterAt,DIG_SITE_POS,onBridge} from '../../src/world.js'
import {museumBlocks} from '../../src/world/museumSite.js'
import {fieldPlan,fragmentBlocks} from '../../src/world/lakeField.js'
import {dockCompanion,dockSeat} from '../../src/world/lakeRide.js'
import {teaVisitDays} from '../../src/npc/teaHost.js'
import {lookoutVisitor,ishiCourtStage} from '../../src/world/lookoutEvents.js'
import {cycle,duckPass,swarm,moonPath,lakeGust,dockRest,answerDay} from '../../src/world/lakeEvents.js'

test('one guest group at most and protected tea, market, sibling and Keeper trips over 12 weeks',()=>{
  const counts=new Map()
  for(let day=0;day<84;day++){
    let groups=0
    for(const period of ['morning','day','evening','night']){
      assert.equal(lakeGuest(day,period,true),null)
      const key=lakeGuest(day,period,false)
      if(!key)continue
      counts.set(key,(counts.get(key)||0)+1)
      groups++
      assert.notEqual(key,lookoutVisitor(day,period,0))
      if(key==='toddler'){
        assert.equal(day%2,0)
        assert.equal(period,'day')
      }
      if(key==='grandpa'){
        assert.equal(ishiCourtStage(day,period,0,0),null)
        for(const guest of ['grandpa','scholar']){
          const {visitEvery,visitOn}=teaVisitDays[guest]
          assert.notEqual(day%visitEvery,visitOn)
        }
      }
    }
    assert.ok(groups<=1)
  }
  assert.deepEqual([...counts.keys()].sort(),Object.keys(stops).sort())
  for(const n of counts.values())assert.ok(n<22)
})

test('a conversation pauses a field trip and a completed or interrupted trip never restarts that day',()=>{
  const m={cur:stops.grandpa.n}
  const tick=(day,eligible,held,dt)=>fieldTrip(m,'grandpa',day,eligible,held,dt)
  assert.equal(tick(1,true,true,40),null)
  assert.equal(tick(1,true,false,3),stops.grandpa)
  assert.equal(tick(1,true,true,40),stops.grandpa)
  assert.equal(tick(1,true,false,32),null)
  assert.equal(tick(1,true,false,1),null)
  assert.equal(tick(7,true,false,1),stops.grandpa)
  assert.equal(tick(7,false,false,1),null)
  assert.equal(tick(7,true,false,1),null)
})

test('dry visitor stops keep the player dig, equipment and the angler approach open',()=>{
  const positions=[...Object.values(stops).map(s=>s.n),sisterSpot,dockCompanion.n]
  for(const n of positions){
    assert.ok(!waterAt(n) && !onBridge(n))
    for(const b of [...museumBlocks,...fragmentBlocks])assert.ok((n.angleTo(b.n)-b.r)*R>.08)
    for(const i of [2,5])assert.ok(n.angleTo(DIG_SITE_POS(i))*R>.4)
  }
  const d=(a,b)=>a.angleTo(b)*R
  assert.ok(d(stops.grandpa.n,fieldPlan().day.n)<.9)
  assert.ok(d(sisterSpot,stops.toddler.n)>.31)
  assert.ok(d(dockSeat.n,dockCompanion.n)<.7)
})
test('lake events leave long quiet intervals and respond to the weather and light',()=>{
  let ducks=0,lights=0,breeze=0
  for(let i=0;i<3600;i++){
    ducks+=Number(duckPass(i,0,1,0)<1)
    lights+=Number(swarm(i,1,.8,0,0)>0)
    breeze+=Number(lakeGust(i,0)<1)
    assert.equal(duckPass(i,0,0,0),1)
    assert.equal(duckPass(i,0,1,1),1)
    assert.equal(swarm(i,2,1,1,0),0)
    assert.equal(swarm(i,1,1,1,1),0)
  }
  for(const n of [ducks,lights,breeze])assert.ok(n>0 && n<1100)
  assert.equal(cycle(99,0,100,10),1)
  assert.ok(moonPath(2,.9,0) && !moonPath(2,.9,1) && !moonPath(3,.9,0))
  assert.ok(dockRest(1,0) && !dockRest(2,0) && !dockRest(1,.3))
  assert.ok(answerDay(1) && !answerDay(2))
})

test('both path walkers pass within their detour range even on the outer lane',()=>{
  const loop=Array.from({length:720},(_,i)=>pathDir(i*Math.PI/360))
  for(const key of ['tall teen','cap boy']){
    const nearest=Math.min(...loop.map(n=>n.angleTo(stops[key].n)*R))
    assert.ok(nearest+.05<approachRange[key],key)
  }
})
