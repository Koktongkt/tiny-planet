import {test} from 'node:test'
import assert from 'node:assert/strict'
import {FISH_IDS, FISH,keepCatch} from '../../src/systems/fish.js'
import {fresh,migrate} from '../../src/save/schema.js'
import {group,fieldGuide,name,info,checklist} from '../../src/ui/bag/inventory.js'
import {menu,beginMeal} from '../../src/kitchen/meals.js'
import {tableFish,supply} from '../../src/game/fishStock.js'
import {slot} from '../../src/ui/bag/artIndex.js'
import {castSite} from '../../src/game/castSites.js'
import {WATERFALL} from '../../src/world/zoneLayout.js'
import {beacon} from '../../src/world/harbourPlan.js'
import {lake,landing,forward} from '../../src/world/lakeRide.js'
import {riverDir} from '../../src/world/river.js'
import {around,R,dir,waterAt} from '../../src/world.js'
test('30 distinct saved stacks, matching artwork and cumulative records',async()=>{
  globalThis.location={search:'?nosave'}
  const {G,add,take}=await import('../../src/game/store.js')
  const s=G.s
  s.inv={}
  for(const fishId of FISH_IDS){
    const [lo,hi]=FISH[fishId].size
    for(const size of [hi,lo])keepCatch(s,{fishId,size},add)
    assert.equal(s.inv[fishId],2)
    assert.equal(s.fish[fishId].best,hi)
    assert.equal(group(fishId),'Fish')
    assert.notEqual(info(fishId).text,'Catch model only')
    assert.ok(slot(fishId)&&fieldGuide.includes(fishId)&&name(fishId)&&info(fishId).text,fishId)
  }
  assert.equal(keepCatch(s,{fishId:'fish',size:10},add),null)
  assert.equal(new Set(FISH_IDS.map(slot)).size,30)
  assert.equal(Object.keys(s.inv).length,30)
  take('koi',1)
  const loaded=migrate(JSON.parse(JSON.stringify(s)))
  assert.deepEqual(loaded.inv,s.inv)
  assert.deepEqual(loaded.fish,s.fish)
  assert.equal(loaded.inv.koi,1)
  assert.equal(loaded.fish.koi.count,2)
  assert.equal(loaded.inv.fish,undefined)
})
test('general fish cooking preserves favourites, rare and unsuitable fish and spends a real portion',()=>{
  for(const key of tableFish.slice(1))assert.ok(['common','uncommon'].includes(FISH[key].rarity),key)
  const s=fresh(),r=menu.get('grilledfish')
  s.satchel.favourites=['ayu']
  s.inv={koi:2,pufferfish:1,moonlit_koi:1,ayu:2,sardine:1}
  assert.equal(supply(s,'fish'),1)
  assert.equal(checklist(s,r)[0].have,1)
  beginMeal(s,r,{sample:true}).finish()
  assert.deepEqual(s.inv,{koi:2,pufferfish:1,moonlit_koi:1,ayu:2,grilledfish:1})
  assert.equal(beginMeal(s,r,{sample:true}),null)
  s.inv.fish=2
  beginMeal(s,r,{sample:true}).finish()
  assert.equal(s.inv.fish,1)
})
test('dry stands cast into their own habitats, boarding and movement stay separate',()=>{
  for(const [zone,ref,dist,a] of [['falls',WATERFALL.foot,.6,0],['rocks',beacon.n,.6,0],['river',riverDir(.262),.6,0],['lake',lake,3.35,.45]]){
    const n=around(ref,dist/R,a),fwd=ref.clone().projectOnPlane(n).normalize()
    if(zone==='rocks')fwd.negate()
    assert.ok(!waterAt(n))
    assert.equal(castSite({n,fwd})?.zone,zone)
  }
  assert.equal(castSite({n:landing.clone().addScaledVector(forward,.082).normalize(),fwd:forward}).id,'fish-lake-pier')
  const n=landing.clone().addScaledVector(forward,.19).normalize(),rowing={castOff:1,speed:0}
  assert.equal(castSite({n,fwd:forward,rowing})?.id,'fish-lake-rowboat')
  rowing.speed=.3
  assert.equal(castSite({n,fwd:forward,rowing}),undefined)
  const sea=dir(-1.3,1),harbour={seated:true,p:{mode:'helm',v:0,yaw:0}}
  assert.equal(castSite({n:sea,fwd:forward,sailing:true,harbour})?.zone,'sea')
  harbour.p.v=.2
  assert.equal(castSite({n:sea,fwd:forward,sailing:true,harbour}),undefined)
})
