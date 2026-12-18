import './_dom-stub.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {beaconLevel,beaconPower,coastUniforms} from '../../src/world/harbourWater.js'
import {NPCS} from '../../src/talk/state.js'
import {R} from '../../src/world.js'
import {east,west} from '../../src/world/harbourPlan.js'
import {harbourFlock} from '../../src/world/harbourGulls.js'
import {stops,quayActivity,availableSeat} from '../../src/npc/harbourLife.js'
import {harbourPose} from '../../src/animation/harbourWork.js'
import {Object3D} from 'three'

const actor=stop=>({st:{shopGreeting:20},ready:true,w:{},obj:{visible:true,position:stop.n.clone().multiplyScalar(R)},n:stop.n})
test('both sea surfaces use the lantern power, and Mina watches only a lit beacon',()=>{
 assert.equal(coastUniforms().uLantern,beaconLevel)
 assert.equal(beaconPower(0,0),0)
 assert.equal(beaconPower(1,0),1)
 assert.ok(beaconPower(0,.7)>0&&beaconPower(0,.7)<beaconPower(0,1))
 const B={head:new Object3D(),chest:new Object3D()}
 const st={quayJob:'beacon',move:0,actW:1,quayTime:3}
 harbourPose(B,st,{})
 assert.equal(B.head.rotation.x,0)
 beaconLevel.value=1
 harbourPose(B,st,{})
 assert.ok(B.head.rotation.x<-.2)
 beaconLevel.value=0
})
test('the sunset exchange needs both seats and stops when someone leaves',()=>{
 const a=actor(stops.coupleA),b=actor(stops.coupleB),both=[a,b]
 quayActivity(a,stops.coupleA,both,1,true)
 assert.equal(a.st.quayJob,'rest')
 quayActivity(b,stops.coupleB,both,2,true)
 quayActivity(a,stops.coupleA,both,2,true)
 assert.equal(a.st.quayJob,'sunsetGonta')
 assert.equal(b.st.quayJob,'sunsetOharu')
 quayActivity(a,null,both,3,false)
 quayActivity(b,stops.coupleB,both,3,true)
 assert.equal(b.st.quayJob,'rest')
 assert.equal(availableSeat(stops.coupleB,{n:a.n}),stops.oHome)
})
for(const cast of [stops.westCast,stops.eastCast]){
 test('a gull joins Jiro on the '+(cast===stops.westCast?'west':'east')+' side and Mio reacts to a real market visit',()=>{
   const flock=harbourFlock(),camera=(cast===stops.westCast?west:east).n.clone().multiplyScalar(R)
   const jiro=actor(cast),mio=actor(stops.seafood)
   NPCS.push(jiro,mio)
   try{
     let visits=0,shoos=0
     for(let i=0;i<30*200;i++){
       quayActivity(jiro,cast,NPCS,i/30,true)
       quayActivity(mio,stops.seafood,NPCS,i/30,true)
       const prior=jiro.st.companionAt,last=mio.st.shooAt
       flock.step(1/30,null,0,0,camera)
       if(prior!==jiro.st.companionAt){
         visits++
         assert.ok(flock.birds.some(b=>b.state==='post'&&b.root.position.clone().normalize().distanceTo(jiro.n)*R<1.05))
       }
       if(last!==mio.st.shooAt){
         shoos++
         assert.ok(flock.birds.some(b=>b.state==='hop'&&b.root.position.clone().normalize().distanceTo(mio.n)*R<1.2))
       }
     }
     assert.equal(visits,1)
     assert.ok(shoos>0&&shoos<=3)
   }finally{NPCS.splice(-2)}
 })
}
test('the clock warms the lantern without a dip at twilight',()=>{
 let last=0
 for(let i=0;i<=800;i++){
   const e=.45-i/1000
   const dusk=1-Math.abs(e-.05)/.4
   const f=Math.max(0,Math.min(1,(.05-e)/.4))
   const power=beaconPower(f*f*(3-2*f),dusk)
   assert.ok(power>=last-1e-9 && power<=1)
   last=power
 }
 assert.equal(last,1)
})
