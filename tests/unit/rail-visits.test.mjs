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
  assert.deepEqual(seen,[0,1680,240])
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
const {harbourRoute,coastPace}=await import('../../src/npc/harbourLife.js')
const {navRoute,usedBy,legBlocked,addBlockers}=await import('../../src/world/blockers.js')
const {entersWater}=await import('../../src/world/playerWater.js')
const {ZONES,zv}=await import('../../src/world.js')
const {coastPosts,coastGarden,skerries,coastTrees,beacon,cottages,stalls}=await import('../../src/world/harbourPlan.js')
const {fragmentBlocks}=await import('../../src/world/lakeField.js')
const {museumBlocks}=await import('../../src/world/museumSite.js')
const {SLOTS,slotPoint}=await import('../../src/world/square.js')

test('visitors clear the waterfront fixtures and reach the next shift on foot',()=>{
  addBlockers('zone',[{n:zv(ZONES.harbour),r:ZONES.harbour.r*.98,what:'harbour',usable:true}])
  addBlockers('harbourFixture',[...coastGarden,...coastPosts,...skerries,...coastTrees.map(({n})=>({n,r:.14/R})),...cottages,...stalls,{n:beacon.n,r:.402/R}])
  addBlockers('museum',[...museumBlocks,...fragmentBlocks])
  const morning=3600*1.3/(2*Math.PI),night=3600*2.35/(2*Math.PI)
  const study=fieldPlan().night,market={n:slotPoint(SLOTS.oharu,-.08,.44)}
  // Use a conservative walking pace below Hoshino's fitted .109 and
  // the actual minimum commute speed for Oharu, including one frame per turn.
  for(const [i,from,to,seconds] of [
    [1,study,railVisit(1),night*.28-railTour.period],
    [1,railVisit(1),study,night*.41],
    [2,stops.counter,railVisit(2),morning*.06-8],
    [2,railVisit(2),market,morning*.46-30],
  ]){
    const route=i===1?fieldRoute:harbourRoute
    const skip=new Set([...usedBy(from.n,{who:'villager'}),...usedBy(to.n,{who:'villager'})])
    const path=visitRoute(from.n,to,from,(x,y)=>route(x,y,(a,b)=>navRoute(a,b,{who:'villager',skip})))
    let n=from.n,elapsed=0
    for(const v of path){
      assert.ok(!entersWater(n,v))
      assert.ok(!legBlocked(n,v,{skip,who:'villager'}))
      elapsed+=n.angleTo(v)*R/coastPace(.09,i===2)+1/30
      n=v
    }
    assert.ok(elapsed<seconds,elapsed+'s needed, '+seconds+'s available')
  }
})
