import './_dom-stub.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {seaRide} from '../../src/world/seaRide.js'
import {docks} from '../../src/world/seaHelm.js'
import {R,height} from '../../src/world.js'
import {harbourLift} from '../../src/world/harbourPlan.js'
const actor=d=>({n:d.dry.clone(),fwd:d.dry.clone(),h:harbourLift(d.dry),sailing:false})
function step(ride,player,seconds,t=0,s=0){
 for(let i=0;i<seconds*60;i++){
   const prev=player.n.clone().multiplyScalar(R+height(player.n)+player.h)
   ride.step(player,1/60,t,s)
   assert.ok(prev.distanceTo(player.n.clone().multiplyScalar(R+height(player.n)+player.h))<.033)
 }
}
for(const d of docks)test('regular play • '+d.name+' transfer, board, launch, tie and return to dry land',()=>{
 const save={seaDock:d.id}
 let writes=0
 const ride=seaRide(save,()=>writes++),p=actor(d)
 const act=verb=>{
  const o=ride.prompt(p,()=>{})
  assert.equal(o.verb,verb)
  o.act()
 }
 act('Board skiff')
 assert.ok(p.sailing)
 assert.equal(ride.prompt(p),undefined)
 step(ride,p,1)
 assert.ok(ride.seated)
 act('Cast off')
 step(ride,p,3)
 assert.equal(ride.p.mode,'helm')
 act('Dock at '+d.name)
 step(ride,p,5)
 assert.equal(writes,1)
 assert.equal(save.seaDock,d.id)
 assert.ok(!p.sailing&&p.n.distanceTo(d.dry)<1e-8)
 assert.ok(Math.abs(p.h-harbourLift(p.n))<1e-6)
})
test('regular play • the cabin boat needs a dispatch and returns once',()=>{
 const r=seaRide({},()=>{}),p=actor(docks[0])
 r.step(p,17,0,0)
 assert.equal(r.g.label,'Moored')
 r.sendGonta()
 r.step(p,55,0,0)
 assert.equal(r.g.label,'Fishing')
 r.step(p,58,0,0)
 assert.ok(!r.fishing)
 assert.equal(r.g.label,'Moored')
})
