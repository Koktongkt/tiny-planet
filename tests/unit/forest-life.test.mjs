import './_dom-stub.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {chooseClimbTrees,canopy} from '../../src/world/climbTrees.js'
import {R,around,height} from '../../src/world.js'
import {groveTrees,woodAt} from '../../src/world/forestLayout.js'
import {HOUSES} from '../../src/world/village.js'
import {forestWildlife,forestSite,squirrelVisit} from '../../src/world/forestWildlife.js'
import {forestAir,forestBreeze} from '../../src/world/forestAir.js'
import {forestWind} from '../../src/world/wind.js'
import {onHouse} from '../../src/world/village.js'
const grove=groveTrees([],HOUSES)
const site=grove.map(forestSite).find(Boolean)
const distant=around(site.tree.n,1.9/R,site.tree.spin)
const dt=1/30
for(const trigger of ['descend','watch','bound','sniff','eat']){
  test('a close approach during '+trigger+' sends the squirrel back up the same trunk',()=>{
    const visit=squirrelVisit(site)
    let i=0
    while(visit.state!==trigger&&i<400)visit.update(dt,++i*dt,distant)
    assert.equal(visit.state,trigger)
    const near=visit.n.clone(),states=[]
    for(let j=0;j<85;j++){
      visit.update(dt,++i*dt,near)
      states.push(visit.state)
    }
    assert.ok(states.includes('climb'))
    assert.equal(visit.state,'hidden')
    assert.ok(visit.n.distanceTo(site.base)<1e-6)
    for(let j=0;j<600;j++)visit.update(dt,++i*dt,distant)
    assert.equal(visit.state,'hidden')
  })
}
test('a songbird lives on the shared boughs, comes down for food, and leaves the ground when approached',()=>{
  const life=forestWildlife(grove),can=canopy(chooseClimbTrees(grove));life.share(can)
  const v=life.visitors.find(v=>!v.a.rabbit),player={n:null},modes={},seats=new Set()
  life.update(dt,0,v.homes[0].end);player.n=around(v.a.n,2/R,1)
  for(let i=0;i<9000;i++){
    life.update(dt,i*dt,player.n);modes[v.mode]=(modes[v.mode]||0)+1
    if(v.mode==='perch'){seats.add(v.site.lane.id);assert.equal(can.register.guests.get(v.site.lane),v.a);assert.ok(v.a.model.position.distanceTo(v.site.lane.at(.8,.95,v.a.n.clone()))<.02,'it sits on the bough')}
    if(v.mode==='ground'){assert.ok(!v.a.perched&&v.a.air===0);assert.ok(Math.abs(v.a.model.position.length()-R-height(v.a.n))<.03)}
  }
  assert.ok(modes.perch>4000&&modes.ground>600&&modes.fly>40,JSON.stringify(modes));assert.ok(seats.size>1,'it changes branch')
  for(let i=0;i<9000&&v.mode!=='ground';i++)life.update(dt,i*dt,player.n)
  assert.equal(v.mode,'ground');for(let i=0;i<4;i++)life.update(dt,i*dt,v.a.n.clone())
  assert.equal(v.mode,'fly');for(let i=0;i<60;i++)life.update(dt,i*dt,player.n);assert.notEqual(v.mode,'ground')
  life.hide();assert.equal(can.register.guests.size,0);life.share(null);can.dispose()
})
test('sparse falling leaves, intermittent wind and daylight garden visits',()=>{
  const air=forestAir(grove),[leaves,wings]=air.group.children
  for(let frame=0;frame<1200;frame++){
    air.update(frame/20,woodAt(0,0),0,0)
    assert.ok(leaves.count<=1)
  }
  assert.equal(forestBreeze(15),0)
  assert.equal(forestBreeze(3.5),1)
  for(const [night,rain,visible] of [[0,0,true],[1,0,false],[0,1,false]]){
    air.update(3.5,onHouse(10,.2,.8),night,rain)
    assert.equal(wings.visible,visible)
  }
  air.dispose()
  assert.equal(forestWind.value[3],0)
})
