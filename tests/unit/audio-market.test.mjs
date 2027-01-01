import {test} from 'node:test'
import assert from 'node:assert/strict'
import {marketCrowd} from '../../src/audio/marketCrowd.js'
import {villageLife} from '../../src/audio/villageLife.js'
import {foley} from '../../src/audio/foley.js'
import {crowdBalance} from '../../src/audio/layers.js'
import {VILLAGE_POS} from '../../src/world/village.js'
import {COOK, STALL} from '../../src/npc/spots.js'
import {R} from '../../src/world.js'

const n={x:0,y:1,z:0}, L={n,right:[1,0,0]}
const at=x=>({x:Math.sin(x/R),y:Math.cos(x/R),z:0})
const actor=(stage,x=.5)=>({stage,ready:true,n:at(x),st:{move:0,act:stage}})
const live=(members,listener=L,night=0,rain=0)=>marketCrowd(listener,{__npcs:members},n,R,1,night,rain)
test('real work sites contribute, a lone noodle stall, resting staff and passers-by leave the market quiet',()=>{
  const cook={...actor('cook'),n:COOK.n}, baker={...actor('sell'),n:STALL}
  const square=()=>marketCrowd({n:VILLAGE_POS},{__npcs:[cook,baker]},VILLAGE_POS,R,1,0,0)
  assert.ok(square().market>0)
  baker.stage='rest'
  assert.equal(square().market,0)
  assert.equal(crowdBalance(square().market,false,false,false).incidental,1)
  const stall=actor('sell'),visitor=actor('browse')
  assert.equal(live([]).market,0)
  assert.equal(live([visitor,actor('chat')]).market,0)
  for(const inactive of [
    {...visitor,ready:false}, {...visitor,n:at(4)}, actor('rest'),
    {...visitor,st:{move:.9}}, {...visitor,st:{move:0,millHidden:true}},
  ]) assert.equal(live([stall,inactive]).market,0)
  assert.ok(marketCrowd(L,{__npcs:[visitor],__talk:{keeper:actor('counter')}},n,R,1,0,0).market>0)
})
test('market follows occupied side, time and weather and never follows a rider or a room transition',()=>{
  const group=[actor('knead',1),actor('browse',.8),actor('chat',.6)]
  const mix=live(group)
  assert.ok(mix.marketPan>.4)
  assert.ok(live(group,{...L,right:[-1,0,0]}).marketPan<-.4)
  assert.ok(mix.market>live(group.slice(0,2)).market)
  assert.ok(mix.market>live(group,L,0,1).market)
  assert.ok(mix.market>live(group,L,1).market)
  for(const state of [{inside:true},{mode:'orbit'},{loc:'train'}])
    assert.equal(live(group,{...L,...state}).market,0)
})
test('nearby fitted foot plants only, suppress handoff, missed strides and paused contacts',()=>{
  const clock={currentTime:0},steps=[]
  const life=villageLife(clock,{enabled:()=>true},{},R,null,(...args)=>steps.push(args))
  const a=actor('walk',.45), b=actor('walk',-.8)
  const world={__npcs:[a,b],__talk:{}}
  const sample=phase=>{
    clock.currentTime+=.32
    for(const o of [a,b])Object.assign(o.st,{pilot:true,move:.7,phase})
    life.tick(L,world)
  }
  sample(1);sample(2);sample(3)
  assert.equal(steps.length,1)
  assert.equal(steps[0][0],a.n)
  assert.ok(steps[0][1]>0&&steps[0][2]>0&&steps[0][2]<1)
  a.ready=false
  sample(5);sample(8)
  assert.equal(steps.length,2)
  assert.equal(steps[1][0],b.n)
  assert.ok(steps[1][1]<0)
  sample(22)
  world.__talk.open=b;sample(25)
  world.__talk.open=null;sample(28)
  assert.equal(steps.length,2)
  b.n=at(2);sample(31)
  assert.equal(steps.length,2)
})
test('entering range mid-pour or resuming dialogue cannot replay an old gesture',()=>{
  const npc=actor('teaPour'),world={__npcs:[npc],__talk:{}}
  npc.st.actW=1
  const out=[]
  const life=villageLife({currentTime:1},{enabled:()=>true,play:id=>out.push(id)},{},R)
  function sample(t){npc.st.teaTime=t;life.tick(L,world)}
  sample(1.5);sample(1.6)
  assert.deepEqual(out,[])
  sample(3.8);sample(3.9)
  assert.deepEqual(out,['cup'])
  npc.n=at(4);sample(0)
  npc.n=at(.5);sample(1.6)
  world.__talk.open=npc;sample(2)
  world.__talk.open=null;sample(3.9)
  assert.deepEqual(out,['cup'])
})
test('conversation takes the quietest incidental slot and yields to direct dialogue',async t=>{
  t.mock.method(globalThis,'fetch',async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(8)}))
  const sources=[],node={connect(){},disconnect(){}}
  const ctx={state:'running',currentTime:0,decodeAudioData:()=>({}),
    createGain:()=>({...node,gain:{setTargetAtTime(){}}}),
    createBufferSource:()=>({...node,playbackRate:{},start(){sources.push(this)},stop(){this.stopped=true}})}
  const bank=foley(ctx,{},R,()=>true)
  await bank.ready
  bank.tick(L,false)
  for(const [name,d] of [['nut',.2],['song',.6],['croak',3],['bleat',.7]])assert.ok(bank.play(name,at(d),{}))
  assert.ok(bank.play('social',n,{},null,{buffer:{},offset:0,duration:.5}))
  assert.deepEqual(sources.map(s=>!!s.stopped),[false,false,true,false,false])
  bank.tick(L,true)
  assert.ok(sources[4].stopped)
  bank.tick({...L,loc:'train'},false)
  assert.ok(sources.every(s=>s.stopped))
  bank.dispose()
})

test('neighbour stage data excludes workers inside a building even if their previous gesture persists',()=>{
  const worker={n:at(.2),st:{act:'sell',stage:'inside',move:0}}
  assert.equal(live([actor('browse'),worker]).market,0)
  worker.st.stage='counter'
  assert.ok(live([actor('browse'),worker]).market>0)
})
