import {test} from 'node:test'
import assert from 'node:assert/strict'
import {R,waterAt,streamNear,distToCurve,pathDir} from '../../src/world.js'
import {marketBank} from '../../src/world/coastWalk.js'
import {railOff} from '../../src/world/railway.js'
import {lake,waterRadius,berth,ruins,navigable} from '../../src/world/lakeRide.js'
import {centre as c,facing as f,side as s,family} from '../../src/world/duckFamily.js'

import {newBrood,updateBrood,pointOnLake} from '../../src/world/duckRoutine.js'
const clear={day:1,kind:'clear',rain:0}
test('one mother leads three smaller chicks in open water on both routes',()=>{
  assert.equal(family.length,4)
  assert.ok(family.slice(1).every(b=>b.size<family[0].size*.7))
  for(const lap of [0,197]){
    const b=newBrood()
    for(let j=0;j<640;j++){
      updateBrood(b,24+lap+j/20,1,clear,null)
      assert.ok(b.active)
      let last=-Infinity
      for(const {x,z} of b.birds){
        assert.ok(x-last>.16)
        last=x
        const n=pointOnLake(c.clone(),x,z)
        assert.ok(waterAt(n))
        assert.ok(n.angleTo(berth)*waterRadius>1.25)
        assert.ok(n.angleTo(ruins)*waterRadius>1.03)
      }
    }
  }
})

test('the market bank stays clear of the path, water and tracks',()=>{
  assert.ok(marketBank.some(p=>p.id==='vegBush'))
  assert.ok(marketBank.some(p=>p.id==='vegFlower'))
  for(const {n,s,id} of marketBank){
    const r=(id==='vegBush'?.17:.037)*s
    const q=streamNear(n)
    assert.ok(!waterAt(n) && q.d>q.half+r+.13)
    assert.ok(railOff(n)*R>.33+r)
    assert.ok(distToCurve(n,pathDir,3600)*R>.30+r)
  }
})

import {bankSeat,lawn,fishWatch,guestBank,dipPhase,lieOnBank,riseFromBank,restingAtLake} from '../../src/world/lakeBank.js'
import {bankPads,coves} from '../../src/world/lakeMargin.js'
import {shoreDist} from '../../src/world/shore.js'
import {takeMarketSeat,leaveMarketSeat} from '../../src/world/marketSeat.js'
import {fragmentBlocks} from '../../src/world/lakeField.js'
import {height} from '../../src/world.js'

test('all nine lily clusters are afloat away from the sanctuary and dock',()=>{
  assert.equal(bankPads.length,coves.length*5)
  assert.ok(bankPads.some(p=>p.flower&&p.white))
  assert.ok(bankPads.some(p=>p.flower&&!p.white))
  for(const p of bankPads){
    assert.ok(waterAt(p.n)&&shoreDist(p.n)<-p.s)
    assert.ok(p.n.angleTo(ruins)*R>1.75)
    assert.ok(p.n.angleTo(berth)*R>.7)
  }
})
test('dry bank separates both poses, visitor and dog, clear of rail and ruins',()=>{
  const points=[bankSeat.n,lawn,guestBank.n,fishWatch.n]
  for(const [i,n] of points.entries()){
    assert.ok(!waterAt(n)&&R+height(n)>waterRadius)
    assert.ok(railOff(n)*R>.46)
    for(const b of fragmentBlocks)assert.ok(n.angleTo(b.n)>b.r+.14/R)
    for(const other of points.slice(i+1))assert.ok(n.angleTo(other)*R>.34)
  }
  assert.ok(shoreDist(bankSeat.n)<.1)
  assert.ok(shoreDist(lawn)>.35)
})
test('resting by the lake alternates kicks and clears both poses on exit',()=>{
  const p={n:bankSeat.approach.clone(),fwd:lake.clone(),face:lake.clone()}
  takeMarketSeat(p,bankSeat)
  assert.ok(restingAtLake(p))
  for(const t of [0,2,7,13.6])assert.ok(Math.abs(Math.abs(dipPhase(0,t)-dipPhase(1,t))-.5)<1e-9)
  leaveMarketSeat(p)
  assert.ok(!restingAtLake(p)&&p.n.equals(bankSeat.approach))
  const win=globalThis.window
  try{
    globalThis.window={}
    lieOnBank(p)
    assert.ok(restingAtLake(p)&&p.n.equals(lawn)&&window.__herRest==='lie')
    riseFromBank(p)
    assert.ok(!restingAtLake(p)&&!window.__herRest&&!window.__camShot)
  }finally{if(win)globalThis.window=win;else delete globalThis.window}
})

import {duckPose} from '../../src/world/duckFamily.js'
test('head gestures vary by bird without changing the swim path',()=>{
  const poses=family.map((_,i)=>({x:i,z:.5,yaw:0}))
  for(let j=0;j<640;j++){
    for(const [i,state] of poses.entries()){
      const {x,z,yaw}=state
      assert.equal(duckPose(state,i,j/20),state)
      assert.deepEqual([state.x,state.z,state.yaw],[x,z,yaw])
      assert.ok(Math.abs(state.nod)<.37&&Math.abs(state.glance)<.42&&Math.abs(state.tilt)<.31&&Math.abs(state.bob)<.006)
    }
    assert.ok(new Set(poses.map(b=>b.bob)).size>1)
  }
})

test('the straggler pauses near a pad, mother turns and waits, then the line reforms',()=>{
  const b=newBrood()
  for(let j=0;j<=440;j++){
    updateBrood(b,24+j/20,1,clear,null)
    const [mother,,second,last]=b.birds
    if(j===380){
      assert.ok(last.x-second.x>.42&&mother.glance< -1&&mother.wake<.2)
      const n=pointOnLake(c.clone(),last.x,last.z)
      assert.ok(bankPads.some(p=>p.n.angleTo(n)*R<.32))
    }
    if(j===400)assert.ok(last.wake>1.25&&last.ring>.85)
    if(j===440)assert.ok(last.x-second.x<.26)
  }
})
test('a quiet seat visit approaches Pip, retreats on movement and respects shelter',()=>{
  const b=newBrood(),p={n:bankSeat.n,marketSeat:bankSeat}
  for(let j=0;j<=120;j++)updateBrood(b,100+j/20,1,clear,p)
  assert.ok(b.watch>.9&&b.birds[0].z>.7)
  p.marketSeat=null;p.move=1
  for(let j=1;j<=20;j++)updateBrood(b,106+j/20,1,clear,p)
  assert.ok(b.watch<.1&&b.birds[0].z<.32)
  for(const sky of [{day:.2},{day:1,rain:.2},{day:1,kind:'drizzle'},{day:1,kind:'storm'}]){
    updateBrood(b,108,1,sky,p)
    assert.ok(!b.active&&!b.watch)
  }
  updateBrood(b,110,3,clear,{...p,marketSeat:bankSeat})
  assert.ok(!b.active)
})
test('feeding dips alternate, preening gives way to a family shake, cloudy rests are closer',()=>{
  const b=newBrood(),cloud=newBrood()
  for(let j=0;j<=550;j++){
    updateBrood(b,24+j/20,1,clear,null)
    updateBrood(cloud,24+j/20,1,{...clear,kind:'cloudy'},null)
    if(j===230)assert.ok(b.birds[0].pitch>1&&b.birds[3].pitch===0)
    if(j===480)assert.ok(b.birds[0].glance< -1&&cloud.birds[3].x<b.birds[3].x)
    if(j===540)assert.ok(b.birds[0].ring>.8)
  }
})
test('crossing boats clear all four birds at twelve headings and five points on the route',()=>{
  for(const age of [5,12,18,23,29]){
    const at=newBrood()
    updateBrood(at,24+age,1,clear,null)
    for(let i=0;i<12;i++){
      const b=newBrood(),angle=i*Math.PI/6
      const p={n:c.clone(),fwd:s.clone().multiplyScalar(Math.sin(angle)).addScaledVector(f,Math.cos(angle)),rowing:true}
      for(let j=-85;j<62;j++){
        const u=j/20
        pointOnLake(p.n,at.x+.36+u*.76*p.fwd.dot(s),at.z+u*.76*p.fwd.dot(f))
        if(!navigable(p.n))continue
        updateBrood(b,24+age+u,1,clear,p)
        if(!b.active||b.fade<.1)continue
        for(const o of b.birds){
          const n=pointOnLake(c.clone(),o.x,o.z)
          assert.ok(n.angleTo(p.n)*waterRadius>.62&&waterAt(n))
        }
      }
    }
  }
})

test('expressions follow the actual look-back and shakes, including skipped and interrupted gestures',()=>{
  for(const fps of [20,60]){
    const familyPass=newBrood(),quiet=newBrood(),interrupted=newBrood()
    const boat={n:c.clone(),fwd:f,rowing:true}
    const seen=new Set()
    for(let j=0;j<32*fps;j++){
      const a=j/fps
      updateBrood(familyPass,24+a,1,clear,null)
      updateBrood(quiet,221+a,1,clear,null)
      pointOnLake(boat.n,familyPass.x+.36,familyPass.z)
      updateBrood(interrupted,24+a,1,clear,boat)
      assert.ok(!quiet.birds.some(o=>o.smile))
      assert.ok(!interrupted.birds.some(o=>o.smile))
      const birds=familyPass.birds
      for(const [i,o] of birds.entries()){
        assert.ok([o.x,o.z,o.yaw,o.nod,o.glance,o.tilt,o.bob,o.pitch,o.roll].every(Number.isFinite))
        if(!o.smile)continue
        if(a<22){
          assert.equal(i,2)
          assert.ok(birds[0].glance< -0.9)
          seen.add('look')
        }else{
          assert.ok(o.ring>.28)
          seen.add(i)
        }
      }
    }
    assert.deepEqual([...seen],['look',1,2,3])
  }
})
