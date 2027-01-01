import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { createDirector } from '../../src/audio/music/director.js'
import { localAmbience, fireLevel } from '../../src/audio/localAmbience.js'
import { ruinBank, seals } from '../../src/audio/ruins.js'
import { sealPulse } from '../../src/world/lakeEvents.js'
import { createSfx } from '../../src/audio/sfx.js'
import { hookGame } from '../../src/audio/hooks.js'

test('every streamed ID has one approved recording, with 11, 16 and 18 retained', () => {
  const titles = ['Hello-Little-World','The-Long-Way-Home','A-Basket-of-Peaches','Hide-and-Seek',
    'Flags-on-the-Pier','Skipping-Stones','Apricot-Skies','After-the-Lanterns','Two-Cups-of-Tea',
    'First-Light','A-Pocketful-of-Sunshine','Under-the-Eaves','Kite-String','Honey-Hop','Step-by-Step',
    'Above-the-Clouds','The-Curious-Cabinet','The-Little-Railway','Full-Sail','One-Last-Page']
  const base = new URL('../../src/audio/music/', import.meta.url)
  const files = readdirSync(base).filter(d=>d.startsWith('volume-'))
    .flatMap(d=>readdirSync(new URL(d,base))).filter(f=>f.endsWith('.mp3')).sort()
  assert.deepEqual(files, titles.map((title,i)=>String(i+1).padStart(2,'0')+'-'+title+'.mp3'))
})

test('a shorter first theme keeps the rest and follows the current district through it', () => {
  for (const change of [true,false]) {
    const d = createDirector(()=>.5)
    const scene = {loc:'outdoor', phase:0, region:'meadow'}
    assert.equal(d.next(scene,0),'01')
    assert.equal(d.next(scene,22.8,true),null)
    assert.equal(d.next(scene,24),null)
    if (change) scene.region = 'forest'
    assert.equal(d.next(scene,29),null)
    assert.equal(d.next(scene,62),null)
    assert.equal(d.next(scene,62.81),change ? '04' : '13')
  }
})

test('enter and inspect share the same wave response, with no late replay', () => {
  assert.ok(sealPulse(10,-100,true,-Infinity))
  assert.equal(sealPulse(10.2,10,false,10.2),false)
  assert.equal(sealPulse(17,10,false,10.2),false)
  assert.equal(sealPulse(13,10,true,-Infinity),false)
  assert.ok(sealPulse(20,10,false,20))
})

test('ruin sounds share a cancellable regional bank and never queue a missed contact', async () => {
  const pending = []
  const b = ruinBank({currentTime:0},signal=>new Promise(resolve=>pending.push({signal,resolve})))
  b.tick('village',true)
  b.tick('meadow',false)
  assert.equal(pending.length,0)
  const first = b.tick('meadow',true)
  b.tick('peak',true)
  assert.equal(pending.length,1)
  assert.equal(b.take('wind_compass'),undefined)
  b.tick('harbour',true)
  assert.ok(pending[0].signal.aborted)
  pending[0].resolve({})
  await first
  assert.equal(b.take('wind_compass'),undefined)
  const second = b.tick('lake',true), buffer = {duration:17}
  pending[1].resolve(buffer)
  await second
  assert.equal(b.take('relic'),undefined)
  assert.equal(Object.keys(seals).length,6)
  let end = 0
  for (const [id, [offset,duration]] of Object.entries(seals)) {
    assert.deepEqual(b.take(id),{buffer,offset,duration})
    assert.ok(offset >= end+.09 && duration > 2)
    end = offset + duration
  }
  assert.ok(end < buffer.duration)
  b.dispose()
  assert.equal(b.take('wave_seal'),undefined)
  assert.ok(readFileSync(new URL('../../src/audio/ruins.mp3',import.meta.url)).length < 260000)
})

function mock() {
  const started = []
  const node = () => ({connect(to){this.to=to},disconnect(){this.to=null}})
  const ctx = {currentTime:1,
    createBufferSource:()=>({...node(), playbackRate:{}, start(...args){started.push({source:this,args})},stop(){this.stopped=true;this.onended?.()}}),
    createGain:()=>({...node(),gain:{setTargetAtTime(v){this.target=v}}}),
  }
  return {ctx,started}
}

test('one activation plays just the designated clip on Sounds, even without a music player', () => {
  const {ctx,started} = mock(), bus = {}, b = createSfx(ctx,bus)
  const buffer = {duration:17}
  b.play('keeper_resonance',{vol:.7},{buffer,offset:11.7,duration:3})
  assert.equal(started.length,1)
  assert.deepEqual(started[0].args,[1,11.7,3])
  assert.equal(started[0].source.to.to,bus)
  assert.equal(started[0].source.buffer,buffer)
  assert.equal(b.get,undefined)
  b.dispose()
  assert.ok(started[0].source.stopped)
})

test('stove follows heat, proximity and room, with one loop and no synthetic doubling', async () => {
  const {ctx,started} = mock(), calls = [], graph = {buses:{ambience:{}},amb:{}}
  const local = localAmbience(ctx,graph,async name=>{calls.push(name);return {duration:11}})
  const home={inside:true,fire:0,heat:.8,stoveFire:[0,0],hp:{x:.2,z:0}}
  const h=hookGame({local,play:k=>assert.fail(k)}, {__home:home})
  const listener={loc:'house',inside:true}, mix={attention:1,lake:0,surf:0}
  const tick=()=>local.tick(listener,home,mix,true)
  await tick()
  assert.equal(started.length,0)
  home.fire=1
  const loading = tick()
  h.tick(listener,{},.5)
  await loading
  tick()
  h.tick(listener,{},1)
  const {source}=started[0], close=source.to.gain.target
  assert.equal(source.to.to,graph.buses.ambience)
  assert.ok(source.loop && close>0)
  home.hp.z=2
  tick()
  const far=source.to.gain.target
  assert.ok(far<close)
  home.heat=.15
  tick()
  assert.ok(source.to.gain.target<far)
  assert.equal(started.length,1)
  home.heat=0
  tick()
  assert.ok(source.stopped)
  home.heat=.6
  home.alt=true
  assert.equal(fireLevel(home),0)
  assert.deepEqual(calls,['fire'])
  local.dispose()
})

test('a failed hearth load does not revive synthesized embers', async () => {
  const {ctx}=mock(), local=localAmbience(ctx,{},async()=>{ throw Error('offline') })
  const home={inside:true,fire:1,heat:.8,stoveFire:[0,0],hp:{x:0,z:0}}
  const listener={loc:'house',inside:true}, heard=[]
  const h=hookGame({local,play:k=>heard.push(k)}, {__home:home})
  await local.tick(listener,home,{attention:1},true)
  h.tick(listener,{},1)
  assert.deepEqual(heard,[])
  local.dispose()
})

test('close water releases on mute, travel or orbit and a late load cannot resurrect it', async () => {
  const {ctx,started}=mock(), graph={amb:{}}, requests=[]
  const local=localAmbience(ctx,graph,(name,signal)=>new Promise(resolve=>requests.push({name,resolve,signal})))
  const tick=(lake,surf,on=true,mode='follow')=>local.tick({loc:'outdoor',mode},{},{lake,surf,attention:1},on)
  const a=tick(1,0)
  tick(1,0)
  const b=tick(0,1)
  assert.equal(requests.length,2)
  assert.ok(requests[0].signal.aborted)
  for(const request of requests)request.resolve({duration:10})
  await Promise.all([a,b])
  assert.equal(started.length,1)
  assert.equal(local.playing,'surf')
  assert.equal(started[0].source.to.to,graph.amb)
  tick(0,1,false)
  assert.ok(started[0].source.stopped)
  tick(1,0)
  tick(1,0,true,'orbit')
  assert.ok(requests[2].signal.aborted)
  local.dispose()
})

test('coast crossings keep the audible shore during decode without churning or spilling onto the train',async()=>{
  const {ctx,started}=mock(), requests=[]
  const local=localAmbience(ctx,{amb:{}},(name,signal)=>new Promise(resolve=>requests.push({name,resolve,signal})))
  const tick=(lake,surf,loc='outdoor')=>local.tick({loc},{},{lake,surf},true)
  const first=tick(.6,.4)
  requests[0].resolve({duration:10})
  await first
  tick(.48,.52)
  tick(.49,.51)
  assert.equal(requests.length,1)
  const next=tick(.35,.58)
  assert.equal(local.playing,'lake')
  assert.equal(started[0].source.to.gain.target,.48*.35)
  requests[1].resolve({duration:10})
  await next
  assert.equal(local.playing,'surf')
  assert.ok(started[0].source.stopped)
  const back=tick(.62,.3)
  tick(.7,.3,'train')
  assert.ok(requests[2].signal.aborted)
  requests[2].resolve({duration:10})
  await back
  assert.equal(started.length,2)
  assert.ok(started[1].source.stopped)
  local.dispose()
})
