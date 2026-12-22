import {stepKeeper,customerPose} from '../src/animation/storeActor.js'
import {HOME_S} from '../src/home/yard.js'
import {storeFit,storeFloor,STORE_STAFF_Z} from '../src/world/storeFit.js'
import {makeStation,visitProps} from '../src/props/items/masaru.js'
import {jobs,ledgerStart,beginWork} from '../src/animation/storeWork.js'
import React,{useLayoutEffect,useMemo,useRef} from 'react'
import {createRoot} from 'react-dom/client'
import {Canvas,useThree,useFrame} from '@react-three/fiber'
import {MathUtils,Vector3,Object3D} from 'three'
import {duration,beat,passNote,expressions} from '../src/animation/masaru.js'
import {handoffPoint} from '../src/animation/handoff.js'
import Masaru from '../src/characters/villagers/Masaru.jsx'
import Seller from '../src/characters/villagers/HarbourSellers.jsx'
import BatchMember from '../src/characters/rig/BatchMember.jsx'
import {makeProp} from '../src/props/kit.js'
import '../src/props/items/market.js'
import '../src/props/items/marketBench.js'
import {MARKET_SEAT_TOP} from '../src/world/marketSeat.js'
const q=new URLSearchParams(location.search),manual=q.has('manual')
const scale=storeFit(HOME_S),floor=storeFloor(scale)*scale
const clips={walk:7.5,breeze:3,...duration,...jobs}
const actor=()=>({contextual:true,manualClips:true,phase:0,t:0,move:0,seed:0,actW:0,accent:1})
const select=document.querySelector('select')
for(const name in clips)select.add(new Option(name,name))
select.value=q.get('scene')||'walk'
select.hidden=manual
const nagi=['nagi','Nagi',.58,'']
const paving=Array.from({length:96},(_,i)=>[(i%12-5.5+(Math.floor(i/12)%2)*.5)*.26,-.013,(Math.floor(i/12)-4)*.2])
function Review(){
 const {scene,camera,size,advance,gl}=useThree()
 // Draw once after the props have followed both rigs. Pose-only samples can
 // advance every animation callback without submitting duplicate GPU work.
 useFrame(()=>{},1)
 const ground=useRef(),me=useRef(),visitor=useRef(),bench=useRef(),note=useRef(),meet=useRef()
 const [st,guest]=useMemo(()=>[actor(),actor()],[])
 const shop=useMemo(makeStation,[])
 const visits=useMemo(visitProps,[])
 const sample=useMemo(()=>{const obj=shop.parts.goods.clone();obj.visible=false;return obj},[shop])
 useLayoutEffect(()=>()=>visits.dispose(),[visits])
 useLayoutEffect(()=>()=>shop.dispose(),[shop])
 const store=useMemo(()=>makeProp('market-general-store'),[])
 const counter=useMemo(()=>makeProp('market-general-store',{working:true}),[])
 const seat=useMemo(()=>makeProp('market-bench'),[])
 useLayoutEffect(()=>{
   const n=new Vector3(0,1,0),fwd=new Vector3()
   const left=new Vector3(),right=new Vector3()
   const receive=customerPose(shop)
   let stamp=0,age=0,id='',distance=0,x=0,z=0
   function tick(name,t,dt,draw=true){
     const job=name in jobs,delivery=name==='delivery',serve=name==='serve',walking=name==='walk',pair=name==='note'||serve,sitting=name==='sit',close=expressions.includes(name)
     const inside=job&&name!=='sweep'
     if(id!==name||t===0){
       id=name;st.travel=distance=z=st.move=0;x=walking?-.36:pair?.141:0
       st.idleTime=0
       beginWork(st,shop,name)
       ground.current.position.y=inside?-floor:0
       counter.visible=inside;store.visible=!inside
       visitor.current.position.set(serve?-.18:-.141,serve?.047*scale-floor:0,serve?.294:0)
       visitor.current.rotation.y=serve?2.83:.79
       meet.current.position.set(serve?-.089:0,serve?.244:.249,serve?.143:.072)
       if(serve)x=0
     }
     visitor.current.visible=pair;note.current.visible=pair&&!serve
     bench.current.visible=sitting
     if(job){
       distance+=stepKeeper(st,me.current,shop,t,dt)
       x=me.current.position.x;z=me.current.position.z
       fwd.set(Math.sin(shop.yaw),0,Math.cos(shop.yaw))
     }else{
       const yaw=walking?1.36-1.62*MathUtils.smoothstep(t,3.36,4.94):pair?-.79:sitting?-.43:name==='pencil'?-.23:close?.1:-.12
       const v=walking?beat(t,.1,.75,5.87,6.25)*(.55+.55*MathUtils.smoothstep(t,1.45,2.4)):0
       const ds=v*st.pilot.speed*dt
       distance+=ds
       x+=ds*Math.sin(yaw);z+=ds*Math.cos(yaw)
       const stand=sitting?.103*(1-beat(t,0,.46,clips[name]-.52,clips[name])):0
       me.current.position.set(x+stand*Math.sin(yaw),0,z+stand*Math.cos(yaw));me.current.rotation.y=yaw
       st.t=t;st.actionTime=t;st.act=walking||name==='breeze'?null:name
       st.actW=st.act?beat(t,0,.46,clips[name]-.52,clips[name]):0
       st.seatSurface=sitting?MARKET_SEAT_TOP:null
       st.pilot.advance(st,ds,dt)
       fwd.set(Math.sin(yaw),0,Math.cos(yaw))
       st.stepIdle(dt,false,false,null,true)
       st.motionDriver.step(st,dt,n,fwd,true,true,false,name==='listen',name==='breeze'?'breezy':'clear')
     }
     for(const state of [st,guest]){
       state.familyTime=t;state.actionPose=pair?state.transfer:null
     }
     guest.t=t;guest.act=pair?'note':null;guest.actW=pair?st.actW:0
     guest.motionDriver.step(guest,dt,n,fwd,true,true,false,pair,'clear')
     const account=name in ledgerStart?MathUtils.smoothstep(t,ledgerStart[name],ledgerStart[name]+2.25):0
     const zoom=name==='pencil'?beat(t,8.5,10.1,12.9,14.6):0
     const height=delivery?.85:name==='sweep'?.83:name==='wrap'?.57:close?.54:pair?.86:walking?.84:name==='pencil'||name==='ledger'?.57-.26*zoom:.71
     const cy=close?.376:(name==='pencil'||name==='ledger')?.333-.089*zoom:.289
     const cx=walking?x*.75:delivery?x*.7:name==='sweep'?.108:0
     camera.position.set(cx+(job&&!pair&&!delivery?-.89+account*2.24:0),cy+((name==='pencil'||name==='ledger')?.8-zoom*.21:job&&!pair&&!delivery?1.12-account*.54:.49),3+z)
     camera.lookAt(cx,cy,z)
     camera.zoom=Math.min(size.height/height,size.width/(pair?.82:.56-.25*zoom))
     if(inside){
       const wide=(name==='opening'||name==='restock'||delivery||name==='serve')?1-MathUtils.smoothstep(t,.4,1.95):0
       const view=name==='wrap'?.7:serve?1.01:delivery?1.11:.846
       const targetX=delivery?x*.55:serve?-.055:0
       const targetY=.29+.11*wide
       const angle=serve?2.28:delivery?-.39:name==='wrap'?-.56:-.66+account*1.14
       camera.position.set(targetX+angle,targetY+(name==='wrap'?1.13:serve?.76:.94),3.06)
       camera.lookAt(targetX,targetY,.062)
       camera.zoom=Math.min(size.height,size.width)/(view+(1.67-view)*wide)
     }
     camera.updateProjectionMatrix()
     stamp+=dt
     advance(stamp)
     if(pair){
       st.hand.getWorldPosition(left);guest.hand.getWorldPosition(right)
       if(!serve){
         handoffPoint(note.current.position,'note',t,left,right)
         note.current.position.y+=.01
       }
     }
     if(draw)gl.render(scene,camera)
     const B=st.masaruBones
     return [B.head.rotation.x,B.head.rotation.y,B.head.rotation.z,B.chest.rotation.x,B.upR.rotation.x,
       B.foL.rotation.x,st.phase,st.move,st.life.arc,st.life.brow,st.life.open,st.life.blush,
       st.masaru.book,st.masaru.pen,st.tipError,st.life.wide,st.life.squint,distance,
       pair?left.distanceTo(right):0,st.turn,B.thL.rotation.x,B.root.position.y,st.gripError,st.strokeX,st.elbowX,st.contacts,st.contactError,serve?shop.parts.goods.position.y:0,serve?shop.parts.goods.position.z:0]
   }
   for(const state of [st,guest]){
     const child=state===guest
     state.transfer=(B,S)=>{
       if(shop.name==='serve'){
         if(child)receive(B,S)
       }else passNote(B,S,state,child,meet.current)
       const k=child&&shop.name!=='serve'?'R':'L'
       state.hand??=new Object3D()
       if(state.hand.parent!==B['fo'+k])B['fo'+k].add(state.hand)
       state.hand.position.subVectors(S['hd'+k],S['el'+k])
     }
   }
   let handle,last
   if(manual){
     window.clips=clips
     window.companyFrame=(kind,t,draw=false)=>{
       st.company={kind,t}
       st.visitProp=visits.show(kind)
       st.pip=kind==='pip'?t:0
       st.sampleTime=t
       st.extra=kind==='extra'
       sample.visible=st.extra||kind==='show'
       st.sample=sample.visible?sample:null
       st.service=0
       st.doze=kind==='doze'
       const row=tick(st.doze?'sleepy':'look',t,.05,draw)
       const prop=st.visitProp||st.sample
       return [...row,prop?.position.y??0,prop?.rotation.x??0]
     }
     window.frame=(name,t,dt,capture=true)=>{
       const values=tick(name,t,dt,capture||t===0||t>=clips[name]||Math.abs(t-clips[name]/2)<dt/2)
       return [values,capture?gl.domElement.toDataURL('image/jpeg',.94):'',gl.info.render.calls]
     }
   }else{
     const loop=now=>{
       const dt=Math.min(.05,(now-(last??now-16))/1000)
       last=now
       if(id!==select.value||age>=clips[id])age=0
       tick(select.value,age,dt);age+=dt
       handle=requestAnimationFrame(loop)
     }
     handle=requestAnimationFrame(loop)
   }
   return ()=>{cancelAnimationFrame(handle);delete window.frame;delete window.companyFrame}
 },[scene,camera,size,advance,gl,st,guest,shop,store,counter,visits,sample])
 return <>
   <color attach="background" args={['#f7e2bb']}/>
   <hemisphereLight intensity={1.85} color="#fff0d7" groundColor="#eab58e"/>
   <directionalLight position={[3,5,4]} intensity={1.9}/>
   <primitive object={shop.station}/>
   <primitive object={visits.group}/>
   <primitive object={sample}/>
   <primitive object={counter} position={[0,-floor,-STORE_STAFF_Z*scale]} scale={scale}/>
   <primitive object={store} position={[-.38,0,-.76]} scale={1.24}/>
   <group ref={ground}>
   <mesh rotation-x={-Math.PI/2} position-y={-.004}><planeGeometry args={[10,10]}/><meshBasicMaterial color="#c29d70"/></mesh>
   {paving.map((pos,i)=><mesh key={i} position={pos}><boxGeometry args={[.257,.025,.198]}/><meshBasicMaterial color={['#e6c898','#ebd1a3','#e9cca0','#f0d5ab'][(i*11+Math.floor(i/12))%4]}/></mesh>)}
   </group>
   <group ref={bench}><primitive object={seat} position={[.014,0,-.032]} rotation-y={-.43}/></group>
   <group ref={me}><Masaru st={st} touch={q.has('touch')}/></group>
   <group ref={visitor} position={[-.141,0,0]} rotation-y={.79}>
    <BatchMember member={nagi} st={guest}><Seller st={guest}/></BatchMember>
   </group>
   <group ref={meet} position={[0,.249,.072]}/>
   <group ref={note}><mesh><boxGeometry args={[.056,.036,.01]}/><meshBasicMaterial color="#fff1bc"/></mesh>
    <mesh position-z={.006}><boxGeometry args={[.009,.036,.002]}/><meshBasicMaterial color="#be5737"/></mesh></group>
 </>
}
createRoot(document.querySelector('main')).render(<Canvas frameloop="never" orthographic dpr={1}
 gl={{antialias:true,toneMapping:0}} camera={{near:.01,far:20}}><Review/></Canvas>)
