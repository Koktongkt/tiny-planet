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
// False where a cast would land inside a rock or under a bridge. Lily pads and leaves high overhead are fine.
const LOW=.1,HIGH=.7
export function openWater(world,spot){
  up.copy(spot.n).transformDirection(world.matrixWorld)
  const surface=spot.surface??spot.pos.length()
  top.copy(spot.n).multiplyScalar(surface).applyMatrix4(world.matrixWorld)
  const near=solidNear(world,top,HIGH,.2).map(s=>s.o)
  ray.set(top.addScaledVector(up,HIGH),up.negate());ray.far=HIGH-LOW
  return !ray.intersectObjects(near,false).length
}
