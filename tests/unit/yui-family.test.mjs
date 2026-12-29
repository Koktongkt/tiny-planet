import test from 'node:test'
import assert from 'node:assert/strict'
import {familyAction,familyStop,yuiPlan} from '../../src/npc/yuiFamily.js'
import {hutPoint,hutSeats,hutNormal,hutSide,hutForward,crossesHut} from '../../src/world/farmHut.js'
import {farmRoute} from '../../src/npc/farmRoute.js'
import {addBlockers,clearBlockers,insideBlocker,legBlocked,navRoute} from '../../src/world/blockers.js'
import {SLOTS,crossesMarketFence,inSquare,slotColliders} from '../../src/world/square.js'
import {R} from '../../src/world.js'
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
test('beside her mother is always somewhere Yui can stand, however tight the market is',()=>{
  addBlockers('marketStall',slotColliders())
  try{
    const stands=Object.values(SLOTS).map(s=>s.n), mom={key:'farm wife',w:{},st:{},trip:true,farmStop:{act:'browse'}}
    let asked=0,moved=0
    for(const at of stands)for(let ring=.3;ring<1.3;ring+=.24)for(let k=0;k<12;k++){
      const out=at.clone().cross(hutNormal).normalize().applyAxisAngle(at,k*Math.PI/6)
      mom.n=at.clone().addScaledVector(out,ring/R).normalize()
      if(!inSquare(mom.n)||insideBlocker(mom.n,{who:'villager',grow:.05}))continue
      for(let h=0;h<8;h++){
        mom.farmHeading=out.clone().applyAxisAngle(mom.n,h*Math.PI/4).projectOnPlane(mom.n).normalize()
        // She came from behind, so the way she walked is open.
        const came=mom.n.clone().addScaledVector(mom.farmHeading,-.36/R).normalize()
        if(insideBlocker(came,{who:'villager',grow:.05})||legBlocked(came,mom.n,{who:'villager'})||crossesMarketFence(came,mom.n))continue
        const stop=familyStop({},[mom],'day',1,0);asked++
        assert.equal(stop.parent,mom)
        assert.ok(!insideBlocker(stop.n,{who:'villager',grow:.05}),'inside '+insideBlocker(stop.n,{who:'villager',grow:.05})?.what)
        assert.ok(!legBlocked(mom.n,stop.n,{who:'villager'})&&!crossesMarketFence(mom.n,stop.n),'on the other side of something')
        assert.ok(mom.n.distanceTo(stop.n)*R<.45,'near enough that her mother walks on')
        if(Math.abs(mom.n.distanceTo(stop.n)*R-Math.hypot(.25,.065))>.01)moved++ // behind her
      }
    }
    assert.ok(asked>400&&moved>5,`${asked} asked, ${moved} behind her`)
  }finally{clearBlockers('marketStall')}
})
