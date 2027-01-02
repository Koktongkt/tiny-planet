import {outdoor} from '../../src/audio/outdoorIndex.js'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { blip } from '../../src/act.js'
import { fieldLoop } from '../../src/audio/fieldLoop.js'
import { createSfx, feedback } from '../../src/audio/sfx.js'
import { objectBank, materials } from '../../src/audio/objects.js'
import { chimes, KEEP } from '../../src/audio/chimeIndex.js'
import { effectLayer } from '../../src/audio/layers.js'
import { priority } from '../../src/audio/spatial.js'
import { objects } from '../../src/audio/objectIndex.js'
import { clips } from '../../src/audio/activities.js'
import { spans } from '../../src/audio/contactIndex.js'
import { cues } from '../../src/audio/foleyIndex.js'
import {detail} from '../../src/audio/detailIndex.js'
import { recordedHobbies } from '../../src/audio/hobbyClips.js'

test('no extra audio context, default beep or synthesized door on missing assets', t => {
  const before = globalThis.window
  globalThis.window = { AudioContext: class { constructor(){assert.fail('second graph')} } }
  t.after(()=>{globalThis.window=before})
  blip('door')
  const graph = createSfx({}, {})
  globalThis.window.__tpAudio = graph
  blip('gate_open')
  blip('unknown')
  for(const id of ['door','bark','talk','meow','step_wood','ember','mill_axle','wok_sizzle','page','chop']){
    assert.equal(feedback[id],undefined)
    assert.equal(graph.play(id),false)
  }
  assert.equal(graph.warm,undefined)
  graph.dispose()
})

test('field recordings cover all physical actions without cache synthesis', async () => {
  const dir = new URL('../../src/audio/field/',import.meta.url)
  const files = readdirSync(dir)
  for (const id of ['air','bees','crickets','dock','falls','grass','leaves','objects','rails','rain','river','roof']) {
    assert.ok(files.includes(id+'.mp3'))
    const size = readFileSync(new URL(id+'.mp3',dir)).length
    assert.ok(size > 8000 && size < 190000)
  }
  const known = new Set([...Object.keys(objects),...Object.keys(detail),...Object.keys(outdoor),...Object.keys(spans),...clips.keys(),
    ...Object.keys(cues.fauna),...Object.keys(cues.village),...Object.keys(chimes),'meow','purr'])
  for (const [name, [id, gain]] of Object.entries({...materials,...feedback,...recordedHobbies})) {
    assert.ok(known.has(id),name+' needs '+id)
    assert.ok(gain>0 && gain<=.5)
  }
  const loaded = {}, sounds = objectBank({},async()=>loaded)
  assert.equal(sounds.take('door_open'),undefined)
  await sounds.ready
  let end = 0
  for (const [name,[offset,duration]] of Object.entries(objects)) {
    assert.ok(offset > end + .095 && duration > .1)
    assert.deepEqual(sounds.take(name),{buffer:loaded,offset,duration})
    end = offset + duration
  }
  assert.ok(end < 19)
  sounds.dispose()
  assert.equal(sounds.take('door_open'),undefined)
})

test('field loops share pending work, respect pan and cannot restart after departure', async () => {
  const pending=[], started=[]
  const param=()=>({setTargetAtTime(value){this.value=value}})
  const node={connect(to){this.to=to},disconnect(){this.to=null}}
  const ctx={currentTime:2,createGain:()=>({...node,gain:param()}),createStereoPanner:()=>({...node,pan:param()}),
    createBufferSource:()=>({...node,playbackRate:param(),start(){started.push(this)},stop(){this.stopped=true;this.onended()}})}
  const bus={}, bed=fieldLoop(ctx,bus,'test',.02,signal=>new Promise(done=>pending.push({signal,done})))
  const buffer={duration:7,length:336000}
  bed.update(0)
  assert.equal(pending.length,0)
  const first=bed.update(.45,.25)
  bed.update(.6)
  assert.equal(pending.length,1)
  bed.update(0)
  assert.ok(pending[0].signal.aborted)
  const current=bed.update(.8,-.12)
  pending[0].done(buffer)
  await first
  assert.equal(started.length,0)
  pending[1].done(buffer)
  await current
  const s=started[0]
  assert.equal(s.to.to.to,bus)
  assert.equal(s.to.gain.value,.016)
  assert.equal(s.to.to.pan.value,-.12)
  assert.ok(s.loop && s.loopStart>0 && s.loopEnd<buffer.duration)
  bed.update(.4,.62)
  assert.equal(s.to.to.pan.value,.62)
  assert.equal(s.to.gain.value,.008)
  assert.equal(started.length,1)
  assert.equal(bed.bytes,4*buffer.length)
  bed.dispose()
  assert.ok(s.stopped)
  assert.equal(bed.bytes,0)
  bed.update(.9)
  assert.equal(pending.length,2)
})

test('unavailable or truncated recordings stay quiet and back off before retrying', async () => {
  const ctx={currentTime:0}
  let attempts=0
  const bed=fieldLoop(ctx,{},'missing',.1,async()=>{
    if(++attempts===1) return {duration:.1}
    throw Error('offline')
  })
  for(let i=0;i<100;i++) { ctx.currentTime=i/10; await bed.update(.8) }
  assert.equal(attempts,1)
  for(let i=100;i<200;i++) { ctx.currentTime=i/10; await bed.update(.8) }
  assert.equal(attempts,2)
  assert.equal(bed.bytes,0)
  bed.dispose()
})

test('mono detail bank is bounded, guarded and abortable, with no late take', async () => {
  const bytes = readFileSync(new URL('../../src/audio/detail.mp3',import.meta.url)).length
  assert.ok(bytes > 10000 && bytes < 205000)
  const buffer = {}
  const shared = objectBank({}, async()=>buffer, detail)
  await shared.ready
  let end = 0
  for(const [name,[offset,duration]] of Object.entries(detail)){
    assert.ok(offset-end>.095 && duration>.09 && duration<2, name)
    assert.deepEqual(shared.take(name),{buffer,offset,duration})
    end=offset+duration
  }
  assert.ok(end<28)
  shared.dispose()
  assert.equal(shared.take('sniff'),undefined)
  let finish,signal
  const late = objectBank({}, s=>new Promise(resolve=>{signal=s;finish=resolve}), detail)
  late.dispose()
  finish(buffer)
  await late.ready
  assert.ok(signal.aborted)
  assert.equal(late.take('whirr'),undefined)
})

test('the wind chimes of the quest card: three takes, small, and let go when no story needs them', async () => {
  assert.ok(readFileSync(new URL('../../src/audio/chimes.mp3', import.meta.url)).length < 140000)
  let end = 0
  for (const [name, [offset, duration]] of Object.entries(chimes)) { assert.ok(offset - end > .095 && duration < 6, name); assert.ok(feedback[name], name); assert.equal(effectLayer(name), 'interface'); assert.equal(priority(name), 2); end = offset + duration }
  const ctx = { currentTime: 0 }, buffer = { length: 48000, numberOfChannels: 1 }, bank = objectBank(ctx, async () => buffer, chimes, false)
  assert.equal(bank.take('story_start'), undefined)
  await bank.tick(true); assert.equal(bank.take('story_end').buffer, buffer)
  ctx.currentTime = KEEP; bank.tick(false); assert.equal(bank.bytes, 0)
})

test('regional contacts share a request, expire away, and ignore stale decodes on return',async()=>{
  const pending=[], ctx={currentTime:1}
  const bank=objectBank(ctx,signal=>new Promise(resolve=>pending.push({signal,resolve})),outdoor,false)
  const buffer={length:48000,numberOfChannels:1}
  bank.tick(false)
  assert.equal(pending.length,0)
  const first=bank.tick(true)
  bank.tick(true)
  assert.equal(pending.length,1)
  bank.release()
  assert.ok(pending[0].signal.aborted)
  const next=bank.tick(true)
  pending[0].resolve(buffer)
  await first
  assert.equal(bank.bytes,0)
  pending[1].resolve(buffer)
  await next
  assert.equal(bank.take('paddle').buffer,buffer)
  ctx.currentTime+=7
  bank.tick(false)
  assert.equal(bank.bytes,192000)
  ctx.currentTime++
  bank.tick(false)
  assert.equal(bank.bytes,0)
  assert.equal(bank.take('paddle'),undefined)
  bank.dispose()
  bank.tick(true)
  assert.equal(pending.length,2)
})
