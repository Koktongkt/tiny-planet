import test from 'node:test'
import assert from 'node:assert/strict'
import {R,around,height,waterAt,BRIDGES,deckHeight,bridgeLift,LANDING_TREAD} from '../../src/world.js'
import {lake,ruins,landing,forward,berth,board,navigable,waterRadius} from '../../src/world/lakeRide.js'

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
