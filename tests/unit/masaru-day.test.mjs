import test from 'node:test'
import assert from 'node:assert/strict'
import {OPEN,CLOSE,minuteAt,makeStoreDay,duty,attention,keeperTasks} from '../../src/npc/masaruDay.js'
import {shopWalker,stops} from '../../src/npc/masaruRoute.js'
import {actors,addBlockers,bodyRadius,insideBlocker} from '../../src/world/blockers.js'
import {slotColliders,marketObstacles} from '../../src/world/square.js'
import {R} from '../../src/world.js'
import {KEEPER_SCALE} from '../../src/world/storeFit.js'

const {fixtures,scenery}=marketObstacles()
addBlockers('marketBox',[...fixtures,...scenery],{who:['villager']})
addBlockers('marketStall',slotColliders())

test('11A opening and closing are on the planet clock, with 273 outside minutes every dry shift',()=>{
  assert.equal(minuteAt(-Math.PI/2),OPEN)
  assert.equal(minuteAt(2*Math.PI),720)
  for(let day=0;day<365;day++){
    const plan=makeStoreDay(day)
    let minutes=0
    for(let m=OPEN;m<CLOSE;m++)if(duty(plan,m)!=='counter')minutes++
    assert.equal(minutes,273)
    assert.equal(duty(plan,OPEN),'counter')
    assert.equal(duty(plan,CLOSE-1),'counter')
    assert.equal(duty(plan,1260),'sleep')
    assert.equal(duty(plan,350),'arrival')
    assert.equal(duty(plan,320),'sleep')
  }
})
test('11B task selection alternates work with idle, varies stock jobs and respects pencil cooldown',()=>{
  const next=keeperTasks(()=>0)
  assert.equal(next(360,0),'opening')
  assert.equal(next(430,10),'restock')
  assert.equal(next(440,20),'pencil')
  assert.equal(next(450,40),'straighten')
  assert.equal(next(460,50),'look')
  assert.equal(next(980,350),'delivery')
  assert.equal(next(990,360),'pencil')
})
function travel(w,key,goal=key){
  for(let i=0;i<850;i++){
    const ds=w.step(key,.05,.28)
    assert.ok(ds<=.01401)
    if(!w.inside)assert.equal(insideBlocker(w.n,{who:'villager'}),null)
    if(w.at===goal){
      assert.ok(w.n.distanceTo(stops[goal].n)*R<.002)
      return
    }
  }
  assert.fail('could not reach '+goal)
}
test('11C walk through the side entrance and complete both day patterns including the return from home',()=>{
  const w=shopWalker()
  try{
    for(const day of [1,2]){
      let last
      for(let m=OPEN;m<1260;m++){
        const dest=duty(makeStoreDay(day),m)
        if(dest!==last)travel(w,dest)
        last=dest
      }
    }
  }finally{w.dispose()}
})
test('11D occupied bench leaves the seat to the player and redirects lunch to the storefront',()=>{
  const w=shopWalker(),owner={}
  actors.place(owner,stops.bench.n.clone(),bodyRadius.player,()=>true)
  try{travel(w,'counter');travel(w,'bench','front')}
  finally{actors.remove(owner);w.dispose()}
})
test('11E weather cancels outings, including a change while crossing the threshold',()=>{
  const plan=makeStoreDay(1)
  for(let m=OPEN;m<CLOSE;m++)assert.equal(duty(plan,m,true),'counter')
  assert.equal(duty(plan,CLOSE,true),'home')
  assert.equal(keeperTasks(()=>0)(950,0,false,true),'straighten')
  const w=shopWalker()
  try{
    travel(w,'counter')
    for(let i=0;i<20;i++)w.step('front',.05,.28)
    travel(w,'counter')
  }finally{w.dispose()}
})
test('11F a customer pauses work once, then the clock resumes even if they stay',()=>{
  const greet=attention()
  let clock=4
  for(let i=0;i<100;i++)if(!greet(.05,true))clock+=.05
  assert.ok(Math.abs(clock-6.6)<.1)
  for(let i=0;i<90;i++)greet(.05,false)
  assert.ok(greet(.05,true)>0)
})
test('11G close once, vary evening destination and head home',()=>{
  const next=keeperTasks()
  assert.equal(next(1128,20),'closing')
  assert.equal(next(1137,40),'look')
  assert.notEqual(duty(makeStoreDay(0),1140),duty(makeStoreDay(1),1140))
  assert.equal(duty(makeStoreDay(1),1250),'home')
})
test('35 percent outdoors including the walk back at the fitted brisk pace',()=>{
  // Measure crossing the physical side wall rather than counting the activity label.
  const speed=.101*.96*1.04*.54*1.96*KEEPER_SCALE*1.15
  for(const day of [0,1,2,3]){
    const w=shopWalker(),plan=makeStoreDay(day),seen=new Set()
    let outside=0
    try{
      const ticks=(CLOSE-OPEN)*25
      for(let i=0;i<ticks;i++){
        const want=duty(plan,OPEN+i/25,false,.4/speed)
        w.step(want,.1,speed)
        if(w.at)seen.add(w.at)
        if(w.n.distanceTo(stops.counter.n)*R>.4)outside++
      }
      assert.ok(Math.abs(outside/ticks-.35)<.005)
      for(const b of plan)if(b.start<CLOSE)assert.ok(seen.has(b.spot),b.spot)
    }finally{w.dispose()}
  }
})
