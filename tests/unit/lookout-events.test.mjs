import test from 'node:test'
import assert from 'node:assert/strict'
import {ishiCourtStage,birdMorning,breezePhase,goldenHour,moonSpring,springFlow,springPhase,lookoutVisitor,pipRest} from '../../src/world/lookoutEvents.js'
import {rainWindow,rainDayOfBlock,weatherAt} from '../../src/systems/weather.js'
test('spring peaks after a real shower and recedes over three game hours',()=>{
 const day=rainDayOfBlock(0),end=rainWindow(day)[1]
 const at=h=>{const w=weatherAt(day,(end+h)/24);return springFlow(w.wet,w.rain)}
 assert.ok(at(-1)<at(0));assert.equal(at(0),1);assert.equal(at(1.5),.5);assert.equal(at(3),0)
})
test('evening reflection and moonlit spring respect clock and weather',()=>{
 assert.ok(goldenHour(1.46,0)>.99)
 for(const a of [0,3,4.72])assert.equal(goldenHour(a,0),0)
 assert.equal(goldenHour(1.46,1),0)
 assert.equal(moonSpring(1,1,0),1);assert.equal(moonSpring(0,1,0),0);assert.equal(moonSpring(1,0,0),0)
})
test('visitors have separate, repeatable windows and avoid rain',()=>{
 assert.ok(birdMorning(0,'morning',0));assert.ok(!birdMorning(0,'day',0));assert.ok(!birdMorning(0,'morning',1))
 assert.ok(lookoutVisitor(1,'evening',0)&&pipRest(1,0));assert.ok(!lookoutVisitor(1,'morning',0));assert.ok(!lookoutVisitor(5,'evening',1))
 assert.ok(!pipRest(2,0));assert.ok(!pipRest(0,1))
 assert.equal(breezePhase(0,4),breezePhase(0,87));assert.ok(breezePhase(0,10)>1)
})

test('Ishi and Hoshino take turns on dry evenings, and Ishi keeps the quiet ones by the great tree',()=>{
 let ishi=0
 for(let day=0;day<80;day++){
   // Every twentieth day the two fall together, and Ishi comes up on the evening after.
   const guest=day%20===7?null:day%20===8?'grandpa':[null,'scholar',null,'grandpa'][day%4]
   if(guest==='grandpa'){ishi++;assert.notEqual(day%5,2)}
   assert.equal(lookoutVisitor(day,'evening',0),guest)
   assert.equal(lookoutVisitor(day,'evening',.2),null)
   for(const period of ['morning','day','night'])assert.equal(lookoutVisitor(day,period,0),null)
 }
 assert.equal(ishi,20)
})

test('Ishi pays respects once on a dry morning, separate from Hoshino',()=>{
 const mornings=[]
 for(let day=0;day<42;day++){
   const stage=(t,period='morning',rain=0)=>ishiCourtStage(day,period,rain,t)
   assert.equal(stage(0,'morning',.1),null)
   for(const p of ['day','evening','night'])assert.equal(stage(0,p),null)
   if(!stage(0))continue
   mornings.push(day+1)
   assert.notEqual(day%7,2)
   assert.equal(stage(17.9),'remembrance')
   assert.equal(stage(18),mornings.length%2?'reflection':null)
   assert.equal(stage(78),null)
 }
 assert.deepEqual(mornings,[5,12,19,26,33,40])
})

test('all seven spring drops stay on their path across a clock reset',()=>{
 for(const dt of [-1,-.01,0,NaN,Infinity])assert.equal(springPhase(.001,dt,1),.001)
 assert.equal(springPhase(.996,.1,1),(.996+.1*.94)%1)
 for(const phase of [NaN,0,.9999])for(const dt of [-.3,NaN,.016,12]){
   const next=springPhase(phase,dt,.5)
   for(let i=0;i<7;i++){
     const u=(next+i/7)%1
     assert.ok(u>=0&&u<1)
   }
 }
})
