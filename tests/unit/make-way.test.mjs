import test from 'node:test'
import assert from 'node:assert/strict'
import {Bone,Vector3} from 'three'
import {catchUp,goRound,makeWay,occupied,standing} from '../../src/npc/makeWay.js'
import {makeActorSpace} from '../../src/physics/actorSpace.js'
import {navRoute} from '../../src/world/blockers.js'
import {crossing} from '../../src/world/harbourPlan.js'
import {pathDir} from '../../src/world.js'
import {entersWater} from '../../src/world/playerWater.js'
import {bumped,makeBump} from '../../src/animation/bump.js'

const R=10.4,at=(x,z)=>new Vector3(x/R,1,z/R).normalize(),ok=()=>true
const place=p=>[p.x*R,p.z*R]
// Walk two people at each other for some seconds and report the closest pass.
function meet(a,b,seconds=16,valid=ok){
  let nearest=9,sides=[0,0],reversed=0
  const people=[a,b].map(p=>({n:at(...p.from),to:at(...p.to),speed:p.speed,velocity:new Vector3(),lat:0}))
  for(let i=0;i<seconds*30;i++){
    for(const [j,p] of people.entries()){
      if(!p.speed)continue
      const h=p.to.clone().sub(p.n).projectOnPlane(p.n)
      const left=h.length()*R
      if(left<.02){p.velocity.set(0,0,0);continue}
      h.normalize()
      const want=makeWay(p,p.n,h,p.speed,[people[1-j]],valid,left)
      if(want*p.lat<-1e-4)reversed++
      p.lat+=(want-p.lat)*(1-Math.exp(-5/30))
      const was=p.n.clone(),s=new Vector3().crossVectors(p.n,h)
      p.n.addScaledVector(h,p.speed/30/R).addScaledVector(s,p.lat/30/R).normalize()
      p.velocity.subVectors(p.n,was).multiplyScalar(R*30)
      sides[j]=Math.max(sides[j],Math.abs(place(p.n)[0]))
    }
    nearest=Math.min(nearest,people[0].n.distanceTo(people[1].n)*R)
  }
  return {nearest,sides,reversed,people}
}
test('two walkers head on both keep right and never touch',()=>{
  const r=meet({from:[0,-1],to:[0,1],speed:.14},{from:[0,1],to:[0,-1],speed:.14})
  assert.ok(r.nearest>.227,String(r.nearest))
  assert.ok(r.sides.every(s=>s>.05&&s<.35))
  for(const p of r.people)assert.ok(p.n.distanceTo(p.to)*R<.05)
})
test('a walker goes round someone standing still and reaches the mark',()=>{
  const r=meet({from:[.02,-1],to:[0,1],speed:.2},{from:[0,0],to:[0,0],speed:0})
  assert.ok(r.nearest>.227,String(r.nearest))
  assert.ok(r.people[0].n.distanceTo(r.people[0].to)*R<.05)
})
test('a faster walker passes a slower one, and a runner coming in is avoided',()=>{
  assert.ok(meet({from:[0,-1],to:[0,2],speed:.28},{from:[0,-.4],to:[0,2.6],speed:.1},14).nearest>.227)
  const r=meet({from:[0,-.6],to:[0,1],speed:.14},{from:[.05,2],to:[.05,-2],speed:.6},6)
  assert.ok(r.nearest>.2,String(r.nearest))
})
test('a slightly faster follower drops back instead of pressing',()=>{
  const me={},h=new Vector3(0,0,1),slow={n:at(.02,.33),velocity:new Vector3(0,0,.12)}
  makeWay(me,at(0,0),h,.17,[slow],ok)
  assert.ok(me.wayBrake<1&&.17*me.wayBrake<.12)
  makeWay(me,at(0,0),h,.17,[{n:at(.02,.33),velocity:null}],ok)
  assert.equal(me.wayBrake,1)
})
test('someone standing on the leg becomes a box to route round, unless it is the mark',()=>{
  const o=[{n:at(.03,.6),velocity:null},{n:at(0,.9),velocity:new Vector3(.2,0,0)}]
  const boxes=standing({},at(0,0),at(0,1.4),o)
  assert.equal(boxes.length,1)
  const way=navRoute(at(0,0),at(0,1.4),{list:[],extra:boxes})
  assert.ok(way.length>1&&way.at(-1).distanceTo(at(0,1.4))<1e-9)
  let last=at(0,0)
  for(const p of way){for(let i=0;i<=20;i++)assert.ok(last.clone().lerp(p,i/20).normalize().distanceTo(o[0].n)*R>.226);last=p}
  assert.equal(standing({},at(0,0),at(.05,.7),o).length,0)
  assert.ok(occupied({},at(.1,.7),o)&&!occupied({},at(.4,.6),o)&&!occupied({},at(0,.9),o))
  // Already touching, at any angle: there is still a way round.
  for(let k=0;k<8;k++){
    const from=at(.23*Math.sin(k),.6-.23*Math.cos(k)),to=at(-1.2*Math.sin(k),.6+1.2*Math.cos(k))
    const out=navRoute(from,to,{list:[],extra:standing({},from,to,[{n:at(0,.6),velocity:null}])})
    assert.ok(out.length>1,String(k))
  }
})
test('the way round somebody never leaves dry ground, so on a bridge they wait',()=>{
  const nav=(a,b,extra)=>navRoute(a,b,{list:[],extra})
  const [a,b]=[crossing[1].n,crossing.at(-2).n],middle=a.clone().lerp(b,.5).normalize(),path=[b.clone()]
  assert.ok(!entersWater(a,b)&&a.distanceTo(b)*R>1)
  assert.equal(goRound({n:a},a,path,[{n:middle,velocity:null}],nav),true)
  assert.equal(path.length,1,'still along the boards')
  assert.equal(goRound({n:a},a,path,[],nav),false)
  // On the open road the same person is walked round.
  const from=pathDir(.6).normalize(),to=pathDir(.75).normalize(),road=[to.clone()]
  assert.equal(goRound({n:from},from,road,[{n:from.clone().lerp(to,.5).normalize(),velocity:null}],nav),false)
  assert.ok(road.length>1&&road.at(-1).distanceTo(to)<1e-9)
})
test('people already clear, behind, or beyond the mark are ignored',()=>{
  const me={},h=new Vector3(0,0,1)
  for(const o of [at(.5,.5),at(0,-.4),at(0,1.6)])assert.equal(makeWay(me,at(0,0),h,.14,[{n:o,velocity:null}],ok),0)
  assert.equal(makeWay(me,at(0,0),h,.14,[{n:at(0,.4),velocity:null}],ok,.1),0)
})
test('a wall on the right sends them left, and two walls leave it to the body check',()=>{
  const h=new Vector3(0,0,1),o=[{n:at(0,.4),velocity:null}]
  assert.ok(makeWay({},at(0,0),h,.14,o,ok)<0)
  assert.ok(makeWay({},at(0,0),h,.14,o,p=>p.x>0)>0)
  assert.equal(makeWay({},at(0,0),h,.14,o,()=>false),0)
})
test('a delayed clock walker returns at a brisk walk and never sprints',()=>{
  const p=at(0,0);let held=0
  for(let i=0;i<300;i++){
    const goal=at(0,.9),was=p.clone()
    if(catchUp(goal,p,.14,1/30))held++
    p.copy(goal)
    assert.ok(p.distanceTo(was)*R*30<=.14*1.6+1e-6)
  }
  assert.ok(held>10&&p.distanceTo(at(0,.9))*R<1e-6)
  const warp=at(0,3);assert.equal(catchUp(warp,p,.14,1/30),false)
})
test('the body store says who was touched',()=>{
  const w=makeActorSpace(R,true),p=at(0,-.4),q=at(0,0)
  w.place('a',p,.11);w.place('b',q,.11)
  assert.equal(w.touched('a'),null)
  p.copy(at(0,-.1));w.place('a',p,.11,null,false)
  assert.equal(w.touched('a'),'b')
  p.copy(at(0,-.6));w.place('a',p,.11,null,false)
  assert.equal(w.touched('a'),null)
})
test('a bump leans the way it was pushed, settles, and scales down for reduced motion',()=>{
  const peak=(x,z,reduced,force=1)=>{
    const b=makeBump(reduced),st={};bumped(st,x,z,force)
    let px=0,pz=0,last
    for(let i=0;i<240;i++){
      b.step(st,1/60)
      const B={};for(const k of ['chest','head','hips','upL','upR','foL','foR'])B[k]=new Bone()
      b.pose(B)
      if(i<14){px=Math.abs(B.chest.rotation.x)>Math.abs(px)?B.chest.rotation.x:px;pz=Math.abs(B.chest.rotation.z)>Math.abs(pz)?B.chest.rotation.z:pz}
      last=Math.abs(B.chest.rotation.x)+Math.abs(B.chest.rotation.z)
    }
    assert.ok(last<.01,String(last));assert.equal(b.surprise,0)
    return [px,pz]
  }
  const [f]=peak(0,1);assert.ok(f>.08&&f<.3,String(f))
  assert.ok(peak(0,-1)[0]<-.08&&peak(1,0)[1]<-.08)
  assert.ok(peak(0,1,true)[0]<f*.5&&peak(0,1,false,.2)[0]<f)
})
