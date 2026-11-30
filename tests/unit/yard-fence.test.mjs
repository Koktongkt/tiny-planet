import test from 'node:test'
import assert from 'node:assert/strict'
import { fenceRuns, yardGate, GARDEN_BEDS, YARD } from '../../src/home/yard.js'
import { fenceBlocked, gateOccupied, insideYard, dogYardWaypoint, GATE_POINTS, PLAYER_RADIUS, DOG_RADIUS } from '../../src/home/fence.js'
import { inYard, resolveFence, routeDogYard } from '../../src/home/fenceWorld.js'
import { onHouse } from '../../src/world/village.js'

test('every fence rail blocks both bodies from either side, including long steps', () => {
  for (const [a,b] of fenceRuns()) {
    const x=(a[0]+b[0])/2, z=(a[1]+b[1])/2, l=Math.hypot(b[0]-a[0],b[1]-a[1])
    const dx=(b[1]-a[1])/l*0.4, dz=(a[0]-b[0])/l*0.4
    const near=[x+dx,z+dz], far=[x-dx,z-dz]
    for (const r of [PLAYER_RADIUS,DOG_RADIUS]) {
      assert.ok(fenceBlocked(near,far,true,r))
      assert.ok(fenceBlocked(far,near,true,r))
    }
  }
})
test('only the open gate admits both player and dog; an occupied gate cannot close', () => {
  assert.ok(insideYard(GATE_POINTS.in))
  assert.ok(!insideYard(GATE_POINTS.out))
  for (const r of [PLAYER_RADIUS,DOG_RADIUS]) {
    assert.ok(!fenceBlocked(GATE_POINTS.in,GATE_POINTS.out,true,r))
    assert.ok(!fenceBlocked(GATE_POINTS.out,GATE_POINTS.in,true,r))
    assert.ok(fenceBlocked(GATE_POINTS.in,GATE_POINTS.out,false,r))
    assert.ok(gateOccupied(yardGate().c,r))
    assert.ok(!gateOccupied(GATE_POINTS.in,r))
  }
})
test('Pip waits at a closed gate and passes through an open one in either direction', () => {
  const {in: inside,out: outside}=GATE_POINTS
  assert.deepEqual(dogYardWaypoint(inside,[0,3],false),inside)
  assert.deepEqual(dogYardWaypoint(inside,[0,3],true),outside)
  assert.deepEqual(dogYardWaypoint(outside,[0,1],false),outside)
  assert.deepEqual(dogYardWaypoint(outside,[0,1],true),inside)
})
test('Pip approaches a closed gate from behind the yard without cutting through rails', () => {
  let p=[-0.3,-2.2]
  for(let i=0;i<40;i++) {
    const next=dogYardWaypoint(p,[0,1],false)
    assert.ok(!fenceBlocked(p,next,false,DOG_RADIUS))
    if(Math.hypot(next[0]-GATE_POINTS.out[0],next[1]-GATE_POINTS.out[1])<1e-6) return
    assert.notDeepEqual(next,p)
    p=next
  }
  assert.fail('No route to gate')
})
test('sphere adapter agrees with yard layout and rejects moving across closed gate', () => {
  const a=onHouse(0,...GATE_POINTS.in), b=onHouse(0,...GATE_POINTS.out)
  assert.ok(inYard(a)); assert.ok(!inYard(b))
  const closed=b.clone()
  assert.ok(resolveFence(a,closed,false,PLAYER_RADIUS)); assert.ok(inYard(closed))
  assert.ok(!resolveFence(a,b.clone(),true,PLAYER_RADIUS))
  assert.ok(inYard(routeDogYard(a,b,false)))
  assert.ok(!inYard(routeDogYard(a,b,true)))
})
test('scarecrow sits inside garden without occupying crop plots', () => {
  assert.ok(insideYard(YARD.scarecrow))
  for(const p of GARDEN_BEDS) assert.ok(Math.hypot(p[0]-YARD.scarecrow[0],p[1]-YARD.scarecrow[1])>0.3)
})
