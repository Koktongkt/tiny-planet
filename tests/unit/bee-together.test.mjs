import test from 'node:test'
import assert from 'node:assert/strict'
import {R} from '../../src/world.js'
import {FARM_BLOCKERS} from '../../src/beefarm/layout.js'
import {addBlockers,clearBlockers,actors,bodyRadius} from '../../src/world/blockers.js'
import {dailyWalker} from '../../src/beefarm/daily.js'
import {moments,familyClock} from '../../src/beefarm/together.js'

test.before(()=>addBlockers('together',FARM_BLOCKERS))
test.after(()=>clearBlockers('together'))
function run(t,day,phase,interrupt){
  const pair=[dailyWalker(false),dailyWalker(true)]
  t.after(()=>pair.forEach(w=>w.dispose()))
  const sky={day,phase},record={},clock=familyClock(pair,record)
  const seen=[]
  let last,completed=false
  for(let j=0;j<2050;j++){
    const m=clock.tick(.05,sky)
    pair.forEach((w,i)=>w.tick({pilot:{speed:i?.08863:.12174}},.05,sky))
    if(pair.every(w=>w.mode!=='inside'))assert.ok(pair[0].n.distanceTo(pair[1].n)*R>=bodyRadius.child+bodyRadius.villager-.00001)
    if(m){
      if(!last)seen.push(m.id)
      assert.ok(pair.every(w=>w.mode==='paired'))
      if(m.t>1)interrupt?.(sky)
      if(m.t>=m.spec.length-.051){
        completed=true
        m.spec.ends.forEach((n,i)=>{if(n)assert.ok(n.distanceTo(pair[i].n)*R<.012)})
      }
    }
    last=m
  }
  assert.ok(pair.every(w=>!w.joined))
  return {completed,seen}
}
for(const [i,day] of [0,7,4,5,11,2,8,3].entries()){
  const id=i===7?'E9':'E'+(i+1)
  test(id+' reaches both marks, completes once and releases both routes',t=>{
    const phase=[-1,1.46,-1,.8,1.46,.8,-1,1.46][i]
    assert.deepEqual(run(t,day,phase),{completed:true,seen:[id]})
  })
}
test('rain releases both walkers during handholding',t=>{
  assert.deepEqual(run(t,5,.8,sky=>{sky.rain=.7}),{completed:false,seen:['E4']})
})
test('an occupied bench does not trigger paired seating',t=>{
  const owner={}
  actors.place(owner,moments.E6.marks[0].n,.113)
  t.after(()=>actors.remove(owner))
  assert.deepEqual(run(t,2,.8),{completed:false,seen:[]})
})
test('the former hiding day remains independent',t=>assert.deepEqual(run(t,9,.8),{completed:false,seen:[]}))
