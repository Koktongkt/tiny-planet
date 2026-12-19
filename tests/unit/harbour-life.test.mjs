import test from 'node:test'
import assert from 'node:assert/strict'

const {R,ZONES,zv}=await import('../../src/world.js')
const {coastPosts,coastGarden,skerries,coastTrees,beacon,cottages,stalls}=await import('../../src/world/harbourPlan.js')
const {addBlockers,depth,BLOCKERS}=await import('../../src/world/blockers.js')
const {entersWater}=await import('../../src/world/playerWater.js')

addBlockers('zone',[{n:zv(ZONES.harbour),r:ZONES.harbour.r*.98,what:'harbour',usable:true}])
addBlockers('harbourFixture',[...coastGarden,...coastPosts,...skerries,...coastTrees.map(({n})=>({n,r:.14/R})),...cottages,...stalls,{n:beacon.n,r:.402/R}])
const {stops:s,harbourRoute,harbourStop}=await import('../../src/npc/harbourLife.js')
const {navRoute,usedBy,legBlocked}=await import('../../src/world/blockers.js')
const {periodAt}=await import('../../src/talk/state.js')
const {entranceRoad}=await import('../../src/world/square.js')
const crew=['fisherman','fishwife','sailor girl','dock boy','mio','nagi','angler']
const names=new Map(Object.entries(s).map(([k,v])=>[v,k]))
test('work positions stay clear',()=>{
 const bad=[]
 for(const [id,p] of Object.entries(s))for(const b of BLOCKERS)if(!p.bench&&depth(b,p.n,.04)>0)bad.push([id,b.id,depth(b,p.n,.04)])
 assert.deepEqual(bad,[])
})
test('six days of arrivals stay separate',()=>{
 const hits=new Set()
 for(let day=0;day<6;day++)for(let i=0;i<600;i++)for(const rain of [0,.41,.9]){
  const a=i*Math.PI/300,per=periodAt(a)
  const places=crew.map(k=>harbourStop(k,per,day,a,rain)).filter(x=>x&&!x.indoors)
  for(let j=0;j<places.length;j++)for(let k=0;k<j;k++)if(places[j].n.distanceTo(places[k].n)*R<.243)hits.add(names.get(places[j])+' '+names.get(places[k]))
 }
 assert.deepEqual([...hits],[])
})
test('scheduled crossings avoid water and obstacles',()=>{
 const hits=new Set(),tried=new Set()
 for(const who of crew.filter(k=>k!=='angler'))for(let day=0;day<6;day++){
  let prev
  for(let i=0;i<620;i++){
   const a=4+i*Math.PI/300,per=periodAt(a)
   const stop=harbourStop(who,per,day,a,0)??{n:entranceRoad}
   const key=names.get(prev)+' to '+names.get(stop)
   if(prev && prev.n!==stop.n && !tried.has(key)){
    tried.add(key)
    const skip=new Set([...usedBy(prev.n),...usedBy(stop.n)])
    let n=prev.n
    for(const p of harbourRoute(n,stop.n,(a,b)=>navRoute(a,b,{skip}))){
     if(entersWater(n,p))hits.add(key+' wet '+[Math.asin(p.y),Math.atan2(p.x,p.z)].map(x=>x.toFixed(2)))
     const b=legBlocked(n,p,{skip})
     if(b)hits.add(key+' '+b.id)
     n=p
    }
   }
   prev=stop
  }
 }
 assert.deepEqual([...hits],[])
})

const {availableSeat,quayActivity,trainNear}=await import('../../src/npc/harbourLife.js')
const {TRAIN}=await import('../../src/world/village.js')
test('town duty, visitors, weather and player seats take precedence',()=>{
 for(let day=0;day<6;day++){
  assert.equal(harbourStop('fishwife','day',day,.4,0),null)
  assert.equal(harbourStop('fishwife','morning',day,5.39,0),null)
  for(const key of ['cook','yukata lady'])for(const a of [4.94,1.41])
   assert.equal(harbourStop(key,periodAt(a),day,a,0,true),null)
 }
 for(const who of ['fisherman','fishwife'])assert.equal(harbourStop(who,'evening',1,1.45,0),null)
 assert.equal(harbourStop('cook','morning',3,4.94,0),null)
 assert.equal(harbourStop('yukata lady','evening',2,1.41,0),null)
 assert.equal(harbourStop('fisherman','day',3,.4,.45),s.dryG)
 assert.equal(harbourStop('dock boy','evening',3,1.45,.95),s.kHome)
 for(const bench of [s.sit,s.coupleA,s.coupleB]){
   assert.notEqual(availableSeat(bench,{marketSeat:{bench:bench.bench}}),bench)
   assert.equal(availableSeat(bench,{}),bench)
 }
})
test('partners must arrive before the scene starts, and dialogue breaks contact',()=>{
 const a={ready:true,w:{},n:s.lesson.n,st:{}},b={ready:true,w:{},n:s.tryKnot.n,st:{}}
 const people=[a,b]
 quayActivity(a,s.lesson,people,1,true)
 assert.equal(a.st.quayJob,null)
 quayActivity(b,s.tryKnot,people,4,true)
 quayActivity(a,s.lesson,people,4,true)
 assert.equal(a.st.quayJob,'knotLesson')
 assert.equal(b.st.quayJob,'tryKnot')
 assert.equal(a.st.quayStart,b.st.quayStart)
 b.w.talking=true
 quayActivity(a,s.lesson,people,5,true)
 assert.equal(a.st.quayJob,null)
 quayActivity(b,s.tryKnot,people,5,false)
 assert.equal(b.st.quayJob,null)
})
test('train reactions depend on a real train reaching the trestle',()=>{
 const boy={key:'dock boy',st:{}}
 assert.equal(trainNear(),false)
 try{
  TRAIN.cars=[{position:s.train.at.clone().multiplyScalar(R)}]
  quayActivity(boy,s.train,[],3,true)
  assert.equal(boy.st.quayJob,'waveTrain')
  TRAIN.cars=null
  quayActivity(boy,s.train,[],7,true)
  assert.equal(boy.st.quayJob,null)
 }finally{TRAIN.cars=null}
})

test('time jumps from the outside of the west deck use the inland ramp',()=>{
 for(const a of [s.admire,s.knots,s.tryKnot,s.skipTogether,s.sky,s.lookout]){
  let n=a.n
  for(const p of harbourRoute(n,s.beam.n,navRoute)){
   assert.equal(legBlocked(n,p)?.id,undefined,names.get(a))
   assert.equal(entersWater(n,p),false)
   n=p
  }
 }
})

test('the default clock allows for road travel before work and shared meals',async()=>{
 const {coastPace}=await import('../../src/npc/harbourLife.js')
 const {SLOTS,slotPoint}=await import('../../src/world/square.js')
 const sec=3600/(2*Math.PI),morning=1.3*sec,evening=.7*sec
 const counter=slotPoint(SLOTS.oharu,-.08,.44)
 const commute=coastPace(.10,true)
 assert.equal(coastPace(.10,false),.10)
 for(const [from,to,window,task] of [
   [s.fix.n,counter,morning*.46,'open the village stall'],
   [counter,s.counter.n,evening*.76-12,'meet Gonta after closing'],
   [s.horizon.n,counter,evening*.97-4,'deliver to the village'],
 ]){
   let n=from,seconds=0
   for(const p of harbourRoute(from,to,(a,b)=>navRoute(a,b,{skip:new Set([...usedBy(from),...usedBy(to)])}))){
     seconds+=n.angleTo(p)*R/commute+1/30
     n=p
   }
   assert.ok(seconds<window,task+' needs '+Math.ceil(seconds)+'s of '+Math.floor(window)+'s')
 }
})

test('the two shops have different clerks and close at night',()=>{
 assert.equal(harbourStop('nagi','day',0,.4,0),s.supply)
 assert.equal(harbourStop('mio','day',0,.4,0),s.seafood)
 for(const key of ['mio','nagi']){
   assert.ok(harbourStop(key,'night',0,3,0).indoors)
   assert.ok(harbourStop(key,'day',1,.5,.9).indoors)
 }
})
test('Jiro alternates open platforms, preserves his lake routine and avoids rain',async()=>{
 const {landing,forward}=await import('../../src/world/lakeRide.js')
 const {anglerRoute,onLakePier}=await import('../../src/npc/harbourLife.js')
 const lakeEnd=landing.clone().addScaledVector(forward,.855/R).normalize()
 const a=5.6+.18*(Math.PI*2+1.25-5.6)
 for(let day=0;day<4;day++){
   assert.equal(harbourStop('angler','day',day,a,.5),null)
   assert.equal(harbourStop('angler','morning',day,4.9,0),null)
   assert.equal(harbourStop('angler','day',day,a,0),[s.westCast,null,s.eastCast,null][day])
 }
 for(const stop of [s.westCast,s.eastCast])for(const [from,to] of [[lakeEnd,stop.n],[stop.n,lakeEnd]]){
   let n=from
   for(const p of anglerRoute(from,to,navRoute)){
     assert.equal(legBlocked(n,p)?.id,undefined)
     if(!(onLakePier(n)&&onLakePier(p)))assert.equal(entersWater(n,p),false,'wet '+[Math.asin(p.y),Math.atan2(p.x,p.z)])
     n=p
   }
   assert.ok(n.distanceTo(to)<1e-8)
 }
})

const {merchants,fraction}=await import('../../src/npc/harbourLife.js')
const {outside,makeHarbourEvents,outsideAction}=await import('../../src/npc/harbourEvents.js')
const sellers=()=>merchants.map(({key,work})=>({key,ready:true,st:{move:0},quayReady:work,n:work.n}))
test('market side visits have a dry clear route in both directions',()=>{
 for(const {key,work} of merchants){
   const side=outside[key]
   for(const [from,to] of [[work,side],[side,work]]){
     const skip=new Set([...usedBy(from.n),...usedBy(to.n)])
     const opts={skip,who:'villager'}
     let n=from.n
     for(const p of harbourRoute(n,to.n,(a,b)=>navRoute(a,b,opts))){
       assert.ok(!entersWater(n,p),key)
       assert.ok(!legBlocked(n,p,opts),key)
       n=p
     }
     assert.ok(n.distanceTo(to.n)*R<.01)
   }
 }
})
test('six market days keep outdoor stops clear of the scheduled crew',()=>{
 const seen=new Set()
 for(let day=0;day<6;day++){
   const clock=makeHarbourEvents(),people=sellers()
   for(let t=0;t<3600;t++){
     const a=4.3+t*Math.PI/1800,period=periodAt(a)
     const crewStops=crew.slice(0,4).concat('angler').map(key=>harbourStop(key,period,day,a,0)).filter(s=>s&&!s.indoors)
     const others=crewStops.map(stop=>({n:stop.n,ready:true,st:{},quayReady:stop}))
     clock.tick(t,day,period,fraction(a,period),a,false,people.concat(others),null)
     const v=clock.visit
     for(const p of people){
       const dest=v?.key===p.key&&t-v.start>=7?outside[p.key]:harbourStop(p.key,period,day,a,0)
       p.n=dest.n;p.quayReady=dest
       if(dest===outside[p.key]){
         seen.add(p.key)
         for(const stop of crewStops)assert.ok(stop.n.distanceTo(p.n)*R>.29)
       }
     }
     assert.ok(people.filter(p=>p.quayReady===outside[p.key]).length<2)
   }
 }
 assert.deepEqual([...seen].sort(),['mio','nagi'])
})
test('rain, customers and occupied landings interrupt visits, waves play once',()=>{
 for(const reason of ['rain','player','occupied','guest']){
   const clock=makeHarbourEvents(),people=sellers()
   const tick=t=>clock.tick(t,1,'day',.5,0,t>22&&reason==='rain',people,t>22&&reason==='player'?outside.mio.n:null)
   tick(14);tick(22)
   assert.equal(clock.visit.key,'mio')
   if(reason==='occupied')people.push({n:outside.mio.n,st:{},ready:true})
   if(reason==='guest')people.find(p=>p.key==='mio').st.shop={guest:'player'}
   tick(23)
   assert.equal(clock.visit,null)
 }
 const v={key:'mio',arrived:20,stay:19,variant:0}
 assert.equal(outsideAction(v,21,true).action,'welcome')
 assert.equal(outsideAction(v,24,true).action,'air')
})
test('a single harbour event owns the stage and respects tide and night windows',()=>{
 const clock=makeHarbourEvents(),people=sellers()
 clock.tick(14,0,'day',0,1.21,false,people,null)
 assert.equal(clock.event,'crab')
 assert.equal(clock.begin('gull',14),false)
 clock.tick(15,0,'day',0,0,false,people,null)
 assert.equal(clock.event,null)
 clock.tick(49,0,'night',0,3,false,people,null)
 assert.equal(clock.event,'moon')
 clock.tick(50,0,'night',0,3,true,people,null)
 assert.equal(clock.event,null)
})
