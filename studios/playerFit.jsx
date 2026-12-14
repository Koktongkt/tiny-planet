import React, { useLayoutEffect, useMemo, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { T } from '../src/common.jsx'
import { ChibiHer } from '../src/art/chibi/ChibiHer.jsx'
T.sun.set(.52,.76,.68).normalize()
const pose={angle:0,walk:false,time:0}
function Studio(){
 const {camera,size,advance,gl,scene}=useThree()
 const ref=useRef(), st=useMemo(()=>({seed:0,phase:0,t:0,move:0,wave:0,look:0,act:null,actW:0,force:true}),[])
 useFrame(()=>{
   ref.current.rotation.y=pose.angle*Math.PI/180
   st.t=pose.time
   st.move=Number(pose.walk)
   st.phase=pose.time*2*Math.PI
   st.act=pose.act
   st.actW=pose.act?1:0
   st.actT=pose.time
   st.actItem=pose.act==="cast"?"rod":null
 },-2)
 useLayoutEffect(()=>{
   camera.lookAt(0,.33,0)
   let t=0
   window.playerShot=(angle,walk=false,time=0,act=null,zoom=1,draw=true)=>{
     Object.assign(pose,{angle,walk,time,act})
     camera.zoom=size.height/.74*zoom
     camera.updateProjectionMatrix()
     advance(t+=1/30)
     if(!draw)return
     gl.render(scene,camera)
     return gl.domElement.toDataURL()
   }
   window.playerShot(0)
   const nav=document.querySelector("nav")
   const variant=new URLSearchParams(location.search).get("playerFit")
   nav.children[variant==="base"?0:1].setAttribute("aria-current","page")
   nav.querySelector("button").onclick=()=>window.playerShot((pose.angle-45)%360)
   return ()=>{delete window.playerShot;nav.querySelector("button").onclick=null}
 },[camera,size,advance,gl,scene])
 return <group ref={ref}><ChibiHer st={st}/></group>
}
createRoot(document.querySelector('main')).render(<Canvas orthographic dpr={1} frameloop="never"
 gl={{antialias:true,alpha:true,toneMapping:0}} camera={{position:[0,.33,3],near:.01,far:10}}><Studio/></Canvas>)
