import test from 'node:test'
import assert from 'node:assert/strict'
import {Object3D} from 'three'
import {company,talkDistance,shopStage,surprises} from '../../src/npc/masaruCompany.js'
import {SLOTS,slotPoint} from '../../src/world/square.js'
import {teaService} from '../../src/world/teaHouse.js'
import {stops} from '../../src/npc/masaruRoute.js'
import {masaruLife} from '../../src/animation/masaru.js'
import {passingLine,PROFILES} from '../../src/talk/profiles.js'
import {KEEPER_SCALE,MASARU_HEIGHT,storeTop,STORE_FLOOR,STORE_SCALE,WORK_HEIGHT} from '../../src/world/storeFit.js'
import {HOME_S} from '../../src/home/yard.js'

const person=(key,n)=>({key,n,ready:true,availableForChat:true,w:{},st:{move:0}})
const scenarios=[
  ['kiko','baker','bread',slotPoint(SLOTS.kiko,-.467,.36)],
  ['daikichi','cook','noodles',slotPoint(SLOTS.daikichi,-.47,1.05)],
  ['tea','yukata lady','tea',teaService],
  ['fuku','grandma','seeds',slotPoint(SLOTS.fuku,.08,.72)],
  ['counter','farm wife','produce',slotPoint(SLOTS.store,.12,.72)],
  ['counter','toddler','curiosity',slotPoint(SLOTS.store,-.11,.74)]
]
function pose(extra){
  const B=Object.fromEntries('head chest upL upR foL foR root thL thR shLn shRn'.split(' ').map(k=>[k,new Object3D()]))
  const st={manualClips:true,act:'look',actionTime:0,move:0,...extra}
  masaruLife(B,st,.05,0,{},{});return B
}
for(const [at,key,kind,n] of scenarios)test('12 '+key+' mutual gesture and release',()=>{
  const c=company(),o=person(key,n),spot=stops[at].n
  if(at==='counter')o.visitHost='masaru'
  if(at==='tea'){o.availableForChat=false;o.st.act='teaIdle'}
  const cue=c.step(at,spot,[o],10,false)
  assert.equal(cue.kind,kind)
  assert.equal(o.keeperCue,cue)
  c.step(at,spot,[o],11.4,false)
  const {head,chest}=pose({company:cue})
  assert.ok(Math.abs(head.rotation.x)+Math.abs(chest.rotation.x)+Math.abs(head.rotation.z)>.01)
  o.w.talking=true
  assert.equal(c.step(at,spot,[o],12,false),null)
  assert.equal(o.keeperCue,undefined)
  o.w.talking=false
  assert.equal(c.step(at,spot,[o],14,false),null)
})
test('12 leaves unselected guests, occupied hosts and distant partners alone',()=>{
  const c=company(),n=stops.kiko.n
  const other=person('grandpa',n),host=person('baker',n)
  other.visitHost='baker'
  assert.equal(c.step('kiko',n,[host,other],1,false),null)
  other.visitHost='masaru'
  assert.equal(c.step('counter',n,[other],2,false),null)
  assert.equal(c.step('kiko',stops.counter.n,[host],3,false),null)
})
test('13 Pip gets a crouch and the legs return to rest',()=>{
  const a=pose({pip:2}),b=pose({pip:4.6})
  assert.ok(a.root.position.y<0&&a.shLn.rotation.x>1&&a.chest.rotation.x>.4)
  assert.equal(b.root.position.y,0)
})
test('14 reach from the front and side of the counter, never through rear wall',()=>{
  const at=(x,z)=>talkDistance('counter',stops.counter.n,{n:slotPoint(SLOTS.store,x,z)})
  assert.ok(at(0,1.05)<.62&&at(-.4,.68)<.4)
  assert.equal(at(0,-.5),Infinity)
  assert.equal(at(.75,.5),Infinity)
  assert.equal(talkDistance(null,stops.front.n,{n:stops.front.n}),Infinity)
})
test('14 every task has a passing remark of its own',()=>{
  for(const [at,job] of [['counter','look'],['counter','inventory'],['counter','wrap'],['counter','closing'],['counter','restock'],['bench','sit'],['sweep','sweep'],['watch','wave']]){
    const stage=shopStage(at,job)
    const dialog=passingLine('masaru',{stage,period:'day'})
    assert.equal(dialog.name,'Masaru')
    assert.ok(PROFILES.masaru.lines[stage].some(l=>l.endsWith(dialog.pages[0])))
  }
})
test('15 afternoon nap, extra sample and double check respect weather and cooldown',()=>{
  for(const [job,expected] of [['look','sleepy'],['wrap','extra'],['straighten','perfect']]){
    const choose=surprises(()=>0)
    assert.equal(choose(830,50,true,job),undefined)
    assert.equal(choose(830,60,false,job),expected)
    assert.equal(choose(850,75,false,'look'),undefined)
  }
})
test('16 fitted counter meets the palms at the same 0.56 standing height',()=>{
  assert.ok(Math.abs(KEEPER_SCALE*.60027945-MASARU_HEIGHT)<1e-6)
  assert.ok(Math.abs((storeTop(HOME_S)-STORE_FLOOR)*HOME_S*STORE_SCALE**2-WORK_HEIGHT*KEEPER_SCALE)<1e-7)
})
