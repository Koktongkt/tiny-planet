import {museumBlocks} from '../../src/world/museumSite.js'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {newPond,updatePond,pads,padZ,rockX,rockZ} from '../../src/world/pondRoutine.js'
import {newBrood,updateBrood,pointOnLake} from '../../src/world/duckRoutine.js'
import {bankSeat,fishWatch} from '../../src/world/lakeBank.js'
import {navigable,lake,waterRadius} from '../../src/world/lakeRide.js'
import {waterAt} from '../../src/world.js'

const sky={kind:'clear',day:1,rain:0}
const guest={marketSeat:bankSeat,n:bankSeat.n}
const dog={n:fishWatch.n}
test('frog finishes a jump when the guest stands, turtle tucks and Pip releases his gaze',()=>{
  for(const fps of [18,30,60]){
    const o=newPond(),b=newBrood()
    let peak=0
    for(let j=0;j<=fps*3;j++){
      const t=j/fps
      updatePond(o,65+t,sky,t<.62?guest:null,dog,b)
      peak=Math.max(peak,o.arc)
      assert.ok(o.fx>=pads[0]&&o.fx<=pads[1])
      if(t<.62)assert.equal(o.pip,1)
      if(t>.62)assert.equal(o.pip,0)
      if(j===fps){assert.equal(o.fx,pads[1]);assert.ok(o.tuck>.73)}
    }
    assert.ok(peak>.97)
    assert.equal(o.fx,pads[0])
  }
})
test('Pip watches in order and a quiet player can attract both animals without Pip',()=>{
  for(const companion of [dog,null]){
    const o=newPond(), b=newBrood()
    let water=0
    for(let j=0;j<230;j++){
      const t=70+j/20
      updatePond(o,t,sky,guest,companion,b)
      if(j===30||j===80){
        assert.equal(o.watch,j===30?1:2)
        assert.equal(o.pip,companion?o.watch:0)
      }
      water=Math.max(water,o.water)
      const n=pointOnLake(lake.clone(),o.tx,o.tz)
      assert.ok(waterAt(n)&&!navigable(n))
    }
    assert.equal(water,1)
    assert.equal(o.tx,rockX)
    assert.equal(o.tz,rockZ)
    assert.equal(o.pip,0)
  }
})
test('both duck routes, seat arrivals and overlapping swim cycles clear the rock and pads',()=>{
  for(const start of [0,24,25,29,80,81,82,83,84,85,86,87,88,222]){
    const b=newBrood(),o=newPond()
    for(let j=0;j<1050;j++){
      const t=start-7+j/25,p=start&&t>=start?guest:null
      if(t<0)continue
      updateBrood(b,t,1,sky,p)
      updatePond(o,t,sky,p,dog,b)
      if(!b.active)continue
      for(const [i,d] of b.birds.entries()){
        const size=i?.075:.137
        for(const x of pads)assert.ok(Math.hypot(d.x-x,d.z-padZ)>size+.101)
        assert.ok(Math.hypot(d.x-rockX,d.z-rockZ)>size+.16)
        const gap=Math.hypot(d.x-o.tx,d.z-o.tz)
        assert.ok(gap>size+.119,JSON.stringify({start,t,i,gap}))
      }
    }
  }
})
test('night or rain prevents new swimming trips and tucks the turtle in',()=>{
  for(const weather of [{day:0},{day:1,rain:.32},{day:1,kind:'drizzle'}]){
    const o=newPond()
    for(let j=0;j<600;j++)updatePond(o,j/20,weather,null,null,{active:false})
    assert.equal(o.swim,-Infinity)
    assert.ok(o.tuck>.99)
  }
})

import {frogPads,padTop,routes,bankTrip,satellite,junior,atWater,ledges} from '../../src/world/shoreWildlife.js'
test('the three frog colonies have distinct pads and both outer routes reach dry ground',()=>{
  assert.ok(frogPads.every(p=>!p.flower&&p.s>.105&&waterAt(p.n)))
  for(const [i,path] of routes.entries()){
    assert.ok(path.slice(0,2).every(p=>waterAt(atWater(p.x,p.z))))
    assert.ok(!waterAt(atWater(path[2].x,path[2].z)))
    const a={...newPond(),yaw:0},stops=new Set()
    for(let j=0;j<1200;j++){
      satellite(a,i,j/20,sky,null)
      assert.ok(Number.isFinite(a.yaw)&&a.y>=padTop-1e-6)
      if(a.hopAge>1)stops.add(a.dest)
    }
    assert.equal(stops.size,3)
  }
})
test('a shore trip keeps the mother afloat and brings all three chicks back from the grass',()=>{
  const b=newBrood()
  for(const age of [1,9,17.9]){
    bankTrip(b,age,98+age)
    for(const [i,bird] of b.birds.entries()){
      const land=i>0&&age===9
      assert.equal(waterAt(atWater(bird.x,bird.z)),!land)
      assert.equal(bird.land,land?1:0)
      if(land)assert.equal(bird.wake,0)
    }
  }
  for(const weather of [{day:.12},{day:1,rain:.6}]){
    updateBrood(b,107,1,weather,null)
    assert.ok(!b.active)
  }
})
test('adult and juvenile bask in separate coves and paddle independently outside the rowing lane',()=>{
  const b=newBrood(),o=newPond(),y=newPond(),phases=new Set()
  for(let j=0;j<2100;j++){
    const t=j/20
    updatePond(o,t,sky,null,null,b);junior(y,t,sky,b)
    assert.ok(!navigable(atWater(y.tx,y.tz)))
    const n=atWater(y.tx,y.tz)
    assert.ok(museumBlocks.every(w=>(n.angleTo(w.n)-w.r)*waterRadius>.26))
    assert.ok(Math.hypot(y.tx-o.tx,y.tz-o.tz)>.19)
    phases.add(Number(y.water>.5)+2*Number(o.water>.5))
  }
  for(const [x,z] of ledges)assert.ok(!navigable(atWater(x,z)))
  assert.ok(phases.has(0)&&phases.has(1)&&phases.has(2))
})
test('a player can approach the shore outing by boat without crossing the brood',()=>{
  const p={n:lake.clone(),rowing:true}
  const b=newBrood()
  for(let x=-2.6;x<-.65;x+=.04){
    let z=.01
    while(navigable(atWater(x,z)))z+=.01
    atWater(x,z-.01,p.n)
    for(let j=0;j<95;j++){
      updateBrood(b,98+j/5,1,sky,p)
      assert.ok(b.onBank)
      for(const bird of b.birds){
        const n=atWater(bird.x,bird.z)
        assert.ok(n.angleTo(p.n)*waterRadius>.62)
        if(!bird.land)assert.ok(waterAt(n))
      }
    }
  }
})

import {changeCove,littleRock,guestRoutes} from '../../src/world/shoreWildlife.js'
test('outer wildlife lives far from the seat and only switches coves out of sight',()=>{
  const homes=[littleRock,...routes.map(path=>path[0])].map(q=>atWater(q.x,q.z))
  for(const n of homes){
    assert.ok(bankSeat.n.angleTo(n)*waterRadius>4)
    for(const other of homes)if(other!==n)assert.ok(n.angleTo(other)*waterRadius>2)
  }
  for(const path of guestRoutes)assert.ok(path.slice(0,2).every(v=>waterAt(atWater(v.x,v.z))))
  const o=newPond()
  for(const want of [true,false]){
    for(let i=0;i<40;i++){
      const last=o.visiting??false
      if(changeCove(o,want,.05)!==last)assert.equal(o.depth,1)
    }
    assert.equal(o.visiting,want)
    assert.equal(o.depth,0)
  }
})

test('special gathering needs a dry daytime seat, ends on departure and cannot replay that day',()=>{
  for(let day=0;day<64;day++){
    const b=newBrood(),time=400-((day*13+160)%197)+60
    updateBrood(b,time,day,sky,guest)
    assert.equal(b.gather===0,day%16===6)
    updateBrood(b,time+8,day,sky,guest)
    if(day%16===6)assert.ok(b.gather===8&&b.active&&b.birds.length===4)
    updateBrood(b,time+9,day,sky,null)
    assert.equal(b.gather,-1)
    updateBrood(b,time+197,day,sky,guest)
    assert.equal(b.gather,-1)
  }
  for(const weather of [{rain:.2},{day:.1},{wet:.81}]){
    const b=newBrood()
    updateBrood(b,60,6,{...sky,...weather},guest)
    assert.equal(b.gather,-1)
  }
})
test('both turtles rest in a real pose before their first swim, at night and in the rain',()=>{
  for(const weather of [sky,{...sky,day:.1},{...sky,rain:1}]){
    const adult=newPond(),young=newPond(),b=newBrood()
    updatePond(adult,5,weather,null,null,b)
    junior(young,5,weather,b)
    for(const o of [adult,young])for(const key of ['tx','tz','water','stroke','splash','turtleYaw'])assert.ok(Number.isFinite(o[key]),key)
    assert.equal(adult.stroke,0)
    assert.equal(young.stroke,0)
  }
})
