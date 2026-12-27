import test from 'node:test'
import assert from 'node:assert/strict'
import {voyageMotion} from '../../src/audio/voyage.js'
import {trainField} from '../../src/audio/spatial.js'
import {spans} from '../../src/audio/voyageIndex.js'

test('train moves past the listener, fades across the meadow and centres on board',()=>{
  const at=(d,ride=false)=>trainField({x:0,y:0,z:1},[{position:{x:Math.sin(d/10),y:0,z:Math.cos(d/10)}}],[1,0,0],10,ride)
  assert.ok(at(-2).trainPan<0&&at(2).trainPan>0)
  assert.ok(at(5).train>0&&at(5).train<at(2).train)
  assert.equal(at(8).train,0)
  assert.deepEqual(at(-2,true),{train:1,trainPan:0})
})
test('one stroke per dip, no repetitions at idle, during folding or after a seek',()=>{
  const hits=[],tick=voyageMotion(k=>hits.push(k),()=>{})
  const rowing={phase:0,power:0,fold:0,castOff:1,speed:0}
  function frame(){tick({rowing},true)}
  frame();rowing.power=1;frame();frame()
  for(const phase of [1,3,4.5,4.9,5.4,7,30]){rowing.phase=phase;frame()}
  rowing.fold=1;rowing.phase=37;frame()
  assert.deepEqual(hits,['oar','oar'])
})
test('skiff plays a single release and mooring, reverse produces wake and disabling stops it',()=>{
  const hits=[],speeds=[],tick=voyageMotion(k=>hits.push(k),s=>speeds.push(s))
  for(const mode of ['boarded','launch','launch','helm','dock','ashore','ashore'])
    tick({sailing:true,skiff:{mode,v:mode==='helm'?-.6:0}},true)
  tick({sailing:true,skiff:{mode:'helm',v:1}},false)
  assert.deepEqual(hits,['dock','dock'])
  assert.deepEqual(speeds,[0,0,0,.6,0,0,0,0])
})
test('boat sprite has separated windows and a continuous hull section',()=>{
  let end=0
  for(const [start,duration] of Object.values(spans).flat()){
    assert.ok(start>end&&duration>.4)
    end=start+duration
  }
  assert.equal(spans.oar.length,4)
  assert.equal(spans.dock.length,3)
  assert.ok(spans.hull[0][1]>6)
})
