import React,{useLayoutEffect,useRef,useMemo} from 'react'
import {createRoot} from 'react-dom/client'
import {Canvas,useThree} from '@react-three/fiber'
import {Vector3} from 'three'
import Masaru from '../src/characters/villagers/Masaru.jsx'
import {applySurface,finishEyes} from '../src/art/chibi/surface.js'
import {approvedInk,lineSteps} from '../src/art/chibi/outlineStudy.js'
function Study(){
 const root=useRef(), {gl,camera,scene,advance,size}=useThree()
 const st=useMemo(()=>({phase:0,seed:0,t:0,move:0,finishEyes:off=>finishEyes(off,1)}),[])
 useLayoutEffect(()=>{
   const ink={value:new Vector3(lineSteps[approvedInk.strength],Number(approvedInk.adaptive),size.height)}
   const restore=applySurface(root.current,1,1,ink)
   scene.background=null
   camera.lookAt(0,.29,0)
   camera.zoom=Math.min(size.height/.68,size.width/.39)
   camera.updateProjectionMatrix()
   advance(0)
   advance(.016)
   const rotate=angle=>{
     root.current.rotation.y=angle*Math.PI/180
     gl.render(scene,camera)
   }
   const slider=document.querySelector("input")
   slider.oninput=()=>rotate(slider.valueAsNumber)
   rotate(slider.valueAsNumber)
   window.shot=angle=>{
     rotate(angle)
     console.log(gl.info.render.calls)
     return gl.domElement.toDataURL()
   }
   return ()=>{slider.oninput=null;delete window.shot;restore()}
 },[gl,camera,scene,advance,size])
 return <group ref={root}><Masaru st={st}/></group>
}
createRoot(document.querySelector('main')).render(<Canvas orthographic frameloop="never" dpr={1} gl={{antialias:true,alpha:true,toneMapping:0}} camera={{position:[0,.29,3],near:.01,far:10}}><Study/></Canvas>)
