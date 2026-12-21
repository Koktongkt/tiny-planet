import './_dom-stub.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {harbourFlock} from '../../src/world/harbourGulls.js'
import {SHORE_RUNS} from '../../src/world/shore.js'
import {beacon,east,west,markers,skerries,boats} from '../../src/world/harbourPlan.js'
import {R,height,SEA_W} from '../../src/world.js'
import {WATER_DROP} from '../../src/world/shoreSetting.js'
import {fishingBoat,channelMarker} from '../../src/world/fishingFleet.js'
import {Box3,Vector3} from 'three'
import {sanctuary,tideSanctuary} from '../../src/world/tideSanctuary.js'

const rad=R+SEA_W-WATER_DROP
const box=o=>new Box3().setFromObject(o)
const disk=b=>Math.hypot(Math.max(-b.min.x,b.max.x),Math.max(-b.min.z,b.max.z))
const hull=box(fishingBoat(true)),env=disk(hull)+.04,ruin=box(tideSanctuary()),ext=disk(ruin),buoy=disk(box(channelMarker('#ddbc22')))
// Keep the shipping route fixed in bay coordinates when the gate rotates.
const {n}=sanctuary,fwd=east.n.clone().projectOnPlane(n).normalize(),side=n.clone().cross(fwd)
const circuit=a=>n.clone().multiplyScalar(rad).addScaledVector(side,1.56*Math.sin(a)).addScaledVector(fwd,1.56*Math.cos(a)).normalize()
function check(path){
 const gaps={rock:99,buoy:99,sanctuary:99,ground:-99}
 for(const pos of path){
   for(const a of skerries)gaps.rock=Math.min(gaps.rock,pos.angleTo(a.n)*rad-a.s*1.5-env)
   for(const a of markers)gaps.buoy=Math.min(gaps.buoy,pos.angleTo(a.n)*rad-buoy-env)
   gaps.sanctuary=Math.min(gaps.sanctuary,pos.angleTo(n)*rad-ext-env)
   const delta=side.clone().projectOnPlane(pos).normalize().multiplyScalar(env)
   for(let j=0;j<24;j++)gaps.ground=Math.max(gaps.ground,height(pos.clone().multiplyScalar(rad).add(delta.applyAxisAngle(pos,Math.PI/12)).normalize()))
 }
 return gaps
}
const shore=SHORE_RUNS.flatMap(r=>r.pts)
const shoreGap=Math.min(...shore.map(p=>p.n.angleTo(n)*rad))
const channel=[east.at(1.3,-2.05),east.at(2.47,-2.34),east.at(4.4,-2.4),east.at(6.6,-2.25),circuit(-1.45)]
const sample=path=>path.slice(1).flatMap((end,i)=>Array.from({length:100},(_,j)=>path[i].clone().lerp(end,j/99).normalize()))
function launch(i){
 const start=boats[i].n
 const path=[start,east.at([-.225,.90][i],-2.05),channel[0]]
 const other=1-i
 const size=box(fishingBoat(!!i)).getSize(new Vector3()),peer=box(fishingBoat(!!other)).getSize(new Vector3())
 const gaps={boat:99,ground:-99,rock:99,post:99,buoy:99}
 for(const pos of sample(path)){
 const z=east.fwd.clone().projectOnPlane(pos).normalize(),x=pos.clone().cross(z)
 for(let j=-8;j<=8;j+=4)for(let k=-12;k<=12;k+=4){
   const pt=pos.clone().multiplyScalar(rad).addScaledVector(x,j*(size.x/2+.03)/8).addScaledVector(z,k*(size.z/2+.03)/12).normalize()
   gaps.ground=Math.max(gaps.ground,height(pt))
   for(const a of skerries)gaps.rock=Math.min(gaps.rock,pt.angleTo(a.n)*rad-a.s*1.5)
   for(const a of markers)gaps.buoy=Math.min(gaps.buoy,pt.angleTo(a.n)*rad-buoy)
   const q=boats[other]
   gaps.boat=Math.min(gaps.boat,Math.max(Math.abs(pt.dot(q.fwd)*rad)-peer.z/2,Math.abs(pt.dot(q.side)*rad)-peer.x/2))
   gaps.post=Math.min(gaps.post,east.minX-pt.dot(east.side)*R/pt.dot(east.n))
 }
 }
 return gaps
}
// Horizontal clearance after casting off. This does not model rudder response or draft.
test('each hull can move clear of its berth before turning in the channel',()=>{
 for(const which of [0,1]){
   const gap=launch(which)
   assert.ok(gap.boat>0&&gap.rock>0&&gap.buoy>0&&gap.post>0&&gap.ground<SEA_W-WATER_DROP,JSON.stringify(gap))
 }
})
test('the larger hull has room to turn through 360 degrees around the sanctuary',()=>{
 assert.ok(shoreGap>2.5&&shoreGap<3.5)
 assert.ok(ext<.80)
 for(const gap of [check(sample(channel)),check(Array.from({length:360},(_,i)=>circuit(i*Math.PI/180)))]){
   assert.ok(gap.rock>.04&&gap.buoy>.04&&gap.sanctuary>.1&&gap.ground<-.4,JSON.stringify(gap))
 }
})
test('gulls visit both decks, share the bay and leave the walkway clear',()=>{
 const flock=harbourFlock(),camera=east.n.clone().multiplyScalar(R)
 let united=false
 const decks=new Set()
 for(let i=0;i<90*30;i++){
   flock.step(1/30,null,0,0,camera)
   const grounded=flock.birds.filter(b=>b.state==='hop'||b.state==='post')
   assert.ok(grounded.length<=1)
   if(grounded[0]?.state==='hop'){
     const pos=grounded[0].root.position
     const dock=pos.dot(east.n)>pos.dot(west.n)?east:west
     decks.add(dock)
     const x=pos.dot(dock.side)*R/pos.dot(dock.n),z=pos.dot(dock.fwd)*R/pos.dot(dock.n)
     assert.ok(x>dock.minX+.05&&x<dock.maxX-.05&&z>dock.start&&z<dock.finish)
   }
   if(flock.birds.every(b=>b.state==='flock'))united=true
 }
 assert.equal(decks.size,2)
 assert.ok(united)
})

test('the gate faces the lighthouse without moving the original centre',()=>{
 assert.ok(n.distanceTo(east.at(6.66,-4.65))<1e-8)
 assert.ok(sanctuary.fwd.dot(beacon.n.clone().projectOnPlane(n).normalize())>.9999)
})
test('birds settle on the turret and lighthouse rail and return to the bay',()=>{
 for(const hz of [15,30,60]){
   const birds=harbourFlock(),camera=east.n.clone().multiplyScalar(R)
   const landed=new Set(),returned=new Set()
   const last=birds.birds.map(b=>b.root.position.clone())
   for(let i=0;i<hz*240;i++){
     birds.step(1/hz,null,0,0,camera)
     for(const [j,b] of birds.birds.entries()){
       assert.ok(last[j].distanceTo(b.root.position)*hz<2.2)
       last[j].copy(b.root.position)
       if(b.perch&&b.state==='post')landed.add(b.perch)
       if(b.perch&&b.state==='water')returned.add(b.perch)
     }
   }
   assert.deepEqual(landed,new Set(['rail','turret']))
   assert.deepEqual(returned,landed)
 }
})

test('swimming gulls clear either hull, wait for open water and settle again',()=>{
 for(const hull of [0,1])for(const hz of [15,60]){
   const flock=harbourFlock(),camera=east.n.clone().multiplyScalar(R)
   const bird=flock.birds[1],hulls=boats.map(b=>b.n.clone())
   const tick=()=>flock.step(1/hz,null,.6,0,camera,hulls)
   tick()
   assert.equal(bird.state,'water')
   for(let i=0;i<hz;i++){
     hulls[hull]=east.at(.74-1.04*(1-i/hz),-1.89)
     tick()
     if(i/hz>.6)assert.ok(bird.root.position.length()>rad+.65)
   }
   for(let i=0;i<hz*11;i++){
     tick()
     assert.equal(bird.state,'solo')
     assert.ok(bird.root.position.length()>rad+.65)
   }
   hulls[hull]=boats[hull].n
   for(let i=0;i<hz*11;i++)tick()
   assert.equal(bird.state,'water')
 }
})
