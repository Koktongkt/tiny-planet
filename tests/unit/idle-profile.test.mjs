import {cast} from '../../src/characters/villagers/cast.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { idleLayer } from '../../src/animation/idle.js'

const rotation=()=>({rotation:{x:0,y:0,z:0}})
function pose(layer,idleTime,state={}){
  const B={head:rotation(),chest:rotation()}
  layer(B,{idleTime,move:0,...state})
  return [...Object.values(B.head.rotation),...Object.values(B.chest.rotation)]
}
const still=[0,0,0,0,0,0]
for(const name of Object.keys(cast)){
  test(name+' idle eases to neutral and respects competing actions',()=>{
    const layer=idleLayer(name), reduced=idleLayer(name,true)
    assert.deepEqual(pose(layer,0),still)
    assert.deepEqual(pose(layer,6),still)
    let peak=0
    for(let i=0;i<72;i++){
      const t=i/12, offsets=pose(layer,t)
      peak=Math.max(peak,...offsets.map(Math.abs))
      assert.deepEqual(pose(reduced,t),offsets.map(v=>v*.25))
      for(const state of [{act:'sit'},{actW:1},{move:1},{talking:true},{wave:1},{cartGrips:true}])
        assert.deepEqual(pose(layer,t,state),still)
    }
    assert.ok(peak>.1 && peak<.6)
  })
}
