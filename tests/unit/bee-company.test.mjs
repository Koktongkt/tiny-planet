import test from 'node:test'
import assert from 'node:assert/strict'
import {R} from '../../src/world.js'
import {pt,FARM_BLOCKERS} from '../../src/beefarm/layout.js'
import {actors,bodyRadius,addBlockers,clearBlockers,insideBlocker} from '../../src/world/blockers.js'
import {dailyWalker} from '../../src/beefarm/daily.js'
import {farmCompany} from '../../src/beefarm/company.js'
import {familyClock} from '../../src/beefarm/together.js'

test.before(()=>addBlockers('company',FARM_BLOCKERS))
test.after(()=>clearBlockers('company'))
function simulate(t,day,phase,key,interrupt){
  const pair=[dailyWalker(false),dailyWalker(true)]
  const guest={key,ready:true,farmOpen:true,w:{},st:{move:0},n:pt(2.26,-.64)}
  const dog=key==='pip'?guest:null,people=dog||!key?[]:[guest]
  const r=dog?bodyRadius.dog:key==='toddler'?bodyRadius.child:bodyRadius.villager
  const record={},company=farmCompany(pair,record),clock=familyClock(pair,record)
  const sky={day,phase,people,rain:0,dusk:.84}
  t.after(()=>{company.stop();pair.forEach(w=>w.dispose());actors.remove(guest)})
  const seen=new Set()
  let length=0,game=false,travel=0
  if(key)actors.place(guest,guest.n,r)
  for(let i=0;i<1950;i++){
    sky.now=i*.05
    const moment=clock.tick(.05,sky)
    const c=clock.active?null:company.tick(.05,sky,people,dog)
    if(c||moment){
      const m=c||moment
      length=Math.max(m.t,length)
      seen.add(c?c.cue.id:m.id)
      if(c?.game&&guest.st.koharuGame===c.game)game=true
      if(c?.cue.id==='F8')travel=Math.max(travel,pair[1].n.distanceTo(pt(1.56,-.58))*R)
      if(m.t>.92)interrupt?.(guest,sky)
    }
    const cue=guest.farmInvite
    if(cue){
      const dest=dog?cue.target:cue.n
      assert.ok(!insideBlocker(dest,{who:dog?'pet':'villager'}))
      guest.n.lerp(dest,Math.min(1,.015/Math.max(.00001,guest.n.distanceTo(dest)*R))).normalize()
      actors.place(guest,guest.n,r)
    }
    pair.forEach((w,j)=>{
      w.tick({pilot:{speed:j?.08863:.12174}},.05,sky)
      if(key&&w.mode!=='inside')assert.ok(w.n.distanceTo(guest.n)*R>=r+(j?.092:.113)-.00001)
    })
  }
  assert.equal(guest.farmInvite,undefined)
  assert.equal(guest.playCue,undefined)
  assert.equal(guest.st.koharuGame,undefined)
  assert.ok(pair.every(w=>!w.joined))
  return {seen:[...seen],length,game,travel}
}
for(const [id,day,key,dur] of [['F3',0,'grandma',7],['F4',8,'farm wife',7],['F5',6,'toddler',4.2],
  ['F6',9,'pip',4.6],['F7',4,'pip',4.6],['F8',11,'pip',7.4]]){
  test(id+' keeps separate footprints and releases '+key,t=>{
    const run=simulate(t,day,0,key)
    assert.deepEqual(run.seen,[id])
    assert.ok(run.length>=dur-.1,run.length+'s')
    if(id==='F5')assert.ok(run.game)
    if(id==='F8')assert.ok(run.travel>.59)
  })
}
for(const [id,day,phase,len] of [['G6',1,-1,7],['G9',18,.8,12],['G10',21,1.46,11]]){
  test(id+' completes on its own schedule',t=>{
    const run=simulate(t,day,phase)
    assert.deepEqual(run.seen,[id])
    assert.ok(run.length>=len-.1)
  })
}
test('Pip leaves for the player during a greeting',t=>assert.ok(simulate(t,9,0,'pip',g=>{g.farmOpen=false}).length<1.1))
test('Momo gives way to dialogue and drops his game cue',t=>assert.ok(simulate(t,6,0,'toddler',g=>{g.w.talking=true}).length<1.1))
test('a rainy dusk interrupts the gathering',t=>assert.ok(simulate(t,21,1.46,null,(_,s)=>{s.rain=.42}).length<1.1))
