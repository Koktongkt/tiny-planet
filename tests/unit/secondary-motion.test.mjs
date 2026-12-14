import test from 'node:test'
import assert from 'node:assert/strict'
import {spring,secondaryMotion} from '../../src/animation/secondary.js'
import {previewMotion} from '../../studios/secondary.js'

test('spring stays bounded after a stall and settles after release',()=>{
  const update=spring(16,.38,1)
  assert.ok(Math.abs(update(500,10))<=1)
  let value
  for(let i=0;i<240;i++)value=update(0,1/60)
  assert.ok(Math.abs(value)<1e-6)
})
test('shared timestep gives the same response at 30 and 120 Hz',()=>{
  const sample=hz=>{
    const update=spring(10,.55,1)
    let v
    for(let i=0;i<hz;i++)v=update(i<hz/2?1:0,1/hz)
    return v
  }
  assert.equal(sample(30),sample(120))
})
test('Ume settles more gently than Momo',()=>{
  function reaction(name){
    const update=secondaryMotion(name)
    return update(.1,0,0,0,0,1).settle
  }
  assert.ok(reaction('Ume')<reaction('Momo')*.5)
})
test('scrubbing restores the same basket pose and reduced motion scales the response',()=>{
  const preview=previewMotion('Ren',true)
  const state={pilot:{speed:.2,stride:.18,sample(){}}}
  const group={rotation:{}}
  function sample(t){
    const item={rotation:{},position:{}}
    preview.sample(state,group,t,1)
    preview.basket(item,.13)
    return item
  }
  const before=sample(2.44)
  sample(.3)
  assert.deepEqual(sample(2.44),before)
  state.lessMotion=true
  assert.equal(sample(2.44).rotation.x,before.rotation.x*.25)
})
