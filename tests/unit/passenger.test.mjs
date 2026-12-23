import {test} from 'node:test'
import assert from 'node:assert/strict'
import {journey} from '../../src/world/passenger.js'
import {service} from '../../src/world/railMotion.js'
import {aboard} from '../../src/world/railway.js'
const tour=service([56,8,20,30,46],60,()=>1,7)
function start(i,rides=0,coins=1){
  const account={rides:()=>rides,coins:()=>coins,pay:c=>{coins-=c;rides++}}
  return {account,j:journey(tour,i,account)}
}
for(let from=0;from<5;from++)for(let to=0;to<5;to++)if(to!==from){
  test('coach 2 from '+from+' to '+to+' with automatic platform exit',()=>{
    const {j,account}=start(from)
    assert.equal(j.board(),false)
    assert.equal(j.select(from),false)
    assert.ok(j.select(to))
    j.advance(3.4)
    assert.ok(j.board())
    assert.equal(j.board(),false)
    assert.equal(account.rides(),1)
    assert.equal(account.coins(),1)
    for(let i=0;i<3500&&!j.arrived;i++){
      j.advance(.04)
      if(j.stop===-1){
        assert.equal(j.door,0)
        assert.equal(j.exit(),false)
        assert.equal(j.mode,'riding')
      }
      if(j.mode==='alighting'||j.mode==='boarding')assert.equal(j.door,1)
    }
    assert.equal(j.mode,'platform')
    assert.equal(j.station,to)
    assert.equal(j.stop,to)
    assert.equal(j.arrived,true)
  })
}
test('reject a late boarding or insufficient funds and charge once on early exit',()=>{
  const {j,account}=start(2,1)
  const poor=start(3,1,0)
  poor.j.advance(4)
  assert.equal(poor.j.board(),false)
  assert.equal(poor.account.rides(),1)
  j.advance(9)
  assert.equal(j.board(),false)
  j.advance(tour.period-5)
  j.select(1)
  assert.ok(j.board())
  assert.equal(account.coins(),0)
  for(let i=0;i<900&&!j.canExit;i++)j.advance(.04)
  assert.ok(j.exit())
  assert.equal(j.exit(),false)
  j.advance(1.6)
  assert.equal(j.station,3)
  assert.ok(j.arrived)
  assert.equal(account.rides(),2)
})

test('passenger fades in place in under a quarter-second in each direction',()=>{
  const {j}=start(1)
  j.advance(3.5)
  assert.ok(j.board())
  assert.equal(j.visibility,1)
  j.advance(.11)
  assert.ok(Math.abs(j.visibility-.5)<1e-6)
  j.advance(.12)
  assert.equal(j.visibility,0)
  while(!j.canExit && j.time<tour.period*2)j.advance(.04)
  assert.ok(j.exit())
  assert.equal(j.visibility,0)
  j.advance(.11)
  assert.ok(Math.abs(j.visibility-.5)<1e-6)
  j.advance(.12)
  assert.equal(j.visibility,1)
  assert.ok(j.arrived)
})
test('the running rail service only counts as aboard once she leaves the platform',()=>{
  assert.equal(aboard(null),false)
  assert.equal(aboard({live:true,mode:'platform'}),false)
  for(const mode of ['boarding','riding','alighting'])assert.equal(aboard({live:true,mode}),true)
})
