import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {product} from './models.js'

export function model(id,span){
  const g=product(id),bounds=new T.Box3().setFromObject(g),size=bounds.getSize(new T.Vector3())
  const ratio=span/Math.max(size.x,size.y,size.z),c=bounds.getCenter(new T.Vector3())
  g.scale.multiplyScalar(ratio)
  g.position.set(-c.x*ratio,-bounds.min.y*ratio,-c.z*ratio)
  if(span>1)g.traverse(m=>{
    if(!m.userData.outline)return
    m.material=m.material.clone()
    m.material.uniforms.uT.value=span*.0058
    m.material.userData.local=true
  })
  const pivot=new T.Group()
  pivot.add(g)
  pivot.userData.height=size.y*ratio
  return pivot
}
export function release(root){
  const geometries=new Set(),materials=new Set()
  root.traverse(o=>{if(o.geometry)geometries.add(o.geometry);if(o.material?.userData.local)materials.add(o.material)})
  for(const geo of geometries)geo.dispose()
  for(const mat of materials)mat.dispose()
}
const milk=0xffeac0,gold=0xffbc46,leaf=0x749c52,wood=0xb26936,light=0xe8a659,dark=0x74391e,red=0xc75139
function shape(parent,geo,c,x,y,z){
  const m=new T.MeshStandardMaterial({color:c,roughness:.78})
  m.userData.local=true
  const mesh=new T.Mesh(geo,m)
  mesh.position.set(x,y,z);parent.add(mesh)
  return mesh
}
function box(g,c,x,y,z,w,h,d){return shape(g,new RoundedBoxGeometry(w,h,d,2,.032),c,x,y,z)}
function disc(g,c,x,y,z,r,h){return shape(g,new T.CylinderGeometry(r,r,h,32),c,x,y,z)}
function dot(g,c,x,y,z,r){return shape(g,new T.SphereGeometry(r,16,12),c,x,y,z)}
function group(parent,x=0,y=0,z=0){const g=new T.Group();parent.add(g);g.position.set(x,y,z);return g}
export function roomStage(canvas){
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true})
  renderer.setPixelRatio(Math.min(devicePixelRatio,2))
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-5,5,4,-4,.01,60)
  const sun=new T.DirectionalLight(0xffebd7,2.18)
  sun.position.set(3,6,4)
  scene.add(sun,new T.AmbientLight(0xfffcf0,1.48))
  camera.position.set(2,7.3,11);camera.lookAt(0,.85,0)
  const room=group(scene)
  for(let i=0;i<12;i++)box(room,i%2?0xe09c5b:0xe9ab6c,0,-.11,-2.75+i*.5,8.5,.22,.493)
  box(room,0xffe1ad,0,1.82,-3,8.55,3.75,.18)
  box(room,0xeacd97,-4.22,1.82,0,.18,3.75,6.05)
  for(const y of [.17,3.69]){
    box(room,wood,0,y,-2.85,8.57,.22,.16)
    box(room,wood,-4.1,y,0,.18,.22,6.1)
  }
  for(const x of [-4.1,4.1])box(room,dark,x,1.8,-2.85,.22,3.8,.22)
  box(room,dark,-4.1,1.8,3,.22,3.8,.22)
  box(room,wood,.15,2.1,-2.8,3.4,2.42,.23)
  box(room,0xa8dce1,.15,2.1,-2.67,3.14,2.16,.08)
  for(let i=0;i<8;i++)dot(room,i%2?leaf:0x99ba65,-1.13+i*.36,1.39,.0-2.63,.36).scale.z=.14
  box(room,milk,.15,2.13,-2.53,3.26,.09,.09)
  box(room,milk,.15,2.13,-2.53,.1,2.28,.09)
  box(room,light,.15,.96,-2.59,3.71,.14,.48)
  for(const x of [-1.55,1.85]){
    for(let j=-1;j<2;j++)disc(room,j===0?red:0xe47743,x+j*.16,2.09,-2.47,.13,2.37)
    box(room,gold,x,1.8,-2.32,.61,.13,.08)
  }
  box(room,0x689177,0,.02,0,6.45,.04,4.32)
  box(room,0xf3d197,0,.043,0,6.25,.012,4.11)
  box(room,0x99b384,0,.055,0,6.03,.013,3.9)
  for(const [id,x] of [['shelf',-3.14],['vase',3.2]]){
    const prop=model(id,id==='shelf'?1.68:1.05);prop.position.set(x,.02,-2.12);room.add(prop)
  }
  const contents=group(scene),paint=()=>renderer.render(scene,camera)
  const resize=()=>{
    const w=canvas.clientWidth,h=canvas.clientHeight
    if(!w||!h)return
    renderer.setSize(w,h,false)
    const height=Math.max(8,10.6*h/w)
    camera.top=height/2;camera.bottom=-height/2;camera.right=height*w/h/2;camera.left=-camera.right;camera.updateProjectionMatrix();paint()
  }
  const watch=new ResizeObserver(resize);watch.observe(canvas);resize()
  return {
    display(layout,selected){
      release(contents);contents.clear()
      for(let i=0;i<6;i++){
        const x=(i%3-1)*2,z=i<3?-.95:.95
        if(i===selected)box(contents,gold,x,.08,z,1.94,.03,1.82)
        if(!layout[i])continue
        const {id,turn}=layout[i],item=model(id,1.56)
        item.position.set(x,.114,z);item.rotation.y=turn*Math.PI/2;contents.add(item)
        const drop=dot(contents,0x7b542e,x,.105,z,.64)
        drop.scale.set(1,.011,.65);drop.material.transparent=true;drop.material.opacity=.35
      }
      paint()
    },
    dispose(){watch.disconnect();release(scene);renderer.dispose()}
  }
}
