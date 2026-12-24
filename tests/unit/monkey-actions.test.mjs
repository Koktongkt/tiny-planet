import './_dom-stub.mjs'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {monkeyFamily} from '../../src/world/monkeyFamily.js'
globalThis.location={search:'?nosave'}
globalThis.window={location}
const {registerMonkeyPrompts}=await import('../../src/world/monkeyPrompts.js')
const {G}=await import('../../src/game/store.js')
const {NEAR}=await import('../../src/game/near.js')
const {ACT}=await import('../../src/act.js')
test('prompt requires facing, rechecks fruit and spends one only after acceptance',()=>{
  const f=monkeyFamily(),a=f.monkeys[0]
  const n=a.points[0].clone(),fwd=a.points[1].clone().projectOnPlane(n).normalize()
  const P={n,fwd,face:fwd.clone()}
  const end=registerMonkeyPrompts(f,p=>p)
  f.update(.05,P,1,{rain:0,night:0},'day',false)
  G.s.inv.persimmon=2
  function offer(){
    let prompt
    for(const callback of NEAR)callback({P,consider:o=>{prompt=o}})
    return prompt
  }
  P.fwd.negate()
  assert.equal(offer(),undefined)
  P.fwd.negate()
  const first=offer()
  assert.equal(first.verb,'Wave to')
  G.s.inv.persimmon=0
  first.alt.act()
  assert.equal(ACT.kind,null)
  assert.ok(!offer().alt)
  G.s.inv.persimmon=2
  first.alt.act();first.alt.act()
  assert.equal(G.s.inv.persimmon,1)
  assert.equal(a.action,'eat')
  ACT.kind=null
  f.hide();end()
  assert.equal(offer(),undefined)
})

test('charm return protects favourites and unlocks the badge exactly once',()=>{
  const f=monkeyFamily(),a=f.monkeys[0],n=a.points[0].clone(),fwd=a.points[1].clone().projectOnPlane(n).normalize()
  const P={n,fwd,face:fwd.clone()},end=registerMonkeyPrompts(f,p=>p)
  f.update(.05,P,1,{rain:0,night:0},'day',false)
  let prompt,studies=[]
  G.fieldBook={known:new Set(),study:id=>studies.push(id)}
  G.s.inv.monkey_cache=1
  for(const callback of NEAR)callback({P,consider:o=>{prompt=o}})
  assert.equal(prompt.alt.verb,'Return lost charm')
  G.s.satchel.favourites.push('monkey_cache')
  prompt.alt.act()
  assert.equal(G.s.inv.monkey_cache,1)
  G.s.satchel.favourites.pop()
  prompt.alt.act();prompt.alt.act()
  assert.equal(G.s.inv.monkey_cache,undefined)
  assert.deepEqual(studies,['monkey_cache'])
  ACT.kind=null
  delete G.fieldBook
  f.hide();end()
})
