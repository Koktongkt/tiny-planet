import test from 'node:test'
import assert from 'node:assert/strict'
import {R,waterAt,DIG_SITE_POS,distToCurve,pathDir,onBridge} from '../../src/world.js'
import {TALK,talkWins} from '../../src/talk/state.js'
import {fieldPlan,scholarStop,fragmentBlocks,shoreFragments} from '../../src/world/lakeField.js'
import {museumBlocks} from '../../src/world/museumSite.js'
import {researchGesture} from '../../src/npc/fieldNotes.js'
import {birdTime,fishTime,jumpHeight,firelight} from '../../src/world/lakeEvents.js'

test('the three shore fragments leave both digs, paths and bridges open',()=>{
  assert.equal(shoreFragments.length,3)
  for(const {n,r} of fragmentBlocks){
    assert.ok(!waterAt(n) && !onBridge(n))
    assert.ok((distToCurve(n,pathDir,720)-r)*R>.32)
    for(const i of [2,5])assert.ok((n.angleTo(DIG_SITE_POS(i))-r)*R>.32)
  }
})
test('Hoshino studies from dry open ground at the side of the dig',()=>{
  const plan=fieldPlan()
  for(const {n,study} of Object.values(plan)){
    assert.ok(!waterAt(n))
    for(const b of [...museumBlocks,...fragmentBlocks])assert.ok((n.angleTo(b.n)-b.r)*R>.1)
    assert.equal(researchGesture(study,0),researchGesture(study,4))
    assert.ok([0,1,2,3].some(i=>researchGesture(study,i)==='notebook'))
  }
  const gap=plan.morning.n.angleTo(DIG_SITE_POS(5))*R
  const original={...TALK}
  try {
    Object.assign(TALK,{near:{key:'scholar'},nearD:gap})
    assert.equal(talkWins({kind:'ext',id:'dig5'}),false)
  } finally { Object.assign(TALK,original) }
  assert.deepEqual([0,1].map(i=>researchGesture('excavation',i)),['peer','notebook'])
})
test('lake wildlife visits are staggered and the leap returns to the water',()=>{
  assert.equal(birdTime(97,0),0)
  assert.notEqual(birdTime(0,1),0)
  assert.equal(fishTime(37,0),0)
  assert.notEqual(fishTime(0,1),0)
  assert.equal(jumpHeight(0),0)
  assert.equal(jumpHeight(.5),.21)
  assert.equal(jumpHeight(1),0)
  assert.equal(firelight(0,0,0),0)
  assert.ok(firelight(1,0,0)>firelight(0,1,0))
  assert.equal(firelight(1,0,1),0)
})
test('indoor duty alternates with excavation and yields to existing commitments',()=>{
 const plan=fieldPlan()
 const desk=scholarStop(plan.morning,2,false)
 assert.equal(desk.stage,'museumDesk')
 assert.ok(!waterAt(desk.n))
 assert.equal(scholarStop(plan.morning,3,false),plan.morning)
 assert.equal(scholarStop(plan.morning,2,true),plan.morning)
 for(const stop of [plan.day,plan.evening,plan.night,{stage:'railVisit'}])assert.equal(scholarStop(stop,2,false),stop)
})
