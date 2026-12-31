// Play the rules from an empty bag. Model repeated trips to renewable sources,
// not travel time or luck. No sample mode, pre-filled tools or unlock flags.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {fresh,migrate} from '../../src/save/schema.js'
import {finds,fieldGuide,known,recipeById,checklist} from '../../src/ui/bag/inventory.js'
import {recordGain} from '../../src/ui/bag/records.js'
import {lessons} from '../../src/collections/fieldLessons.js'
import {stage,forageSlot} from '../../src/collections/fieldRules.js'
import {inWindow,spring,extraSpots,harvestBonuses} from '../../src/collections/fieldPlus.js'
import {placeSpots} from '../../src/game/spotLayout.js'
import {NEEDS_TOOL} from '../../src/game/recipes.js'
import {FORAGE_BY_ID} from '../../src/game/forageTable.js'
import {ZONES,zv} from '../../src/world.js'
import {VILLAGE} from '../../src/world/village.js'
import {noteInsect} from '../../src/collections/insects.js'
import {dayPos,weatherAt,afterRain,seasonOf,TAU} from '../../src/systems/weather.js'
import {SUMMER_ONLY} from '../../src/systems/seasonMode.js'
import {FISH_IDS,candidates,habitats,keepCatch,landingChoice,rollFish} from '../../src/systems/fish.js'
import {handSession,handStep,autoHands} from '../../src/systems/handline.js'
import {PROFILES} from '../../src/talk/profiles.js'
import {periodAt} from '../../src/talk/state.js'
import {giftAllowed,giftLesson,options,shareMeal} from '../../src/systems/social.js'
import {give,meet,resetDay} from '../../src/systems/friendship.js'
import {lessonSites,offerLessons} from '../../src/systems/lessonSites.js'
import {benchStations,millStations,apiaryStations,projects,output,finish,single} from '../../src/making/projects.js'
import {standing} from '../../src/making/ready.js'
import {meals,beginMeal} from '../../src/kitchen/meals.js'
import {takeHoney} from '../../src/beefarm/work.js'
import {emptyPlot,plant,water,growDay,harvest,packCrop} from '../../src/systems/garden.js'
import {chopBirch} from '../../src/world/birchWork.js'
import {shakeApple,pullHay} from '../../src/world/orchardWork.js'
import {beds} from '../../src/world/forestStops.js'
import {pick as pickBeach} from '../../src/world/beachWork.js'
import {BEACH_PICKS} from '../../src/world/coastFinds.js'
import {pick as pickHeather} from '../../src/world/heatherWork.js'
import {WHITES,SPRIGS,CLOUDBERRIES} from '../../src/world/heatherFlora.js'
import {pick as pickGlade,dustReady} from '../../src/world/gladeWork.js'
import {SHELVES,BONNETS} from '../../src/world/gladeFlora.js'
import {dig,caseCount} from '../../src/systems/collection.js'
import {digTrail,sightings,exhibit,galleries,total} from '../../src/systems/exhibitions.js'
import {originals,giveAll,acceptOriginal} from '../../src/systems/museumDesk.js'
import {prizes,collected,claimPrize,makePrize,ownedPrize} from '../../src/systems/museumRewards.js'

const reload=s=>migrate(JSON.parse(JSON.stringify(s)))
function time(day,hour){
  const a=day*TAU+(hour-12)*TAU/24
  return {...weatherAt(day,dayPos(a).u),season:seasonOf(day),period:periodAt(a),
    summerArchive:SUMMER_ONLY,afterRain:afterRain(a),a}
}
// Pick a point inside each positive-weight interval. Exercise the actual roll
// instead of assuming that a fish in the table is available on the calendar.
function* rolls(){
  const seen=new Set()
  for(let day=0;day<28;day++)for(const hour of [7,11,13,17,18,21,24]){
    const ctx=time(day,hour)
    for(const where of habitats){
      const list=candidates(where,ctx),sum=list.reduce((n,[,w])=>n+w,0)
      let edge=0
      for(const [id,w] of list){
        const middle=(edge+w/2)/sum
        edge+=w
        if(seen.has(id)||id==='catfish'&&ctx.period!=='evening')continue
        const r=rollFish(where,ctx,()=>middle)
        assert.equal(r.fishId,id)
        seen.add(id)
        yield {...r,where,period:ctx.period,day}
      }
    }
  }
}

test('all 30 fish can bite on the live calendar and be landed with normal auto-fishing',()=>{
  const catches=[...rolls()]
  assert.deepEqual(new Set(catches.map(r=>r.fishId)),new Set(FISH_IDS))
  for(const {fishId,size,day} of catches){
    if(SUMMER_ONLY)assert.ok(day<7,fishId)
    const s=handSession(fishId,17,size)
    for(let frame=0;frame<1800&&s.state!=='caught';frame++)handStep(s,1/30,autoHands(s,1/30))
    assert.equal(s.state,'caught',fishId)
  }
  for(const [zone,id] of [['lake','lake_lord'],['sea','silver_wanderer']]){
    const bites=ctx=>candidates(zone,ctx).some(([k])=>k===id)
    assert.ok(!bites(time(0,22)))
    assert.ok(!bites({...time(0,13),afterRain:true}))
  }
})

test('second harvest survives a reload, with one reward per day and independent saves',()=>{
  for(const [source,item] of Object.entries({remedy:'medicinal_bloom',garden:'seedpack',dig:'inscription',flock:'soft_fleece'})){
    const s=fresh()
    assert.deepEqual(harvestBonuses(s,source),[])
    assert.deepEqual(harvestBonuses(fresh(),source),[])
    const t=reload(s)
    assert.deepEqual(harvestBonuses(t,source),[item])
    assert.deepEqual(harvestBonuses(reload(t),source),[])
    t.day++
    assert.deepEqual(harvestBonuses(t,source),[])
  }
})

test('museum study survives a reload, but donating fish never substitutes for release',()=>{
  const s=fresh()
  for(const id of ['ceramic','inscription','river_stone','koi','lake_lord'])s.museum.donated[id]=0
  const b=lessons(undefined,reload(s))
  for(const id of ['vase','arch','rug'])assert.ok(b.known.has(id),id)
  for(const id of ['print','koiwrap'])assert.ok(!b.known.has(id),id)
})

test('empty bag to 124 finds, 152 finished plans, 77 exhibits, eleven cases and 24 rewards',()=>{
  const s=fresh(),book=lessons(undefined,s),made=new Set(),stock=new Set()
  const zones=Object.fromEntries(Object.entries(ZONES).map(([k,z])=>[k,zv(z)]))
  const spots=placeSpots(zones,VILLAGE,()=>false,zones.meadow).concat(extraSpots(zones))
  const add=(id,n=1)=>{
    stock.add(id)
    s.inv[id]=(s.inv[id]||0)+n
    recordGain(s,id)
    s.seen[id]=true
    book.find(id)
  }
  const spend=id=>{assert.ok(s.inv[id]>0,id);if(!--s.inv[id])delete s.inv[id]}
  const bonus=source=>harvestBonuses(s,source).forEach(id=>add(id))
  function build(r,batch=1){
    const dish=!!r.makes
    const sites=[benchStations,apiaryStations,millStations].filter(a=>a.includes(r.station))
    if(!dish)assert.equal(sites.length,1,r.id)
    const access=dish?{atStove:true}:{stations:sites[0]}
    const status=standing(s,r.id,access)
    assert.ok(status.here&&!status.locked&&status.max>=batch,r.id)
    assert.ok(checklist(s,recipeById(r.id)).every(c=>c.have>=batch*c.need),r.id)
    const key=dish?r.makes:output(r.id),qty=s.inv[key]||0
    if(dish){
      const job=beginMeal(s,r,access,batch)
      assert.equal(job?.finish()?.item,key,r.id)
      assert.equal(job.finish(),null)
    }else assert.ok(finish(s,r,r.station,batch),r.id)
    if(!dish&&single(r))assert.equal(s.tools[key],true,key)
    else assert.equal(s.inv[key],qty+batch,key)
    book.find(r.id)
    made.add(r.id)
  }
  const project=id=>projects.find(p=>p.id===id)
  function gift(npc,item){
    assert.ok(giftAllowed(item),item)
    const result=give(s.friends,npc,item,1,s.day)
    assert.ok(result,npc)
    spend(item)
    giftLesson(book,PROFILES[npc].name,item,s.day)
    for(const [id,n] of result.returns)add(id,n)
  }
  // Walk the crop rotation twice. Only count an item when its spot is ripe.
  for(s.day=0;s.day<56;s.day++){
    const d=s.day,rotation=seasonOf(d,false)
    resetDay(s.friends,d)
    for(const hour of [7,12,16,18,22]){
      const {a,wet,season}=time(d,hour),night=Math.cos(a)<-.15
      for(const sp of spots){
        const id=sp.item,f=FORAGE_BY_ID[id]
        if(sp.water||sp.night&&!night||NEEDS_TOOL[id]&&!s.tools[NEEDS_TOOL[id]])continue
        const guest=SUMMER_ONLY&&(f?.season.includes(rotation)||rotation==='spring'&&spring.has(id))
        if(f&&(!(guest||f.season.includes(season))||forageSlot(sp.forage,f,d)>=f.n))continue
        if(!inWindow(id,d,wet>.5,night,guest?rotation:season,a)||stage(sp,d,s.taken[sp.id],wet,a)!=='ripe')continue
        s.taken[sp.id]=d
        add(id)
        if(id==='river_stone')book.study(id)
      }
    }
    if(!d){build(project('rod'));build(project('can'));build(project('packet'),2)}
    if(d<10)gift('baker','flower')
    for(const {i} of digTrail(s)) {add(dig(s.dig,i,d));bonus('dig')}
    for(let i=0;i<3;i++)if(takeHoney(s.taken,i,d)){add('honey');bonus('apiary')}
    for(const {id} of beds){add(id);bonus('remedy')}
    for(let i=0;i<2;i++){add('wool');bonus('flock')}
    for(const [id,n] of chopBirch(s.taken,0,d)||[])add(id,n)
    for(let i=0;i<7;i++)for(let k=0;k<2;k++){
      const id=shakeApple(s.taken,i,d)?.item
      if(id)add(id)
    }
    if(pullHay(s.taken,0,d))add('hay')
    for(const [id,list] of Object.entries(BEACH_PICKS))list.forEach((_,i)=>{if(pickBeach(s.taken,id,i,d,list.length))add(id)})
    for(const [id,list] of Object.entries({heather:SPRIGS,white_heather:WHITES,cloudberry:CLOUDBERRIES}))list.forEach((_,i)=>{if(pickHeather(s.taken,id,i,d,list.length))add(id)})
    for(const [id,list] of Object.entries({bonnet:BONNETS,shelf_mushroom:SHELVES}))list.forEach((_,i)=>{if(pickGlade(s.taken,id,i,d))add(id)})
    if(dustReady(s.taken,d,1)&&pickGlade(s.taken,'ring_dust',0,d))add('ring_dust')
  }
  for(const [plot,seed] of ['seedpack','seedpack','skyseed'].entries()){
    const p=emptyPlot(plot),crop=seed==='skyseed'?seed:packCrop(plot,s.day)
    spend(seed)
    plant(p,crop,s.day)
    for(let day=0;day<5&&p.stage!=='ripe';day++){water(p);growDay(p)}
    for(const [id,n] of harvest(p))add(id,n)
    bonus('garden')
  }
  add('firefly');book.study('firefly')
  for(const id of ['butterfly','grasshopper'])noteInsect(s,id)
  for(const r of rolls()){
    const {fishId:id,where,period}=r
    // Keep portions for cooking and Hoshino's tanks after the release lessons.
    for(let n=0;n<8;n++){
      keepCatch(s,r,add)
      book.catchFish(id,where,period,id+'-'+s.fish[id].count)
      if(!n&&['koi','lake_lord','pufferfish'].includes(id)){
        assert.ok(landingChoice(s,id)('release'))
        book.study(id)
      }
    }
  }
  assert.equal(finds.length,124)
  assert.deepEqual(finds.filter(id=>!stock.has(id)),[])
  assert.deepEqual(fieldGuide.filter(id=>!known(s,id)),[])
  for(const site of lessonSites){
    meet(s.friends,site.teacher,s.day)
    const offered=[]
    offerLessons({s,ui:{},fieldBook:book},site.pos,o=>offered.push(o),()=>null,()=>{})
    const task=offered.find(o=>o.id==='lesson-'+site.id+site.token)
    assert.ok(task,site.name)
    task.act()
  }
  for(const [npc,p] of Object.entries(PROFILES)){
    for(const row of options(s,npc,p.name,book).lessons)if(row.study&&row.held)book.study(row.study)
  }
  spend('monkey_cache');book.study('monkey_cache')
  assert.equal(giveAll(s,id=>{
    if(!acceptOriginal(s,id))return false
    book.donation(id)
    return true
  }).length,originals.length)
  for(const [id,[label]] of Object.entries(sightings)){
    s.satchel.notes[label]=s.day
    assert.ok(exhibit(s,id))
  }
  // Make intermediate stock with real recipes. Never inject a plan flag.
  const batch={flour:21,birch_paper:2,board:34,copper:18,linen:17,yarn:12,glaze:5,yellow:4,blue:3,broth:4,syrup:3,jam:4,bread:3,ball:4,cup:4}
  for(const part of ['jam','top'])book.progress('harbourbowl','story '+part) // the end of Daikichi's story (stories/live.js)
  for(let round=0;round<15;round++){
    resetDay(s.friends,++s.day)
    for(const [npc,p] of Object.entries(PROFILES)){
      const row=options(s,npc,p.name,book).lessons.find(r=>!r.known&&!r.study&&r.held)
      if(row)gift(npc,row.held)
    }
    for(const npc of ['baker','farmer'])if(s.inv.teacup&&!book.known.has('springcup'))shareMeal(s,npc,'teacup',book)
    for(const r of [...projects,...meals]){
      if(made.has(r.id)||!book.known.has(r.id))continue
      if(standing(s,r.id).max>=(batch[r.id]||1))build(r,batch[r.id]||1)
    }
  }
  assert.deepEqual(book.recipes.filter(r=>!made.has(r.id)).map(r=>[r.id,book.known.has(r.id),checklist(s,r).filter(c=>c.have<c.need)]),[])
  assert.equal(made.size,152)
  assert.equal(collected(s),77)
  for(const p of prizes){
    assert.ok(claimPrize(s,p.id),p.id)
    assert.ok(!claimPrize(s,p.id))
    if(p.needs)assert.ok(makePrize(s,p.id),p.id)
  }
  const t=reload(s)
  assert.equal(lessons(undefined,t).known.size,152)
  assert.deepEqual(caseCount(t),{n:11,of:11})
  for(const g of galleries)assert.equal(total(t,g),g.items.length,g.id)
  assert.equal(prizes.filter(p=>ownedPrize(t,p)).length,24)
})
