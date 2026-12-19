import test from 'node:test'
import assert from 'node:assert/strict'
import {merchants} from '../../src/npc/harbourLife.js'
import {sellerCues} from '../../src/animation/sellerMotion.js'
import {installWork} from '../../src/animation/work.js'

for(const {key,rig,work} of merchants)test(key+' has a dedicated rig and releases the counter on interruption',()=>{
  assert.equal(rig,key==='mio'?'Mio':'Nagi')
  const fish=key==='mio'
  const st={contextual:true,actW:1,move:0,quayJob:work.stage,quayTime:3}
  const clear=installWork(st,rig,true)
  assert.equal(st.lessMotion,true)
  assert.equal(st.workPose,undefined)
  assert.equal(sellerCues(st,fish).work,1)
  for(const change of [{talking:true},{act:'chat'},{act:'wave'},{move:.5},{quayJob:null},{shopGreeting:.7}]){
    assert.equal(sellerCues({...st,...change},fish).work,0)
  }
  assert.equal(sellerCues({...st,shooAt:2.2},fish).work,fish?0:1)
  assert.equal(sellerCues({...st,quayTime:fish?8:9.6},fish).work,0)
  clear()
  assert.equal(st.lessMotion,undefined)
})
