import { test } from 'node:test'
import assert from 'node:assert/strict'
import { gradeLine, circuit, halts } from '../../src/world/railReview.js'

test('railway grading limits both slopes through a sharp bank and the circular seam',()=>{
  const terrain=Float64Array.from({length:512},(_,i)=>i<10?.18:i<150?0:.11)
  const h=gradeLine(terrain,.012)
  h.forEach((value,i)=>{
    assert.ok(value>=terrain[i])
    assert.ok(Math.abs(value-h[(i+1)%h.length])<=.012*.065+1e-10)
  })
})

test('review service stops once per pad, holds position and closes the loop without a jump',()=>{
  const s=[58.2,6.83,19.55,28.03,46.12], length=60.645
  const tour=circuit(s,length)
  assert.equal(tour.legs.length,halts.length)
  for(const [i,leg] of tour.legs.entries()){
    for(const t of [0,.65,1.29]) assert.ok(Math.abs(tour.position(leg.start+t)-s[i])<1e-9)
  }
  let total=0, prev=tour.position(0)
  for(let i=1;i<=10000;i++){
    const next=tour.position(i*tour.period/10000)
    let delta=next-prev
    if(delta< -length/2)delta+=length
    assert.ok(delta>=-1e-9 && delta<=.88*tour.period/10000+1e-9)
    total+=delta;prev=next
  }
  assert.ok(Math.abs(total-length)<1e-8)
})
