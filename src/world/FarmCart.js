// Sachi's two-wheeled handcart (a small riyaka) and the straw rice bales (tawara) it carries. Built once as plain
// three.js so the same cart can stand parked in the farm yard (world/RiceCrop.jsx) or roll in front of her (App.jsx).
// Local frame: y up, +z the way it rolls, origin on the ground under the axle; the push bar is at the back (-z).
import * as THREE from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {toon, INK} from '../common.jsx'
import {mkOutline} from '../props/kit.js'

export const CART_WHEEL=.072, CART_HANDLE={y:.155,z:-.335,x:.058}
const wood='#9a6c43', dark='#6e4a2f', straw='#dcc07c', strawDark='#b9974f', rope='#8a6a3c'
export const cartMaterial=toon('#ffffff',{vertexColors:true})
const ink=mkOutline(.0045,INK)

function tint(g,colour){
  g=g.index?g.toNonIndexed():g
  const c=new THREE.Color(colour),n=g.attributes.position.count,a=new Float32Array(n*3)
  for(let i=0;i<n;i++)c.toArray(a,i*3)
  g.setAttribute('color',new THREE.BufferAttribute(a,3)); g.deleteAttribute('uv')
  return g
}
const box=(w,h,d,x,y,z,colour,rx=0,ry=0,rz=0)=>tint(new THREE.BoxGeometry(w,h,d).rotateX(rx).rotateY(ry).rotateZ(rz).translate(x,y,z),colour)
const rod=(r,len,x,y,z,colour,rx=0,ry=0,rz=0,seg=6)=>tint(new THREE.CylinderGeometry(r,r,len,seg).rotateX(rx).rotateY(ry).rotateZ(rz).translate(x,y,z),colour)

// One tawara: a straw drum lying along x, bound with three ropes, with the round straw lids at its ends.
export function baleGeo(r=.034,len=.096){
  const parts=[rod(r,len,0,0,0,straw,0,0,Math.PI/2,10)]
  for(const x of [-.30,0,.30])parts.push(rod(r*1.07,.007,x*len,0,0,rope,0,0,Math.PI/2,10))
  for(const s of [-1,1])parts.push(rod(r*1.10,.006,s*len*.52,0,0,strawDark,0,0,Math.PI/2,10))
  return mergeGeometries(parts)
}
function wheelGeo(){
  const parts=[tint(new THREE.TorusGeometry(CART_WHEEL-.006,.0075,5,18).rotateY(Math.PI/2),dark)]
  for(let i=0;i<8;i++)parts.push(box(.006,CART_WHEEL*2-.012,.006,0,0,0,wood,i*Math.PI/8))
  parts.push(rod(.014,.024,0,0,0,dark,0,0,Math.PI/2,8))
  return mergeGeometries(parts)
}
function bodyGeo(){
  const y=CART_WHEEL+.022, parts=[]
  for(let i=0;i<5;i++)parts.push(box(.040,.010,.30,-.084+i*.042,y,.01,i%2?wood:'#a8784c')) // deck planks
  for(const s of [-1,1]){
    parts.push(box(.010,.030,.30,s*.108,y+.018,.01,dark)) // side rails
    parts.push(box(.016,.016,.58,s*.072,y-.010,-.13,wood)) // shafts, running back to the push bar
    parts.push(box(.010,.050,.010,s*.108,y+.030,.155,dark)) // front stake
  }
  parts.push(rod(.008,.21,0,y-.010,-.10,dark,0,0,Math.PI/2)) // axle bed
  parts.push(rod(.011,.16,0,CART_HANDLE.y,CART_HANDLE.z,dark,0,0,Math.PI/2)) // push bar
  for(const s of [-1,1])parts.push(box(.012,.074,.012,s*.072,(CART_HANDLE.y+y)/2-.006,CART_HANDLE.z+.035,wood,-.55))
  parts.push(box(.012,.10,.012,0,.05,.13,dark,-.25)) // prop stick under the nose
  return mergeGeometries(parts)
}
// where each bale rides on the deck (two below, two on top)
export const CART_BALES=[[-.045,0,-.055],[.045,0,-.055],[-.045,0,.07],[.045,0,.07]].map(([x,y,z])=>
  new THREE.Vector3(x,CART_WHEEL+.027+.034+y,z))
let shared=null
function geos(){ return shared||(shared={body:bodyGeo(),wheel:wheelGeo(),bale:baleGeo()}) }

/** a new cart: { group, wheels:[L,R], grips:{L,R} (empty objects at the bar), bales:[4 meshes], roll(d) } */
export function buildCart(){
  const g=geos(), group=new THREE.Group()
  const body=new THREE.Mesh(g.body,cartMaterial), hull=new THREE.Mesh(g.body,ink)
  group.add(body,hull)
  const wheels=[-1,1].map(s=>{const w=new THREE.Mesh(g.wheel,cartMaterial);w.position.set(s*.128,CART_WHEEL,-.10);group.add(w);return w})
  const bales=CART_BALES.map(p=>{const b=new THREE.Mesh(g.bale,cartMaterial);b.position.copy(p);b.rotation.set(0,Math.PI/2,0);b.visible=false;group.add(b);return b})
  const grips={L:new THREE.Object3D(),R:new THREE.Object3D()}
  grips.L.position.set(-CART_HANDLE.x,CART_HANDLE.y,CART_HANDLE.z); grips.R.position.set(CART_HANDLE.x,CART_HANDLE.y,CART_HANDLE.z)
  group.add(grips.L,grips.R)
  let spin=0
  return {group,wheels,grips,bales,
    roll(d){spin+=d/CART_WHEEL;for(const w of wheels)w.rotation.x=spin},
    load(n){bales.forEach((b,i)=>{b.visible=i<n})}}
}
