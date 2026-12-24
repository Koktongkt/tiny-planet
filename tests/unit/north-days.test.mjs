import './_dom-stub.mjs'
import {R,around} from '../../src/world.js'
import {HOUSES} from '../../src/world/village.js'
import {groveTrees} from '../../src/world/forestLayout.js'
import {denseTrees} from '../../src/world/forestDensity.js'
import {northTrees,uvOf,northLogBlocks} from '../../src/world/northWood.js'
import {addBlockers,navRoute,insideBlocker} from '../../src/world/blockers.js'
import {forestWildlife} from '../../src/world/forestWildlife.js'
import {cover,setCover,thicket} from '../../src/world/forestCover.js'
import {legBlocked} from '../../src/world/blockers.js'
import {monkeyFamily} from '../../src/world/monkeyFamily.js'
import {Vector3} from 'three'
import assert from 'node:assert/strict'
import {chooseClimbTrees,canopy} from '../../src/world/climbTrees.js'
import test from 'node:test'
import {northSlot,northernRoute,passedRoadSample} from '../../src/npc/northDays.js'
import {forestSlot} from '../../src/npc/forestDays.js'
import {lakeGuest} from '../../src/npc/lakeVisits.js'

const grove=groveTrees([],HOUSES),dense=denseTrees(grove,[]),trees=northTrees([...grove,...dense],{spots:[],solid:[]})
addBlockers('tree',[...grove,...dense,...trees].map(t=>({n:t.n,r:.16*t.s/R})))
addBlockers('camphorLog',northLogBlocks)

test('the north outings keep other bookings, separate the siblings and respect rain',()=>{
  const keys=['toddler','big sister','old lady','basket girl','cap boy','scholar','grandpa']
  const seen=new Set()
  for(let day=0;day<60;day++)for(const angle of [.11,.5,.73,1.08]){
    const outing=key=>northSlot(key,day,'day',angle,false)
    for(const key of keys){
      assert.equal(northSlot(key,day,'day',angle,true),null)
      assert.equal(northSlot(key,day,'night',angle,false),null)
      const visit=outing(key)
      if(!visit)continue
      seen.add(key)
      assert.notEqual(lakeGuest(day,'day',false),key)
      assert.equal(forestSlot(key,day,'day',angle,false),null)
      const [u,v]=uvOf(visit.n)
      assert.ok(v>2)
      if(key==='old lady')assert.ok(u<0)
      if(key==='toddler'){
        assert.ok(u>0)
        const distance=visit.n.angleTo(outing('big sister').n)*R
        assert.ok(distance>.3&&distance<1.1)
      }
      const route=northernRoute(grove[0].n,visit.n,(a,b)=>navRoute(a,b,{who:'villager'}))
      assert.ok(route.at(-1).distanceTo(visit.n)<1e-8)
      assert.ok(route.every(n=>!insideBlocker(n,{who:'villager'})))
    }
  }
  assert.deepEqual(seen,new Set(keys))
})
test('three rabbits and three birds vary their ranges without cloning on day changes',()=>{
  const life=forestWildlife(grove,trees),can=canopy(chooseClimbTrees([...grove,...trees]));life.share(can)
  assert.equal(life.visitors.length,6)
  assert.ok(life.sites.length>=8)
  const models=life.visitors.map(v=>v.a.model)
  const far=grove[0].n.clone().negate()
  life.update(.04,0,far,null,null,0)
  const hosts=life.visitors.map(v=>v.site)
  life.update(.04,0,far,null,null,1)
  assert.ok(life.visitors.filter((v,i)=>v.site!==hosts[i]).length>=4)
  for(const [i,v] of life.visitors.entries()){
    assert.equal(v.a.model,models[i])
    if(v.a.rabbit){life.update(.04,0,v.site.end.clone(),null,null,1);assert.ok(v.site.patch.length>=4)} // planned as she comes near
    else assert.ok(v.site.lane,'every bird has a bough')
  }
  const bird=life.visitors[5],home=bird.site
  const player=around(home.end,1/R,0)
  let flying=false
  for(let j=0;j<1100;j++){
    life.update(.05,j*.05,player,null,null,1)
    flying||=bird.flying
  }
  assert.ok(flying&&bird.site!==home)
  life.hide()
})
test('forest rabbits have the meadow habits too, stay clear of trunks and doze off in the rain',()=>{
  const life=forestWildlife(grove,trees),seen=new Set()
  for(const v of life.visitors.filter(v=>v.a.rabbit)){
    life.update(.05,0,v.site.end,null,null,0)
    const player=around(v.site.end,1.2/R,0)
    for(let j=0;j<9000;j++){
      life.update(.05,j*.05,player,null,null,0)
      if(!v.a.model.visible)continue
      seen.add(v.a.mood)
      assert.ok(v.a.hop.n.distanceTo(v.a.n)*R<.1&&!insideBlocker(v.a.hop.n,{who:'pet'}))
    }
  }
  for(const mood of ['graze','tall','scratch','wash','rest','stretch'])assert.ok(seen.has(mood),mood)
  const v=life.visitors.find(v=>v.a.rabbit&&v.a.model.visible),{head,eyes}=v.a.nodes
  let last=head.rotation.x,jump=0
  for(let j=0;j<120;j++){
    life.update(1/60,j/60,v.a.n,null,null,0,'sleep')
    jump=Math.max(jump,Math.abs(head.rotation.x-last));last=head.rotation.x
  }
  assert.ok(jump<.2&&eyes.scale.y<.12,'eases to sleep')
  life.hide()
})
// bushes round every trunk, as the real vegetation puts them
const planting=()=>[...grove,...trees].flatMap((t,i)=>[0,1,2].map(k=>thicket(around(t.n,(.32+.1*k)/R,i*1.3+k*.9),.15+.03*k,.24+.04*k)))
test('rabbits stop and walk in the open: never in a bush, on legs that are clear, close to home',()=>{
  setCover(planting(),[])
  const life=forestWildlife(grove,trees),rabbits=life.visitors.filter(v=>v.a.rabbit)
  for(let day=0;day<12;day++)for(const v of rabbits){
    life.update(.04,day,v.a.n.clone().negate(),null,null,day)
    life.update(.04,day,v.site.end.clone(),null,null,day)
    const {patch,links,heart,refuge,via}=v.site
    assert.ok(!insideBlocker(refuge,{who:'pet',grow:.077})&&!legBlocked(patch[via],refuge,{who:'pet',grow:.077}))
    assert.ok([...grove,...dense,...trees].some(t=>t.n.distanceTo(refuge)*R<.16*t.s+.2),'its refuge is at the foot of a trunk')
    assert.ok(patch.length>=4,`${patch.length} stops`)
    patch.forEach((p,i)=>{
      assert.ok(!insideBlocker(p,{who:'pet',grow:.077})&&!insideBlocker(p,{list:cover.bushes,grow:.06}))
      assert.ok(p.distanceTo(heart)*R<2,'keeps to its own part of the wood')
      assert.ok(links[i].length>0)
      for(const j of links[i]){assert.ok(!legBlocked(p,patch[j],{who:'pet',grow:.05})&&!legBlocked(p,patch[j],{list:cover.bushes}));assert.ok(links[j].includes(i))}
    })
    const reached=new Set([0]);for(const i of reached)links[i].forEach(j=>reached.add(j))
    assert.equal(reached.size,patch.length,'every stop can be reached')
  }
  let inside=0,frames=0
  for(const v of rabbits){
    life.update(.05,0,v.a.n,null,null,0)
    for(let j=0;j<6000;j++){life.update(.05,j*.05,v.a.n.clone(),null,null,0);frames++;inside+=!!insideBlocker(v.a.hop.n,{list:cover.bushes})}
  }
  assert.ok(inside/frames<.01,`${inside} of ${frames} frames in a bush`)
  life.hide();setCover([],[])
})
test('when the plants arrive late a watched rabbit walks out to the open, it does not jump',()=>{
  setCover([],[])
  const life=forestWildlife(grove,trees),was=new Vector3()
  for(const v of life.visitors.filter(v=>v.a.rabbit)){
  setCover([],[])
  for(let j=0;j<200;j++)life.update(.05,j*.05,v.a.n.clone(),null,null,0)
  setCover(planting(),[]);was.copy(v.a.n)
  for(let j=0;j<900;j++){life.update(.05,10+j*.05,v.a.n.clone(),null,null,0);assert.ok(was.distanceTo(v.a.n)*R<.12);was.copy(v.a.n)}
  assert.ok(!insideBlocker(v.a.hop.n,{list:cover.bushes}))
  // rain still sends it to the foot of its own tree, and it comes back out after
  for(let j=0;j<400;j++)life.update(.05,60+j*.05,v.a.n.clone(),null,null,0,'shelter')
  assert.ok(v.a.n.distanceTo(v.site.refuge)*R<.05,'takes cover')
  for(let j=0;j<600;j++)life.update(.05,80+j*.05,v.a.n.clone(),null,null,0)
  assert.ok(!insideBlocker(v.a.hop.n,{list:cover.bushes}),'comes back out')
  }
  life.hide();setCover([],[])
})
test('residents keep their own refuge trunks, off the climbing trees and the other animals, and release on rain',()=>{
  const life=forestWildlife(grove,trees)
  const f=monkeyFamily(trees,life,null,{camphors:[...grove,...trees]})
  const reserved=[...life.sites,...life.visitors.flatMap(v=>v.homes)],high=f.canopy.trees.map(t=>t.t)
  assert.equal(new Set(f.monkeys.map(m=>m.climb.tree)).size,f.monkeys.length)
  for(const m of f.monkeys)assert.ok(!reserved.some(h=>h.tree===m.climb.tree)&&!high.includes(m.climb.tree))
  assert.ok(!reserved.some(h=>high.includes(h.tree)))
  // a startle with no climbing tree in reach sends it up its own trunk, and down again
  const g=monkeyFamily(trees,life,null,{aloft:false}),a=g.monkeys[0],player={n:a.climb.base.clone(),move:0},sky={rain:0,night:0}
  g.update(.04,player,1,sky,'day',false)
  a.rest=0;a.n.copy(a.climb.base);a.ascending=true;a.route=[a.climb.base.clone()]
  let top=0
  for(let i=0;i<400;i++){
    g.update(.04,player,1,sky,'day',false)
    if(a.bark)top=Math.max(top,a.pos.length()-a.climb.frame.o.length())
    assert.ok(a.model.root.position.toArray().every(Number.isFinite))
  }
  assert.ok(top>.4&&!a.bark)
  g.update(.04,player,1,{rain:1},'day',false)
  assert.ok(g.monkeys.every(a=>!a.active))
  f.dispose();g.dispose()
})

test('a seated observer does not summon distant rabbits and a squirrel reuses its rig',()=>{
  const life=forestWildlife(grove,trees)
  const site=life.sites[3],n=around(site.tree.n,1.8/R,0)
  const events=[]
  life.choices(events,n,'log')
  assert.ok(!events.includes('friend'))
  let first=null
  for(let j=0;j<600;j++){
    life.update(.05,j*.05,n,null,null,0)
    if(life.visit){first=life.visit.group.children[0];break}
  }
  assert.ok(first)
  life.hide()
  assert.equal(life.visit,null)
  const east=around(life.sites[5].tree.n,1.8/R,0)
  for(let j=0;j<600&&!life.visit;j++)life.update(.05,60+j*.05,east,null,null,0)
  assert.equal(life.visit.group.children[0],first)
  life.hide()
})

test('rabbits do not shift ranges in lockstep or jump patches while watched',()=>{
  const life=forestWildlife(grove,trees)
  const [south,west,north]=life.visitors.filter(v=>v.a.rabbit)
  const far=grove[0].n.clone().negate(),pairs=new Set()
  for(let day=0;day<18;day++){
    life.update(.04,day,far,null,null,day)
    pairs.add([west.homes.indexOf(west.site),north.homes.indexOf(north.site)].join(','))
    assert.equal(south.site,south.homes[0])
  }
  assert.equal(pairs.size,6) // Four regular combinations plus the east and shrine excursions.
  const here=north.site,observer=here.end.clone()
  life.update(.04,18,observer,null,null,17)
  life.update(.04,19,observer,null,null,18)
  assert.equal(north.site,here)
  life.hide()
})

test('market guests enter and leave via the gate and the main road',async()=>{
  const {spot,entranceRoad,SLOTS,crossesMarketFence}=await import('../../src/world/square.js')
  const {entersWater}=await import('../../src/world/playerWater.js')
  const square=spot(.99,1.6)
  const local=(a,b)=>navRoute(a,b,{who:'villager'})
  for(const [key,d] of [['basket girl',4],['grandpa',5]]){
    const target=northSlot(key,d,'day',.54,false).n
    for(const [a,b] of [[square,target],[target.clone(),square]]){
      const path=northernRoute(a,b,local)
      assert.ok(path.some(n=>n.distanceTo(entranceRoad)<1e-5))
      const index=path.findIndex((n,i)=>i>0&&passedRoadSample(n,path.slice(i)))
      assert.ok(index>0)
      assert.ok(!passedRoadSample(path[index],[path[index]]))
      assert.ok(path.some(n=>n.distanceTo(SLOTS.gate.n)<1e-5))
      let from=a
      for(const end of path){
        assert.ok(!crossesMarketFence(from,end))
        assert.ok(!entersWater(from,end))
        from=end
      }
      assert.ok(from.distanceTo(b)<1e-5)
    }
  }
})

test('a tree correction on the west loop still leaves room for the resting neighbour',async()=>{
  const {rhythm}=await import('../../src/world/forestRhythm.js')
  const life=forestWildlife(grove,trees),family=monkeyFamily(trees,life,rhythm(3),{aloft:false})
  const [a,,b]=family.monkeys
  const player={n:b.points[2].clone(),move:0}
  const ledger={},sky={night:0,rain:0}
  let shared=0
  for(let i=0;i<2500;i++){
    family.update(.05,player,6,sky,'day',true,ledger)
    if(!a.active||!b.active||a.bark||b.bark)continue
    const distance=a.n.distanceTo(b.n)*R
    if(distance<.6)shared++
    assert.ok(distance>=a.r+b.r-.00001)
  }
  family.hide()
  assert.ok(shared>0)
})
