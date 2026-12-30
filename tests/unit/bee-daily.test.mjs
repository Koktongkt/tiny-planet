import test from 'node:test'
import assert from 'node:assert/strict'
import {R} from '../../src/world.js'
import {actors,addBlockers,insideBlocker,bodyRadius,clearBlockers} from '../../src/world/blockers.js'
import {FARM_BLOCKERS,BENCH,pt} from '../../src/beefarm/layout.js'
import {signatures} from '../../src/animation/beeSignatures.js'
import {dailyWalker,farmPeriod,rounds,roundOf} from '../../src/beefarm/daily.js'

const fitted=[.12173883904,.088630743312].map(speed=>({pilot:{speed}}))
const dt=.05
test.before(()=>addBlockers('beeFarm',FARM_BLOCKERS))
test.after(()=>clearBlockers('beeFarm'))

function family(t){
  const pair=[dailyWalker(false),dailyWalker(true)]
  t.after(()=>pair.forEach(w=>w.dispose()))
  function run(sky,seconds){
    const seen=new Set()
    for(let i=0;i<seconds/dt;i++){
      pair.forEach((w,k)=>{
        const d=w.tick(fitted[k],dt,sky)
        if(w.mode==='inside')return
        assert.ok(d<=.02,'No walking warps')
        const hit=insideBlocker(w.n,{who:'villager'})
        if(hit)assert.equal(hit.what,'farmBench',w.id+' at '+hit.what)
        if(w.mode==='perform')seen.add(w.id)
      })
      if(pair.every(w=>w.mode!=='inside')){
        assert.ok(pair[0].n.distanceTo(pair[1].n)*R>=bodyRadius.villager+bodyRadius.child-.0001)
      }
    }
    return seen
  }
  return {pair,run}
}
test('the clock selects all four rounds and both indoor conditions',()=>{
  assert.deepEqual([-1,0,.8,1.4,3].map(phase=>farmPeriod({phase})),['morning','day','afternoon','evening','night'])
  assert.equal(farmPeriod({phase:0,rain:.5}),'rain')
  assert.deepEqual(new Set(Object.values(rounds).flat(2).map(a=>a.id)),new Set(Object.keys(signatures)))
})
test('every round has all its stops once, in another order from day to day, and none twice running',()=>{
  for(const period of ['morning','day','afternoon','evening'])for(const i of [0,1]){
    const ids=(day,lap)=>roundOf(period,i,day,lap).map(s=>s.id),all=rounds[period][i].map(s=>s.id).sort(),orders=new Set()
    for(let day=0;day<30;day++){
      orders.add(ids(day,0).join())
      for(let lap=0;lap<4;lap++){
        assert.deepEqual(ids(day,lap).sort(),all)
        assert.deepEqual(ids(day,lap),ids(day,lap))
        if(period!=='evening')assert.notEqual(ids(day,lap+1)[0],ids(day,lap).at(-1),period+' '+day)
      }
      if(period==='day')assert.equal(ids(day,0)[0],['B5','C3'][i],'trips to the square leave from there')
      if(period==='evening')assert.deepEqual(ids(day,0),rounds.evening[i].map(s=>s.id))
    }
    if(period!=='evening')assert.ok(orders.size>12,period+' '+orders.size)
  }
})
for(const phase of [-1,0,.8,1.4]){
  const period=farmPeriod({phase})
  test(period+' reaches each scheduled stop using the fitted gaits',t=>{
    const {run,pair}=family(t)
    const seen=run({phase,kind:'breezy'},190)
    for(const stop of rounds[period].flat())assert.ok(seen.has(stop.id),stop.id)
    if(period==='evening')assert.ok(pair.every(w=>w.mode==='inside'))
  })
}
test('rain interrupts both walkers, then they resume and go home at night',t=>{
  const {run,pair}=family(t)
  run({phase:.8},23)
  assert.equal(run({phase:.8,rain:.5},75).size,0)
  assert.ok(pair.every(w=>w.mode==='inside'))
  assert.ok(run({phase:0},28).has('C3'))
  run({phase:3},85)
  assert.ok(pair.every(w=>w.mode==='inside'))
})
test('a seated player retains the bench and a calm day skips the gust',t=>{
  const {run}=family(t)
  const seat=pt(BENCH.x,BENCH.y)
  actors.place(seat,seat,bodyRadius.player)
  t.after(()=>actors.remove(seat))
  const seen=run({phase:.8,kind:'clear'},125)
  assert.ok(!seen.has('B8')&&!seen.has('B4'))
  assert.ok(seen.has('C10')&&seen.has('B3'))
})
test('a blocked doorstep delays one resident without stopping the other',t=>{
  const {pair,run}=family(t)
  const player=pair[0].n.clone()
  actors.place(player,player,bodyRadius.player)
  t.after(()=>actors.remove(player))
  run({phase:-1},2)
  assert.deepEqual(pair.map(w=>w.mode),['inside','walk'])
  actors.remove(player)
  run({phase:-1},1)
  assert.equal(pair[0].mode,'walk')
})
