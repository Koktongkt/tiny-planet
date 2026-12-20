import {shelter} from '../world/wildlifeWeather.js'
import {useGroundBody} from './useGroundBody.js'
import {bodyRadius} from './blockers.js'
import React,{useMemo} from 'react'
import * as T from 'three'
import {lake,waterRadius} from './lakeRide.js'
import {around} from '../world.js'
import {Frame} from '../zones.jsx'
import {compose} from '../props/kit.js'
import {T as sun} from '../common.jsx'
import {useFrame} from '@react-three/fiber'
function duck(male){
 return compose(k=>{
 const egg=(x,y,z,w,h,d,c,angle=0,out=true)=>k.add(new T.SphereGeometry(1,18,12),[x,y,z],c,{scale:[w,h,d],rot:[angle,0,0],out})
 const plum=male?'#267c70':'#bd8147'
 egg(0,.028,0,.083,.071,.138,male?'#dbd7c2':'#d6a466')
 egg(0,.052,.076,.079,.078,.078,male?'#934f36':'#f0c484',0,false)
 egg(0,.069,-.114,.049,.035,.071,male?'#344747':'#885635',.55)
 egg(0,.113,.074,.06,.026,.06,'#fff2cd',0,false)
 egg(0,.161,.078,.08,.081,.083,plum)
 egg(0,.143,.159,.049,.017,.041,'#d67521')
 egg(0,.151,.159,.051,.016,.043,'#ffbc3b',0,false)
 for(const s of [-1,1]){
 egg(s*.064,.055,-.028,.031,.047,.09,male?'#a39677':'#a36d42',.2)
 egg(s*.087,.05,-.067,.007,.018,.04,'#336874',.24,false)
 egg(s*.087,.064,-.068,.007,.005,.04,'#fff3d9',.24,false)
 if(!male)egg(s*.066,.168,.064,.014,.016,.056,'#f9ce8d',0,false)
 egg(s*.053,.174,.136,.012,.014,.012,'#342720',0,false)
 egg(s*.056,.18,.144,.004,.004,.004,'#ffffff',0,false)
 egg(s*.056,.148,.132,.016,.007,.009,'#ef9861',0,false)
 }
 })
}
import {wind} from './wind.js'
import {G} from '../game/store.js'
import {duckPass} from './lakeEvents.js'

const centre=around(lake,.192,4.19)
const facing=around(lake,.38,4.19).projectOnPlane(centre).normalize()
const side=centre.clone().cross(facing)
const wakes=[-1,1].map(s=>new T.TubeGeometry(new T.CatmullRomCurve3([
 new T.Vector3(.07*s,.006,.044),new T.Vector3(.1*s,.006,-.08),
 new T.Vector3(.166*s,.005,-.22),new T.Vector3(.22*s,.004,-.31)]),14,.003,4,false))

function Swimmer({male}){
 const ground=useGroundBody(bodyRadius.duck)
 const bird=useMemo(()=>{
   const obj=duck(male)
   for(const part of obj.children){
     part.material=part.material.clone()
     part.material.transparent=true
   }
   return obj
 },[male])
 const group=React.useRef(),wake=useMemo(()=>new T.MeshBasicMaterial({color:'#fff8db',transparent:true,depthWrite:false}),[])
 React.useLayoutEffect(()=>{
   // Swimmers own their baked forms and animated fade materials. Save the
   // originals before any orbit substitution. Both ducks borrow the wakes.
   const resources=new Set()
   for(const mesh of bird.children){resources.add(mesh.geometry);resources.add(mesh.material)}
   return ()=>{for(const item of resources)item.dispose()}
 },[bird])
 React.useLayoutEffect(()=>()=>wake.dispose(),[wake])
 const motion=useMemo(()=>({offset:0,yaw:0}),[])
 useFrame((_,dt)=>{
   const t=wind.time.value,p=duckPass(t,G.s.day,sun.day,sun.rain||0)
   const g=group.current
   g.visible=p<1&&!shelter(sun)
   if(!g.visible){ground(g,false);motion.offset=0;return}
   const u=p*6.28, x=1.48-3*p+(male?-.2:.19)
   const z=.235*Math.sin(u-.48)+(male?-.102:.1)
   const boat=window.__player
   let steer=0
   if(boat?.rowing){
     const dx=x-side.dot(boat.n)*waterRadius,dz=z-facing.dot(boat.n)*waterRadius
     const strength=1-T.MathUtils.smoothstep(Math.hypot(dx,dz),.12,1.14)
     steer=strength*(male?-.56:.5)
   }
   const old=motion.offset
   motion.offset=T.MathUtils.damp(old,steer,6,dt)
   const depth=z+motion.offset
   const heading=Math.atan2(-.094,.046*Math.cos(u-.48)+(motion.offset-old)/Math.max(.001,dt))
   motion.yaw=p<.02?heading:T.MathUtils.damp(motion.yaw,heading,6,dt)
   g.position.set(x,Math.sqrt(waterRadius**2-x*x-depth*depth)-waterRadius,depth)
   ground(g,true)
   g.rotation.set(depth/waterRadius,motion.yaw,-x/waterRadius,'ZXY')
   bird.position.y=.004*Math.sin(t*3+(male?0:2))
   bird.rotation.z=.045*Math.sin(2.1*t)
   const fade=T.MathUtils.smoothstep(Math.min(p,1-p),0,.062)
   for(const part of bird.children)part.material.opacity=fade
   wake.opacity=.72*fade
 })
 return <group ref={group} visible={false}><primitive object={bird}/>
   {wakes.map((g,i)=><mesh key={i} geometry={g} material={wake}/>)}
 </group>
}
export default function LakeDucks(){
 return <Frame n={centre} fwd={facing} rad={waterRadius}><Swimmer male/><Swimmer/></Frame>
}
