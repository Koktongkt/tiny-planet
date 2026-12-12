import test from 'node:test'
import assert from 'node:assert/strict'
import {familyAction,familyStop,yuiPlan} from '../../src/npc/yuiFamily.js'
import {hutPoint,hutSeats,hutNormal,hutSide,hutForward,crossesHut} from '../../src/world/farmHut.js'
import {farmRoute} from '../../src/npc/farmRoute.js'
import {navRoute} from '../../src/world/blockers.js'
import {yardSpots} from '../../src/world/farmYard.js'
const actor=(key,x)=>({key,n:hutPoint(x,.4),st:{},w:{},ready:true})
test('family handoffs wait for both walkers and complete once at the same stop',()=>{
  for(const [key,act,expected] of [['farmer','repairScarecrow','yuiStraw'],['farm wife','pullSeedlings','yuiSeed']]){
    const parent=actor(key,-.4), yui=actor('yui',.3), state={}
    parent.farmStop={n:parent.n,at:hutPoint(-.4,.2),act}
    const target=familyStop(state,[parent],'day',2,4)
    assert.equal(familyAction(yui,target,state,[parent],4,.1,false),null)
    yui.n=target.n
    for(let t=0;t<5.2;t+=.1)assert.equal(familyAction(yui,target,state,[parent],4+t,.1,false)?.act,expected)
    assert.equal(familyAction(yui,target,state,[parent],12,.1,false),null)
  }
})
test('rest leaves a player place and the market escort follows a real outbound trip',()=>{
 const mom=actor('farm wife',0),state={}
 mom.farmHeading=hutPoint(.2,.3).projectOnPlane(mom.n).normalize()
 mom.farmStop={n:mom.n,act:'sit'}
 assert.equal(familyStop(state,[mom],'evening',1,0).n,hutSeats[3].n)
 assert.notEqual(hutSeats[2].n,hutSeats[3].n)
 mom.farmStop.act='pushCart'
 assert.equal(familyStop(state,[mom],'evening',1,0).parent,mom)
 assert.equal(familyStop(state,[mom],'evening',2,0).act,'yuiRipple')
})
test('nearby children pair up and cannot restart the encounter during cooldown',()=>{
 for(const key of ['toddler','big sister','basket girl']){
  const yui=actor('yui',0),child=actor(key,.3),state={}
  familyAction(yui,{},state,[child],1,.1,false)
  assert.equal(yui.playCue.other,child);assert.equal(child.playCue.other,yui)
  familyAction(yui,{},state,[child],8,.1,false)
  assert.equal(yui.playCue.start,1)
 }
})
test('when siblings stand together Yui turns to the closer child',()=>{
  const yui=actor('yui',0),momo=actor('toddler',.1),natsu=actor('big sister',.45)
  familyAction(yui,{}, {},[natsu,momo],1,.1,false)
  assert.equal(yui.playCue.other,momo)
  assert.equal(natsu.playCue,undefined)
})
test('Sachi and Yui can reach both nursery spots from the bank without entering the hut',()=>{
  const deck={n:hutNormal,side:hutSide,fwd:hutForward,hw:.53,hd:.29}
  const start=yuiPlan.day.n
  for(const spot of yardSpots.nursery){
    const mom={key:'farm wife',farmStop:{...spot,act:'pullSeedlings'}}
    const child=familyStop({},[mom],'morning',0,0)
    assert.ok(child.n.dot(hutSide)<spot.n.dot(hutSide))
    for(const end of [spot.n,child.n]){
      const path=[start,...farmRoute(start,end,(a,b)=>navRoute(a,b,{list:[deck],who:'villager'}))]
      assert.ok(path.slice(1).every((p,i)=>!crossesHut(path[i],p,0)))
    }
  }
})
