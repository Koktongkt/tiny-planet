import {animalOutline} from '../animals/ink.js'
// Windmill Meadow • 9G model studies. +Z forward, feet at y=0. Dimensions in thousandths.
import {wildlifeTemplate} from '../memory/wildlife.js'
import {visualGeometry} from '../memory/visual.js'
import * as T from 'three'
import {MAT,mkOutline,SHADOW} from '../props/kit.js'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
// colour text is read once each: these are asked for again at every vertex
const seen=new Map(),known=h=>seen.get(h)||seen.set(h,new T.Color(h)).get(h),tone=new T.Color()
const pi=Math.PI, C=h=>typeof h==='string'?known(h).clone():new T.Color(h), V=(...v)=>new T.Vector3(...v)
const ivory='#fff4e3', honey='#bc705b', coffee='#4d2c21'
const ink=animalOutline('smallMammal',mkOutline),fine=animalOutline('songbird',mkOutline)
const headInk=animalOutline('smallMammal',mkOutline,'head')
const rad=(a,b)=>Math.hypot(a,b)
const smooth=(v,a,b)=>T.MathUtils.smoothstep(v,a,b)
function group(parent,name,x=0,y=0,z=0){
 const g=new T.Group();g.name=name;g.position.set(x,y,z)
 if(parent)parent.add(g)
 return g
}
function paint(geo,color,shape){
 const p=geo.attributes.position,arr=new Float32Array(p.count*3)
 for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
   const c=typeof color==='string'?tone.copy(known(color)):color(x,y,z)
   c.multiplyScalar(.965+.035*y).toArray(arr,i*3)
   if(shape)p.setXYZ(i,...shape(x,y,z))
 }
 geo.setAttribute('color',new T.BufferAttribute(arr,3))
 if(shape)geo.computeVertexNormals()
 return geo
}
function part(parent,geo,edge=true){
 const m=new T.Mesh(geo,MAT);m.userData.edge=edge;parent.add(m);return m
}
function oval(g,center,size,color,shape=null,edge=true,n=16){
 const geo=paint(new T.SphereGeometry(1,n,Math.ceil(n*.66)),color,shape)
 geo.scale(...size);geo.translate(...center)
 return part(g,geo,edge)
}
function line(g,pts,r,color){
 const curve=new T.CatmullRomCurve3(pts.map(p=>V(...p)))
 const geo=paint(new T.TubeGeometry(curve,9,r,7,false),color)
 part(g,geo,false)
 for(const p of [pts[0],pts.at(-1)])oval(g,p,[r,r,r],color,null,false,8)
}
function batch(root,outline){
 // Bake rigid surfaces together. Preserve only the pivots needed for later posing.
 const children=[];root.traverse(o=>{if(o.isGroup)children.push(o)})
 for(const g of children){
  const ms=g.children.filter(o=>o.isMesh)
  if(!ms.length)continue
  const edges=[]
  for(const m of ms){
   m.updateMatrix();m.geometry.applyMatrix4(m.matrix)
   if(m.userData.edge)edges.push(m.geometry)
   g.remove(m)
  }
  const body=visualGeometry(mergeGeometries(ms.map(m=>m.geometry)))
  g.add(new T.Mesh(body,MAT))
  // The entire rigid part may carry ink. Keep the same triangle stream
  // for both draws, but preserve omissions such as toes and cheeks.
  const stroke=outline===ink && (g.name==='head'||g.name.startsWith('ear')) ? headInk : outline
  if(edges.length)g.add(new T.Mesh(edges.length===ms.length?body:visualGeometry(mergeGeometries(edges)),stroke))
 }
 return root
}
function finish(root,outline,width,depth){
 batch(root,outline)
 root.scale.setScalar(.001)
 const shadow=new T.Mesh(new T.PlaneGeometry(width,depth).rotateX(-pi/2),SHADOW)
 shadow.position.y=.55;shadow.name='ground';root.add(shadow)
 return root
}
function eye(g,s,x,y,z,w,h,turn){
 const e=group(g,'eye'+s,s*x,y,z);e.rotation.y=s*turn
 oval(e,[0,0,0],[w,h,w*.42],(x,y)=>C('#75412a').lerp(C('#351f19'),smooth(y,-1,.56)),null,false)
 oval(e,[.22*w,.41*h,.387*w],[.205*w,.205*w,.08*w],'#fff8e3',null,false,12)
}
function ear(g,s,folded){
 const ear=group(g,'ear'+s,s*19,35,-5)
 ear.rotation.z=-s*(folded?.31:.355)
 ear.rotation.x=folded?.06:-.09
 // Bend the entire cross section over the tip, including the pink inset.
 const length=82,r=14.5
 oval(ear,[0,0,0],[1,1,1],(x,y,z)=>{
   const mask=rad(x/.65,(y+.045)/.79)
   return C(honey).lerp(C('#ffa394'),z>0?1-smooth(mask,.95,1.035):0)
 },(x,y,z)=>{
   const u=(1+y)*.5, t=Math.max(0,u-.53),a=folded?t*4.7:0
   const d=length*Math.min(u,.53)+(folded?length/4.7*Math.sin(a):length*t)
   const bend=folded?length/4.7*(1-Math.cos(a)):0
   const w=r*x*(1+.13*y),h=9.7*z
   const inside=Math.max(0,1-(x/.65)**2-((y+.045)/.79)**2)
   const b=h-(z>0?1.8*inside:0)
   return [w+s*bend*.30,d-b*Math.sin(a),bend+b*Math.cos(a)]
 },true,28)
 return ear
}
function rabbit(){
 const root=group(null,'Meadow rabbit'),body=group(root,'body',0,46,-6)
 oval(body,[0,0,0],[42,43,45],(x,y,z)=>C(honey).lerp(C(ivory),z>0?1-smooth(rad(x/.66,(y+.13)/.84),.97,1.025):0),
 (x,y,z)=>[x*(1-.22*y),y,z*(1-.14*y)+.16*y],true,28)
 const tail=group(body,'puff',0,-14,-45)
 oval(tail,[0,0,0],[15.3,15.8,15.3],'#fff5e9',(x,y,z)=>{
   const f=1+.045*Math.sin(x*7+z*3)*Math.cos(y*8)+.028*Math.cos(z*11-y*5)
   return [x*f,y*f,z*f]
 },true,28)
 for(const s of [-1,1]){
  const haunch=group(body,'haunch'+s,s*30,-16,-2)
  oval(haunch,[0,0,0],[18.6,24.6,27.7],'#b56854',(x,y,z)=>[x,y,z+.19*y])
  const toe=group(root,'foot'+s,s*28,10,21)
  toe.rotation.y=s*.13
  oval(toe,[0,0,0],[14.5,10,22],(x,y,z)=>C(honey).lerp(C('#ffe2cc'),smooth(z,.12,1)))
  for(const a of [-1,1])line(toe,[[a*3,1.2,21.48],[a*3.2,4,19.6],[a*3.3,6,16.85]],.27,'#cd9162')
  const arm=group(body,'paw'+s,s*27,15,33)
  arm.rotation.z=-s*.65;arm.rotation.x=-.92
  oval(arm,[0,-15,0],[11.5,21,11.8],(x,y)=>C(honey).lerp(C('#ffddc7'),1-smooth(y,-1,-.5)))
 }
 const head=group(body,'head',0,64,17)
 oval(head,[0,0,0],[54,46,47],(x,y,z)=>{
   const edge=-.29-.20*Math.abs(x)**2-.10*Math.cos(x*6)
   const c=C('#cf8267').lerp(C(ivory),z>0?(1-smooth(y-edge,-.04,.04))*smooth(z,.36,.62):0)
   const blush=rad((Math.abs(x)-.687)/.145,(y+.265)/.084)
   return c.lerp(C('#ef906e'),z>0?.72*(1-smooth(blush,.68,1.16)):0)
 },(x,y,z)=>[x*(1-.145*y),y,z*(1-.095*y)+.039*Math.max(0,z)*Math.exp(-((y+.43)**2)/.08)],true,44)
 for(const s of [-1,1]){
   ear(head,s,false)
 }
 // both eyes blink as one, so they share a pivot. That pays for a nose that can twitch
 const eyes=group(head,'eyes',0,-6.7,0)
 for(const s of [-1,1]){
   const e=new T.Group();e.position.set(s*23.1,0,42.95);e.rotation.y=s*.39;e.updateMatrix()
   eye(e,s,0,0,0,5.25,7.15,0)
   for(const m of [...e.children[0].children]){m.geometry.applyMatrix4(e.matrix);eyes.add(m)}
 }
 const nose=group(head,'nose')
 oval(nose,[0,-12.1,48.5],[2.65,1.69,1.4],'#995139',(x,y,z)=>[x*(1+.46*y),y,z],false)
 line(head,[[0,-13,48.6],[0,-16,48.17],[0,-17.5,47.8]],.6,coffee)
 for(const s of [-1,1])line(head,[[0,-17.5,47.8],[s*3,-19.6,47.04],[s*5.4,-19.4,46.93],[s*6.8,-17.9,47.22]],.59,coffee)
 head.rotation.set(-.035,0,-.06)
 return finish(root,ink,159,179)
}
function bird(){
 const root=group(null,'Meadow songbird'),body=group(root,'body',0,39,0)
 const shape=(x,y,z)=>[x*(1-.14*y),y,z*(1-.10*y)+.095*y]
 oval(body,[0,0,0],[31.8,33.6,31.4],(x,y,z)=>{
   const cap=.405-.17*x*x-.235*(1-z)
   const cream=smooth(-y,-.08,.75)
   const c=C('#efac65').lerp(C('#fff0c9'),cream)
   c.lerp(C('#ae633e'),smooth(y-cap,-.04,.04))
   const patch=rad((Math.abs(x)-.744)/.195,(y-.08)/.215)
   return c.lerp(C('#ffe3ab'),smooth(z,.20,.45)*(1-smooth(patch,.84,1.08)))
 },shape,true,64)
 for(const s of [-1,1]){
   eye(body,s,13.55,6.35,27.7,3.31,3.88,.51)
   const leg=group(root,'feet'+s,9*s,0,4)
   line(leg,[[0,9,0],[0,4.5,1],[0,1.1,2]],1.06,'#76452a')
   for(const a of [-1,0,1])line(leg,[[0,1.1,2],[a*2.1,1.28,5.1],[a*4.1,.89,8.2-Math.abs(a)]],.82,'#724224')
   line(leg,[[0,1.2,2],[-s,1,-2.8]],.73,'#774526')
   const tail=group(body,'tail'+s,s*4,-11,-25)
   tail.rotation.x=.41;tail.rotation.y=-s*.19
   oval(tail,[0,0,-9],[5,3.5,15],s>0?'#a86540':'#bd7946')
   const w=group(body,'wing'+s,s*24,1,1)
   w.rotation.y=s*.32;w.rotation.x=-.17
   oval(w,[s*5,-4,-8],[6.35,12.3,19.7],(x,y,z)=>{
     const u=y-.29*z+.088*Math.cos(z*10)
     return C('#b86d40').lerp(C('#ffe1a1'),(1-smooth(Math.abs(u+.07),.18,.29))*smooth(z,-.91,-.33)).lerp(C('#935234'),1-smooth(u,-.76,-.16))
   },(x,y,z)=>[x,y*(1+.20*z)+.17*z,z],true,44)
 }
 for(const s of [-1,1]){
   const beak=group(body,s===1?'bill':'chin',0,4.3,30.3)
   beak.rotation.x=s*.038
   oval(beak,[0,s*.7,2.6],[4,1.75,4.4],s===1?'#ad6332':'#764124',(x,y,z)=>[x*(1-.52*z),y*(1-.5*z),z],true,16)
 }
 return finish(root,fine,104,107)
}
// Both bird poses use the same torso, bill, eyes and feet. Ordinary
// critters attach just these two extra pivots for their flight animation.
export function spreadWing(s){
 return wildlifeTemplate('wing:'+s,keep=>{
   const w=group(null,'wing'+s,s*24,1,1)
   w.rotation.z=s*.83;w.rotation.y=-s*.22
   for(let i=0;i<4;i++){
     const f=group(w,'primary'+s+i,0,0,0);f.rotation.z=-s*(.27+i*.225)
     oval(f,[s*(18-i*1.9),0,0],[23-i*2.1,4.75,3.5],(x)=>C('#c27a42').lerp(C('#ffe1a1'),1-smooth(Math.abs(x*s-.29),.19,.26)))
   }
   oval(w,[s*7,-2,2],[13,9,5.4],'#b96b3a')
   return keep(batch(w,fine),fine)
 }).clone()
}

// Preserve the child order (and therefore the original paint order) when
// attaching an alternate part. Only the variant's own pivot is modified.
function replacePart(model,part){
 const pivot=model.getObjectByName(part.name)
 pivot.quaternion.copy(part.quaternion)
 pivot.clear().add(...part.children)
}
export function meadowModel(type){
 if(type==='rabbit'||type==='alert'){
   const alert=wildlifeTemplate('rabbit:alert',keep=>keep(rabbit(),ink,headInk))
   if(type==='alert')return alert.clone()
   return wildlifeTemplate('rabbit:folded',keep=>{
     const model=alert.clone()
     replacePart(model,batch(ear(null,1,true),ink))
     return keep(model)
   }).clone()
 }
 const model=wildlifeTemplate('songbird',keep=>keep(bird(),fine)).clone()
 if(type==='flight'){
   for(const s of [-1,1])replacePart(model,spreadWing(s))
 }else if(type==='song'){
   model.getObjectByName('body').rotation.set(-.22,0,0)
   model.getObjectByName('bill').rotation.set(-.44,0,0)
   model.getObjectByName('chin').rotation.set(.44,0,0)
 }
 return model
}

// Forest animals share meadow units, facial details and rigid mesh batching.
export {group, oval, line, eye, finish, ink, headInk, part}
