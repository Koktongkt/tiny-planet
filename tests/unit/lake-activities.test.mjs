import test from 'node:test'
import assert from 'node:assert/strict'
import {lake,ruins,launch,board,forward,landing,atRest,inspect,navigable,waterRadius} from '../../src/world/lakeRide.js'
import {pebble,skipStone,skipPoint,impacts,bankSeat,guestBank} from '../../src/world/lakeBank.js'
import {newBrood,pointOnLake,updateBrood} from '../../src/world/duckRoutine.js'
import {R,height} from '../../src/world.js'

function skiff(){
  const p={n:landing.clone(),fwd:forward.clone(),face:forward.clone()}
  board(p)
  return p
}
test('stroke pressure, coast, feather and restart are consistent at 20, 30 and 60 Hz',()=>{
  for(const hz of [20,30,60]){
    const p=skiff(),o=p.rowing
    for(let i=0;i<hz;i++)o.step(1/hz,forward,.5)
    assert.ok(o.speed>.37&&o.speed<.39)
    const last=p.n.clone()
    for(let i=0;i<hz*3;i++)o.step(1/hz,null)
    const coast=last.angleTo(p.n)*waterRadius
    assert.ok(coast>.06&&coast<.09)
    assert.ok(atRest(p)&&o.fold>.68)
    o.step(1/hz,forward)
    assert.ok(!atRest(p)&&o.fold>.5)
    const before=p.fwd.clone()
    o.step(1/hz,forward.clone().negate())
    assert.ok(p.fwd.angleTo(before)<1.2)
  }
})

test('tap targets stop without oscillating and inspection requires a stationary hull near the ring',()=>{
  const p=skiff(),o=p.rowing
  const target=p.n.clone().multiplyScalar(waterRadius).addScaledVector(forward,.57).normalize()
  p.target=target
  for(let i=0;i<160;i++)o.step(.025,null)
  assert.ok(atRest(p)&&p.n.angleTo(target)*waterRadius<.03)
  assert.equal(inspect(p,10),false)
  p.n.copy(ruins).multiplyScalar(waterRadius).addScaledVector(lake.clone().projectOnPlane(ruins).normalize(),1.8).normalize()
  assert.ok(navigable(p.n))
  assert.equal(inspect(p,12),true)
  assert.equal(inspect(p,19),false)
  assert.equal(inspect(p,21),true)
  assert.equal(o.leave(),false)
  p.n.copy(launch)
  o.leave()
  assert.equal(inspect(p,34),false)
})

test('both stone throws contact open water three times and respect the wildlife and guest lock',()=>{
  pebble.busy=true
  assert.equal(skipStone(4),false)
  pebble.busy=false
  for(const seat of [bankSeat,guestBank]){
    const start=seat===bankSeat?8:12
    assert.ok(skipStone(start,seat===guestBank))
    assert.equal(skipStone(start+.45),false)
    const f=lake.clone().projectOnPlane(seat.n).normalize(),s=seat.n.clone().cross(f)
    let last=.31
    for(const a of impacts){
      const o=skipPoint({},a)
      assert.ok(Math.abs(o.y)<1e-7)
      assert.ok(skipPoint({},(a+last)/2).y>.03)
      const n=seat.n.clone().multiplyScalar(waterRadius).addScaledVector(f,o.z).addScaledVector(s,o.x).normalize()
      assert.ok(R+height(n)<waterRadius)
      last=a
    }
  }
})

test('quiet skiff draws a single daylight visit without compromising hull clearance',()=>{
  const b=newBrood(),p=skiff(),sky={rain:0,kind:'clear',day:1}
  pointOnLake(p.n,.16,-.56)
  assert.ok(navigable(p.n))
  p.rowing.idle=4
  for(let i=0;i<800;i++){
    updateBrood(b,61+i/20,1,sky,p)
    if(b.active)for(const bird of b.birds)assert.ok(Math.hypot(bird.x-.16,bird.z+.56)>.629)
  }
  assert.equal(b.visit,61)
  assert.equal(b.active,false)
  const wet=newBrood()
  updateBrood(wet,61,1,{...sky,rain:.5},p)
  assert.equal(wet.active,false)
})
