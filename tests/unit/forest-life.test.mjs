import './_dom-stub.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {R,around} from '../../src/world.js'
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
test('bird spends most of its cycle on the branch and retreats there when approached',()=>{
  const life=forestWildlife(grove)
  const bird=life.group.children.find(o=>o.name==='Meadow songbird')
  const host=life.hosts[2],player=around(host.tree.n,2/R,host.tree.spin)
  let perched=0
  for(let i=0;i<660;i++){
    life.update(dt,i*dt,player)
    if(bird.position.distanceTo(host.perch)<.001)perched++
  }
  assert.ok(perched>460&&perched<585)
  for(let i=0;i<660;i++)life.update(dt,i*dt,host.end)
  assert.ok(bird.position.distanceTo(host.perch)<.001)
  life.hide()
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
