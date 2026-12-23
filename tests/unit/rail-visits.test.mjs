import test from 'node:test'
import assert from 'node:assert/strict'

globalThis.location={search:'?enter&nosave'}
const {visitIndex,railVisit,visitRoute}=await import('../../src/npc/railVisits.js')
const {harbourStop,stops}=await import('../../src/npc/harbourLife.js')
const {fieldPlan}=await import('../../src/world/lakeField.js')
const {stationLevel}=await import('../../src/world/stationFloor.js')
const {liveRail,railTour,railPoint,railBehind}=await import('../../src/world/railway.js')
const {halts}=await import('../../src/world/railReview.js')
const {R}=await import('../../src/world.js')

test('12-day rail visits cannot replace shared work, deliveries, weather shelter or market hours',()=>{
  const seen=[0,0,0],plan=fieldPlan()
  for(let day=1;day<=12;day++)for(const [period,start,duration] of [['morning',4.3,1.3],['day',5.6,1.93],['evening',1.25,.7],['night',1.95,2.35]]){
    for(let i=0;i<1000;i++)for(const rain of [0,.12,.42,.9]){
      const f=(i+.5)/1000,base=harbourStop('fishwife',period,day,start+f*duration,rain)
      const o=visitIndex('fishwife',base?.stage,period,day,f,rain>.08)
      const h=visitIndex('scholar',plan[period].stage,period,day,f,rain>.08)
      if(o>=0){
        assert.equal(o,2)
        assert.equal(base,stops.fix)
        assert.ok(!rain && !base.partner && !base.exchange && f<.54 && period==='morning')
        seen[o]++
      }
      if(h>=0){
        assert.equal(h,1)
        assert.ok(!rain && period==='night' && o<0)
        seen[h]++
      }
    }
  }
  assert.deepEqual(seen,[0,900,180])
})

test('live platforms keep both visitors clear of the passenger and dog and use stairs in both directions',()=>{
  assert.ok(liveRail)
  assert.equal(railTour.legs.length,5)
  assert.equal(railTour.dwell,8)
  for(const i of [1,2]){
    const p=railVisit(i),lon=halts[i].lon,sign=i===2?-1:1
    for(const d of [.26,.49])assert.ok(p.n.distanceTo(railPoint(railBehind(lon,-sign*d),.354))*R>.6)
    const base=i===1?fieldPlan().night:stops.fix
    const there=visitRoute(base.n,p,null,(_,n)=>[n])
    const back=visitRoute(p.n,base,p,(_,n)=>[n])
    assert.deepEqual(there,[...p.stairs].reverse().concat(p.n))
    assert.deepEqual(back,[...p.stairs,base.n])
    assert.ok(there.length>=5 && there.every(n=>Number.isFinite(stationLevel(n))))
  }
})
const {fieldRoute}=await import('../../src/npc/fieldRoute.js')
const {harbourRoute}=await import('../../src/npc/harbourLife.js')
const {navRoute,usedBy}=await import('../../src/world/blockers.js')
const {entersWater}=await import('../../src/world/playerWater.js')
test("station walks stay dry and fit the scheduled windows",()=>{
for(const i of [1,2])for(const back of [false,true]){
 const p=railVisit(i),base=i===1?fieldPlan().night:back?stops.fix:stops.counter
 const [from,to]=back?[p,base]:[base,p]
 const route=i===1?fieldRoute:harbourRoute
 const skip=new Set([...usedBy(from.n,{who:'villager'}),...usedBy(to.n,{who:'villager'})])
 const path=visitRoute(from.n,to,back?p:null,(x,y)=>route(x,y,(a,b)=>navRoute(a,b,{who:'villager',skip})))
 let n=from.n,d=0
 for(const v of path){
   assert.ok(!entersWater(n,v))
   d+=n.angleTo(v)*R
   n=v
 }
 assert.ok(d/.28<(i===1?100:back?11:27))
}
})
