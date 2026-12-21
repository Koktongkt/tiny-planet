import assert from 'node:assert/strict'
import test from 'node:test'
import {Object3D,Vector3} from 'three'
import {BRIDGES,R,guideBridge,height,bridgeLift,deckHeight} from '../../src/world.js'
import {rowboatScale,waterRadius,landing,forward,board,canBoard,canLand,launch,lake,oarPose} from '../../src/world/lakeRide.js'
import {pierLift} from '../../src/world/walkDeck.js'
import {fieldPlan} from '../../src/world/lakeField.js'
import {fieldRoute} from '../../src/npc/fieldRoute.js'
import {entersWater} from '../../src/world/playerWater.js'
import {cartTraffic} from '../../src/npc/traffic.js'
import {makeActorSpace} from '../../src/physics/actorSpace.js'

test('both rails guide a diagonal walk onto the raised boards throughout the arch',()=>{
  const b=BRIDGES[1],base=R+height(b.c)
  for(const sign of [-1,1])for(let j=-60;j<=60;j++){
    const z=j/100
    const p=b.c.clone().multiplyScalar(base+deckHeight(b,z)+.0105).addScaledVector(b.tan,z).addScaledVector(b.side,sign*.25).normalize()
    guideBridge(p)
    const radius=R+height(p)+bridgeLift(p)
    assert.ok(Math.abs(radius*p.dot(b.side))<.18)
    assert.ok(Math.abs(radius*p.dot(b.c)-base-deckHeight(b,z)-.0105)<.001)
  }
})
test('boarding requires looking at the boat on the platform and landing requires returning',()=>{
  const p={n:landing.clone(),face:forward.clone().negate(),fwd:forward.clone(),h:pierLift(landing)}
  assert.ok(!canBoard(p))
  p.face.copy(forward)
  assert.ok(canBoard(p))
  p.n.addScaledVector(forward,-.25/R).normalize()
  assert.ok(!canBoard(p))
  p.n.copy(landing)
  board(p,true)
  assert.ok(!canLand(p))
  for(let i=0;i<35;i++)p.rowing.step(.025,null)
  p.n.copy(lake)
  assert.ok(!canLand(p))
  p.n.copy(launch)
  assert.ok(canLand(p))
})
test('the blades sweep aft below water, then forward above water',()=>{
  const at=phase=>oarPose({},{castOff:1,fold:0,phase,power:1})
  const bladeY=t=>.182-.394*Math.sin(at(t).dip)
  assert.ok(at(.1).swing>at(-.1).swing && bladeY(0)<-.04)
  assert.ok(at(Math.PI+.1).swing<at(Math.PI-.1).swing && bladeY(Math.PI)>.09)
})
test('the compact skiff keeps mirrored blade contact and the original seat height',()=>{
  const hull=new Object3D(),blade=new Object3D()
  hull.scale.set(rowboatScale,1,rowboatScale)
  hull.position.y=waterRadius
  hull.add(blade)
  assert.ok(Math.abs(hull.localToWorld(new Vector3(0,.135,0)).length()-waterRadius-.135)<1e-6)
  for(const side of [-1,1]){
    blade.position.set(side*.163,.182,.063)
    blade.scale.x=side
    for(const phase of [0,Math.PI]){
      const {swing,dip}=oarPose({},{castOff:1,fold:0,phase,power:1})
      blade.rotation.set(0,side*swing,-side*dip)
      const tip=blade.localToWorld(new Vector3(.386,0,0))
      assert.ok(side*tip.x>.30&&side*tip.x<.46)
      assert.ok(phase===0?tip.length()<waterRadius-.035:tip.length()>waterRadius+.09)
    }
  }
})
test('all twelve directed Hoshino shift changes stay dry, including skipped periods',()=>{
  const stops=Object.values(fieldPlan())
  for(const a of stops)for(const b of stops)if(a!==b){
    let last=a.n
    for(const n of fieldRoute(a.n,b.n,(_,to)=>[to])){
      assert.ok(!entersWater(last,n))
      last=n
    }
    assert.ok(last.angleTo(b.n)<1e-6)
  }
})
test('Oharu yields on the open side of the cart and both walkers finish',()=>{
  for(const sign of [-1,1]){
    const point=x=>new Vector3(x,R,0).normalize()
    const walkers=[-1,1].map((x,i)=>({n:point(x),goal:point(-x),ready:true,st:{cart:i?null:'push',move:1}}))
    const world=makeActorSpace(R,true)
    for(const w of walkers)world.place(w,w.n,.113)
    for(let i=0;i<400;i++)for(const w of walkers){
      const dir=w.goal.clone().sub(w.n)
      if(dir.length()*R<.01)continue
      const next=w.n.clone().addScaledVector(dir.normalize(),.008/R).normalize()
      const valid=p=>p.z*sign>=-1e-9
      cartTraffic(w,next,dir,walkers,valid,.03)
      world.place(w,next,.113,valid)
      w.n.copy(next)
      const [a,b]=walkers
      assert.ok(a.n.distanceTo(b.n)*R>.2259)
      if((b.n.x-a.n.x)*R>.16 && (b.n.x-a.n.x)*R<.66)assert.ok(b.n.z*sign*R>.30)
    }
    for(const w of walkers)assert.ok(w.n.distanceTo(w.goal)*R<.01)
  }
})
