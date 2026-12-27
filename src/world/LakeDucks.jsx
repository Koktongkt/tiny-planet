import {useTrail,useWater} from './WaterInteractions.jsx'
import {styleAnimalHull} from '../animals/ink.js'
import PondNeighbours from "./PondNeighbours.jsx"
import {updateBrood,pointOnLake} from './duckRoutine.js'
import {useGroundBody} from './useGroundBody.js'
import {bodyRadius} from './blockers.js'
import React,{useMemo} from 'react'
import * as T from 'three'
import {waterRadius} from './lakeRide.js'
import {Frame} from '../zones.jsx'
import {compose} from '../props/kit.js'
import {T as sun} from '../common.jsx'
import {useFrame} from '@react-three/fiber'
import {centre,facing,family,side} from './duckFamily.js'
import {wind} from './wind.js'
import {G} from '../game/store.js'
import {fishWatch,pebble} from './lakeBank.js'

// Shape the down, bill and feathers once, then batch them with the prop kit.
function sculpt(width,height,shape){
 const geo=new T.SphereGeometry(1,width,height),p=geo.attributes.position
 for(let i=0;i<p.count;i++)p.setXYZ(i,...shape(p.getX(i),p.getY(i),p.getZ(i)))
 geo.computeVertexNormals()
 return geo
}

function duck(mother){
 const obj=new T.Group()
 const down=mother?'#ffebbc':'#ffdd51',chest=mother?'#fff1ce':'#fff0b5'
 const y=mother?.167:.151,r=mother?.111:.133,z=mother?.073:.05
 const ball=new T.SphereGeometry(1,14,10)
 const body=compose(k=>{
   const egg=(pos,scale,color,angle=0,out=true)=>k.add(ball,pos,color,{scale,rot:[angle,0,0],out})
   const length=mother?.154:.126
   egg([0,.037,0],[.106,.082,length],down)
   // Scalloped bib tucked around the front of the breast.
   for(let j=-2;j<=2;j++){
     const a=j*.43
     egg([.074*Math.sin(a),.060+.003*Math.abs(j),length*.825*Math.cos(a)],
       [.035,.042,.034],chest,0,false)
   }
   const tail=mother?.145:.113
   egg([0,.09,-tail],[.035,.026,.072],down,.76)
   egg([0,.073,-tail-.013],[.046,.023,.067],down,.48)
   for(const s of [-1,1]){
     const wing=mother?1:.76
     egg([s*.085,.064,-.035],[.034,.049,.095*wing],mother?'#f0c87d':'#eba82c',.21)
     // Graduated primaries curl up from a single rounded shoulder.
     for(let j=0;j<3;j++){
       const length=(.046+.013*j)*wing
       egg([s*(.112+.004*j),.044+j*.023,-(.052+.011*j)*wing],
         [.016,.019,length],(mother?['#f4cb76','#ffe096','#ffecb4']:['#f6ac18','#ffbe22','#ffd13b'])[j],.07+j*.058)
     }
     egg([s*.12,.075,-.009],[.017,.035,.05*wing],mother?'#ffeaaf':'#ffc432',.23,false)
     // Fine warm seams where the feather tips overlap.
     for(let j=0;j<2;j++){
       const v=(x,y,d)=>new T.Vector3(s*x,y+j*.023,-d*wing)
       const line=new T.CatmullRomCurve3([v(.133,.06,.041),v(.13,.055,.066),v(.126,.056,.091+j*.015)])
       k.add(new T.TubeGeometry(line,8,.00145,5),[0,0,0],mother?'#c99048':'#c87916',{out:false})
     }
   }
 })
 // Fuller cheeks below the brow and a short, tucked chin.
 const face=(u,v,w)=>[r*u*(1-.138*v),y+r*.819*v,z+r*.91*w*(1-.105*v)]
 const mark=(k,x,h,w,b,offset,color)=>{
   const patch=sculpt(16,10,(i,j,l)=>{
     const v=h+j*b,u=(x+w*i)/(1-.138*v)
     const [px,py,pz]=face(u,v,Math.sqrt(Math.max(0,1-u*u-v*v)))
     return [px,py,pz+offset+l*.0012]
   })
   k.add(patch,[0,0,0],color,{out:false,shade:.02,hi:0})
 }
 const head=compose(k=>{
   k.add(sculpt(32,22,face),[0,0,0],down,{shade:.065,hi:.08})
   // Two separate teardrops sweep back from the same point on the crown.
   for(const s of [-1,1]){
     const tall=s===(mother?1:-1)
     const tuft=sculpt(16,10,(u,v,w)=>{
       const t=(1-w)*.5
       return [r*(s*(.02+.202*t)+u*.182*(.8+.28*t)),
         y+r*(.692+(tall?.566:.231)*t+.117*Math.sin(t*Math.PI)+v*.132),
         z+r*(.066-(tall?.68:1.015)*t)]
     })
     k.add(tuft,[0,0,0],down)
   }
   // A rising centre and lifted corners give the tiny bill its cupid's bow.
   const lip=(h,depth,lift,c,out)=>{
     const bill=sculpt(24,12,(u,v,w)=>[
       r*u*(mother?.284:.207)*(1-.16*w),
       y-r*.174+lift+h*v*(1-.25*w)+.006*u*u+.011*Math.exp(-7*u*u)*(1-w)*.59-.004*w,
       z+r*.893+depth*w-.006*u*u])
     k.add(bill,[0,0,0],c,{out})
   }
   lip(.008,.029,-.006,'#ed7725',false)
   lip(.003,.032,-.001,'#a9511e',false)
   lip(.010,.033,.002,'#ff9926',true)
   // Follow the curved face so the patches stay flush from the side.
   for(const s of [-1,1]){
     mark(k,s*.556,-.375,.177,.165,.0016,mother?'#ffca8b':'#ffae56')
   }
 })
 // Both expressions share the same head pivot and fade as the down.
 const eyes=compose(k=>{
   for(const s of [-1,1]){
     mark(k,s*.448,-.088,.143,.188,.002,'#492b1d')
     mark(k,s*.448-.022,-.024,.042,.051,.0042,'#fff7db')
   }
 })
 eyes.children[0].name='open'
 head.add(eyes.children[0])
 if(!mother){
   const happy=compose(k=>{
     for(const s of [-1,1]){
       const points=[]
       for(let j=-5;j<=5;j++){
         const a=j/5,v=-.036-.12*a*a,u=(s*.44+.123*a)/(1-.138*v)
         const xyz=face(u,v,Math.sqrt(1-u*u-v*v))
         points.push(new T.Vector3(xyz[0],xyz[1],xyz[2]+.002))
       }
       k.add(new T.TubeGeometry(new T.CatmullRomCurve3(points),12,.0037,7),[0,0,0],'#59321e',{out:false})
       for(const end of [points[0],points[10]])k.add(ball,end.toArray(),'#59321e',{scale:.0037,out:false})
     }
   })
   happy.children[0].name='smile'
   head.add(happy.children[0])
 }
 head.position.set(0,y-.036,z-.007)
 for(const m of head.children)m.position.sub(head.position)
 obj.add(body,head)
 for(const section of obj.children)for(const mesh of section.children){
   const mat=mesh.material=mesh.material.clone()
   mat.transparent=true
   if(!mesh.userData.outline){
     // Preserve the kit's lighting, but soften the dark toon step across the face.
     mat.onBeforeCompile=shader=>{
       shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
         vec3 wash=diffuseColor.rgb*vec3(.98,.905,.825);
         float lightLevel=dot(outgoingLight,vec3(.333))/max(.01,dot(diffuseColor.rgb,vec3(.333)));
         outgoingLight=mix(outgoingLight,wash,.63*smoothstep(.08,.46,lightLevel));
         #include <opaque_fragment>
       `)
     }
   }else{
     mesh.renderOrder=1
     styleAnimalHull(mat,mother?'duck':'duckling',section===head?'head':'body')
     mat.uniforms.fade={value:1}
     mat.fragmentShader='uniform float fade; '+mat.fragmentShader.replace('vec4(uCol,1.)','vec4(uCol,fade)')
   }
 }
 return obj
}
function Swimmer({bird,index,brood}){
 const {size}=family[index]
 const eyes=useMemo(()=>bird.getObjectByName('open'),[bird])
 const smile=useMemo(()=>bird.getObjectByName('smile'),[bird])
 const ground=useGroundBody(bodyRadius.duck*size)
 const group=React.useRef()
 const water=useWater(),trail=useTrail(.088*size,.116*size,1.84,.143*size)
 const feet=React.useRef()
 useFrame(()=>{
   const g=group.current
   g.visible=brood.active
   if(!g.visible){ground(g,false);trail.wet=false;return}
   const {x,z,yaw,nod,glance,tilt,roll,bob,pitch,wake:strength,ring:splash}=brood.birds[index]
   g.position.set(x,Math.sqrt(waterRadius**2-x*x-z*z)-waterRadius,z)
   ground(g,true)
   g.rotation.set(z/waterRadius,yaw,-x/waterRadius,'ZXY')
   const {land,lift}=brood.birds[index]
   bird.position.y=bob*(1-.7*land)+lift/size+.079*land
   if(index>0){
     feet.current.visible=land>.13
     feet.current.position.y=lift/size+.022*land
     feet.current.scale.setScalar(land)
     const stride=.029*Math.sin(17*(brood.age-.46*index))*(brood.age<38.5||brood.age>43?1:0)
     feet.current.children[0].position.z=.038+stride
     feet.current.children[1].position.z=.038-stride
   }
   bird.rotation.set(pitch,.045*Math.sin(brood.age*1.4+index*2.5),roll)
   bird.children[1].rotation.set(nod,glance,tilt,'YXZ')
   if(smile){
     smile.visible=brood.birds[index].smile
     eyes.visible=!smile.visible
   }
   const fade=brood.fade
   if(index<2)for(const section of bird.children)for(const part of section.children){
     if(part.userData.outline)part.material.uniforms.fade.value=fade
     else part.material.opacity=fade
   }
   const t=wind.time.value,n=pointOnLake(trail.temp,x,z)
   const call=fade>.65&&(index?brood.birds[index].smile||tilt>.19:Math.abs(glance)>.58||splash>.65)
   if(call&&!g.userData.call)globalThis.__tpAudio?.foley?.(index?'peep':'quack',n.clone(),g,()=>brood.active&&g.visible)
   g.userData.call=call
   const wet=land<.35
   if(wet){
     const f=trail.forward.copy(facing).multiplyScalar(Math.cos(yaw)).addScaledVector(side,Math.sin(yaw))
     water.move(trail,n,f,t,fade*strength)
     if(!trail.wet&&land>0)water.impact(n,t,.24*size,.65,1,.038)
     if(t>trail.beat&&fade>.25){
       trail.beat=t+.55+.053*index+.075*Math.sin(t*5+index)
       const sign=trail.foot=-(trail.foot||(index%2?1:-1))
       n.addScaledVector(f,(splash>.4?.14:-.075)*size/waterRadius)
        .addScaledVector(trail.tip.side,sign*.064*size/waterRadius).normalize()
       water.sweep(n,f,sign,t,(splash>.4?.22:.15)*size,
         (.25+.31*trail.tip.power+.23*splash)*fade,1.04,.088*size)
     }
   }
   trail.wet=wet
 })
 return <group ref={group} scale={size} visible={false}>
   <primitive object={bird} dispose={null}/>
   {index>0&&<group ref={feet} visible={false}>
     {[-1,1].map(s=><group key={s} position={[s*.052,0,.038]}>
       <mesh scale={[.043,.024,.063]}>
         <sphereGeometry args={[1,10,6]}/>
         <meshStandardMaterial color="#ff9836" emissive="#b96017" emissiveIntensity={.68}/>
       </mesh>
       <mesh position={[0,.036,-.017]} scale={[.019,.052,.021]} rotation-x={-.24}>
         <sphereGeometry args={[1,8,6]}/>
         <meshStandardMaterial color="#ef862c" emissive="#b96017" emissiveIntensity={.5}/>
       </mesh>
     </group>)}
   </group>}
 </group>
}
export default function LakeDucks({brood}){
 useFrame(()=>{
   updateBrood(brood,wind.time.value,G.s.day,sun,window.__player)
   fishWatch.ducks=brood.watch
   pebble.busy=brood.active&&brood.birds.some(b=>b.x>.74&&b.x<1.94&&b.z>-.34)
   if(brood.watch>0)pointOnLake(fishWatch.duckAt,brood.birds[0].x,brood.birds[0].z)
 })
 const flock=useMemo(()=>{
   const chick=duck(false)
   return [duck(true),chick,chick.clone(),chick.clone()]
 },[])
 React.useLayoutEffect(()=>{
   const owned=new Set()
   for(const bird of flock)for(const section of bird.children)for(const mesh of section.children){owned.add(mesh.geometry);owned.add(mesh.material)}
   return ()=>{pebble.busy=false;fishWatch.ducks=0;for(const item of owned)item.dispose()}
 },[flock])
 return <Frame n={centre} fwd={facing} rad={waterRadius}>
   <PondNeighbours brood={brood}/>
   {flock.map((bird,index)=><Swimmer key={index} bird={bird} index={index} brood={brood}/>)}
 </Frame>
}
