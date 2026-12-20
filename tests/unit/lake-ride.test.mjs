import test from 'node:test'
import assert from 'node:assert/strict'
import {R,around,height,waterAt,BRIDGES,deckHeight,bridgeLift,LANDING_TREAD} from '../../src/world.js'
import {lake,ruins,landing,forward,berth,launch,board,navigable,waterRadius} from '../../src/world/lakeRide.js'

test('the skiff leaves dry ground, floats at a constant seat level and returns to its entry point',()=>{
  const player={n:landing.clone(),fwd:forward.clone(),face:forward.clone(),target:lake}
  assert.ok(!waterAt(player.n))
  board(player)
  assert.ok(navigable(player.n))
  assert.equal(player.target,null)
  for(let i=0;i<110;i++){
    player.rowing.step(.025,forward)
    assert.ok(Math.abs(R+height(player.n)+player.h-waterRadius-.09)<1e-6)
  }
  assert.ok(player.n.distanceTo(berth)*R>2)
  assert.equal(player.rowing.leave(),false)
  assert.ok(player.rowing)
  player.n.copy(launch)
  player.rowing.leave()
  assert.ok(player.n.equals(landing))
  assert.equal(player.rowing,null)
})

test('rowing stays clear of the landing, banks and drowned stonework',()=>{
  assert.ok(!navigable(landing)&&!navigable(ruins))
  for(let i=0;i<96;i++){
    const p={n:landing.clone(),fwd:forward.clone(),face:forward.clone()}
    board(p)
    for(let j=0;j<160;j++){
      p.target=around(lake,.38,i*Math.PI/48)
      p.rowing.step(.05,null)
      assert.ok(navigable(p.n)&&waterAt(p.n))
    }
  }
})

test('the lakeside bridge supports both sides of its raised deck and both entrance steps', () => {
  const b = BRIDGES[1], radius = R + height(b.c)
  for (const end of [-1, 1]) {
    const samples = [0, .18, .36].map(z => [end * z, deckHeight(b,z) + .0105])
    for (const step of [0,1]) samples.push([end * (b.L/2 + (step+.5)*LANDING_TREAD), b.landingTops[end<0?0:1][step]])
    for (const [z,y] of samples) for (const x of [-.21,0,.21]) {
      const n = b.c.clone().multiplyScalar(radius+y).addScaledVector(b.side,x).addScaledVector(b.tan,z).normalize()
      const floor = (R+height(n)+bridgeLift(n))*n.dot(b.c)-radius
      assert.ok(Math.abs(floor-y) < .001, `floor at (${x}, ${z})`)
    }
  }
})

test('both timber crossings keep the approved deck and arch dimensions',()=>{
  for(const bridge of BRIDGES.slice(0,2)){
    assert.equal(bridge.halfWidth*2,.48)
    assert.ok(Math.abs(deckHeight(bridge,0)-.22)<1e-9)
    assert.ok(Math.abs(deckHeight(bridge,bridge.L/2)-.075)<1e-9)
  }
})

test('a boat can reach the Keeper sound zone without touching the fallen lintel',()=>{
  const approach=lake.clone().projectOnPlane(ruins).normalize()
  const at=d=>ruins.clone().multiplyScalar(Math.cos(d/R)).addScaledVector(approach,Math.sin(d/R))
  assert.ok(navigable(at(1.78)))
  assert.ok(!navigable(at(1.62)))
})

test('casting off unfolds the oars before rowing and restores the exact bank position',()=>{
  const p={n:landing.clone(),fwd:forward.clone(),face:forward.clone()}
  board(p,true)
  assert.ok(p.n.equals(berth))
  for(let i=0;i<28;i++){
    p.rowing.step(.025,forward)
    assert.ok(Math.abs(R+height(p.n)+p.h-waterRadius-.09)<1e-6)
  }
  assert.ok(navigable(p.n))
  const power=p.rowing.power
  assert.ok(power>0 && power<1)
  p.rowing.step(.025,null)
  assert.ok(p.rowing.power<power)
  p.rowing.leave()
  assert.ok(p.n.equals(landing))
})

test('pier seat height follows the bench and standing returns to shore',async()=>{
  const {dockSeat}=await import('../../src/world/lakeRide.js')
  const {takeMarketSeat,leaveMarketSeat}=await import('../../src/world/marketSeat.js')
  const {LAKE_W}=await import('../../src/world.js')
  const p={n:landing.clone(),fwd:forward.clone(),face:forward.clone()}
  takeMarketSeat(p,dockSeat)
  const surface=p.n.clone().multiplyScalar(R+height(p.n)+p.marketSeat.top)
  assert.ok(Math.abs(surface.dot(landing)-R-LAKE_W-.246)<1e-6)
  assert.ok(Math.abs(surface.dot(forward)-.327)<1e-6)
  leaveMarketSeat(p)
  assert.ok(p.n.equals(landing)&&!waterAt(p.n))
})

test('the skiff clears the museum foundation with both oars extended',async()=>{
  const {museumPoint}=await import('../../src/world/museumSite.js')
  const corner=museumPoint(-.8,-1.22)
  const toward=lake.clone().projectOnPlane(corner).normalize()
  const at=d=>corner.clone().multiplyScalar(Math.cos(d/waterRadius)).addScaledVector(toward,Math.sin(d/waterRadius))
  assert.ok(!navigable(at(.43)))
  assert.ok(navigable(at(.91)))
})

test('the relocated pier reserves its footprint, leaving the water beyond its tip open',async()=>{
  const {museumPoint,fossilBlocks}=await import('../../src/world/museumSite.js')
  const n=museumPoint(-1.84,-.177)
  const toward=lake.clone().projectOnPlane(n).normalize()
  assert.ok(!navigable(n.clone().addScaledVector(toward,1.12/waterRadius).normalize()))
  assert.ok(navigable(n.clone().addScaledVector(toward,2.22/waterRadius).normalize()))
  for(const b of fossilBlocks)assert.ok(b.n.angleTo(lake)>.30+b.r+.72/waterRadius)
})

test('a full rowing circuit fits between the ring and the banks',()=>{
  for(let i=0;i<360;i++){
    const n=around(ruins,1.71/R,i*Math.PI/180)
    assert.ok(navigable(n)&&waterAt(n), 'heading '+i)
  }
})
