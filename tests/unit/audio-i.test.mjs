import './_dom-stub.mjs'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {contactBank} from '../../src/audio/contacts.js'
import {spans} from '../../src/audio/contactIndex.js'
import {outdoorGround} from '../../src/audio/ground.js'
import {hookGame} from '../../src/audio/hooks.js'
import {HER_LAND} from '../../src/world/footfall.js'
import {SQUARE_C} from '../../src/world/square.js'
import {west,east} from '../../src/world/harbourPlan.js'
import {landing} from '../../src/world/walkDeck.js'
import {railDir} from '../../src/world/railway.js'
import {BRIDGES,SEA_LAT,dir,ZONES,zv,pathDir} from '../../src/world.js'
import {activityBank,clips,fallback} from '../../src/audio/activities.js'
import {detail} from '../../src/audio/detailIndex.js'
import {cues} from '../../src/audio/foleyIndex.js'
import {finds} from '../../src/ui/bag/inventory.js'
import {pickupSound,cookingSound,projectSound,donationSound} from '../../src/collections/activity.js'
import {gatherPlan} from '../../src/collections/gatherMotion.js'
import {projects} from '../../src/making/projects.js'
import {meals,steps} from '../../src/kitchen/meals.js'
import {FISH_IDS} from '../../src/game/fishTable.js'
import {handSession} from '../../src/systems/handline.js'
import {fishingCue} from '../../src/ui/fish/fishingCue.js'

test('live bridge footprints, piers, harbour, rail bed, sand, grass and paving',()=>{
  for(const n of [landing,west.at(west.start+.23),east.at(east.start+.22),...BRIDGES.map(b=>b.c)])assert.equal(outdoorGround(n),'bridge')
  assert.equal(outdoorGround(SQUARE_C),'stone')
  assert.equal(outdoorGround(pathDir(.4)),'dirt')
  assert.equal(outdoorGround(dir(SEA_LAT,.2)),'sand')
  assert.equal(outdoorGround(railDir(.2)),'gravel')
  assert.equal(outdoorGround(zv(ZONES.meadow)),'grass')
})

test('boot contact and wet layer coincide, passenger and seated modes are silent',()=>{
  const p={n:SQUARE_C,stepK:1,move:1,phase:0},w={__player:p},played=[],wet=[]
  const h=hookGame({ground:outdoorGround,steps:{play(k,o){played.push([k,o.at]);return true},wet(o){wet.push(o.at);return true}},play(){}},w)
  let t=0
  function go(l={},z={}){for(let i=0;i<22;i++){t+=.1;p.phase=t*7.4;h.tick(l,z,t)}}
  go({wet:.7})
  assert.ok(played.length>=4)
  assert.deepEqual(wet,played.map(([,at])=>at))
  for(const [k,at] of played){
    assert.equal(k,'stone')
    assert.ok(Math.abs(Math.sin(7.4*at-HER_LAND))<.001)
  }
  played.length=0
  for(const mode of ['sailing','rowing','marketSeat']){p[mode]=true;go();delete p[mode]}
  go({loc:'train'});go({mode:'orbit'});go({},{riding:true})
  assert.equal(played.length,0)
})

test('all material variants rotate and can be released',async()=>{
  const bank=contactBank(null,async()=>({}))
  await bank.ready
  let end=0
  for(const [sound,list] of Object.entries(spans)){
    for(const [offset,duration] of list){
      assert.ok(offset-end>.09&&duration>0);end=offset+duration
    }
    let last
    for(let i=0;i<20;i++){
      const take=bank.take(sound)
      assert.notEqual(last,take.offset)
      last=take.offset
    }
  }
  bank.dispose();assert.equal(bank.take('bridge'),undefined)
})

test('all finds, workshop and meal recipes resolve to a real slice and a fallback',()=>{
  function check(id){
    if(fallback[id])assert.ok(spans[id]||cues.village[id]||detail[id],id)
    assert.ok(clips.has(fallback[id]||id),String(id))
  }
  for(const id of finds){
    if(FISH_IDS.includes(id))continue
    const name=pickupSound(gatherPlan(id).kind,id)
    if(id==='firefly')assert.equal(name,null)
    else check(name)
  }
  for(const p of projects)check(projectSound(p))
  for(const m of meals)for(const step of steps(m).slice(1))check(cookingSound(m,step))
})

test('all species retain captions in quiet mode, and the hooks leave a cast to the handline',()=>{
  const played=[],w={},h=hookGame({play:k=>played.push(k)},w)
  let t=0
  for(const id of FISH_IDS){
    const s=w.__fishSt=handSession(id)
    for(const state of ['cast','wait','bite','reel','run','caught','slipped']){
      s.state=state;h.tick({}, {},++t)
      const a=fishingCue(state,s),b=fishingCue(state,{...s,quiet:true})
      assert.ok(a.caption&&b.caption===a.caption&&(a.sound?a.level>b.level&&b.level>0:!a.level))
      assert.ok(!a.sound||clips.has(a.sound)||spans[a.sound])
    }
  }
  assert.deepEqual(played,[])
})

test('one confirmation per successful donation batch, none on rejection',()=>{
  const events=[]
  globalThis.window={__tpAudio:{activity:k=>events.push(k)},dispatchEvent(){}}
  try{
    donationSound(0);donationSound(1);donationSound(47,true)
    assert.deepEqual(events,['display','paper'])
  }finally{delete globalThis.window}
})

test('cancelling a kitchen job stops only its own material sounds',async()=>{
  const nodes=[],ctx={currentTime:1,state:'running',createGain:()=>({gain:{},connect(){},disconnect(){}}),
    createBufferSource(){const n={connect(){},disconnect(){},start(){},stop(){this.stopped=true}};nodes.push(n);return n}}
  const a=activityBank(ctx,{},()=>true,async()=>({}))
  await a.ready
  a.play('sew',1,'workshop');a.play('stir',1,'kitchen');a.stop('kitchen')
  assert.ok(nodes[1].stopped&&!nodes[0].stopped)
  a.dispose();assert.ok(nodes[0].stopped)
})

test('deck height is not jump height and airborne boots produce no sound',()=>{
  const p={phase:0,move:1,n:landing,h:.22,groundClearance:0,stepK:1}
  const boots=[]
  const h=hookGame({ground:outdoorGround,steps:{play(k){boots.push(k);return true}}},{__player:p})
  let t=0
  function walk(){for(let i=0;i<14;i++){p.phase+=.74;h.tick({}, {},t+=.1)}}
  walk();assert.ok(boots.length>1&&boots.every(k=>k==='bridge'))
  boots.length=0;p.groundClearance=.1;walk()
  assert.equal(boots.length,0)
})
