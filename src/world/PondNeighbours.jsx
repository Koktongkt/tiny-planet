import {useTrail,useWater} from './WaterInteractions.jsx'
import {styleAnimalHull} from '../animals/ink.js'
import {changeCove,junior,satellite,padTop} from './shoreWildlife.js'
import {useGroundBody} from './useGroundBody.js'
import React,{useMemo,useLayoutEffect} from 'react'
import * as T from 'three'
import {compose,OUTLINE} from '../props/kit.js'

import {useFrame} from '@react-three/fiber'
import {T as sky} from '../common.jsx'
import {wind} from './wind.js'
import {fishWatch} from './lakeBank.js'
import {waterRadius as R} from './lakeRide.js'
import {side,facing} from './duckFamily.js'
import {pointOnLake} from './duckRoutine.js'
import {pads,padZ,rockX,rockZ,newPond,updatePond} from './pondRoutine.js'

import {indexPaintedBatch} from '../memory/paintedBatch.js'

const ink='#492b1d', cream='#ffedb2', blush='#ffa670'

// The kit preserves triangle order. Draw the same painted vertices a second
// time for ink, indexing only outlined triangles. Both views live and die with
// the rig. Separate attribute wrappers keep WebGL disposal independent.
function sectionMesh(build){
 const spans=[]
 const group=compose(k=>{
   build(k)
   let offset=0
   for(const part of k.parts){
     const count=part.geo.attributes.position.count
     if(part.out)spans.push([offset,count])
     part.out=false
     offset+=count
   }
 })
 const body=indexPaintedBatch(group.children[0].geometry)
 if(!spans.length)return group
 const hull=new T.BufferGeometry()
 for(const key of ['position','normal']){
   const attr=body.attributes[key]
   hull.setAttribute(key,new T.BufferAttribute(attr.array,attr.itemSize))
 }
 const Index=body.attributes.position.count>65535?Uint32Array:Uint16Array
 const order=new Index(spans.reduce((sum,span)=>sum+span[1],0))
 let cursor=0
 for(const [start,count] of spans){
   for(let j=start;j<start+count;j++)order[cursor++]=body.index?body.index.array[j]:j
 }
 hull.setIndex(new T.BufferAttribute(order,1))
 const mesh=new T.Mesh(hull,OUTLINE)
 mesh.userData.outline=true
 group.add(mesh)
 return group
}

function rig(turtle){
 const root=new T.Group(),parts={}
 function split(k,name,start,x=0,y=0,z=0){
   const section=k.parts.splice(start)
   const g=sectionMesh(builder=>builder.parts.push(...section))
   g.position.set(x,y,z)
   for(const m of g.children)m.position.sub(g.position)
   parts[name]=g
   root.add(g)
 }
 const green=turtle?'#bed870':'#79b955'
 const obj=sectionMesh(k=>{
  const sphere=new T.SphereGeometry(1,28,20)
  function egg(x,y,z,w,h,d,c,out=true,rot=[0,0,0]){
   k.add(sphere,[x,y,z],c,{scale:[w,h,d],rot,out,shade:.08,hi:.06})
  }
  function line(points,r,c){
   k.add(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),points.length*2,r,8),[0,0,0],c,{out:false})
   for(const p of [points[0],points.at(-1)])egg(...p,r,r,r,c,false)
  }
  function face(y,z,w,h,d){
   const start=k.parts.length
   const head=new T.SphereGeometry(1,80,48),pos=head.attributes.position
   for(let i=0;i<pos.count;i++){const u=pos.getX(i),v=pos.getY(i);pos.setY(i,v+(turtle?0:.365*Math.max(0,v)**2*Math.exp(-19*(Math.abs(u)-.55)**2)))}
   head.computeVertexNormals(); k.add(head,[0,y,z],green,{scale:[w,h,d],shade:.06})
   // Paint the lower face on the head itself, feathered over the jaw.
   const {position,color}=k.parts.at(-1).geo.attributes
   const vanilla=new T.Color(cream),paint=new T.Color()
   for(let i=0;i<position.count;i++){
    const v=(position.getY(i)-y)/h, u=position.getX(i)/w, depth=(position.getZ(i)-z)/d
    const edge=(turtle?-.45:-.40)-.12*u*u+.09*(depth-1)
    const blend=T.MathUtils.smoothstep(edge-v,-.115,.18)
    paint.fromBufferAttribute(color,i).lerp(vanilla,blend)
    color.setXYZ(i,paint.r,paint.g,paint.b)
   }
   function front(x,v){const u=x/w,b=turtle?0:.365*Math.exp(-19*(Math.abs(u)-.55)**2),q=v<=0?v/h:2*v/h/(1+Math.sqrt(1+4*b*v/h)); return z+d*Math.sqrt(Math.max(0,1-u*u-q*q))}
   function dot(x,v,a,b,c,offset=.012){
    const g=sphere.clone(),p=g.attributes.position
    for(let j=0;j<p.count;j++){
      const u=x+a*p.getX(j),q=v+b*p.getY(j)
      p.setXYZ(j,u,y+q,front(u,q)+offset+p.getZ(j)*.009)
    }
    g.computeVertexNormals()
    k.add(g,[0,0,0],c,{out:false,shade:.01})
   }
   for(const s of [-1,1]){
    const x=w*.47*s,v=h*(turtle?.15:.35)
    dot(x,v,w*(turtle?.144:.16),h*.232,ink)
    dot(x-.022,v+.048,w*.045,h*.066,'#fff9e3',.03)
    dot(s*w*.61,-h*.195,w*.174,h*.156,blush)
    if(!turtle)dot(s*.071,.023,.017,.021,ink)
   }
   const pts=[]
   for(let i=-12;i<=12;i++){
     const t=i/12,x=t*w*(turtle?.16:.222),v=h*(-.16+(turtle?.062*(2*Math.abs(t)-1)**2:.124*t*t))
     pts.push([x,y+v,front(x,v)+.013])
   }
   line(pts,turtle?.015:.021,ink)
   split(k,'head',start,0,y,z)
  }
  if(turtle){
   egg(0,.43,-.16,.85,.375,1.01,cream)
   for(const s of [-1,1])for(const j of [-1,1]){
    const start=k.parts.length
    const x=s*.646,z=j*.68-.094
    egg(x,.215,z,.221,.295,.238,green,true,[j*.28,0,-s*.29])
    for(let i=-1;i<=1;i++)egg(x+s*.064+i*.086,.046,z+j*.184-i*i*.023,.056,.057,.068,'#d5df87',false)
    split(k,'foot'+s+':'+j,start,x,.36,z)
   }
   egg(0,.64,.59,.34,.27,.32,green,false)
   const shell=(r,a)=>[.904*Math.sin(r)*Math.sin(a),.48+.822*Math.cos(r),-.16+1.045*Math.sin(r)*Math.cos(a)]
   const dome=new T.SphereGeometry(1,48,24,0,Math.PI*2,0,Math.PI/2)
   k.add(dome,[0,.48,-.16],'#869547',{scale:[.9,.82,1.04]})
   const gold='#e6b653'
   for(let j=0;j<12;j++){
    const a=j*Math.PI/6,b=a+Math.PI/6,r=j%2?.73:.54,q=j%2?.54:.73
    line([shell(r,a),shell((r+q)/2,(a+b)/2),shell(q,b)],.024,gold)
    if(j%2)line([shell(r,a),shell(.97,a),shell(1.24,a),shell(1.56,a)],.026,gold)
   }
   k.add(new T.TorusGeometry(.906,.069,12,48),[0,.48,-.16],'#f4c566',{rot:[Math.PI/2,0,0],scale:[1,1.16,1]})
   face(.98,1,.655,.614,.59)
  }else{
   egg(0,.64,-.129,.77,.664,.68,green)
   egg(0,.554,.185,.612,.532,.518,cream,false)
   for(const s of [-1,1]){
    const start=k.parts.length
    egg(s*.71,.388,.016,.356,.369,.48,green)
    egg(s*.68,.094,.29,.33,.106,.33,green)
    for(let j=-1;j<2;j++){
     egg(s*.775+j*.098,.062,.546,.068,.061,.161,green,true,[0,j*.31,0])
    }

    for(let i=0;i<3;i++)egg(s*(.982-.057*i),.558,.198-i*.197,.053,.07,.065,'#548c43',false)
    split(k,'leg'+s,start,s*.63,.53,.01)
    egg(s*.408,.416,.558,.138,.43,.161,green,true,[-.31,0,-s*.147])
    for(let j=-1;j<2;j++)egg(s*.367+j*.096,.065,.798,.066,.06,.17,green,true,[0,j*.35,0])
   }
   face(1.274,.222,.82,.675,.692)
  }
 })
 root.add(obj)
 for(const g of [...Object.values(parts),obj])for(const m of g.children){
  const mat=m.material=m.material.clone()
  if(m.userData.outline){
   styleAnimalHull(mat,turtle?'turtle':'frog',g===parts.head?'head':'body')
  }else mat.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
     outgoingLight=mix(outgoingLight,diffuseColor.rgb*vec3(.98,.905,.825),.57);
     #include <opaque_fragment>
   `)
  }
 }
 return {...parts,root}
}
function place(g,x,z,y,yaw){
 g.position.set(x,Math.sqrt(R*R-x*x-z*z)-R+y,z)
 g.rotation.set(z/R,yaw,-x/R,'ZXY')
}
// Share immutable meshes. Each animal has its own transforms and clock.
function sibling(original,tone){
 const root=original.root.clone(),copy={root}
 for(const [key,g] of Object.entries(original)){
   if(key!=='root')copy[key]=root.children[original.root.children.indexOf(g)]
 }
 if(tone){
   const mat=original.head.children[0].material.clone()
   mat.onBeforeCompile=shader=>{
     original.head.children[0].material.onBeforeCompile(shader)
     shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      if(diffuseColor.g>diffuseColor.r*1.3)outgoingLight*=vec3(${tone});
      #include <opaque_fragment>`)
   }
   mat.customProgramCacheKey=()=>tone
   root.traverse(m=>{if(m.isMesh&&!m.userData.outline)m.material=mat})
 }
 return copy
}
function frogPose(f,o,time,x,y,z,yaw,size){
 place(f.root,x,z,y,yaw)
 const squash=1-o.press+.115*o.arc+.03*o.croak
 f.root.scale.set(size/Math.sqrt(squash),size*squash,size/Math.sqrt(squash))
 f.head.rotation.set(-.12-.18*o.frogLook+.24*o.arc+.052*Math.sin(time*4),.17*Math.sin(time*2.4),.21*o.frogLook*Math.sin(time*3))
 for(const s of [-1,1])f["leg"+s].rotation.x=1.03*o.arc
 f.head.position.y=1.274+.068*o.croak
}
function turtlePose(t,o,time,top,size){
 place(t.root,o.tx,o.tz,T.MathUtils.lerp(top,-.585*size,o.water)+.004*o.stroke,o.turtleYaw)
 t.root.scale.setScalar(size)
 t.root.rotateX(.2*o.splash-.16*Math.max(0,1-Math.abs(time-o.swim-4.8))*o.water)
 t.root.rotateZ(.068*o.stroke)
 t.head.position.set(0,.98-.28*o.tuck+.045*Math.sin(time*3),1-.54*o.tuck+.06*o.water)
 t.head.rotation.set(-.12-.27*o.turtleLook+.18*o.tuck+.14*Math.sin(time*2.5),.31*Math.sin(time*1.8),.17*Math.cos(time*2.2))
 for(const s of [-1,1])for(const j of [-1,1]){
   const foot=t['foot'+s+':'+j]
   foot.rotation.set(-s*j*o.stroke*.78,0,-s*(o.water*.64-o.tuck*.4))
 }
}
export default function PondNeighbours({brood}){
 const {animals,o,young,others}=useMemo(()=>{
   const f=rig(false),t=rig(true)
   const animals=[f,t,sibling(t),sibling(f,'1.33,1.11,.8'),sibling(f,'.7,.91,1.26')]
   return {animals,o:newPond(),young:newPond(),others:[0,1].map(()=>({...newPond(),yaw:Math.PI}))}
 },[])
 const water=useWater(),adult=useTrail(.082,.11,2,.17),small=useTrail(.055,.077,1.7,.12)
 const normal=useMemo(()=>new T.Vector3(),[])
 const hopDirection=useMemo(()=>new T.Vector3(),[])
 function land(a,x,z,age,size,wet){
   if(wet&&age>=0&&a.lastImpactAge<0){
     globalThis.__tpAudio?.foley?.('splash',pointOnLake(normal,x,z).clone(),a)
     const yaw=a===o?a.frogYaw:a.yaw
     // The leading wave travels in the direction of the jump. The pad
     // screens the centre, leaving a weaker disturbance on the other side.
     hopDirection.copy(facing).multiplyScalar(-Math.cos(yaw)).addScaledVector(side,-Math.sin(yaw))
     water.sweep(pointOnLake(normal,x,z),hopDirection,1,wind.time.value,size,.85,1.12,.045,.049)
   }
   a.lastImpactAge=age
 }
 function swim(a,trail,time,wet){
   const n=pointOnLake(normal,a.tx,a.tz)
   if(!wet)a.beenDry=true
   if(wet){
     if(!trail.wet&&a.beenDry)globalThis.__tpAudio?.foley?.('splash',n.clone(),a)
     const f=trail.forward.copy(facing).multiplyScalar(Math.cos(a.turtleYaw)).addScaledVector(side,Math.sin(a.turtleYaw))
     water.move(trail,n,f,time,.74)
     if(!trail.wet)water.sweep(n,f,1,time,trail.width*2.75,.66,1.14,.04,.025)
     // Alternate on the two half-strokes of the actual flipper animation.
     const sign=Math.sign(a.stroke)
     if(trail.wet&&sign&&trail.stroke&&sign!==trail.stroke){
       n.addScaledVector(trail.tip.side,sign*trail.width/R).normalize()
       water.sweep(n,f,sign,time,trail.width*1.58,.43,.89,trail.width*.75)
     }
     if(sign)trail.stroke=sign
   }else if(trail.wet){
     water.sweep(n,trail.forward,-1,time,trail.width*2.6,.49,1.21,.036)
     trail.stroke=0
   }
   trail.wet=wet
 }
 const ground=[useGroundBody(.048),useGroundBody(.048)]
 useLayoutEffect(()=>()=>{
   fishWatch.pond=fishWatch.look=0
   const owned=new Set()
   for(const a of animals)a.root.traverse(m=>{
     if(m.isMesh){owned.add(m.geometry);owned.add(m.material)}
   })
   for(const item of owned)item.dispose()
 },[animals])
 useFrame(()=>{
  const time=wind.time.value
  updatePond(o,time,sky,window.__player,window.__dog,brood)
  fishWatch.pond=o.pip
  fishWatch.look=T.MathUtils.damp(fishWatch.look,o.watch===1?.38:o.watch===2?-.36:0,5,o.dt)
  if(o.pip)pointOnLake(fishWatch.pondAt,o.pip===1?o.fx:o.tx,o.pip===1?padZ:o.tz)
  frogPose(animals[0],o,time,o.fx,padTop+.144*o.arc,padZ,o.frogYaw,.053)
  if(o.croak>.72&&!o.call&&o.arc<.01)globalThis.__tpAudio?.foley?.('croak',pointOnLake(normal,o.fx,padZ).clone(),o)
  o.call=o.croak>.72
  turtlePose(animals[1],o,time,.074,.082)
  animals[1].root.position.y-=.18*o.dive
  const age=brood.gather
  const visiting=changeCove(young,age>2&&age<22,o.dt)
  junior(young,time,sky,brood,visiting,window.__player)
  turtlePose(animals[2],young,time+.87,.047,.054)
  animals[2].root.position.y-=young.depth*.32
  animals[2].root.scale.multiplyScalar(1-young.depth)
  land(o,o.fx,padZ,o.hopAge-.9,.216,true)
  swim(o,adult,time,o.water>.65&&!(o.dive>.5))
  swim(young,small,time,young.water>.6&&!young.depth)
  for(let i=0;i<2;i++){
    const a=others[i],f=animals[i+3]
    const guest=changeCove(a,age>1+i*2&&age<19+i*2,o.dt)
    satellite(a,i,time,sky,window.__player,guest)
    frogPose(f,a,time+i+.73,a.x,a.y,a.z,a.yaw,i?.045:.048)
    f.root.position.y-=a.depth*.44
    if(a.croak>.72&&!a.call&&!a.depth&&a.arc<.01)globalThis.__tpAudio?.foley?.('croak',pointOnLake(normal,a.x,a.z).clone(),a)
    a.call=a.croak>.72
    f.root.scale.multiplyScalar(1-a.depth)
    ground[i](f.root,!a.depth&&(a.dest===2||a.from===2&&a.hopAge<.89))
    land(a,a.x,a.z,a.hopAge-.87,.184,!a.depth&&a.dest!==2)
  }
 })
 return <group>
  {animals.map((a,i)=><primitive key={i} object={a.root} dispose={null}/>)}
 </group>
}
