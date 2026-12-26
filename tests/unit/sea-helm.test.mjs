import './_dom-stub.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {voyage,clear,fishingPose,docks,normal,project,heading} from '../../src/world/seaHelm.js'
import {dir} from '../../src/world.js'
import {postLines} from '../../src/world/coastFinds.js'
import {coastRocks} from '../../src/world/coastRocks.js'
import {waterline} from '../../src/world/seaRide.js'
function launch(){
 const v=voyage()
 assert.ok(v.action()&&v.action())
 v.tick(3)
 assert.equal(v.p.mode,'helm')
 return v
}
test('both berth approaches clear bridge, decks, terrain, buoys and sanctuary',()=>{
 for(const d of docks)for(let i=0;i<=100;i++){
   const [x,z]=d.at.map((a,j)=>a+(d.gate[j]-a)*i/100)
   assert.ok(clear({x,z,h:d.angle}))
 }
})
test('boarding, controlled departure, speed gate and dock-only exit',()=>{
 for(const d of docks){
  const v=launch()
  Object.assign(v.p,{x:d.gate[0],z:d.gate[1],h:d.angle,v:.45})
  assert.equal(v.action(),false)
  v.p.v=0
  assert.ok(v.action())
  v.tick(5.2)
  assert.equal(v.p.mode,'ashore')
  assert.equal(v.p.dock,d)
  assert.deepEqual([v.p.x,v.p.z],d.at)
  assert.ok(v.action()&&v.action())
  v.tick(3)
  assert.equal(v.p.mode,'helm')
 }
 const v=launch();v.tick(9,1);v.tick(3)
 assert.ok(v.p.z>3&&v.p.v<.02)
 assert.equal(v.action(),false)
})
test('momentum, slow reverse, idle helm and frame-rate stability',()=>{
 let ref
 for(const hz of [15,30,60,120]){
  const v=launch()
  const run=(n,t,s)=>{for(let i=0;i<hz*n;i++)v.tick(1/hz,t,s)}
  const heading=v.p.h;run(1,0,1);assert.equal(v.p.h,heading)
  run(6,1,0)
  const at=v.p.z;run(1,0,0)
  assert.ok(v.p.z>at&&v.p.v>0)
  run(4,-1,.3)
  assert.ok(v.p.v<0&&v.p.v>=-.32&&v.p.h>0)
  if(ref)assert.ok(Math.hypot(v.p.x-ref.x,v.p.z-ref.z)<.04)
  ref=v.p
 }
})
test('fishing round trip stays clear and gives way',()=>{
 const v=voyage()
 let seen=false
 for(let i=0;i<109*30;i++){
  const q=fishingPose(i/30)
  assert.ok(clear(q))
  if(q.label==='Fishing')seen=true
 }
 assert.ok(seen)
 v.tick(125)
 assert.equal(v.g.label,'Moored')
 const u=launch();u.tick(3,1)
 let yielding=false
 for(let i=0;i<900;i++){
  u.tick(1/30)
  if(u.g.label==='Giving way')yielding=true
  assert.ok(Math.hypot(u.g.x-u.p.x,u.g.z-u.p.z)>1.02)
 }
 assert.ok(yielding)
})
for(const d of docks)for(const stern of [false,true]){
 test(d.name+' • short curved release and continuous '+(stern?'stern':'bow')+' departure',()=>{
   for(const hz of [15,30,60,120]){
     const v=voyage(),p=v.p,dt=1/hz
     Object.assign(p,{dock:d,x:d.at[0],z:d.at[1],h:d.angle+(stern?Math.PI:0),stern})
     function traverse(){
       for(let i=0;i<hz*5&&['launch','dock'].includes(p.mode);i++){
         const {x,z,h}=p
         v.tick(dt)
         assert.ok(clear(p))
         assert.ok(Math.hypot(p.x-x,p.z-z)/dt<.34)
         assert.ok(Math.abs(Math.sin(p.h-h))/dt<.72)
         assert.ok(Math.hypot(p.x-d.at[0],p.z-d.at[1])<.48)
       }
     }
     assert.ok(v.action()&&v.action())
     traverse()
     assert.equal(p.mode,'helm')
     assert.equal(v.nearby(),d)
     assert.ok(v.action())
     traverse()
     assert.equal(p.mode,'ashore')
     assert.deepEqual([p.x,p.z],d.at)
     assert.ok(v.action()&&v.action())
     traverse()
     v.tick(stern?10:8,stern?-1:1)
     assert.ok(p.z>1.85,JSON.stringify(p))
   }
 })
}
test('a moving approach carries momentum, while a distant skiff cannot be reeled in',()=>{
 const v=launch(),p=v.p
 p.x=-1.61
 assert.equal(v.action(),false)
 p.x=-1.32;p.v=-.1;p.yaw=.12
 const {x,z,h}=p
 assert.ok(v.action())
 v.tick(.001)
 assert.ok(Math.abs(((p.x-x)*Math.sin(h)+(p.z-z)*Math.cos(h))/.001+.1)<.004)
 assert.ok(Math.abs((p.h-h)/.001-.12)<.005)
})

test('full throttle keeps a slow harbour approach and exceeds rowing speed offshore',()=>{
 const v=voyage(false)
 Object.assign(v.p,{x:-2.2,z:1.4,h:0,mode:'helm'})
 v.tick(3,1)
 assert.ok(v.p.v>.53&&v.p.v<=.55)
 Object.assign(v.p,{x:-2.5,z:2.8,h:0,v:0})
 v.tick(5,1)
 assert.ok(v.p.v>1.035&&v.p.v<=1.04)
})

test('a vacant fishing berth lets the skiff pass straight through, a live boat blocks it',()=>{
 for(const away of [false,true]){
   const v=voyage(false)
   if(away){v.depart();v.tick(30)}
   Object.assign(v.p,{mode:'helm',x:docks[0].at[0],z:-.225,h:0})
   v.tick(4.25,1)
   if(away){
     assert.ok(v.p.z>1.6)
     assert.equal(v.p.block,'')
   }else{
     assert.equal(v.p.block,'Give Gonta room')
     assert.ok(v.p.z<0)
   }
 }
 assert.ok(!clear({x:-.59,z:.9,h:0}))
})
test('parallel hulls can pass without an invisible circular fence across the lane',()=>{
 const v=voyage(false)
 Object.assign(v.p,{mode:'helm',x:-1.62,z:-.23,h:0})
 v.tick(4,1)
 assert.ok(v.p.z>1.5)
})
test('cast-off assistance follows a straighter course past an empty slip and misses the buoy',()=>{
 const v=voyage(false)
 v.depart();v.tick(30)
 assert.ok(v.action()&&v.action())
 v.tick(3);v.tick(3,1)
 assert.ok(v.p.x> -1.85&&v.p.z>.9)
 v.tick(4,1)
 assert.ok(v.p.z>3)
})

test('the entire sea chart round-trips and the helm crosses the pole without flipping',()=>{
 for(let lon=-Math.PI;lon<Math.PI;lon+=.1){
   for(const lat of [-.83,-1.05,-1.27,-Math.PI/2]){
     const n=dir(lat,lon),[x,z]=project(n)
     assert.ok(normal(x,z).distanceTo(n)<1e-10)
   }
 }
 const v=voyage(false),p=v.p
 Object.assign(p,{mode:'helm',x:0,z:5.2,h:0,v:1.04})
 let closest=1,prev=normal(p.x,p.z),last=heading(p,prev)
 for(let i=0;i<480;i++){
   v.tick(1/60,1)
   const n=normal(p.x,p.z),f=heading(p,n)
   closest=Math.min(closest,n.y)
   assert.ok(n.distanceTo(prev)*waterline*60>1.039&&n.distanceTo(prev)*waterline*60<1.041)
   assert.ok(f.dot(last)>.9999&&Math.abs(f.dot(n))<1e-10)
   prev=n;last=f
 }
 assert.ok(closest<-.999999&&p.z>16)
 v.tick(6,1)
 assert.ok(p.block&&p.v===0)
 const stop=p.z
 v.tick(3,-1)
 assert.ok(!p.block&&p.z<stop-.3)
})

test('a continuous full-throttle circuit visits all longitudes at different frame rates',()=>{
 const angle=.264,speed=1.04,rate=-speed/(waterline*Math.tan(angle))
 const duration=2*Math.PI*waterline*Math.sin(angle)/speed
 const start=dir(-Math.PI/2+angle,1.883),[x,z]=project(start)
 for(const hz of [15,60,120]){
   const v=voyage(false),p=v.p,visited=new Set()
   Object.assign(p,{mode:'helm',x,z,h:Math.PI/2,v:speed,yaw:rate})
   for(let i=0;i<hz*duration;i++){
     v.tick(Math.min(1/hz,duration-i/hz),1,-rate/(1.27-.52*speed))
     assert.equal(p.block,'')
     const n=normal(p.x,p.z)
     visited.add(Math.floor(Math.atan2(n.x,n.z)*12/Math.PI))
   }
   assert.ok(visited.size>=24)
   assert.ok(normal(p.x,p.z).distanceTo(start)*waterline<.03)
 }
})

// KT, 23 December 2026: coming home between the buoy and Gonta's moored boat, the skiff froze for good.
const helm=(x,z,h)=>{const v=voyage(false);Object.assign(v.p,{mode:'helm',x,z,h});return v}
test('no helm position between the buoy and the moored boat is a trap',()=>{
 for(const [x,z,h] of [[-.82,2.21,2.43],[-.9,1.94,2.76],[-.83,2.2,2.51],[-.82,2.21,2.48],[-.77,1.95,3.9],[-1.05,1.75,4.7],[-1.2,1.75,1.57]]){
   assert.ok(clear({x,z,h}),[x,z,h].join())
   let best=0
   for(const t of [1,-1])for(const s of [-1,0,1]){
     const v=helm(x,z,h)
     for(let i=0;i<360;i++){v.tick(1/60,t,s);assert.ok(clear(v.p));best=Math.max(best,Math.hypot(v.p.x-x,v.p.z-z))}
   }
   assert.ok(best>.6,[x,z,h,best].join())
 }
})
test('the visible gap between the buoy and the moored boat can be sailed in and out of',()=>{
 const v=helm(-2.3,1.83,Math.PI/2)
 v.tick(5,1)
 assert.ok(v.p.x> -1.15,JSON.stringify(v.p))
 v.tick(8,-1)
 assert.ok(v.p.x< -2,JSON.stringify(v.p))
})
test('a touch keeps the helm: the bow swings round under power, and slides along a glancing buoy',()=>{
 const v=helm(docks[0].at[0],-.23,0)
 v.tick(3,1);assert.equal(v.p.block,'Give Gonta room')
 const {h}=v.p;v.tick(3,1,1)
 assert.ok(Math.abs(v.p.h-h)>.35,String(v.p.h))
 const g=helm(-1.08,2.95,Math.PI)
 g.depart();g.tick(30);Object.assign(g.p,{x:-1.08,z:2.95,h:Math.PI,v:0,yaw:0})
 g.tick(5,1)
 assert.ok(g.p.z<1.7,JSON.stringify(g.p))
})
test("the coast's own rocks and mooring posts are on the skiff's chart",()=>{
 for(const {n} of [...coastRocks,...postLines.flat()]){
  const [x,z]=project(n);assert.ok(normal(x,z).angleTo(n)<1e-6);assert.equal(clear({x,z,h:0}),false)
 }
})
test("Gonta's moored boat has a speed from the start, so her hull has a place to stand",()=>{
 for(const repeat of [false,true])assert.equal(voyage(repeat).g.v,0)
 const v=voyage(false);v.depart();v.tick(20);assert.ok(v.g.v>0)
})
