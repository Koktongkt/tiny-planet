import {test} from 'node:test'
import assert from 'node:assert/strict'
import {nextTake,foley} from '../../src/audio/foley.js'
import {villageLife,contact,expressionFor} from '../../src/audio/villageLife.js'
import {cues} from '../../src/audio/foleyIndex.js'
import {hobbyClips} from '../../src/audio/hobbyClips.js'
const n={x:0,y:1,z:0},L={n,right:[1,0,0]}
test('all slices are separated and rotation never repeats a multivariant clip',()=>{
  for(const bank of Object.values(cues)){
    let end=0
    for(const [offset,length] of Object.values(bank).flat().sort((a,b)=>a[0]-b[0])){
      assert.ok(offset-end>.09&&length>.1)
      end=offset+length
    }
    for(const variants of Object.values(bank)){
      const size=variants.length
      for(let i=0;i<size;i++)for(const r of [0,.5,.999]){
        const j=nextTake(size,i,()=>r)
        assert.ok(j>=0&&j<size&&(size===1||i!==j))
      }
    }
  }
})
test('source gates, group spacing, speaker spacing, cancellation and four active voices',async t=>{
  t.mock.method(globalThis,'fetch',async()=>({ok:true,arrayBuffer:()=>new ArrayBuffer(8)}))
  const sources=[],node={connect(){},disconnect(){}}
  const ctx={state:'running',currentTime:0,decodeAudioData:()=>({}),
    createGain:()=>({...node,gain:{setTargetAtTime(){}}}),
    createBufferSource:()=>({...node,playbackRate:{},start(){sources.push(this)},stop(){this.stopped=true}})}
  const f=foley(ctx,{},10.4,()=>true)
  await f.ready
  f.tick(L,false)
  const a={},b={}
  assert.equal(f.play('bleat',n,a),true)
  assert.equal(f.play('bleat',n,b),false)
  ctx.currentTime=1.7
  assert.equal(f.play('bleat',n,a),false)
  assert.equal(f.play('bleat',n,b),true)
  assert.ok(!f.play('song',{x:1,y:0,z:0},b))
  assert.ok(f.play('croak',n,b,()=>false))
  assert.ok(f.play('nut',n,b))
  assert.ok(!f.play('song',n,a))
  f.tick(L,false)
  assert.ok(sources[2].stopped)
  f.tick({...L,inside:true},false)
  assert.ok(sources.every(x=>x.stopped))
  assert.ok(!f.play('song',n,b))
  f.dispose()
})
test('work follows the actual prop clock and service interrupts',()=>{
  assert.deepEqual(contact({shop:{name:'sweep',t:.84}}),['sweep',1])
  assert.deepEqual(contact({masaru:{write:.8,stroke:.5}}),['write',1])
  assert.equal(contact({act:'teaPour',teaTime:.9}),undefined)
  assert.deepEqual(contact({act:'teaPour',teaTime:1.6}),['pour',0])
  assert.deepEqual(contact({act:'teaPour',teaTime:3.9}),['cup',0])
  assert.equal(contact({service:true,shop:{name:'sweep',t:.84}}),undefined)
  assert.deepEqual(contact({act:'sprinkle',millTime:1,millCarry:'can'}),['pour',0])
  assert.deepEqual(contact({act:'knead',kneadPush:.94}),['dough',0])
  assert.deepEqual(contact({act:'hoe',farmTime:1.4}),['soil',0])
  assert.equal(expressionFor({act:'wave',actW:1}),undefined)
  assert.equal(expressionFor({act:'wave',actW:1,friend:n}),'hello')
})
test('only one nearby social voice, no late replay on player dialogue',()=>{
  const ctx={currentTime:0},calls=[],bank={clip:()=>undefined}
  const v=villageLife(ctx,{enabled:()=>true,play(...args){calls.push(args);return true}},bank,10.4)
  const a={key:'baker',n,st:{act:'chat',actW:1}},b={...a,key:'cook'},w={__npcs:[a,b],__talk:{}}
  assert.equal(v.tick(L,w),'baker')
  w.__talk.open=b;v.tick(L,w);bank.clip=()=>({});w.__talk.open=null
  v.tick(L,w);assert.equal(calls.length,0)
  a.st.act='look';v.tick(L,w)
  a.st.act='chat';v.tick(L,w);v.tick(L,w)
  assert.equal(calls.length,1)
  a.ready=false
  assert.ok(!calls[0][3]())
})

test('harbour stock, greetings and notebook follow visible gestures',()=>{
  const st={act:'look',move:0,quayJob:'fishShop',shop:{action:'weigh',u:.42}}
  assert.deepEqual(contact(st),['cup',0])
  st.shop={action:'arrange',u:.76}
  assert.deepEqual(contact(st),['crate',0])
  st.shop={action:'neighbour',u:.4}
  assert.equal(expressionFor(st),'chat')
  assert.equal(expressionFor({act:'hop',greeting:true}),'happy')
  assert.deepEqual(contact({life:{fid:'notebook',book:1,fu:1.3}}),['write',1])
})

test('the fishing splash comes from fauna and work contacts still come from village',async t=>{
  t.mock.method(globalThis,'fetch',async url=>({ok:true,arrayBuffer:async()=>url.pathname.split('/').at(-1)}))
  const f=foley({decodeAudioData:file=>file},{},10.4,()=>true)
  assert.equal(f.sample('splash'),undefined)
  await f.ready
  for(const [name,bank] of [['splash','fauna'],['song','fauna'],['pour','village'],['crate','village']]){
    const take=f.sample(name)
    assert.equal(take.buffer,bank+'.mp3')
    assert.ok(cues[bank][name].some(([at,len])=>at===take.offset&&len===take.duration))
    if(cues[bank][name].length>1)assert.notEqual(f.sample(name).offset,take.offset)
  }
  assert.equal(f.sample('missing'),undefined)
  f.dispose()
  assert.equal(f.sample('splash'),undefined)
})

test('village moments borrow the correct recordings once per contact and miss silently',()=>{
  const clock={currentTime:1},played=[]
  const npc={key:'baker',n,st:{hobby:{pose:'read',heard:h=>[h.id,0]}}}
  const sounds={enabled:()=>true,play(...args){played.push(args)}}
  let ready=false
  const life=villageLife(clock,sounds,{},10.4,id=>ready?{buffer:id,offset:.1,duration:.2}:undefined)
  const tick=()=>life.tick(L,{__npcs:[npc]})
  npc.st.hobby.id='page'
  tick();ready=true;tick()
  assert.equal(played.length,0,'a missed page cannot play late')
  for(const [id,recording,animal] of [
    ['chirp','song',true],['mew','gull',true],['croak','croak',true],['peep','peep',true],
    ['caw','caw',true],['buzz','buzz',true],['hive','hive',true],
    ['nibble','nut',true],['wing','wing',true],['meow','meow',true],['purr','purr',true],
    ['splash','splash',false],['slap','wet',false],['dip','wet',false],['brush','write',false],
    ['munch','munch',false],['crunch','munch',false],['glass','cup',false],
    ['whisk','stir',false],['fizz','sizzle',false],
    ['shuffle','paper',false],['page','paper',false],
  ]){
    npc.st.hobby.id=id
    tick();tick()
    assert.equal(played.length,1)
    const [name,at,actor,active,clip]=played.pop()
    assert.equal(name,id)
    assert.equal(actor,npc)
    assert.equal(at,n)
    assert.ok(active())
    assert.equal(clip.buffer,recording)
    assert.equal(!!clip.animal,animal)
    assert.equal(clip.offset,.1)
    assert.equal(clip.duration,.2)
  }
})

test('a villager singing and birdsong have separate controls and cooldowns',async t=>{
  t.mock.method(globalThis,'fetch',async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(8)}))
  const buses={villagers:{},animals:{}},node={connect(out){this.out=out},disconnect(){}},played=[]
  const ctx={state:'running',currentTime:0,decodeAudioData:()=>({}),
    createGain:()=>({...node,gain:{setTargetAtTime(v){this.level=v}}}),
    createBufferSource:()=>({...node,playbackRate:{},start(){played.push(this)},stop(){}})}
  const f=foley(ctx,buses,10.4,()=>true)
  await f.ready
  f.tick(L,false)
  const clip={buffer:{},offset:0,duration:.4,level:.13}
  assert.equal(f.play('song',n,{},null,clip),true)
  assert.equal(f.play('song',n,{}),true)
  assert.equal(f.play('meow',n,{},null,{...clip,animal:true}),true)
  assert.equal(played[0].out.out,buses.villagers)
  assert.equal(played[1].out.out,buses.animals)
  assert.equal(played[2].out.out,buses.animals)
  assert.equal(played[2].out.gain.level,.13)
  f.dispose()
})

test('long clips borrowed as single contacts fade before the next animation beat',()=>{
  const recording={offset:.1,duration:10,buffer:{}}
  const clips=hobbyClips({},()=>recording)
  for(const [key,span] of [['purr',1.9],['wing',.52],['hive',2.3],['buzz',1.1],['caw',1.05],['whisk',.445]]){
    const take=clips.take(key)
    assert.equal(take.fade,true)
    assert.equal(take.duration,span)
    assert.equal(take.buffer,recording.buffer)
    assert.equal(recording.duration,10)
  }
})
