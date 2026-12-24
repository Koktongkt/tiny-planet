import './_dom-stub.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {chooseClimbTrees,canopy} from '../../src/world/climbTrees.js'
import {forestPose} from '../../src/pets/forestPip.js'
import {Object3D,Vector3} from 'three'
import {groveTrees,planting,basin} from '../../src/world/forestLayout.js'
import {denseTrees} from '../../src/world/forestDensity.js'
import {HOUSES} from '../../src/world/village.js'
import {northTrees,northLogBlocks} from '../../src/world/northWood.js'
import {forestMonkey} from '../../src/world/forestMonkey.js'
import {actors,addBlockers} from '../../src/world/blockers.js'
import {gap,offset} from '../../src/meadow/animalVisits.js'
import {forestWildlife,squirrelVisit} from '../../src/world/forestWildlife.js'
import {forestNight} from '../../src/world/forestNight.js'
import {forestAir} from '../../src/world/forestAir.js'
import {forestSeats,giantFrame,beds} from '../../src/world/forestStops.js'
import {monkeyFamily} from '../../src/world/monkeyFamily.js'
import {makePose} from '../../src/world/monkeyRig.js'
import {act} from '../../src/world/monkeyActs.js'
import {northSlot} from '../../src/npc/northDays.js'
import {forestWeather,rhythm} from '../../src/world/forestRhythm.js'
import {offers} from '../../src/world/forestSocial.js'
import {R} from '../../src/world.js'

const grove=groveTrees([],HOUSES),dense=denseTrees(grove,[])
const trees=northTrees([...grove,...dense],{spots:[],solid:[]})
addBlockers('tree',[...grove,...dense,...trees].map(t=>({n:t.n,r:.16*t.s/R})))
addBlockers('camphorLog',northLogBlocks)
const dry={night:0,rain:0,kind:'clear'}
const life=forestWildlife(grove,trees)
const bird=life.visitors.find(v=>!v.a.rabbit).a
const rabbit=life.visitors.find(v=>v.a.rabbit).a
const npc=(key,forestAct,n)=>({key,n,ready:true,w:{},st:{forestAct,move:0}})
const sky=forestNight(),air=forestAir(grove,trees)
const scene=new Object3D()
scene.add(air.group,life.group,sky.group)

function force(d,e){
  for(let k=0;k<10000&&!d.live;k++)d.tick(.1,true,()=>[e])
  assert.equal(d.live,e,'should be eligible after quiet interval')
}
function release(d,e){
  d.tick(.05,false,()=>[])
  assert.equal(d.live,null)
  for(const a of e.actors){
    assert.ok(!a.social&&!a.watch&&!a.zoom&&!a.noticed&&!a.listening&&!a.dropping)
    assert.equal(a.st?.woodCue,undefined)
  }
}
// one moment of an action on the ground, as the family plays it
const staged=makePose()
function play(model,action,at,len,i){
  const n=new Vector3(0,1,0),f=new Vector3(0,0,1)
  act(staged,action,{o:new Vector3(),f,n,gaze:null},at,len,i,i===4);model.set(staged,.05,at)
}
function finite(model){
  model.updateMatrixWorld(true)
  model.traverseVisible(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite),o.name))
}

// Isolate each event from the random draw. Participant selection, animation
// and cancellation still run the production code.
const encounters={
  chase:'look',groom:'groom',picnic:'eat',mischief:'mischief',passenger:'listen',wind:'gust',
  flutter:'catch',distraction:'distracted',curious:'peek',acorn:'acorn',copycat:'copycat',
  standoff:'peek',bow:'bow',visitor:'peek',hello:'wave',company:'companion',sketch:'listen',
  silverGroom:'groom',moonleaf:'moonleaf',quiet:'listen',meditate:'companion',guardian:'contemplate',
  friendship:'companion',observer:'listen',
  zoom:null,notice:null,basket:null,insects:null,rabbitStudy:null,elderRabbit:null,call:null,
  sniff:null,scent:null,surprise:null,sneeze:null,fallingAcorn:null,trail:null,
}
for(const [name,action] of Object.entries(encounters))test('encounter · '+name,()=>{
  const director=rhythm(3),family=monkeyFamily(trees,life,director,{aloft:false})
  actors.clear()
  const rare=['silverGroom','moonleaf','quiet','meditate','guardian','friendship','observer'].includes(name)
  const day=rare?4:0,taken={}
  const a=family.monkeys[rare?4:['chase','picnic','groom'].includes(name)?2:name==='bow'?1:0]
  const player={n:a.points[(day+3*a.i)%a.points.length].clone(),move:0,fwd:a.f.clone()}
  family.update(.05,player,day,dry,'day',false,taken)
  assert.ok(a.active)
  const m=family.monkeys
  for(const o of m)if(o!==a)o.rest=0
  const n=a.n
  a.action='forage';a.guardian=name==='guardian'
  if(name==='observer')n.copy(a.climb.base)
  if(name==='hello')a.trust=3
  if(name==='company')player.marketSeat={forest:'log'}
  const other=m[rare?3:0]
  if(['friendship','picnic','groom','chase'].includes(name)){
    other.model??=forestMonkey('capuchin')
    other.shadow=other.model.root.getObjectByName('ground')
    other.active=true;other.rest=1;other.action='look'
    other.n.copy(offset(n,a.f,-.33))
    if(name==='chase')a.points=[offset(n,a.f,.81)]
  }
  player.n=offset(n,a.f,.81)
  const pip=offset(n,a.f,.37)
  family.dog(pip);family.takePip()
  const npcs=[npc('toddler','acorn',pip),npc('big sister','flowers',player.n),npc('scholar','fieldNotes',pip),
    npc('grandpa','contemplate',pip),npc('old lady','lens',pip),npc('cap boy','watchInsects',pip),npc('basket girl','admire',pip)]
  npcs.at(-1).st.flowerBasket=new Object3D()
  bird.model.visible=rabbit.model.visible=bird.perched=true
  rabbit.n.copy(pip);bird.n.copy(n)
  const visit={group:{visible:true},state:name==='surprise'?'climb':name==='fallingAcorn'?'watch':'eat',
    n,site:{base:player.n,end:offset(n,a.f,.48),dir:a.f,tree:{n:player.n}}}
  const context={family,life:{visitors:[{a:rabbit},{a:bird}],visit},player,day,taken,period:'day',npcs,pip,choices:[],still:true,dry:true}
  const e=['local','cross','rare'].flatMap(kind=>offers(kind,context)).find(v=>v.name===name&&v.valid())
  assert.ok(e,name)
  force(director,e)
  try{
    if(action)assert.equal(a.action,action)
    if(e.npc)assert.equal(e.npc.st.woodCue,e)
    if(name==='copycat')assert.equal(npcs[1].st.woodCue,e)
    if(name==='zoom')assert.ok(rabbit.zoom)
    if(name==='notice')assert.ok(visit.noticed)
    if(name==='call')assert.ok(visit.listening)
    if(name==='fallingAcorn')assert.ok(visit.dropping)
    if(name==='friendship')assert.equal(other.action,'friendship')
    if(['sniff','rabbitStudy','elderRabbit','curious'].includes(name))assert.ok(rabbit.watch)
    if(rare)assert.equal(taken['silver-visit'],day)
    if(name==='visitor'||name==='hello')assert.ok(a.arrival||a.rest)
    if(name==='chase')assert.ok(a.dash&&a.route.length)
    if(name==='observer')assert.equal(a.bark,8)
    if(name==='scent')assert.equal(e.trail.length,2)
    if(e.dog)assert.equal(family.dog(pip,new Object3D()).action,name)
    if(name==='basket')assert.equal(e.anchor,npcs.at(-1).st.flowerBasket)
    for(const u of [.07,.3,.5,.77,.98]){
      if(name==='chase'){
        while(e.u+.05/e.duration<u){
          family.update(.05,player,day,dry,'day',false,taken)
          director.tick(.05,true,()=>[])
        }
      }else {e.u=u;e.step?.(u)}
      if(action){
        play(a.model,action,5*u,5,a.i)
        finite(a.model.root)
        if(name==='moonleaf')assert.ok(a.model.root.getObjectByName('moonleaf').visible)
      }
      if(e.wing||name==='wind'){
        air.update(2+u,player.n,0,0,e,player,day)
        const mesh=air.group.children[name==='wind'?0:1]
        assert.ok(mesh.visible&&mesh.count>0&&mesh.count<=mesh.instanceMatrix.count)
        assert.ok(mesh.instanceMatrix.array.every(Number.isFinite))
      }
    }
    if(name==='chase')assert.ok(other.dash)
    if(name==='moonleaf')assert.ok(family.group.children.some(o=>o.name==='moonleaf'&&o.visible))
    release(director,e)
  }finally{director.finish();family.hide();life.hide()}
})

for(const [name,n] of Object.entries({memory:planting.n,roots:giantFrame.n,basin:basin.n,flowers:beds[1].n,
  wander:giantFrame.n,fireflies:giantFrame.n,sleep:giantFrame.n,golden:giantFrame.n})){
  test('night · '+name,()=>{
    const player={n,fwd:giantFrame.n.clone().set(1,0,0).projectOnPlane(n).normalize()}
    const choices=[name],d=rhythm(1)
    const e=offers('rare',{player,life,choices,dry:false})[0]
    force(d,e)
    const lights=sky.group.children[2],g=lights.geometry
    const sample=event=>{
      sky.update(6,n,.98,0,event,2)
      air.update(6,n,.98,0,event,player,2)
      assert.ok(g.drawRange.count<=288)
      return ['position','tint','diameter'].flatMap(key=>{
        const attr=g.attributes[key]
        return [...attr.array.slice(0,g.drawRange.count*attr.itemSize)]
      })
    }
    const idle=sample(null)
    e.u=.42
    const shown=sample(e)
    if(name==='golden')assert.equal(air.group.children[0].count,4)
    else assert.notDeepEqual(shown,idle)
    assert.ok(shown.every(Number.isFinite))
    choices.length=0
    d.tick(.1,true,()=>[])
    assert.equal(d.live,null)
    assert.deepEqual(sample(null),idle)
  })
}

for(const [key,day,angle,name] of [['cap boy',1,.72,'rabbitStudy'],['grandpa',5,.72,'elderRabbit'],
  ['scholar',7,.75,'sketch'],['grandpa',11,.75,'meditate']]){
  test('natural stop · '+name,()=>{
    const slot=northSlot(key,day,'day',angle,false)
    const family=monkeyFamily(trees,life,rhythm(day),{aloft:false}),taken={}
    const player={n:slot.n,move:0}
    let available=false
    for(let i=0;i<1200&&!available;i++){
      family.update(.05,player,day,dry,'day',true,taken)
      life.update(.05,i*.05,slot.n,null,false,day,'dry','day')
      if(i%5===0)available=['cross','rare'].some(kind=>offers(kind,{family,life,player,day,taken,
        period:'day',npcs:[npc(key,slot.stage,slot.n)],choices:[],dry:true}).some(e=>e.name===name&&e.valid()))
    }
    family.hide();life.hide()
    assert.ok(available)
  })
}

test('the eastern walk reaches a shy resident without spawning a second Silver',()=>{
  const family=monkeyFamily(trees,life,rhythm(25),{aloft:false}),player={n:family.monkeys[3].points[5],move:0}
  family.update(.04,player,25,dry,'day',false,{})
  const [,,,shy,silver]=family.monkeys
  assert.ok(shy.active&&silver.active&&gap(shy.n,silver.n)<1.05)
  assert.ok(offers('rare',{family,life,player,day:25,taken:{},npcs:[],choices:[],dry:true}).some(e=>e.name==='friendship'))
  family.hide()
})
for(const [i,seat] of forestSeats.slice(0,4).entries())test('quiet stop · '+i,()=>{
  const day=2+3*i,family=monkeyFamily(trees,life,rhythm(day),{aloft:false}),player={n:seat.n,move:0,marketSeat:seat}
  family.update(.04,player,day,dry,'day',true,{})
  assert.ok(offers('cross',{family,life,player,day,taken:{},npcs:[],choices:[],dry:true,still:true}).some(e=>e.name==='company'))
  family.hide()
})

test('falling nut descends before the squirrel resumes searching',()=>{
  const v=squirrelVisit(life.sites[0],0),p=offset(v.n,v.site.dir,-1.6)
  for(let i=0;i<50&&v.state!=='watch';i++)v.update(.05,i*.05,p)
  const event={name:'fallingAcorn',actors:[v],u:.01}
  v.update(.05,3,p,event)
  const nut=v.group.children[1],h=nut.position.length()
  event.u=.47;v.update(.05,4,p,event)
  assert.ok(nut.position.length()<h-.6)
  v.hide()
})

for(const [kind,period,rain,night,expected] of [
  ['clear','morning',0,0,'dry'],['cloudy','day',0,0,'dry'],['drizzle','day',.13,0,'shelter'],
  ['rain','day',1,0,'shelter'],['storm','day',1,0,'quiet'],['clear','evening',0,.33,'dry'],['clear','night',0,1,'sleep']
])test('routine · '+kind+' '+period,()=>{
  const family=monkeyFamily(trees,life,rhythm(0),{aloft:false}),a=family.monkeys[0]
  const sky={kind,rain,night}
  assert.equal(forestWeather(sky),expected)
  const p={n:expected==='dry'&&period!=='evening'?a.points[0]:a.climb.base,move:0}
  family.update(.05,p,0,sky,period,false,{})
  if(expected==='quiet')assert.ok(!family.monkeys.some(m=>m.active))
  else {
    assert.ok(a.active)
    if(expected==='sleep'||expected==='shelter'){
      assert.equal(a.rest,0)
      assert.ok(a.model.root.getObjectByName('eye1').scale.y<.15)
    }
    if(period==='morning')assert.equal(a.action,'stretch')
    if(period==='evening')assert.ok(gap(a.n,a.climb.base)<.02)
  }
  family.hide()
})

for(const [action,prop,value,u=.5] of [
  ['standoff','headTilt',.21],['bow','crouch',.47],['surprise','headPitch',-.32,.14],
  ['quiet','sit',1],['sniff','sniff',1],['sneeze','eyes',0,.65],['tree','headTilt',.33],['scent','sniff',1]
])test('Pip · '+action,()=>{
  const pose={},trail=[{},{}],cue={action,i:action==='quiet'?4:1,u,trail}
  const target=forestPose(cue,pose)
  assert.equal(pose[prop],value)
  assert.equal(target,action==='scent'?trail[1]:null)
  if(action==='scent')assert.equal(forestPose({...cue,u:.1},pose),trail[0])
  if(action==='surprise')assert.ok(pose.hop>0&&pose.earBack>0)
})

test('Silver climbs above the path and leaves for the rest of the day',()=>{
  actors.clear()
  const d=rhythm(4),family=monkeyFamily(trees,life,d,{aloft:false}),a=family.monkeys[4],taken={}
  const player={n:a.climb.base,move:0}
  const step=()=>family.update(.05,player,4,dry,'day',false,taken)
  step()
  assert.ok(a.active)
  a.n.copy(player.n)
  const event=offers('rare',{family,life,day:4,taken,player,npcs:[],choices:[],dry:true}).find(e=>e.name==='observer')
  assert.ok(event)
  force(d,event)
  let height=0
  for(let i=0;i<200;i++){
    step()
    d.tick(.05,true,()=>[])
    if(a.active)height=Math.max(height,a.model.root.position.length()-R)
  }
  assert.ok(height>.4)
  assert.ok(!a.active&&!a.model.root.visible&&!d.live)
  family.hide()
})

const boughs=canopy(chooseClimbTrees([...grove,...trees]))
for(const name of ['chirp','chorus','friend','watch','duel','hand'])test('clearing · '+name,()=>{
  actors.clear()
  const wildlife=forestWildlife(grove,trees);wildlife.share(boughs)
  const period=name==='chorus'?'morning':'day',site=wildlife.sites[0]
  const v=wildlife.visitors.find(v=>v.a.rabbit===(name==='friend'))
  const n=name==='hand'?beds[1].n:name==='duel'?offset(site.tree.n,site.dir,1.62):v.site.end
  const player={n,wingHand:n.clone().multiplyScalar(R+.28)}
  const choices=[],d=rhythm(2)
  function run(t,event){wildlife.update(.05,t,n,event,'root',0,'dry',period)}
  for(let k=0;k<1500;k++){
    run(.05*k,null)
    choices.length=0
    wildlife.choices(choices,n,'root')
    if(name==='hand'){choices.push('hand');break}
    if(choices.includes(name==='chorus'?'chirp':name)&&v.a.model.visible&&(v.a.rabbit||v.a.perched))break
    if(['duel','watch'].includes(name)&&choices.includes(name))break
  }
  const e=['local','cross'].flatMap(tier=>offers(tier,{life:wildlife,player,choices,dry:false,period})).find(e=>e.name===name)
  assert.ok(e)
  force(d,e)
  const before=v.a.n.clone()
  for(let k=1;k<40;k++){
    e.u=k/80
    run(80+k*.05,e)
  }
  if(name==='friend')assert.ok(gap(v.a.n,before)>.02)
  else if(name==='hand'){
    air.update(3,n,0,0,e,player,0)
    const wings=air.group.children[1]
    assert.ok(wings.count>=2)
    assert.ok(n.clone().fromArray(wings.instanceMatrix.array,12).distanceTo(player.wingHand)<.05)
  }else {
    const residents=wildlife.visitors.map(v=>v.a.model)
    assert.ok(wildlife.group.children.some(o=>o.visible&&!residents.includes(o)),'the staged squirrel is out')
    finite(wildlife.group)
  }
  choices.length=0
  d.tick(.05,true,()=>[])
  assert.equal(d.live,null)
  wildlife.hide()
})

test('after rain · a perched bird shakes water off then folds both wings',()=>{
  actors.clear()
  const wildlife=forestWildlife(grove,trees),v=wildlife.visitors.find(v=>!v.a.rabbit);wildlife.share(boughs)
  const step=after=>wildlife.update(.05,1,v.site.end,null,false,0,'dry','day',after)
  step(.5)
  const b=v.a.nodes
  assert.ok(v.a.model.visible&&Math.abs(b.wing1.rotation.z)>.1)
  assert.equal(b.wing1.rotation.z,-b['wing-1'].rotation.z)
  step(0)
  assert.equal(b.wing1.rotation.z,0)
  wildlife.hide()
})
test('after rain · the leaf lifts with the paw and clears on exit',()=>{
  const m=forestMonkey('capuchin'),leaf=m.root.getObjectByName('maple')
  play(m,'inspect',.5,5,0)
  const height=leaf.position.y
  for(let t=1;t<2.6;t+=.1)play(m,'inspect',t,5,0)
  assert.ok(leaf.visible&&leaf.position.y>height+30)
  play(m,'look',.4,4,0)
  assert.equal(leaf.visible,false)
})
