import { approachSteps } from './world/keeperStepDraft.js'
import React, { useMemo } from 'react'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { R,naturalHeight as height } from './world.js'
import { toon } from './common.jsx'
import { mkOutline } from './props/kit.js'
import { mulberry32 } from './world/scatter.js'
import { riverDir,riverHalf } from './world/river.js'
import { summit } from './world/keeperLayout.js'
import { ledge } from './world/cliffLedge.js'
import { rockWaterline } from './world/keeperWaterline.js'
import { stoneGeometry } from './world/keeperStone.js'
import { KeeperShrine,KeeperGate,KeeperRuin } from './KeeperAssets.jsx'

const stone=toon('#ffffff',{vertexColors:true,side:THREE.DoubleSide}),ink=mkOutline()
let shelf
function courtShelf(){
  if(shelf)return shelf
  const forward=riverDir(0).clone().projectOnPlane(summit).normalize()
  const right=summit.clone().cross(forward)
  const q=new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(right,summit,forward))
  const origin=summit.clone().multiplyScalar(R+height(summit)),inverse=q.clone().invert()
  function groundY(x,z){
    const n=new THREE.Vector3(x,0,z).applyQuaternion(q).add(origin).normalize()
    return n.multiplyScalar(R+height(n)).sub(origin).applyQuaternion(inverse).y
  }
  const rng=mulberry32(871),parts=[]
  function add(x,z,w,d,h,lift,bankSlope=0){
    parts.push(ledge([x,groundY(x,z)+lift-h,z,w,d,h],parts.length,rng,origin,q,bankSlope))
  }
  add(0,-.1,1.55,1.53,.52,.057)
  for(const [x,z,w,d] of [[-1,-.32,.82,1.08],[.95,-.36,.80,1.10],[-.8,.83,.82,.91],[.84,.93,.85,.86],[0,1.38,.92,.75]])
    add(x,z,w,d,.46,.055)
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
  const bed=mergeGeometries(parts)
  const world=bed.clone().applyQuaternion(q).translate(...origin.toArray())
  const mesh=new THREE.Mesh(bed,stone),ray=new THREE.Raycaster()
  function floorY(x,z){
    ray.set(new THREE.Vector3(x,3,z),new THREE.Vector3(0,-1,0))
    return ray.intersectObject(mesh,false)[0]?.point.y??groundY(x,z)
  }
  const {rock,steps}=approachSteps(bed,floorY)
  shelf={bed:rock,steps,world,origin,q,floorY};return shelf
}
// Each row follows the two wave crests. The dark bevel is below the floor.
function carvedFloor(floorY){
  return stoneGeometry(tri=>{
    const rows=[]
    for(let i=0;i<=36;i++){
      const x=(i/36-.5)*.86,w=.041*Math.sin(6*x), taper=Math.sin(Math.PI*i/36)
      const profile=[[-.20,0],[-.065+w,0],[-.052+w,-.016],[-.039+w,0],[.015+w,0],[.028+w,-.016],[.041+w,0],[.18,0]]
      rows.push(profile.map(([offset,cut])=>{
        const z=.54+offset*(.42+.58*taper)
        const edge=Math.min(taper,Math.min(offset+.20,.18-offset)*20)
        return [x,floorY(x,z)-.002+.026*edge+cut*taper,z]
      }))
    }
    for(let i=1;i<rows.length;i++)for(let j=1;j<rows[i].length;j++){
      const a=rows[i-1],b=rows[i],col=[2,5].includes(j)?'#776f5f':'#a7a394'
      tri(a[j-1],a[j],b[j],col);tri(a[j-1],b[j],b[j-1],col)
    }
  })
}
export function KeeperCourt(){
  const {bed,steps,origin,q,floorY}=courtShelf()
  const floor=useMemo(()=>carvedFloor(floorY),[floorY])
  return <group position={origin} quaternion={q}>
    <mesh geometry={bed} material={stone}/><mesh geometry={bed} material={ink}/>
    <mesh geometry={steps} material={stone}/><mesh geometry={floor} material={stone}/>
    <group position={[0,floorY(0,-.20)-.009,-.20]} scale={1.32}><KeeperShrine/></group>
    <group position={[-.20,floorY(-.20,.86)-.01,.86]} rotation={[0,-.17,0]} scale={1.95}><KeeperGate/></group>
    {[[-.90,-.68,.5],[.92,-.66,-.7],[-.91,.72,1.9],[.93,.69,-1.4]].map(([x,z,a])=>
      <group key={x} position={[x,floorY(x,z)-.015,z]} rotation={[.03,a,.06]}><KeeperRuin/></group>)}
  </group>
}
export function KeeperWaterline({water}){
  const g=useMemo(()=>rockWaterline(courtShelf().world,water),[water])
  return <mesh geometry={g} renderOrder={2}><meshBasicMaterial color="#584637" side={THREE.DoubleSide} /></mesh>
}
