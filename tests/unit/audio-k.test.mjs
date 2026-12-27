import test from 'node:test'
import assert from 'node:assert/strict'
import {applyOutput,crowdBalance,outputOptions,getOutput,setOutput,setLayer,getLayers,resetLayers,effectLayer} from '../../src/audio/layers.js'
import {voyage} from '../../src/audio/voyage.js'
import {pickupSound} from '../../src/collections/activity.js'
import {render} from '../../src/audio/sfx.js'

test('busy areas leave space for dialogue and fishing without muting the market',()=>{
  const at=(talk,fish,gentle=false)=>crowdBalance(1,talk,fish,gentle)
  assert.equal(crowdBalance(0,false,false).market,0)
  assert.ok(at(true,false).market>0&&at(true,false).market<at(false,true).market)
  assert.ok(at(false,true).market<at(false,false).market)
  for(const k of ['market','bed','incidental'])assert.ok(at(false,false,true)[k]<at(false,false)[k])
})
test('mono, peak control and five layer levels are independent',()=>{
  assert.deepEqual(outputOptions({mono:1,gentle:'yes'}),{mono:false,gentle:false})
  let db,gain
  const trim={gain:{setTargetAtTime(x){gain=x}}}
  const node={context:{currentTime:1}},limiter={threshold:{setTargetAtTime(x){db=x}}}
  setOutput('mono',true);setOutput('gentle',true);setLayer('animals',0)
  applyOutput(node,limiter,trim)
  assert.equal(node.channelCountMode,'explicit');assert.equal(node.channelCount,1);assert.equal(db,-20);assert.ok(gain<1)
  resetLayers()
  assert.ok(Object.values(getLayers()).every(x=>x===1))
  assert.ok(getOutput().mono&&getOutput().gentle)
  setOutput('mono',false);setOutput('gentle',false);applyOutput(node,limiter,trim)
  assert.equal(node.channelCount,2);assert.equal(db,-10);assert.equal(gain,1)
})
test('all nine nature finds have material feedback and springy landings follow footsteps',()=>{
  for(const [name,sound] of Object.entries({hay:'grass',apple:'wool',gold_apple:'wool',bonnet:'soil',shelf_mushroom:'twig',ring_dust:'sand',heather:'grass',white_heather:'grass',cloudberry:'leaf'}))
    assert.equal(pickupSound('pick',name),sound)
  assert.equal(effectLayer('step_cap'),'footsteps')
  assert.ok(render('step_cap').some(x=>Math.abs(x)>.1))
})
test('boat bank waits for water, shares a request and releases on departure or mute',async t=>{
  const signals=[]
  t.mock.method(globalThis,'fetch',(_,o)=>{
    signals.push(o.signal)
    return Promise.resolve({ok:true,arrayBuffer:async()=>new ArrayBuffer(0)})
  })
  const ctx={currentTime:0,decodeAudioData:async()=>({})}
  const boat=voyage(ctx,{})
  boat.tick({},true,false);assert.equal(signals.length,0)
  boat.tick({},true,true);boat.tick({},true,true);assert.equal(signals.length,1)
  await new Promise(resolve=>setImmediate(resolve))
  ctx.currentTime=17;boat.tick({},true,false);boat.tick({},true,true);assert.equal(signals.length,1)
  ctx.currentTime=36;boat.tick({},true,false);boat.tick({},true,true);assert.equal(signals.length,2)
  boat.silence();assert.ok(signals[1].aborted)
  boat.tick({},false,true);assert.equal(signals.length,2)
  boat.dispose();boat.tick({},true,true);assert.equal(signals.length,2)
})
