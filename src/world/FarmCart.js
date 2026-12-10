// Sachi's rice cart: the village hand trolley (world/trolley.js, the same one the player pushes from the gate) with
// straw rice bales (tawara) on its deck in place of the delivery crate. The same cart stands parked in the farm yard
// (world/RiceCrop.jsx) or rolls in front of her (world/CartRig.jsx).
// Local frame: y up, +z the way it rolls, origin on the ground under the trolley; the push sticks point back (-z),
// toward her. It pivots about its axle like the gate trolley: parked it rests on its legs with the sticks up
// (CART_PARKED), and to push she brings the sticks down to her hands (CART_PUSH) and the legs fold off the ground.
import * as THREE from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {toon} from '../common.jsx'
import {buildTrolley, tiltForGrip, TROLLEY} from './trolley.js'

const straw='#dcc07c', strawDark='#b9974f', rope='#8a6a3c'
export const cartMaterial=toon('#ffffff',{vertexColors:true})
export const CART_PARKED=TROLLEY.parked
export const CART_PUSH_HEIGHT=.24 // the push sticks' height: a little below the elbows, arms a touch bent
export const CART_PUSH=tiltForGrip(CART_PUSH_HEIGHT)
// Her hands rest on top of the push sticks (a stick is a .019 capsule, her hand about .016 across the knuckles), not
// on their axis, where the stick swallowed them. Measured in the stick's frame, so it follows the tilt.
export const CART_GRIP_ON_TOP=.031

function tint(g,colour){
  g=g.index?g.toNonIndexed():g
  const c=new THREE.Color(colour),n=g.attributes.position.count,a=new Float32Array(n*3)
  for(let i=0;i<n;i++)c.toArray(a,i*3)
  g.setAttribute('color',new THREE.BufferAttribute(a,3)); g.deleteAttribute('uv')
  return g
}
const rod=(r,len,x,y,z,colour,rx=0,ry=0,rz=0,seg=6)=>tint(new THREE.CylinderGeometry(r,r,len,seg).rotateX(rx).rotateY(ry).rotateZ(rz).translate(x,y,z),colour)

// One tawara: a straw drum lying along x, bound with three ropes, with the round straw lids at its ends.
export function baleGeo(r=.034,len=.096){
  const parts=[rod(r,len,0,0,0,straw,0,0,Math.PI/2,10)]
  for(const x of [-.30,0,.30])parts.push(rod(r*1.07,.007,x*len,0,0,rope,0,0,Math.PI/2,10))
  for(const s of [-1,1])parts.push(rod(r*1.10,.006,s*len*.52,0,0,strawDark,0,0,Math.PI/2,10))
  return mergeGeometries(parts)
}
// where each bale rides on the trolley's deck (trolley frame: x along it, push sticks at +x): two rows of two, lying
// across the deck
export const CART_BALES=[[-.125,-.052],[-.125,.052],[-.045,-.052],[-.045,.052]].map(([x,z])=>new THREE.Vector3(x,TROLLEY.deckY+.034,z))
let shared=null
const geos=()=>shared||(shared={bale:baleGeo()})

/** a new cart: { group, grips:{L,R}, bales:[4 meshes], roll(d), pitch(a), pitched, load(n) } */
export function buildCart(){
  const g=geos(), group=new THREE.Group(), load=new THREE.Group()
  const bales=CART_BALES.map(p=>{const b=new THREE.Mesh(g.bale,cartMaterial);b.position.copy(p);b.rotation.set(0,Math.PI/2,0);b.visible=false;load.add(b);return b})
  const t=buildTrolley(load)
  t.root.rotation.y=Math.PI/2 // push sticks toward -z, the wheels ahead
  group.add(t.root)
  const grips={L:new THREE.Object3D(),R:new THREE.Object3D()}
  t.left.add(grips.L); t.right.add(grips.R)
  grips.L.position.y=grips.R.position.y=CART_GRIP_ON_TOP
  let spin=0
  return {group,bales,grips,
    roll(d){spin+=d/TROLLEY.wheel;t.roll(spin)},
    pitch(a){t.tilt(a)},
    get pitched(){return t.tilted},
    load(n){bales.forEach((b,i)=>{b.visible=i<n})}}
}
