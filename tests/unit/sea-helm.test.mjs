import './_dom-stub.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {voyage,clear,fishingPose,docks} from '../../src/world/seaHelm.js'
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
