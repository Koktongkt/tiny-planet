// The Keeper's Peak shelf: the court and upstream bank slabs, trimmed by the carved approach steps.
// Built once and shared by the court render (KeeperCourt.jsx) and the walkable floor (keeperFloor.js).
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { R, naturalHeight as height } from '../world.js'
import { mulberry32 } from './scatter.js'
import { riverDir, riverHalf } from './river.js'
import { summit } from './keeperLayout.js'
import { COURT_RAISE } from './keeperTrail.js'
import { ledge } from './cliffLedge.js'
import { approachSteps, wholeSlabs } from './keeperSteps.js'

// Court furniture in the shelf's frame: [x, z, yaw, scale, collision radius]
export const SHRINE_AT=[0,-.20,0,1.32,.30]
export const GATE_AT=[0,.86,0,2.5] // on the shrine's axis, facing the same way, over the top of the stairs
export const GATE_POST=.178 // each post's offset across the gate, before the gate's scale
// The draft court dressing (KeeperAssets.jsx): [x, z, yaw]
export const LANTERNS_AT=[[-.91,.02,Math.PI/2],[.92,.02,-Math.PI/2]] // between the ruins down each side, facing in across the court
export const GUARDIANS_AT=[[-.43,.13,0],[.43,.13,0]] // facing out toward the gate, the same way as the shrine
export const OFFERING_AT=[0,.19]
export const PATH_STONES=[[0,.97],[.02,.82],[-.01,.28]]
export const RUINS_AT=[[-.90,-.68,.5],[.92,-.66,-.7],[-.91,.72,1.9],[.93,.69,-1.4]]
let shelf
export function courtShelf(){
  if(shelf)return shelf
  const forward=riverDir(0).clone().projectOnPlane(summit).normalize()
  const right=summit.clone().cross(forward)
  const q=new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(right,summit,forward))
  const origin=summit.clone().multiplyScalar(R+height(summit)),inverse=q.clone().invert()
  function groundY(x,z){
    const n=new THREE.Vector3(x,0,z).applyQuaternion(q).add(origin).normalize()
    return n.multiplyScalar(R+height(n)).sub(origin).applyQuaternion(inverse).y
  }
  const rng=mulberry32(871),parts=[],meta=[]
  function add(x,z,w,d,h,lift,bankSlope=0){
    const y=groundY(x,z)+lift-h
    meta.push({x,y,z,h,i:parts.length,slope:bankSlope,bank:bankSlope>0})
    parts.push(ledge([x,y,z,w,d,h],parts.length,rng,origin,q,bankSlope))
  }
  // The court stands proud of the dome on every side, a rock wall she cannot step up; only the carved
  // approach reaches it (keeperFloor.js). The slab bottoms still reach down to the grass.
  add(0,-.1,1.55,1.53,.52+COURT_RAISE,.057+COURT_RAISE)
  for(const [x,z,w,d] of [[-1,-.32,.82,1.08],[.95,-.36,.80,1.10],[-.8,.83,.82,.91],[.84,.93,.85,.86],[0,1.38,.92,.75]])
    add(x,z,w,d,.46+COURT_RAISE,.055+COURT_RAISE)
  // Broad upstream shelves overlap along the flow. The last pair sits
  // behind the waterfall shoulders, with the left shelf projecting farther.
  const bankSlabs=[
    [-1,.009,1.03,.94,.58],[1,.002,1.02,.98,.56],
    [-1,.045,1.22,1.07,.64],[1,.039,1.14,1.04,.62],
    [-1,.083,1.32,1.07,.68],[1,.077,1.27,1.05,.66],
  ]
  for(const [sign,u,width,depth,thickness] of bankSlabs){
    const n=riverDir(u),side=n.clone().cross(riverDir(u+.001).sub(n)).normalize()
    const p=n.clone().multiplyScalar(R+height(n))
      .addScaledVector(side,sign*(riverHalf(u)+width*.65))
      .sub(origin).applyQuaternion(inverse)
    const slope=(groundY(p.x,p.z-.2)-groundY(p.x,p.z+.2))/.4
    add(p.x,p.z,width,depth,thickness,.14,Math.max(.18,Math.min(.42,slope)))
  }
  const toWorld=new THREE.Matrix4().compose(origin,q,new THREE.Vector3(1,1,1))
  const whole=wholeSlabs(parts,meta,(size,i,seed,slope,axes)=>ledge(size,i,mulberry32(seed),origin,q,slope,true,axes))
  const {bed,rock,treads,edges,plants,ink}=approachSteps(whole,toWorld)
  const mesh=new THREE.Mesh(bed),ray=new THREE.Raycaster()
  function floorY(x,z){
    ray.set(new THREE.Vector3(x,3,z),new THREE.Vector3(0,-1,0))
    return ray.intersectObject(mesh,false)[0]?.point.y??groundY(x,z)
  }
  const steps=mergeGeometries([treads,edges])
  const world=bed.clone().applyQuaternion(q).translate(...origin.toArray())
  shelf={bed:rock,steps,treads,edges,plants,ink,world,origin,q,toWorld,floorY,groundY};return shelf
}
