import {test} from 'node:test'
import assert from 'node:assert/strict'
import {nextTake,foley} from '../../src/audio/foley.js'
import {villageLife,contact,expressionFor} from '../../src/audio/villageLife.js'
import {cues} from '../../src/audio/foleyIndex.js'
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
