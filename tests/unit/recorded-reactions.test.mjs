import {test} from 'node:test'
import assert from 'node:assert/strict'
import {statSync} from 'node:fs'
import {PROFILES} from '../../src/talk/profiles.js'
import {banks,order} from '../../src/audio/reactionIndex.js'
import {dialogueVoice} from '../../src/audio/dialogueVoice.js'

test('wordless reactions map to the correct resident and stay separated',()=>{
  assert.deepEqual(order,['hello','chat','curious','happy','laugh','surprise','sad','bye'])
  assert.deepEqual(Object.keys(PROFILES).filter(k=>!banks[k]).map(k=>PROFILES[k].name).sort(),['Momo'])
  for (const [key,{name,spans,alternates}] of Object.entries(banks)) {
    assert.equal(PROFILES[key].name.split(' ').at(-1),name)
    assert.ok(statSync(new URL('../../src/audio/reactions/'+name+'.mp3',import.meta.url)).size>0)
    assert.equal(spans.length,order.length)
    if (name!=='Koharu') assert.deepEqual(Object.keys(alternates).sort(),['chat','curious','hello','laugh'])
    const takes=[...spans,...Object.values(alternates||{})]
    let end=0
    for (const [offset,duration] of takes) {
      assert.ok(offset>end && duration>0)
      end=offset+duration
    }
  }
})

test('advancing immediately cancels a pending greeting',async()=>{
  let resolve,plays=0
  const loading=new Promise(done=>{resolve=done})
  const d=dialogueVoice({currentTime:0},{},10.4,()=>true,{warm:()=>loading,clip(){plays++}})
  const n={x:0,y:1,z:0},T={open:{key:'baker',n},page:0,lines:{pages:['Hi','Bye']}}
  d.tick(T,{n})
  T.page++
  d.tick(T,{n})
  resolve()
  await loading
  assert.equal(plays,0)
})
