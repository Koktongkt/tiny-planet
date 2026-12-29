// The view while she fishes: over her shoulder, with her and the float always both in frame. Loads with the fishing
// session, which hands it to the follow camera in App.jsx as `cast.view`.
// yaw: degrees round from straight behind her; negative is the side of the hand that winds. up: how steeply it looks
// down. The first view with clear ground, and nothing between it and the float, is used. Yaws stop at 80 because the
// player pulls left and right as seen on screen, so the camera must stay behind her.
import * as THREE from 'three'
import {R,height} from '../world.js'
import {solidNear} from './fishingScenery.js'

const YAWS=[-54,-42,-66,-30,48,36,62,-16,20,-80,78],UPS=[.5,.68,.88,1.1,1.3,1.44],NEAR=[1,.72]
// KT picked these from a ladder on 29 December 2026 ("C: more"). The view rises and looks out past the
// float, so the water fills the frame rather than the bank behind her.
const BACK=1.1,OUT=.26,LIFT=.16,ROOM=.2
const MIN=1.75,MAX=4.1,FIGHT=4.75,WIDE=.74,TALL=.6
const VIEWS=NEAR.flatMap(near=>UPS.flatMap(up=>YAWS.map(yaw=>({yaw:yaw*Math.PI/180,up:Math.min(1.5,up+LIFT),near}))))

// P: her world frame (wPos, wUp, wFwd). world: the planet group. walls: the camera's usual blockers.
export function makeFishingCamera({P,world,walls}){
  const ray=new THREE.Raycaster(),V=()=>new THREE.Vector3()
  const float=V(),at=V(),mid=V(),back=V(),right=V(),over=V(),probe=V(),from=V(),eye=V(),goal=V(),toward=V(),ahead=V()
  let pick=VIEWS[0],dist=0,best=9,tried=0,near=null,started=false,age=0,looks=0,aimed=null,most=MAX

  function aim(view){
    back.crossVectors(P.wUp,ahead).multiplyScalar(-Math.sin(view.yaw)).addScaledVector(ahead,-Math.cos(view.yaw))
      .multiplyScalar(Math.cos(view.up)).addScaledVector(P.wUp,Math.sin(view.up))
    right.crossVectors(P.wUp,back).normalize();over.crossVectors(back,right)
  }
  // How far back the camera must be for a point beside `mid` to stay inside the frame.
  function reach(camera,point,pad){
    const tall=Math.tan(camera.fov*Math.PI/360),wide=tall*camera.aspect
    toward.copy(point).sub(mid)
    return toward.dot(back)+Math.max((Math.abs(toward.dot(right))+pad)/(wide*WIDE),(Math.abs(toward.dot(over))+pad)/(tall*TALL))
  }
  function frame(camera,view){
    aim(view)
    mid.copy(P.wPos).addScaledVector(P.wUp,.2).lerp(float,.5)
    const drop=-toward.copy(float).sub(P.wPos).dot(P.wUp) // from a high bank, look lower: the float stays above the wheel
    if(drop>.3)mid.lerp(float,Math.min(.45,(drop-.3)*.5))
    mid.addScaledVector(toward.copy(back).addScaledVector(P.wUp,-back.dot(P.wUp)).normalize(),-OUT)
    const her=Math.max(reach(camera,probe.copy(P.wPos).addScaledVector(P.wUp,.42),ROOM),reach(camera,P.wPos,ROOM))
    return THREE.MathUtils.clamp(Math.max(her,reach(camera,float,.22)),MIN,most)*view.near*BACK
  }
  // Gathered once when the cast starts. She herself, her rod and her pet never count.
  const scenery=()=>[...walls,...solidNear(world,mid,MAX).filter(s=>!(s.radius<.5&&s.center.distanceTo(P.wPos)<.55)).map(s=>s.o)]
  function hidden(){
    for(let t=.05;t<=1;t+=.08){
      world.worldToLocal(probe.copy(from).lerp(eye,t))
      if(probe.length()-R-height(probe.normalize())<.02)return true
    }
    toward.copy(eye).sub(from);ray.far=toward.length()+.1;ray.set(from,toward.normalize())
    return ray.intersectObjects(near,false).length>0
  }
  // One view is tried per frame while she gets ready, best kept so far, so a cluttered shore never stalls the game.
  function search(camera){
    if(tried>=VIEWS.length)return
    if(!near){mid.copy(float);near=scenery();return}
    const view=VIEWS[tried++]
    eye.copy(mid);const d=frame(camera,view);eye.copy(mid).addScaledVector(back,d)
    const bad=rate(best)
    if(bad<best){best=bad;pick=view}
    if(!bad||tried>=VIEWS.length){tried=VIEWS.length;near=null}
  }
  // The fish matters most, then the water she draws it through, then she herself. `eye` is where the camera would be.
  function rate(limit){
    let bad=0
    from.copy(float).addScaledVector(P.wUp,.05);if(hidden())bad=4
    if(bad<limit){from.copy(float).lerp(P.wPos,.35).addScaledVector(P.wUp,.08);if(hidden())bad+=2}
    if(bad<limit){from.copy(P.wPos).addScaledVector(P.wUp,.3);if(hidden())bad+=1}
    return bad
  }
  // Scenery behind the old view may only have been drawn once the camera came round, so look again when it has.
  function check(){
    near=scenery();eye.copy(goal)
    const bad=rate(9)
    if(bad>best){best=bad;tried=0}else near=null
  }
  return {
    goal,mid,
    get clear(){return best===0},
    get yaw(){return pick.yaw},
    get rating(){return {best,yaw:Math.round(pick.yaw*57.3),up:pick.up,near:pick.near,done:tried>=VIEWS.length}},
    step(camera,cast,dt){
      const spot=cast.target
      most=cast.reel?.state==='reel'?FIGHT:MAX // a fish on the line swims wide: on a phone, ease back so she stays in frame
      at.copy(spot.n).multiplyScalar(spot.surface??spot.pos.length()).applyMatrix4(world.matrixWorld)
      if(cast.floatAt)at.lerp(cast.floatAt,.6) // it leans after the fish on a run
      if(spot!==aimed){aimed=spot;age=looks=0} // her throw moved the float
      // Behind the way she casts. In a boat she is still turning to it (`facing`), and the views are picked meanwhile.
      if(cast.facing){toward.copy(cast.facing).transformDirection(world.matrixWorld);if(started)ahead.lerp(toward,Math.min(1,dt*3)).normalize();else ahead.copy(toward)}
      else ahead.copy(P.wFwd)
      if(!started){started=true;float.copy(at);dist=frame(camera,pick)}
      search(camera)
      float.lerp(at,Math.min(1,dt*2))
      dist+=(frame(camera,pick)-dist)*Math.min(1,dt*1.5)
      goal.copy(mid).addScaledVector(back,dist)
      age+=dt
      if(looks<2&&tried>=VIEWS.length&&age>1.2+looks*1.5){looks++;check()}
    },
  }
}
