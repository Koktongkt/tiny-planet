import test from 'node:test'
import assert from 'node:assert/strict'
import {PROFILES} from '../../src/talk/profiles.js'
import {emotions} from '../../src/audio/villagerVoices.js'
import {dialogueVoice, expression} from '../../src/audio/dialogueVoice.js'

function deferred() {
  let resolve
  const promise = new Promise(done=>{resolve=done})
  return {promise,resolve}
}

function session(loading,recorded=true) {
  const plays = [], warm = []
  const node = {connect(){}, disconnect(){}}
  const ctx = {
    currentTime:0, state:'running',
    createBuffer:()=>assert.fail('no generated voice buffers'),
    createGain:()=>({...node,gain:{setTargetAtTime(){}}}),
    createBufferSource:()=>({...node,start(){plays.push(this.buffer)},stop(){}})
  }
  const L = {n:{x:0,y:1,z:0}}
  const who = {key:'angler',obj:{visible:true},ready:true,n:L.n}
  const T = {open:who,lines:{pages:['Hello','Really?','Wow!']},page:0}
  const voice = dialogueVoice(ctx,{},10.4,()=>!L.muted,{
    dispose(){},
    warm(key){warm.push(key); return loading},
    clip(key,emotion){if(recorded)return {buffer:key+'/'+emotion,offset:.1,duration:.28}}
  })
  const tick = t => {ctx.currentTime=t;voice.tick(T,L)}
  return {T,L,who,ctx,voice,plays,warm,tick}
}

test('per-page tags work for all villagers without depending on the dialogue language',()=>{
  for (const key of Object.keys(PROFILES)) {
    const {T,who,plays,tick} = session()
    who.key = key
    T.lines = {pages:emotions.map(()=>'…'),emotions}
    for (const [i] of emotions.entries()) {
      T.page = i
      tick(i); tick(i+.1)
    }
    assert.deepEqual(plays,emotions.map(mood=>key+'/'+mood))
  }
  assert.equal(expression({pages:['…'],emotions:['laugh']},0),'laugh')
  assert.equal(expression({gift:'dislike',emotions:['happy']},0),'sad')
  assert.equal(expression({pages:['','Oh!'],emotions:[null,'unknown']},1),'surprise')
  assert.equal(expression({pages:['','Really?!']},1),'surprise')
})

test('a brief visibility or readiness gap does not consume Jiro’s greeting',()=>{
  const {who,plays,tick} = session()
  who.obj.visible=false
  tick(0)
  who.ready=false; who.obj.visible=true
  tick(.1)
  assert.deepEqual(plays,[])
  who.ready=true
  tick(.2);tick(.3)
  who.obj.visible=false;tick(.4);who.obj.visible=true;tick(.5)
  assert.deepEqual(plays,['angler/hello'])
})

test('muting, leaving, or remaining unavailable discards the page',()=>{
  for(const block of [s=>{s.L.muted=true},s=>{s.L.inside=true},s=>{s.L.mode='orbit'},
    s=>{s.who.n={x:1,y:0,z:0}},s=>{s.who.ready=false}]){
    const s = session()
    block(s);s.tick(0);s.tick(.4)
    s.L.muted=false;s.L.inside=false;s.L.mode='follow';s.who.n=s.L.n;s.who.ready=true
    s.tick(.5)
    assert.deepEqual(s.plays,[])
  }
})

test('only the current page can speak after a tap during the first load',async()=>{
  const {promise,resolve} = deferred()
  const {T,plays,tick} = session(promise)
  tick(0)
  T.page++
  tick(.1)
  resolve();await promise
  assert.deepEqual(plays,[])
  tick(.2); await promise
  assert.deepEqual(plays,['angler/curious'])
})

test('a decode that completes between polls respects dismissal, page changes, interruptions and disposal',async()=>{
  for (const interrupt of [s=>{s.T.open=null},s=>{s.T.page++},s=>{s.ctx.state='suspended'},s=>s.voice.dispose()]) {
    const {promise,resolve} = deferred()
    const s = session(promise)
    s.tick(0);interrupt(s);resolve();await promise
    assert.deepEqual(s.plays,[])
  }
})

test('Jiro keeps the foreground bank until his farewell finishes loading',async()=>{
  const {promise,resolve} = deferred()
  const {T,plays,warm,tick} = session(promise)
  tick(0);T.open=null;T.lines=null;T.farewell='angler';T.near={key:'baker'}
  tick(.6);tick(.7)
  assert.deepEqual(warm,['angler','angler','angler'])
  resolve();await promise
  assert.deepEqual(plays,['angler/bye'])
})

test('a slow first load drops the missed page, then serves the next one',async t=>{
  t.mock.timers.enable({apis:['setTimeout']})
  const {promise,resolve} = deferred()
  const {plays,tick,T} = session(promise)
  tick(0)
  t.mock.timers.tick(375)
  assert.deepEqual(plays,[])
  resolve();await promise
  tick(.5)
  assert.deepEqual(plays,[])
  T.page++
  tick(.7);await promise
  assert.deepEqual(plays,['angler/curious'])
})

test('an unavailable recording stays quiet and releases the keepsake request',()=>{
  const {plays,tick,T,voice,warm} = session(undefined,false)
  tick(0)
  T.open=null
  voice.recall('baker','laugh')
  tick(.5)
  assert.equal(warm.at(-1),undefined)
  assert.deepEqual(plays,[])
})

test('only heard reactions influence the next page, with a fresh start for each conversation',()=>{
  const {T,who,plays,tick} = session()
  who.key='toddler'
  T.lines={pages:['Hello','Wow!','Acorn!','Up! Up!','Big tree! Biiig!']}
  tick(0)
  T.page=1;tick(.15) // suppressed
  T.page=2;tick(.7)
  T.page=3;tick(1.5)
  T.page=4;tick(2.3)
  T.lines={pages:['Acorn!'],greetingPage:-1};T.page=0;tick(3)
  assert.deepEqual(plays,['hello','happy','chat','surprise','happy'].map(x=>'toddler/'+x))
})

test('an authored goodbye finishes once, even on an immediate final tap',()=>{
  for (const end of [.1,.8]) {
    const {T,plays,tick} = session()
    T.lines={pages:['Goodnight.'],emotions:['bye']}
    tick(0)
    T.open=null;T.lines=null;T.farewell='angler'
    tick(end);tick(end+1)
    assert.deepEqual(plays,['angler/bye'])
  }
})

test('the gift picker can hide the talk bubble without dropping the nearby voice',()=>{
  const {T,who,plays,tick,warm} = session()
  T.open=null;T.lines=null;T.beside=who
  tick(0)
  T.beside=null;tick(1)
  assert.deepEqual(warm,['angler',undefined])
  assert.deepEqual(plays,[])
})

test('a quiet reaction stays quiet on subsequent spatial updates',()=>{
  const {T,tick,ctx} = session()
  const history=[]
  ctx.createGain=()=>({connect(){},disconnect(){},gain:{
    set value(v){history.push(v)},setTargetAtTime(v){history.push(v)}
  }})
  T.lines={pages:['Shh!'],greetingPage:-1}
  tick(0);tick(.1)
  assert.deepEqual(history,[.59*.86,.59*.86])
})

function desk(loading) {
  const s = session(loading)
  const curator = {key:'scholar', ready:false, obj:{visible:false}, inMuseum:true, hallModel:{visible:true}}
  s.L.inside = true
  s.L.loc = 'museum'
  s.T.open = null
  s.T.lines = null
  const line = feeling => { s.T.desk = {open:curator, hall:true, page:0, lines:{emotions:[feeling]}} }
  line('hello')
  return {...s,curator,line}
}

test('the visible curator greets once and can respond to each donation with his outdoor actor hidden',()=>{
  const {T,tick,line,plays} = desk()
  tick(0); tick(.1)
  line('happy'); tick(1); tick(1.1)
  line('laugh'); tick(2)
  T.desk=null; tick(3)
  assert.deepEqual(plays,['scholar/hello','scholar/happy','scholar/laugh'])
  assert.equal(T.open,null)
})

test('a desk cue requires the visible museum curator and expires on dismissal during loading',async()=>{
  for (const block of [
    s=>{s.curator.inMuseum=false},
    s=>{s.curator.hallModel.visible=false},
    s=>{s.L.loc='house'},
    s=>{s.L.muted=true},
    s=>{s.L.mode='orbit'},
    s=>{s.curator.key='angler'}
  ]) {
    const s=desk()
    block(s)
    s.tick(0); s.tick(.4)
    assert.deepEqual(s.plays,[])
  }
  const load=deferred()
  const {T,tick,plays}=desk(load.promise)
  tick(0)
  T.desk=null
  load.resolve()
  await load.promise
  assert.deepEqual(plays,[])
})

test('coming back to a line she has heard is quiet, and the next page speaks',()=>{
  const {T,who,plays,tick} = session()
  tick(0);tick(.1)
  const {lines} = T, said = plays.length
  T.open=null;T.lines=null;tick(1)
  Object.assign(T,{open:who,lines,page:0,whole:0});tick(3);tick(3.1);tick(3.5)
  assert.equal(plays.length,said)
  T.page=1;T.whole=-1;tick(5);tick(5.1)
  assert.equal(plays.length,said+1)
})

test('a keepsake plays its neighbour’s take by itself, once their recording is there, and goes quiet with the shelf',async()=>{
  const loaded=deferred(),s=session(loaded.promise)
  s.T.open=null;s.L.inside=true
  s.voice.recall('baker','laugh')
  s.tick(0);s.tick(.1)
  assert.deepEqual(s.plays,[])
  assert.ok(s.warm.every(key=>key==='baker'),'nothing cancels the recording while it loads')
  loaded.resolve();await loaded.promise;await null;await null
  assert.deepEqual(s.plays,['baker/laugh'])
  s.tick(.2);s.tick(.3)
  assert.deepEqual(s.plays,['baker/laugh'],'one touch, one take')
  s.voice.recall(null)
  s.tick(.4)
  assert.equal(s.warm.at(-1),null)
})

test('a keepsake is silent when the sound is off, and the last one touched is the one heard',async()=>{
  const loaded=deferred(),s=session(loaded.promise)
  s.T.open=null;s.L.inside=true
  s.voice.recall('baker','laugh');s.voice.recall('grandma','soft')
  loaded.resolve();await loaded.promise;await null;await null
  assert.deepEqual(s.plays,['grandma/chat'],'a soft line has no take of its own: it is an ordinary one, said quietly, as in a talk')
  s.L.muted=true;s.voice.recall('masaru','sad');await null;await null
  assert.equal(s.plays.length,1)
})

test('mute cancels a shelf recording even when audio resumes before decode',async()=>{
  const load=deferred(),s=session(load.promise)
  s.voice.recall('baker','happy')
  s.voice.stop()
  load.resolve()
  await load.promise
  assert.deepEqual(s.plays,[])
})
