import test from 'node:test'
import assert from 'node:assert/strict'
import {shopPeriod,shopStep} from '../../src/npc/shopRoutine.js'
import {actionFrame} from '../../src/animation/shopActions.js'
import {harbourStop,stops,anglerRoute,merchants} from '../../src/npc/harbourLife.js'
import {REACH,talkReach} from '../../src/talk/reach.js'
import {bodyRadius} from '../../src/physics/actorSpace.js'
import {navRoute,legBlocked,addBlockers,usedBy} from '../../src/world/blockers.js'
import {entersWater} from '../../src/world/playerWater.js'
import {landing,forward} from '../../src/world/lakeRide.js'
import {R} from '../../src/world.js'
import {coastPosts,coastGarden,skerries,coastTrees,beacon,cottages,stalls} from '../../src/world/harbourPlan.js'

const day=f=>5.6+f*(Math.PI*2+1.25-5.6)
test('tackle and seafood visits use separate gaps between duties',()=>{
 for(let d=0;d<12;d++){
   assert.equal(harbourStop('angler','day',d,day(.42),0),d%4===2?stops.gear:null)
   assert.equal(harbourStop('angler','day',d,day(.42),.3),null)
   assert.equal(harbourStop('fisherman','day',d,day(.32),0),stops.gear)
   assert.equal(harbourStop('fisherman','day',d,day(.67),0),stops.inspect)
   assert.equal(harbourStop('fishwife','morning',d,4.3+.26*1.3,0),stops.counter)
   assert.equal(harbourStop('fishwife','day',d,day(.67),0),null)
 }
})
test('Nagi and Mio can be talked to from the front of their counters',()=>{
 merchants.forEach(({key,work,door},i)=>{
  const {n,fwd,hw,hd}=stalls[i], side=n.clone().cross(fwd).normalize()
  const her=(x,z)=>n.clone().addScaledVector(side,x/R).addScaledVector(fwd,z/R).normalize()
  const npc={key,n:work.n.clone(),w:{vendor:[key],plan:{day:work}}}
  const reach=(x,z)=>talkReach(npc,her(x,z),npc.n.distanceTo(her(x,z))*R)
  const front=hd+bodyRadius.player+.01
  assert.ok(npc.n.distanceTo(her(0,front))*R>REACH,'the counter keeps her further away than a chat')
  // Anywhere along the counter, close enough to win over something lying nearby.
  for(let x=-hw;x<=hw;x+=.05)assert.ok(reach(x,front)<.4,`${key} at ${x.toFixed(2)}`)
  assert.ok(reach(0,front+.25)<REACH);assert.ok(reach(0,front+.6)>REACH);assert.ok(reach(hw+.7,front)>REACH)
  assert.ok(reach(0,-hd-.2)<.4,'and from behind, beside them')
  // Someone waiting at the counter comes first when she stands next to them.
  const customer=her(0,hd+.24), beside=her(.23,hd+.24)
  assert.ok(customer.distanceTo(beside)*R<talkReach(npc,beside,9))
  npc.n.copy(door.n)
  assert.equal(talkReach(npc,her(0,front),npc.n.distanceTo(her(0,front))*R),npc.n.distanceTo(her(0,front))*R,'nobody answers when the stall is empty')
 })
})
test('Jiro can visit Nagi between east fishing and the lake',()=>{
 addBlockers('harbourFixture',[...coastGarden,...coastPosts,...skerries,...coastTrees.map(({n})=>({n,r:.14/R})),...cottages,...stalls,{n:beacon.n,r:.402/R}])
 const end=landing.clone().addScaledVector(forward,.855/R).normalize()
 for(const [from,to] of [[stops.eastCast.n,stops.gear.n],[stops.gear.n,end]]){
   let n=from
   const skip=new Set([...usedBy(from),...usedBy(to)])
   for(const p of anglerRoute(from,to,(a,b)=>navRoute(a,b,{skip}))){
     assert.equal(legBlocked(n,p,{skip})?.id,undefined)
     if(p!==end)assert.equal(entersWater(n,p),false)
     n=p
   }
   assert.ok(n.distanceTo(to)<1e-8)
 }
})
for(const key of ['mio','nagi']){
 test(key+' picks varied tasks, opens, closes and responds to weather',()=>{
   assert.equal(shopPeriod(key,'morning',.13),'open')
   assert.equal(shopPeriod(key,'evening',.58),'close')
   assert.equal(shopPeriod(key,'day',.5),'noon')
   const state={},seen=new Set()
   for(const period of ['open','morning','noon','late','sunset','close']){
     let last
     for(let j=0;j<12;j++){
       const s=shopStep(state,key,(state.start??0)+7,period,7,null,null,false,100)
       assert.notEqual(s.action,last)
       seen.add(s.action)
       last=s.action
     }
   }
   for(const k of (key==='mio'?'present arrange ice weigh wipe call rest pack':'rod wind tie polish sort float cap rest pack').split(' '))assert.ok(seen.has(k),k)
   for(const weather of ['rain','gust'])assert.equal(shopStep({},key,0,'late',2,null,weather,false,100).action,weather)
 })
 test(key+' returns the prop before greeting, demonstrating and waving goodbye',()=>{
   const st={}
   const at=(t,g)=>shopStep(st,key,t,'noon',1,g,null,false,100).action
   const task=at(0,null)
   assert.equal(at(3,null),task)
   assert.equal(at(3.01,'player'),task)
   assert.equal(at(3.8,'player'),'welcome')
   assert.equal(at(6,'player'),'point')
   assert.equal(at(8.3,'player'),key==='mio'?'present':'float')
   assert.equal(at(14,'player'),'talk')
   assert.equal(at(14.1,null),'bye')
 })
}
test('gull protection takes priority and reduced motion damps the stroke',()=>{
 assert.equal(shopStep({},'mio',12,'late',2,null,'gust',false,.4).action,'shoo')
 const task={action:'rod',u:.31}
 assert.ok(Math.abs(actionFrame(task,true).stroke)<Math.abs(actionFrame(task,false).stroke))
 for(const u of [0,1])assert.equal(actionFrame({...task,u},false).reach,0)
})

test('a player in the shared aisle draws at most one greeting',async()=>{
 const {atShop}=await import('../../src/npc/shopRoutine.js')
 for(let i=0;i<=20;i++){
   const n=stops.counter.n.clone().lerp(stops.gear.n,i/20).normalize()
   const near=(a,b)=>atShop(a,b,n,1.16/R)
   assert.ok(!(near(stops.seafood,stops.supply)&&near(stops.supply,stops.seafood)))
 }
 assert.ok(atShop(stops.seafood,stops.supply,stops.counter.n,1.16/R))
 assert.ok(atShop(stops.supply,stops.seafood,stops.gear.n,1.16/R))
})

test('neighbours answer in sequence and yield to guests',()=>{
 const at=(key,now,guest)=>shopStep({},key,now,'late',0,guest,null,true,100).action
 assert.equal(at('mio',52,null),'neighbour')
 assert.notEqual(at('nagi',52,null),'neighbour')
 assert.equal(at('nagi',52.8,null),'neighbour')
 assert.equal(at('mio',52,'player'),'welcome')
})
