import React, { useLayoutEffect, useMemo, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { T } from '../src/common.jsx'
import { VILLAGERS } from '../src/villagers.js'
import { Character } from '../src/GhibliPerson.jsx'
import { batches } from '../src/art/chibi/batches.js'
import BatchMember from '../src/art/chibi/BatchMember.jsx'
import { CAST_SCALE } from '../src/art/chibi/castScale.js'
import { ChibiNatsu as Natsu } from '../src/art/chibi/ChibiNatsu.jsx'
import { ChibiMomo as Momo } from '../src/art/chibi/ChibiMomo.jsx'
import { ChibiHana as Hana } from '../src/art/chibi/ChibiHana.jsx'
import Yui from '../src/art/chibi/ChibiYui.jsx'
import { Tetsuo,Sachi } from '../src/art/chibi/ChibiFarmers.jsx'
import { Genji,Suzu } from '../src/art/chibi/ChibiMillFamily.jsx'
import Oharu from '../src/art/chibi/ChibiOharu.jsx'
import { ChibiGonta as Gonta } from '../src/art/chibi/ChibiGonta.jsx'
import Kiko from '../src/art/chibi/ChibiKiko.jsx'
import { ChibiDaikichi as Daikichi } from '../src/art/chibi/ChibiDaikichi.jsx'
import { ChibiTanabe as Tanabe } from '../src/art/chibi/ChibiTanabe.jsx'
import { ChibiHoshino as Hoshino } from '../src/art/chibi/ChibiHoshino.jsx'
import { ChibiFuku as Fuku } from '../src/art/chibi/ChibiFuku.jsx'
import { ChibiIshi as Ishi } from '../src/art/chibi/ChibiIshi.jsx'

T.sun.set(.52,.76,.68).normalize()
const params = new URLSearchParams(location.search)
const members = batches[Number(params.get('batch') || 1)-1]
const models = {Aiko:Character,Kenta:Character,Natsu,Momo,Hana,Yui,Tetsuo,Sachi,Genji,Suzu,Oharu,Gonta,Kiko,Daikichi,Tanabe,Hoshino,Fuku,Ishi}
const scales = {Aiko:.8,Kenta:.8,Oharu:1.002,Tetsuo:1.05,Sachi:1.10,Kiko:.8}
const view = {angle:Number(params.get('angle')),time:0,walk:params.has('walk')}
function Model({member,index}) {
  const [key,name] = member, Model = models[name], ref = useRef()
  const st = useMemo(()=>({force:true,seed:0,phase:0,t:0,move:0,actW:0,look:0,wave:0}),[])
  useFrame(({clock})=>{
    ref.current.rotation.y = view.angle*Math.PI/180
    st.t = params.has('manual') ? view.time : clock.elapsedTime
    st.move = Number(view.walk)
    if(params.has('work') && members===batches[1]){
      st.act = [null,null,'hoe','plant','scoop',null][index]
      st.actW = 1
      st.farmTime = st.millTime = st.t
      if(name==='Suzu') st.millCarry='pin'
    }
    if(params.has('work') && members===batches[2]){
      st.act = name==='Kiko'?'sell':null
      st.actW = 1
      st.actT = 3
      if(name==='Daikichi') st.tool='spatula'
      if(name==='Fuku') st.teaGuest=st.teaServed=true
      const fid = {Tanabe:'watch',Hoshino:'notebook',Ishi:'ponder'}[name]
      if(fid && st.life){
        const L=st.life
        L.idle=5
        L.fid=fid
        L.fu=L.P.fidgets[fid]*.45
      }
    }
    if (st.pilot) st.pilot.sample(st,st.t*st.pilot.speed,st.move)
    else st.phase=st.t*9
  },-2)
  const half = params.get('portrait') === 'A' || (name === 'Hoshino' && params.has('soft'))
  const portrait = params.has('pass1') ? 0 : half ? .5 : 1
  const model = <Model {...(Model===Character?{cfg:VILLAGERS.find(c=>c.name===key)}:{})} st={st}
    scale={scales[name]??CAST_SCALE[name.toLowerCase()]} res={['Genji','Suzu'].includes(name)?60:['Yui','Hoshino','Fuku','Sachi','Tetsuo','Oharu'].includes(name)?52:44}/>
  return <group ref={ref} position={[(index-2.5)*.6,0,0]}>
    {params.has('before') ? model : <BatchMember member={member} st={st} portrait={portrait} fitA={params.get('fit')==='A'} cap={params.get('cap')==='A'?0:1} motion={params.get('motion')==='A'?.5:1} previous={params.has('previous')} bare={params.has('bare')}>{model}</BatchMember>}
  </group>
}
function Scene(){
  const {camera,size,advance,gl,scene}=useThree()
  useLayoutEffect(()=>{
    camera.lookAt(0,.44,0)
    camera.zoom=Math.min(size.width/3.6,size.height/1.04)
    camera.updateProjectionMatrix()
    let t=0
    window.batchShot=(angle,walk=false,time=0)=>{
      Object.assign(view,{angle,walk,time})
      advance(t+=1/16)
      gl.render(scene,camera)
      return gl.domElement.toDataURL()
    }
  },[camera,size,advance,gl,scene])
  return members.map((member,index)=><Model key={member[0]} member={member} index={index}/>)
}
createRoot(document.querySelector('main')).render(<Canvas orthographic dpr={1} frameloop={params.has('manual')?'never':'always'}
  gl={{antialias:true,alpha:true,toneMapping:0}} camera={{position:[0,.44,3],near:.01,far:10}}><Scene/></Canvas>)
