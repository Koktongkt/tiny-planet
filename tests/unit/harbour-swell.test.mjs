import test from 'node:test'
import assert from 'node:assert/strict'
import {Object3D,Vector4} from 'three'
import {advanceSea,crestSlot,followWave,vesselHeave,phaseAt,swell,washAge,waveHeight,wavePeriod} from '../../src/world/harbourSwell.js'
const {R,height,SEA_W}=await import('../../src/world.js')
const {markers,boats,skerries,crossing,firstBoard,lastBoard,east,west,half,deckLevel}=await import('../../src/world/harbourPlan.js')
const {railOff}=await import('../../src/world/railway.js')
const {shoreBreaks}=await import('../../src/world/harbourTide.js')
const {coastUniforms}=await import('../../src/world/harbourWater.js')
function steady(phase,kind,rain=0){
 const state=new Vector4()
 for(let i=0;i<300;i++)advanceSea(state,1/30,phase,kind,rain)
 return state
}
test('wind, cloud, rainfall and tide scale height, speed and spray without phase jumps',()=>{
 const low=steady(Math.PI/2,'clear'),high=steady(0,'clear')
 const levels=[low,steady(Math.PI/2,'cloudy'),steady(Math.PI/2,'drizzle'),steady(Math.PI/2,'breezy'),steady(Math.PI/2,'rain',1)]
 for(const axis of ['x','y','w']){
   assert.ok(high[axis]>low[axis])
   for(let i=1;i<levels.length;i++)assert.ok(levels[i][axis]>levels[i-1][axis])
 }
 const storm=steady(0,'storm',1)
 assert.ok(storm.y<.03 && storm.z<.01 && storm.w<4)
 const prev=low.clone()
 advanceSea(low,1/60,0,'rain',1)
 assert.ok(low.x>prev.x && low.x-prev.x<.025 && low.y-prev.y<.001)
})
test('both water caps, boats and buoys read one wave field at their own position',()=>{
 assert.equal(coastUniforms().uSwell.value,swell)
 const obj=new Object3D()
 for(const {n,fwd,side} of [...markers,...boats]){
   for(let i=0;i<100;i++){
     advanceSea(swell,.05,.1,'rain',.9)
     followWave(obj,n,fwd,side,1)
     assert.equal(obj.position.y,waveHeight(n,swell))
     const up=n.clone().addScaledVector(fwd,.001/R).normalize()
     const slope=(waveHeight(up,swell)-obj.position.y)/.001
     assert.ok(Math.abs(slope+obj.rotation.x)<.001)
   }
 }
 assert.notEqual(phaseAt(markers[1].n,1),phaseAt(boats[1].n,1))
})
test('shore and rock impacts peak as a crest reaches the site',()=>{
 const sites=[...shoreBreaks(),...skerries.map(({n},i)=>({n,...crestSlot(n,i%2,2)}))]
 for(const site of sites){
   const time=site.period-site.offset+.53
   assert.ok(Math.cos(phaseAt(site.n,time))>.99999)
   assert.ok(Math.abs(washAge(time,site)-.53)<1e-6)
   assert.ok(Math.cos(phaseAt(site.n,time+wavePeriod/2))<-.99999)
 }
})
test('inner rock clusters leave the crossing, track and quays clear',()=>{
 assert.equal(skerries.slice(7).length,6)
 for(const {n,s} of skerries.slice(7)){
   assert.ok(height(n)<SEA_W && railOff(n)*R<-.3-s)
   assert.equal(deckLevel(n,-s),null)
   assert.ok(crossing.every(p=>p.n.angleTo(n)*R>half+s+.12))
 }
})
test('both bridge thresholds are flush and walkable across their full width',()=>{
 for(const [i,dock] of [[firstBoard,west],[lastBoard,east]]){
   const p=crossing[i]
   assert.equal(p.level,dock.level)
   for(const x of [-.18,0,.18]){
     let h=dock.level
     for(let j=-10;j<=10;j++){
       const n=p.n.clone().multiplyScalar(R).addScaledVector(p.side,x).addScaledVector(p.fwd,j*.012).normalize()
       const next=deckLevel(n)
       assert.ok(next!==null && Math.abs(next-h)<.004)
       h=next
     }
   }
 }
})

test('vessel heave is calm in clear weather and bounded on rough crests and troughs',()=>{
 const high=steady(0,'clear'),storm=steady(0,'storm',1)
 for(const {n} of boats){
   const crest=storm.x-phaseAt(n,storm.x)*wavePeriod/(2*Math.PI)
   for(const sign of [1,-1]){
     high.x=storm.x=crest+(sign===1?0:wavePeriod*.5)
     assert.equal(vesselHeave(n,high),0)
     const light=sign*vesselHeave(n,storm),heavy=sign*vesselHeave(n,storm,true)
     assert.ok(heavy>.007&&heavy<light&&light<.012)
   }
 }
})
