import * as floor from '../../src/world/keeperFloor.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {R,zv,ZONES,BRIDGES} from '../../src/world.js'
import {addBlockers,clearBlockers,insideBlocker} from '../../src/world/blockers.js'
import {playerWalk} from '../../src/world/playerWalk.js'
import {wet,entersWater} from '../../src/world/playerWater.js'
import {pondBank,pondForward} from '../../src/world/bakeryPondSite.js'
import {hutPoint,crossesHut} from '../../src/world/farmHut.js'
import {onHouse} from '../../src/world/village.js'
import {GATE_POINTS} from '../../src/home/fence.js'
import {inYard} from '../../src/home/fenceWorld.js'
import {roomWalk} from '../../src/physics/roomWalk.js'

const centre=zv(ZONES.meadow)
const forward=new Vector3(1,0,0).projectOnPlane(centre).normalize(),side=centre.clone().cross(forward)
const at=(x,z)=>centre.clone().addScaledVector(side,x/R).addScaledVector(forward,z/R).normalize()
function walker(n,target=null){
  const walk=playerWalk(),p={n,target,h:0}
  const step=(heading,s=.015,open=true,steer=true)=>{
    const prev=n.clone()
    p.n.addScaledVector(heading.clone().projectOnPlane(prev).normalize(),s/R).normalize()
    walk.move(prev,p,open,floor,steer)
    walk.finished(p,1/60)
    assert.ok(!entersWater(prev,n))
    assert.ok(!crossesHut(prev,n,.1))
    assert.ok(Math.abs(n.length()-1)<1e-10)
    return prev.distanceTo(n)*R
  }
  return {p,step}
}

for(const [name,b] of [['trunk',{r:.25/R}],['stall',{hw:.48,hd:.3,fwd:forward}],['rotated cart',{hw:.48,hd:.3,fwd:forward.clone().applyAxisAngle(centre,.75)}]]){
  test(name+' can be passed head on, diagonally and by tapping beyond it',t=>{
    addBlockers(name,[{...b,n:centre}])
    t.after(()=>clearBlockers(name))
    for(const stride of [.014,.055])for(const tap of [true,false])for(const x of [0,-.09,.09]){
      const goal=at(0,.65),n=at(x,-.65)
      const {p,step}=walker(n,tap?goal:null)
      const dir=goal.clone().projectOnPlane(n).normalize()
      for(let frame=0;frame<260;frame++){
        if(tap?n.distanceTo(goal)*R<.06:n.dot(forward)*R>.6)break
        const travel=step(tap?goal:dir,stride)
        assert.ok(travel<=stride+1e-6)
        assert.equal(insideBlocker(n,{who:'player'}),null)
        if(tap)assert.equal(p.target,goal)
      }
      assert.ok(tap?n.distanceTo(goal)*R<.06:n.dot(forward)*R>.6)
    }
  })
}
test('an unreachable tap ends, stopping never nudges her and walking out of an overlap works',t=>{
  addBlockers('stone',[{n:centre,r:.25/R}])
  t.after(()=>clearBlockers('stone'))
  const n=at(0,-.26),{p,step}=walker(n,centre)
  assert.equal(step(forward,.02,true,false),0)
  for(let i=0;i<230&&p.target;i++)step(centre)
  assert.equal(p.target,null)
  n.copy(at(0,-.18))
  for(let i=0;i<10;i++)step(forward.clone().negate())
  assert.equal(insideBlocker(n),null)
})
test('closed gate stays solid, open gate admits the same walk',()=>{
  const goal=onHouse(0,...GATE_POINTS.out)
  for(const open of [false,true]){
    const n=onHouse(0,...GATE_POINTS.in),{step}=walker(n)
    const dir=goal.clone().projectOnPlane(n)
    for(let i=0;i<40;i++)step(dir,.016,open)
    assert.equal(inYard(n),!open)
  }
})
test('walk round the real farm hut, follow a pond bank and walk diagonally along bridge rails',()=>{
  const hut=hutPoint(0,.46),bank=pondBank.clone().addScaledVector(pondForward,.53/R).normalize()
  for(const [n,goal] of [[hut,hutPoint(0,-.55)],[bank,pondBank.clone().addScaledVector(pondForward,-.6/R).normalize()]]){
    const {step}=walker(n,goal)
    for(let j=0;j<300&&n.distanceTo(goal)*R>.05;j++)step(goal)
    assert.ok(n.distanceTo(goal)*R<.05)
    assert.ok(!wet(n))
  }
  for(const b of BRIDGES.filter(b=>b.halfWidth>.13)){
    const n=b.c.clone(),{step}=walker(n)
    const dir=b.tan.clone().addScaledVector(b.side,.8)
    for(let j=0;j<80&&n.dot(b.tan)*R<b.L*.4;j++){
      step(dir,.035)
      assert.ok(Math.abs(n.dot(b.side))*R<=b.halfWidth-.071)
    }
    assert.ok(n.dot(b.tan)*R>=b.L*.4)
  }
})
test('manual indoor steps pass a cabinet without moving an idle player',()=>{
  const move=roomWalk(p=>{if(Math.abs(p.x)<.25&&p.z>0&&p.z<.25)p.z=0})
  const p={x:0,z:0,yaw:0}
  move(p,0,false)
  assert.equal(p.x,0)
  for(let i=0;i<100;i++)move(p,.012,true)
  assert.ok(p.z>.4&&p.x>=.25)
})
