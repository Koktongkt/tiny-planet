import test from 'node:test'
import assert from 'node:assert/strict'
import {flightPose} from '../../src/world/dragonflyFlight.js'
import {bankPads} from '../../src/world/lakeMargin.js'
import {LILY_PADS} from '../../src/world/waterLook.js'

test('each dragonfly settles on its lily pad or blossom, before lifting off',()=>{
 for(const index of [0,1]){
   const pad=index?bankPads[15]:LILY_PADS[5],start=index?55:72
   const o={}
   for(let j=0;j<23*60;j++){
     const age=j/60
     assert.equal(flightPose(o,start+age,1,index,false),o)
     assert.ok(Object.values(o).every(Number.isFinite))
     if(age>=11.4&&age<13.68){
       const y=pad.flower?.09:.036
       assert.ok(Math.abs(o.y-y)<.002)
       assert.ok(Math.hypot(o.x,o.z)+.022<pad.s)
       if(pad.flower)assert.ok(o.x===0&&o.z===0&&o.tail>.15)
       assert.ok(Math.abs(o.front)<.16&&Math.abs(o.rear)<.13)
     }
     if(age>16&&age<18)assert.ok(o.y>.15)
   }
   assert.equal(flightPose(o,start+24,1,index,false).scale,0)
   assert.ok(flightPose(o,start+24,1,index,true).scale>.9)
 }
})
test('the two pairs beat out of phase and vary independently of sampling frequency',()=>{
 const a=flightPose({},79,1,0,false)
 assert.notEqual(a.front,a.rear)
 const b={}
 for(let i=0;i<=420;i++)flightPose(b,72+i/60,1,0,false)
 assert.deepEqual(a,b)
})

test('short direct dashes alternate with stationary hovers and rapid wingbeats',()=>{
 for(const index of [0,1]){
   const pose=a=>flightPose({},(index?55:72)+a,1,index,false)
   const left=pose(8.9),wait=pose(9.33),middle=pose(9.44),right=pose(9.55)
   assert.equal(wait.x,left.x)
   assert.equal(wait.z,left.z)
   assert.ok(right.x-left.x>.16)
   for(const axis of ['x','z'])assert.ok(Math.abs(middle[axis]-(left[axis]+right[axis])/2)<1e-6)
   for(const wing of ['front','rear']){
     let n=0,last=pose(7)[wing]
     for(let j=1;j<=240;j++){
       const next=pose(7+j/240)[wing]
       if(last<0&&next>=0)n++
       last=next
     }
     assert.ok(n>=12&&n<=14)
   }
 }
})

test('the two flights have separate windows and can each fly solo',()=>{
 const observed=new Set()
 for(let t=0;t<400;t++){
   const active=i=>Number(flightPose({},t,2,i,false).scale>.5)
   observed.add(active(0)+2*active(1))
 }
 assert.equal(observed.size,4)
 assert.ok(LILY_PADS[5].n.angleTo(bankPads[15].n)>.32)
})
