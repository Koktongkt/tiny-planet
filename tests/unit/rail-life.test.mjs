import {test} from 'node:test'
import assert from 'node:assert/strict'
import {service} from '../../src/world/railMotion.js'
import {platformLife,railwayMix,railwayCues,dwellSeconds} from '../../src/world/railLife.js'
import {journey} from '../../src/world/passenger.js'

const tour=service([52,7,22,32,41],60,()=>1,dwellSeconds)
test('each eight-second dwell gives over six seconds to board with a single chime, whistle and latch',()=>{
  assert.equal(tour.dwell,8)
  for(let index=0;index<5;index++){
    const j=journey(tour,index,{coins:()=>2,rides:()=>0})
    let prev,seconds=0
    const cues=[]
    for(let k=0;k<120;k++){
      j.advance(.1)
      const {rail,trainSpeed}=railwayMix(tour,j.time,0)
      if(j.canBoard){seconds+=.1;assert.equal(j.door,1);assert.ok(trainSpeed<1e-6)}
      cues.push(...railwayCues(prev,rail).filter(c=>c!=='chuff'))
      prev=rail
    }
    assert.ok(seconds>6)
    assert.deepEqual(cues,['open','depart','close'])
  }
})
test('do not replay railway events on a seek, paused tick or restart',()=>{
  const prev=railwayMix(tour,5,0).rail
  for(const t of [0,5,7,16])assert.deepEqual(railwayCues(prev,railwayMix(tour,t,0).rail),[])
  assert.deepEqual(railwayCues(null,prev),[])
})
test('daytime gull takes off independently, nighttime bird wakes and settles without taking flight',()=>{
  for(const i of [1,2]){
    const sample=(t,dark=0)=>platformLife(tour,tour.legs[i].start+t,i,dark)
    assert.equal(sample(-2.5).flight,0)
    assert.equal(sample(1).flight,1)
    assert.equal(sample(8).wave,1)
    assert.equal(sample(18).flight,0)
    assert.equal(sample(0,1).sleep,0)
    assert.ok(sample(0,1).nod>.9)
    assert.equal(sample(8,1).sleep,1)
    assert.equal(sample(8,1).wave,0)
    for(let n=-30;n<200;n++)assert.equal(sample(n*.1,1).spread,0)
    const cycles=Array.from({length:15},(_,k)=>sample((k+1)*tour.period+8))
    assert.equal(cycles.filter(a=>a.wave).length,5)
    assert.ok(cycles.some(a=>a.flight&&!a.wave))
    assert.ok(cycles.some(a=>a.wave&&!a.flight))
  }
})
