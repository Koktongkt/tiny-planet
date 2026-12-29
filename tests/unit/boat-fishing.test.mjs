// node --test tests/unit/boat-fishing.test.mjs — from a boat she fishes over the side, and nothing crosses the hull
import './_dom-stub.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {castSite,aimCast,castAt} from '../../src/game/castSites.js'
import {board,launch,lake} from '../../src/world/lakeRide.js'
import {seaRide} from '../../src/world/seaRide.js'
import {vessel,turnAside,faceBow} from '../../src/world/boatTurn.js'
import {R} from '../../src/world.js'

const dt=1/60
// Half beam, and how far the bow and stern reach from her seat (rowboat at 0.8 scale; she sits aft in the skiff).
const HULL={row:{beam:.172,bow:.33,stern:.33},sail:{beam:.224,bow:.70,stern:.19}}
const row=()=>{const p={n:launch.clone(),fwd:new Vector3(),face:new Vector3(),h:0};board(p);p.n.copy(launch).lerp(lake,.45).normalize();p.fwd.projectOnPlane(p.n).normalize();return p}
const sail=(x=-4.63,z=4.62)=>{const ride=seaRide({},()=>{}),p={n:new Vector3(0,1,0),fwd:new Vector3(1,0,0),h:0,sailing:true,skiff:ride.p,harbour:ride};Object.assign(ride.p,{mode:'helm',x,z,h:-1.85,v:0,yaw:0});ride.step(p,dt,0,0);return p}
const frame=(p,n)=>{const f=p.fwd.clone(),s=p.n.clone().cross(f),d=n.clone().sub(p.n).multiplyScalar(R);return [d.dot(s),d.dot(f)]}
// How far out from the hull a point is, 0 or less when it lies inside.
const clear=(h,[x,z])=>Math.max(Math.abs(x)-h.beam,z-h.bow,-z-h.stern)

for(const [name,make] of [['row',row],['sail',sail]]){
  test(name+': every cast lands clear of the boat, and so does the fish wound all the way in',()=>{
    const p=make(),h=HULL[name],spot=castSite(p);assert.ok(spot?.boat)
    for(const power of [0,.25,.5,.75,1])for(const side of [-1,-.5,0,.5,1]){
      const cast=aimCast(p,spot,power,side);assert.ok(cast,name+power+side)
      const at=frame(p,cast.n),far=Math.hypot(...at)
      // Wound in, it comes to .34 from her along the same line (art/chibi/fishing.js), and may swing .18 to either side.
      for(let k=.34;k<=far;k+=.05){const q=at.map(v=>v*k/far);assert.ok(clear(h,q)>.05,name+' '+power+' '+side+' at '+k.toFixed(2)+' '+q.map(v=>v.toFixed(2)))}
      assert.ok(Math.abs(at[0])>Math.abs(at[1]),'over the side, not the bow')
    }
  })
  test(name+': she turns, the hull does not, and she faces the bow again before the boat moves off',()=>{
    const p=make(),boat=vessel(p),bow=p.fwd.clone(),spot=castSite(p),at=p.n.clone()
    const tick=(t=0,s=0)=>name==='row'?p.rowing.step(dt,t?bow:null):p.harbour.step(p,dt,t,s)
    turnAside(p);p.fwd.copy(spot.n).sub(p.n).projectOnPlane(p.n).normalize()
    if(name==='sail')for(let i=0;i<60;i++)tick()
    assert.ok(p.fwd.angleTo(boat.bow)>1.2&&boat.bow.angleTo(bow)<.02)
    assert.ok(p.n.distanceTo(at)*R<.02)
    faceBow(p);assert.equal(castSite(p),undefined)
    for(let i=0;i<120;i++)tick()
    assert.equal(boat.bow,null);assert.ok(p.fwd.angleTo(bow)<.02);assert.ok(castSite(p))
    if(name==='row'){for(let i=0;i<60;i++)tick(1);assert.ok(p.n.distanceTo(at)*R>.2,'rows on')}
  })
}
test('with land on one side she fishes over the other',()=>{
  let one=0
  for(let x=-7;x<-1;x+=.25)for(let z=1;z<6;z+=.25){
    const p=sail(x,z),s=p.n.clone().cross(p.fwd),out=k=>castAt(p,p.n.clone().addScaledVector(s,k*.91/R).normalize())
    const a=!!out(1),b=!!out(-1);if(a===b)continue
    one++;const spot=castSite(p);assert.ok(spot);assert.ok(castAt(p,spot.n));assert.ok(clear(HULL.sail,frame(p,spot.n))>.3)
  }
  assert.ok(one>0,'no such place tried')
})
