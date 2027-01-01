import {test} from 'node:test'
import assert from 'node:assert/strict'
import {PROFILES} from '../../src/talk/profiles.js'
import {cast} from '../../src/characters/villagers/cast.js'
import {emotions, voices} from '../../src/audio/villagerVoices.js'
import {dialogueVoice, expression} from '../../src/audio/dialogueVoice.js'

test('every resident and local merchant has a distinct voice and eight playable reactions',()=>{
  assert.deepEqual(Object.keys(voices).sort(),Object.keys(PROFILES).sort())
  assert.deepEqual(Object.keys(cast).sort(),Object.values(PROFILES).map(p=>p.name.split(' ').at(-1)).sort())
  const takes = new Set()
  assert.equal(emotions.length,8)
  for (const {name,spans} of Object.values(voices)) {
    assert.equal(spans.length,emotions.length)
    for(const [offset,duration] of spans) {
      assert.ok(Number.isFinite(offset) && offset>=0 && duration>0 && duration<2)
      takes.add(name+'/'+offset)
    }
  }
  assert.equal(takes.size,Object.keys(voices).length*emotions.length)
})

test('gift feedback and dialogue select the intended expression',()=>{
  for(const [gift,mood] of Object.entries({love:'happy',like:'happy',neutral:'chat',dislike:'sad'}))
    assert.equal(expression({gift},0),mood)
  const lines={pages:['Hi!','Here.','Really?','Heh.','Wow!','Fun!','Sorry.']}
  assert.deepEqual(lines.pages.map((_,i)=>expression(lines,i)),['hello','chat','curious','laugh','surprise','happy','sad'])
})

test('one speaker, no repeated pages, interrupted or out of range conversations stop',()=>{
  const calls=[], param={setTargetAtTime(){}},node={connect(){},disconnect(){}}
  const ctx={currentTime:0,createGain:()=>({...node,gain:{...param}}),
    createBufferSource:()=>({...node,start(){calls.push(this)},stop(){this.done=true}})}
  const d=dialogueVoice(ctx,{},10.4,()=>true,{
    warm(){},dispose(){},clip(key,feeling){
      const [offset,duration]=voices[key].spans[emotions.indexOf(feeling)]
      return {buffer:voices[key].name,offset,duration}
    }
  })
  const L={n:{x:0,y:1,z:0}},a={key:'baker',n:L.n},b={key:'scholar',n:L.n}
  const T={open:a,page:0,lines:{pages:['Hello','Question?','Reply']}}
  function step(t,count){ctx.currentTime=t;d.tick(T,L);assert.equal(calls.length,count)}
  step(0,1); step(.1,1); T.page++;step(.2,1);T.page++;step(.8,2)
  T.open=b; step(.9,3);assert.ok(calls[1].done)
  T.open=null;step(1,3);assert.ok(calls[2].done)
  T.open=a;step(2,4)
  T.open=null;T.farewell=a.key;step(3,5);step(3.1,5)
  a.n={x:1,y:0,z:0};step(3.2,5);assert.ok(calls[4].done)
  T.open=a;step(4,5)
  d.dispose()
})
