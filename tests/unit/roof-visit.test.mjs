import test from 'node:test'
import assert from 'node:assert/strict'
import { newRoofVisit, stepRoofVisit, roofPose, ROOF_PERCH } from '../../src/home/roofVisit.js'
const random=()=>0.5
test('roof visitor cycles through all four phases and chirps only while perched',()=>{
  const s=newRoofVisit(random), phases=new Set()
  let chirps=0
  for(let i=0;i<1600;i++){
    if(stepRoofVisit(s,0.1,true,random)){assert.equal(s.phase,'perched');chirps++}
    phases.add(s.phase)
    const p=roofPose(s)
    assert.ok(Object.values(p).filter(v=>typeof v==='number').every(Number.isFinite))
    assert.equal(p.visible,s.phase!=='away')
    assert.equal(p.flying,s.phase==='arriving'||s.phase==='departing')
    if(s.phase==='perched')assert.deepEqual([p.x,p.y,p.z],ROOF_PERCH)
  }
  assert.equal(phases.size,4);assert.ok(chirps>0)
})
test('rain and darkness prevent arrivals; an existing visit ends with takeoff',()=>{
  const s=newRoofVisit(random)
  for(let i=0;i<900;i++)stepRoofVisit(s,0.1,false,random)
  assert.equal(s.phase,'away')
  const dusk={phase:'perched',time:1,duration:30,side:1,chirp:5}
  stepRoofVisit(dusk,0.1,false,random);assert.equal(dusk.phase,'departing')
  for(let i=0;i<40;i++)stepRoofVisit(dusk,0.1,false,random)
  assert.equal(dusk.phase,'away')
})
test('landing, perch and takeoff share the same exact nest anchor',()=>{
  for(const [phase,time] of [['arriving',3.5],['perched',0],['departing',0]]){
    const p=roofPose({phase,time,duration:3.5,side:1})
    assert.deepEqual([p.x,p.y,p.z],ROOF_PERCH)
  }
})
