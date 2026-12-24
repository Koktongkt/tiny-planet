import React,{useMemo,useRef} from 'react'
import {useFrame} from '@react-three/fiber'
import {kit,combine} from '../../art/train/kit.js'
import {T} from '../../common.jsx'

// A single baked mesh per furnishing, with a separate moving fish or globe.
function build(id,season){
 const k=kit({ink:.0014}),wood='#956044',honey='#e6ab53',leaf='#629872',milk='#ffedc6',blue='#6fc2c6',pink='#ef8e80'
 const bloom=({spring:'#ef9cb1',summer:'#a1c85e',autumn:'#e1813e',winter:'#d6ebee'})[season]||leaf
 const box=(w,h,d,x,y,z,c,a=0)=>k.box(w,h,d,[x,y,z],c,{rot:[0,0,a]})
 const ball=(x,y,z,r,c,scale)=>k.sphere(r,[x,y,z],c,{scale})
 const post=(r,h,y,c,r2=r,x=0,z=0)=>k.cyl(r,h,[x,y,z],c,{seg:12,r2})
 const sides=[-1,1]
 switch(id){
 case 'vase':
 case 'lotuspot':
  post(.049,.08,.04,id==='vase'?'#c4774c':blue,.082)
  post(.084,.014,.08,honey)
  if(id==='vase'){
   post(.08,.06,.115,'#c4774c',.034);post(.045,.02,.15,milk)
   for(let i=0;i<10;i++)ball(.07*Math.cos(i*.628),.06,.07*Math.sin(i*.628),.009,milk)
  }else{
   for(let i=0;i<6;i++)ball(.038*Math.cos(i*1.047),.103,.038*Math.sin(i*1.047),.024,pink,[1,1.4,1])
   ball(0,.124,0,.022,honey)
  }
  break
 case 'frame':
 case 'cabinet':
  box(.26,.28,.038,0,.14,0,wood)
  box(.23,.25,.01,0,.14,.02,milk)
  if(id==='frame'){
   box(.01,.13,.01,0,.115,.032,leaf,-.2)
   for(let i=0;i<6;i++)ball(.011+.034*Math.cos(i*1.047),.176+.034*Math.sin(i*1.047),.035,.021,pink,[1,1,.4])
   ball(.011,.176,.042,.02,honey)
   box(.23,.016,.12,0,.008,0,wood)
  }else{
   for(const x of sides)box(.019,.28,.12,x*.121,.14,.04,wood)
   for(const y of [.014,.14,.28])box(.28,.018,.14,0,y,.04,wood)
   for(const x of sides)ball(x*.052,.057,.061,.032,x<0?blue:honey)
  }
  break
 case 'chandelier':
 case 'moonlight':
 case 'chimes':
 case 'wreath':
 case 'globe':
  post(.088,.025,.0125,wood)
  post(.01,id==='globe'?.115:.28,id==='globe'?.064:.15,honey,.01,0,id==='globe'?0:-.05)
  if(id==='globe')break
  if(id==='wreath'){
   for(let i=0;i<12;i++)ball(.094*Math.sin(i*.524),.198+.094*Math.cos(i*.524),-.025,.033,i%3?bloom:pink)
  }else if(id==='moonlight'){
   ball(0,.21,0,.075,'#fff5ad');post(.081,.035,.283,blue,.023)
  }else{
   box(.22,.018,.075,0,.28,-.024,honey)
   for(const x of [-.083,0,.083]){
    const h=x?.075:.122
    post(.004,h,.275-h/2,wood,.004,x)
    ball(x,.27-h,0,.026,id==='chimes'?milk:blue,[1,1.5,.65])
   }
  }
  break
 case 'tree':
  post(.029,.18,.09,wood)
  for(const x of [-.07,.07,0])ball(x,x?.195:.29,0,.098,bloom)
  for(const x of sides)ball(x*.073,.185,.092,.017,pink)
  break
 case 'glasshouse':
 case 'aquarium':
  box(.3,.04,.16,0,.02,0,wood)
  box(.284,.151,.024,0,.114,-.062,blue)
  for(const x of sides){
   box(.013,.163,.153,x*.143,.117,0,honey)
   ball(.09*x,.063,0,.024,leaf,[1,1.65,1])
   if(id==='glasshouse')box(.18,.018,.171,x*.073,.238,0,leaf,-x*.51)
  }
  box(.312,.015,.176,0,.2,0,wood)
  if(id==='glasshouse')ball(0,.087,0,.045,pink)
  break
 case 'rocker':
  for(const x of sides){
   box(.02,.018,.29,.092*x,.014,0,wood)
   box(.02,.13,.02,.092*x,.081,0,wood)
   box(.022,.025,.17,.092*x,.145,0,honey)
  }
  box(.19,.036,.17,0,.092,0,honey);box(.19,.17,.025,0,.183,-.084,wood)
  break
 case 'picnic':
  box(.43,.008,.32,0,.004,0,pink)
  for(let i=-2;i<=2;i++)box(.034,.003,.31,i*.084,.009,0,milk)
  for(const x of sides)box(.42,.003,.023,0,.012,x*.117,honey)
  break
 case 'cushion':
  ball(0,.04,0,.105,blue,[1.25,.38,1]);ball(0,.078,0,.038,milk,[1.3,.2,.72])
  ball(-.055,.073,0,.022,pink,[1,.25,1.3]);ball(.028,.087,0,.005,wood)
  break
 case 'planet':
  ball(0,0,0,.102,blue)
  for(let i=0;i<5;i++)ball(.074*Math.cos(i*1.257),.035*Math.sin(i*2),.074*Math.sin(i*1.257),.039,leaf)
  break
 case 'fish':
  ball(0,0,0,.02,pink,[1.7,1,.65]);ball(-.037,0,0,.014,honey,[1,1.25,.5]);ball(.016,.006,.011,.004,wood)
  break
 }
 return combine(k.build())
}
function Model({id}){
 const season=T.season
 const geo=useMemo(()=>build(id,season),[id,season])
 return <mesh geometry={geo}><meshStandardMaterial vertexColors roughness={.84}/></mesh>
}
export default function PrizeDecor({id}){
 const moving=useRef()
 useFrame(({clock})=>{
  if(!moving.current)return
  const t=clock.elapsedTime
  if(id==='globe')moving.current.rotation.y=t*.31
  else{moving.current.position.set(.079*Math.sin(t),.126+.019*Math.cos(2*t),.018);moving.current.rotation.y=Math.cos(t)<0?Math.PI:0}
 })
 return <group><Model id={id}/>{(id==='globe'||id==='aquarium')&&<group ref={moving} position={[0,.214,0]}><Model id={id==='globe'?'planet':'fish'}/></group>}</group>
}
