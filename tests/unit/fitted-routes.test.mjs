import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {approvedWalk,makeWalk,walkProfile} from '../../src/animation/villagerWalk.js'
import {blendAction,paceTurn,personalGreeting,releasesOnWalk,routeSpeed,timedStop,walkingAction} from '../../src/animation/controller.js'
import {cast} from '../../src/characters/villagers/cast.js'
import {batches} from '../../src/art/chibi/batches.js'
import {installIdle} from '../../src/animation/idle.js'

test('original A/B selections and fitted walk settings match ce89103',()=>{
  const original=Object.entries(approvedWalk).map(([name,style])=>[name,style,walkProfile(name,style==='A'?.5:1)])
  assert.equal(createHash('sha256').update(JSON.stringify(original)).digest('hex'),
    '22097072b2fb90d3071e654450fee79f9c42ed13398be2efde3f31fb1432b07c')
})

test('all 29 fitted rigs walk at the intended cadence at 30, 60 and 120 Hz',()=>{
  const roster=['Koharu','Mitsuki','Masaru','Mio','Nagi',...Object.keys(approvedWalk),...batches.flat().map(row=>row[1])]
  assert.equal(roster.length,29)
  assert.deepEqual(new Set(roster),new Set(Object.keys(cast)))
  for(const name of roster){
    const profile=walkProfile(name,approvedWalk[name]==='A'?.5:1)
    for(const hz of [30,60,120])for(const scale of [.78,1.09]){
      const st={move:0,pilot:makeWalk({hipY:.135,knY:.082,anY:.034},profile,scale)}
      for(let i=0;i<hz;i++)st.pilot.advance(st,routeSpeed(st,.28)/hz,1/hz)
      assert.ok(Math.abs(st.phase/Math.PI-.5-profile.pace)<1e-9,name)
      assert.ok(routeSpeed(st,.28,'run')>routeSpeed(st,.28,'brisk'))
      const phase=st.phase
      for(let i=0;i<hz;i++)st.pilot.advance(st,0,1/hz)
      assert.equal(st.phase,phase)
      assert.ok(st.move<.001)
    }
  }
  assert.equal(routeSpeed({},.27),.27)
})

test('a long trip or interruption cannot spend time at an unreached stop',()=>{
  const stops=[{dur:6},{dur:2}], L={}
  const tick=(arrived,dt)=>timedStop(L,stops,6.4,arrived,dt)
  assert.equal(tick(false,50),stops[1])
  assert.equal(tick(false,30),stops[1])
  assert.equal(tick(true,1),stops[1])
  assert.equal(tick(false,15),stops[1])
  assert.equal(tick(true,1),stops[0])
  assert.equal(timedStop(L,[stops[1]],0,true,20),stops[1])
  assert.equal(L.stay,0)
})

test('motion ownership at a carry, greeting, seat and turn',()=>{
  for(const act of ['millWalk','pushCart','carry'])assert.ok(walkingAction(act))
  for(const act of ['sit','plant','fish','hoe'])assert.ok(!walkingAction(act))
  assert.ok(releasesOnWalk('wave')&&!releasesOnWalk('plant'))
  assert.equal(paceTurn(1),0)
  assert.equal(paceTurn(0),Math.PI/2)
  assert.equal(paceTurn(-1),Math.PI)
  for(const hz of [30,60,120]){
    const st={act:'wave',actW:1}
    for(let i=0;i<hz;i++)blendAction(st,'sit',1/hz)
    assert.ok(Math.abs(st.actW-(1-Math.exp(-3.5)))<1e-9)
    for(let i=0;i<2*hz;i++)blendAction(st,null,1/hz)
    assert.equal(st.act,null)
    assert.equal(st.actW,0)
  }
})

test('a wave or mill load preempts the optional idle layer',()=>{
  for(const state of [{millCarry:'sack'},{life:{waveU:1}}]){
    const st={contextual:true,move:0,act:'look',...state}
    installIdle(st,'Hana',false,()=>0)
    for(let i=0;i<20;i++)st.stepIdle(.1,false,true,'look',true)
    assert.equal(st.idleTime,0)
  }
})

test('queue a personal greeting until stopped, cancel if interrupted',()=>{
  const st={move:.9}
  personalGreeting(st,true,true)
  assert.equal(st.greetN,undefined)
  st.move=.03
  personalGreeting(st,true)
  personalGreeting(st,true)
  assert.equal(st.greetN,1)
  st.move=.9
  personalGreeting(st,true,true)
  personalGreeting(st,false)
  st.move=0
  personalGreeting(st,true)
  assert.equal(st.greetN,1)
})

test('approved 24-villager walk and personality settings stay intact',()=>{
  const settings=Object.keys(cast).filter(name=>name!=='Mio'&&name!=='Nagi'&&name!=='Masaru'&&name!=='Koharu'&&name!=='Mitsuki').sort().map(name=>[
    name,walkProfile(name,approvedWalk[name]==='A'?.5:1),cast[name],
  ])
  assert.equal(createHash('sha256').update(JSON.stringify(settings)).digest('hex'),
    '02075fb6c8344a19f1ccc513cf5b13130a417988bf75126a514abadebcb259ab')
})
