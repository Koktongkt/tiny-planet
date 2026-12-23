import './_dom-stub.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {Bone,Vector3} from 'three'
import {liveMotion} from '../../src/animation/live.js'
import {COMPANY,gather,HER,hurry,LOCALS,makeLocal,personAt,SIGHTS} from '../../src/npc/neighbours.js'
import {steer} from '../../src/npc/makeWay.js'
import {shopWalker,stops} from '../../src/npc/masaruRoute.js'
import {dailyWalker} from '../../src/beefarm/daily.js'
import {makeNotice} from '../../src/animation/notice.js'
import {navRoute} from '../../src/world/blockers.js'

const R=10.4,at=(x,z)=>new Vector3(x/R,1,z/R).normalize(),ahead=a=>new Vector3(Math.sin(a),0,Math.cos(a))
const person=n=>({key:'x',st:{pilot:{pace:2,speed:.14}},n,h:.5,ready:true})
test('a local joins the same company as the routine walkers, and leaves it',()=>{
  const me=person(at(0,0)),local=makeLocal(me)
  local.join();local.join()
  gather([{ready:true,n:at(1,1),st:{}},{ready:false,n:at(1,2),st:{}},{ready:true,n:at(1,3),st:{cart:'push'}}])
  assert.equal(COMPANY.length,2);assert.ok(COMPANY.includes(me))
  assert.equal(personAt(me.n),me);assert.equal(personAt(at(0,0)),null)
  local.update(.02,ahead(0),{indoors:true});gather([]);assert.ok(!COMPANY.includes(me))
  HER.n=at(2,2);gather([]);assert.ok(COMPANY.includes(HER));HER.n=null
  local.leave();assert.equal(LOCALS.size,0);gather([]);assert.equal(COMPANY.length,0)
})
test('turning is limited, steps on the spot, and an authored facing is followed exactly',()=>{
  const me=person(at(0,0)),local=makeLocal(me);local.update(1/60,ahead(0))
  let most=0,stepped=0
  for(let i=0;i<90;i++){const b=me.facing.clone();local.update(1/60,ahead(2.6));most=Math.max(most,b.angleTo(me.facing)*60*180/Math.PI);stepped=Math.max(stepped,me.st.pivot.weight)}
  assert.ok(most<=221&&stepped>.9&&me.facing.angleTo(ahead(2.6))<.01)
  local.update(1/60,ahead(-1),{own:true});assert.ok(me.facing.angleTo(ahead(-1))<1e-9)
})
test('velocity follows real movement and ignores a jump',()=>{
  const me=person(at(0,0)),local=makeLocal(me);local.update(.05,ahead(0))
  me.n.copy(at(0,.01));local.update(.05,ahead(0));assert.ok(Math.abs(me.velocity.length()-.2)<.001)
  me.n.copy(at(0,3));local.update(.05,ahead(0));assert.equal(me.velocity.length(),0)
})
test('a scene keeps the head, a talk holds her eyes',()=>{
  const n=at(0,0),her=at(.3,.5),run=st=>{const k=makeNotice('Masaru',false,()=>.5);Object.assign(st,{sights:{her},move:0,tall:.5});for(let i=0;i<360;i++)k.step(st,1/60,n,ahead(0),true);return k.who}
  assert.equal(run({scene:true}),null);assert.equal(run({eyesOn:true}),'her')
})
test('an authored scene fades the weather posture instead of dropping it',()=>{
  const n=at(0,0),f=ahead(0),driver=liveMotion('Mitsuki',false),st={contextual:true,act:null,move:0,phase:0,t:0,actW:0,tall:.5,sights:{her:null,rain:1}}
  const lean=()=>{
    driver.step(st,1/60,n,f,true,true,false,false,'clear')
    const B={};for(const k of ['root','hips','chest','head','upL','upR','foL','foR'])B[k]=new Bone()
    new Bone().add(B.root);driver.pose(B,{hpL:{x:-.04}},st)
    return B.foL.rotation.x
  }
  let was;for(let i=0;i<240;i++)was=lean()
  assert.ok(was<-.15,String(was))
  st.scene=true;let most=0
  for(let i=0;i<60;i++){const now=lean();most=Math.max(most,Math.abs(now-was));was=now}
  assert.ok(most<.05&&Math.abs(was)<.01,most+' '+was)
})
test('steer walks a path round someone standing on it',()=>{
  const me=person(at(0,0)),them={n:at(.02,.7),velocity:null},path=[at(0,1.5)],next=new Vector3();let near=9,i=0
  for(;i<900&&path.length;i++){
    const d=me.n.distanceTo(path[0])*R;next.copy(me.n).lerp(path[0],Math.min(1,.2/60/d)).normalize()
    steer(me,next,path,.2,[them],()=>true,1/60,(a,b,extra)=>navRoute(a,b,{list:[],extra}))
    me.n.copy(next);near=Math.min(near,me.n.distanceTo(them.n)*R)
    if(me.n.distanceTo(path[0])*R<.01)path.shift()
  }
  assert.ok(near>.226,String(near));assert.ok(!path.length,'arrived')
})
test('connected walkers still reach every stop, in rain too',()=>{
  for(const rain of [0,.8]){
    SIGHTS.rain=rain
    const w=shopWalker(),me={...person(w.n)},local=makeLocal(me);w.connect(me)
    // Settle first: leaving starts with his back to the way out.
    for(let i=0;i<80;i++){w.step('counter',.05,.28);local.update(.05,w.face)}
    for(const to of ['front','board','kiko','counter']){
      let t=0
      while(w.at!==to&&t<90){w.step(to,.05,.28);local.update(.05,w.face);t+=.05}
      assert.equal(w.at,to,to+' '+t);assert.ok(w.n.distanceTo(stops[to].n)*R<.02)
      for(let i=0;i<60;i++){w.step(to,.05,.28);local.update(.05,w.face)}
    }
    w.dispose()
  }
  SIGHTS.rain=0;assert.equal(hurry(2),1)
  const kid=dailyWalker(true,{}),me=person(kid.n);makeLocal(me);kid.connect(me)
  const seen=new Set();for(let i=0;i<9000;i++){kid.tick(me.st,.05,{phase:-1.1,rain:0,day:0,kind:'clear'});seen.add(kid.id)}
  assert.ok(seen.size>=4,[...seen].join());kid.dispose()
})
