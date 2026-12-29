// The solid scenery round a cast. Shared by the fishing camera and the check for open water.
import * as THREE from 'three'
import {R} from '../world.js'

const ball=new THREE.Sphere(),ray=new THREE.Raycaster(),up=new THREE.Vector3(),top=new THREE.Vector3()

// Water, ink hulls and glows never count, nor anything smaller than `least`. `at`: world space.
export function solidNear(world,at,reach,least=.08){
  const list=[]
  world.parent.traverseVisible(o=>{
    if(!o.isMesh||o.isSkinnedMesh||!o.geometry?.attributes.position)return
    const m=Array.isArray(o.material)?o.material[0]:o.material
    if(!m||m.transparent||m.side===THREE.BackSide||m.isShaderMaterial||m.depthWrite===false)return
    if(o.isInstancedMesh){if(!o.boundingSphere)o.computeBoundingSphere();ball.copy(o.boundingSphere)}
    else{if(!o.geometry.boundingSphere)o.geometry.computeBoundingSphere();ball.copy(o.geometry.boundingSphere)}
    ball.applyMatrix4(o.matrixWorld)
    if(ball.radius<least||ball.radius>R*.8||ball.center.distanceTo(at)>ball.radius+reach)return
    list.push({o,center:ball.center.clone(),radius:ball.radius})
  })
  return list
}
// The scenery round her, gathered once for each place she stands: aiming asks about many casts from the same spot.
const round={at:new THREE.Vector3(),when:-1e9,world:null,list:[]},from=new THREE.Vector3(),mid=new THREE.Vector3()
const REACH=2.6,KEEP=4000
function sceneryRound(world,at){
  const now=performance.now()
  if(round.world!==world||now-round.when>KEEP||round.at.distanceTo(at)>.05){round.world=world;round.when=now;round.at.copy(at);
    round.list=solidNear(world,at,REACH,.2).filter(s=>!(s.radius<.5&&s.center.distanceTo(at)<.55))} // never she herself
  return round.list
}
/** Forget it, so nothing keeps scenery that has been unloaded. */
export function forgetScenery(){round.world=null;round.list=[]}
const hits=[]
function blocked(list,a,to,room){
  ray.near=0;ray.far=to.distanceTo(a)-room;ray.set(a,mid.copy(to).sub(a).normalize())
  hits.length=0
  for(const s of list)if(ray.ray.distanceSqToPoint(s.center)<=s.radius*s.radius){ray.intersectObject(s.o,false,hits);if(hits.length)return true}
  return false
}
// False where a cast would land inside a rock or under a bridge, or where something tall stands between her rod and the
// water. Lily pads, low rocks on the bank and leaves high overhead are fine.
const LOW=.1,HIGH=.7,ROD=.5
export function openWater(world,spot){
  up.copy(spot.n).transformDirection(world.matrixWorld)
  const surface=spot.surface??spot.pos.length()
  top.copy(spot.n).multiplyScalar(surface).applyMatrix4(world.matrixWorld)
  from.copy(spot.standPos??spot.pos).applyMatrix4(world.matrixWorld)
  const list=sceneryRound(world,from)
  if(spot.standPos){
    from.addScaledVector(mid.copy(spot.stand).transformDirection(world.matrixWorld),ROD);top.addScaledVector(up,LOW)
    if(blocked(list,from,top,.05))return false
    top.addScaledVector(up,-LOW)
  }
  from.copy(top).addScaledVector(up,HIGH);top.addScaledVector(up,LOW)
  return !blocked(list,from,top,0)
}
