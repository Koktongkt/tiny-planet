import React,{useLayoutEffect,useMemo} from 'react'
import {createRoot} from 'react-dom/client'
import {Canvas,useThree,createPortal} from '@react-three/fiber'
import {Group,Matrix4,Vector3} from 'three'
import {Mitsuki,Koharu} from '../src/characters/villagers/BeeFamily.jsx'
import {makeSignature,signatureSpeed,signatures} from '../src/animation/beeSignatures.js'
import {ease} from '../src/animation/beeMotion.js'
import {MARKET_SEAT_TOP} from '../src/world/marketSeat.js'
import {ButterflyWings,flap,wings} from '../src/ButterflyWings.jsx'
import {makeProp,compose} from '../src/props/kit.js'
import '../src/props/items/beefarm.js'
import '../src/props/items/marketBench.js'
import '../src/props/houses/honeyCottage.js'
import '../src/art/vegetation/recipes.js'
import {mulberry32} from '../src/world/scatter.js'

const select=document.querySelector('select')
for(const [key,[title]] of Object.entries(signatures))select.add(new Option(key+' · '+title,key))
const manual=new URLSearchParams(location.search).has('manual')
select.hidden=manual
const actor=seed=>({seed,contextual:true,force:true,move:0,travel:0,phase:0,t:0,actW:0,obj:new Group()})
const palette=['#fff8dd','#ffb24b','#f78a82','#fffcee','#df95cb']
function garden(){
  const rand=mulberry32(231)
  return compose(k=>{
    function put(id,x,z,size,yaw,opts={}){
      k.use(id,new Matrix4().makeRotationY(yaw).scale(new Vector3(size,size,size)).setPosition(x,0,z),opts)
    }
    put('house-honey-cottage',-.67,-1.53,1.28,.24)
    put('bee-hive-box',.52,-.73,1.06,-.48,{kind:1})
    put('bee-hive-box',.95,-.98,1.14,-.3,{kind:2})
    put('fruit-basket',-.49,-.43,1.05,.28)
    for(let i=0;i<19;i++)put('vegFlowerBush',rand()*3-1.5,-1.12+rand()*.51,.62+rand()*.9,rand()*6)
    for(let i=0;i<145;i++){
      const x=rand()*2.6-1.3,z=rand()*1.35-.89
      if(Math.abs(x)<.38&&z>-.24)continue
      put(i%3?'vegFlower':'vegGrass',x,z,.66+rand()*.84,rand()*6,{tier:1,pal:{petal:palette[i%5]}})
    }
  })
}
function fixtures(){
  const hive=makeProp('bee-hive-box'),bench=makeProp('market-bench')
  const jar=makeProp('honey-jar'),table=makeProp('honey-table',{working:true})
  const visitor=new Group(),bee=makeProp('honey-bee'),butterfly=new Group()
  visitor.add(bee,butterfly)
  const flower=makeProp('vegFlower',{pal:{petal:'#ff9785'}})
  const bloom=new Group()
  flower.add(bloom);bloom.position.y=.062
  const cloth=new Group(),fruit=makeProp('fallen-persimmon'),branch=new Group()
  branch.add(fruit);fruit.position.set(-.09,-.059,0)
  return {hive,bench,jar,table,visitor,bee,butterfly,flower,bloom,cloth,fruit,branch}
}
function Review(){
  const actors=useMemo(()=>[actor(1),actor(3)],[])
  const refs=useMemo(fixtures,[]),yard=useMemo(garden,[])
  const {advance,camera,size}=useThree()
  useLayoutEffect(()=>{
    const {hive,bench,jar,table,visitor,bee,butterfly,flower,cloth,branch}=refs
    let current='',stamp=0,signature,s,elapsed=0,travel=0,previous=0
    const axis=new Vector3()
    function tick(id,t,dt){
      const kid=id[0]==='C',walking=['C1','C3','C5'].includes(id),inspect=id==='B1'||id==='B6'
      if(current!==id||t===0||t<previous){
        current=id;travel=0
        signature=makeSignature(id,refs)
        actors.forEach((a,i)=>{a.obj.visible=i===Number(kid);a.signature=null})
        s=actors[Number(kid)]
        s.phase=s.t=s.travel=s.move=s.fast=0
        s.seatSurface=['B8','C7'].includes(id)?MARKET_SEAT_TOP:null
        bench.visible=s.seatSurface!=null
        bench.position.set(0,0,-.035)
        hive.visible=inspect
        hive.position.set(id==='B6' ? .302 : .249,0,.036)
        hive.rotation.y=-1.25
        table.visible=cloth.visible=id==='B5'
        table.position.set(0,0,.208)
        jar.visible=id==='B2'||id==='B5'
        branch.visible=id==='C6'
        branch.position.set(.28,.491,.055)
        flower.visible=['B3','C2','C9'].includes(id)
        flower.scale.setScalar(kid?1.12:1.5)
        flower.position.set(kid?.058:.087,0,kid?.094:.119)
        visitor.visible=['B1','B6','B8','C1','C3','C8'].includes(id)
        bee.visible=id!=='C3';butterfly.visible=!bee.visible
      }
      previous=t
      const ramp=(a,b)=>ease((t-a)/(b-a))
      const dist=signatureSpeed(id,t,s)*dt
      travel+=dist
      const yaw=walking?1.03:inspect?.28:id==='C6'?.47:id==='C10'?-.34:0
      s.obj.rotation.y=yaw
      s.obj.position.set(walking?travel*Math.sin(yaw)-.16:0,0,walking?travel*Math.cos(yaw):0)
      const x=s.obj.position.x,z=s.obj.position.z
      if(id==='B5'){
        const pull=ramp(.55,1.68),wipe=ramp(2.25,2.87)*(1-ramp(4.06,4.63))
        jar.position.set(.1-.067*pull,.16+.012*Math.sin(pull*Math.PI),.148+.007*pull)
        jar.rotation.set(0,.84*(1-pull),0)
        cloth.position.set(-.083+.052*wipe*Math.sin((t-2.25)*5),.164,.123+wipe*(.008+.011*Math.cos(t*5)))
      }
      if(id==='B3'||id==='C2')flower.rotation.z=.18*Math.sin(t*5)*ramp(1,1.45)*(1-ramp(2.4,3.2))
      if(id==='C1'||id==='C3'){
        const fly=id==='C3'
        visitor.position.set(x+.216+.04*Math.sin(t*2.23)+.21*ramp(3.5,5),.302+.069*Math.sin(t*3.45)+.16*ramp(3.6,5),z+.102+.066*Math.cos(t*2.08))
        if(fly)flap(butterfly,t)
      }else if(id==='C8'){
        const approach=ramp(0,1.23),leave=ramp(1.58,2.67)
        visitor.position.set(-.31+.305*approach+.43*leave,.32+.04*Math.sin(t*5)+.09*leave,.125+.027*Math.cos(t*4))
      }else if(id==='B8')visitor.position.set(.32*Math.sin(t*1.64),.22+.075*Math.sin(t*2.7),.215)
      else visitor.position.set(.081+.053*Math.sin(t*3.5),.146+.036*Math.cos(t*4.1),.112+.064*Math.sin(t*2.36))
      visitor.scale.setScalar(id==='C1'?1.48:1)
      visitor.rotation.y=1.35+.52*Math.sin(t*3)
      visitor.rotation.z=.18*Math.cos(t*7)
      signature.step(s,t,dt,dist)
      const focus=id==='C10'?.14:id==='C6'?.28:kid?.195:id==='B3'?.24:.287
      const center=x+(inspect?.117:id==='C6'?.062:walking?.06:0)
      const a=walking?.24:inspect?.08:id==='B3'?.68:id==='C2'?.83:id==='C8'?.54:id==='C6'?.04:id==='B5'?-.7:id==='B2'?.48:id==='C9'?.69-.93*ramp(.42,2.7):id==='B4'?1.09:id==='C4'?.35:id==='B8'?.12:id==='C7'?.55:id==='C10'?.47:-.21
      const distance=(inspect?1.11:id==='C6'?.96:kid?.813:1.06)*Math.max(1,1.22*size.height/size.width)
      const elevation=id==='C10'?.21:id==='B5'?.31:inspect?.08:['B1','B3','C2','C4','B4'].includes(id)?.085:.235
      camera.position.set(center+Math.sin(a)*distance,focus+elevation*distance,z+Math.cos(a)*distance)
      camera.lookAt(axis.set(center,focus,z))
      stamp+=dt
      advance(stamp,true)
    }
    if(manual){window.renderSignature=tick;return ()=>{delete window.renderSignature}}
    let last=performance.now(),frame
    function animate(now){
      const dt=Math.max(0,Math.min(.05,(now-last)*.001))
      last=now
      elapsed=current===select.value?(elapsed+dt)%signatures[select.value][1]:0
      tick(select.value,elapsed,dt)
      frame=requestAnimationFrame(animate)
    }
    frame=requestAnimationFrame(animate)
    return ()=>cancelAnimationFrame(frame)
  },[advance,actors,camera,refs,size])
  return <>
    <color attach="background" args={['#c2e6f6']}/>
    <fog attach="fog" args={['#ffefc9',1.33,3.6]}/>
    <hemisphereLight args={['#fff8ed','#edd9b7',1.15]}/>
    <directionalLight position={[-3,6,4]} intensity={2.25} color="#fff1d4"/>
    <mesh rotation-x={-Math.PI/2} position-y={-.003}><planeGeometry args={[7,6]}/><meshToonMaterial color="#acc96b"/></mesh>
    <primitive object={yard}/>
    <primitive object={refs.hive}/><primitive object={refs.table}/><primitive object={refs.jar}/>
    <primitive object={refs.flower}/><primitive object={refs.bench}/>
    <primitive object={refs.visitor}/>{createPortal(<ButterflyWings material={wings[2]}/>,refs.butterfly)}
    <primitive object={refs.cloth}><mesh><boxGeometry args={[.068,.008,.041]}/><meshToonMaterial color="#ffedd6"/></mesh></primitive>
    <primitive object={refs.branch}>
      <mesh rotation-z={1.4}><cylinderGeometry args={[.027,.014,.41,9]}/><meshToonMaterial color="#7b4929"/></mesh>
      {[0,1,2].map(i=><mesh key={i} position={[i*.123-.109,.104+i*.02,-.019]} scale={[.13,.116,.12]}><sphereGeometry args={[1,12,9]}/><meshToonMaterial color={i===1?'#8eb948':'#73a744'}/></mesh>)}
    </primitive>
    <primitive object={actors[0].obj}><Mitsuki st={actors[0]} touch/></primitive>
    <primitive object={actors[1].obj}><Koharu st={actors[1]} touch/></primitive>
  </>
}
createRoot(document.querySelector('main')).render(<Canvas gl={{preserveDrawingBuffer:manual,antialias:true}} flat frameloop="never" camera={{fov:36,near:.01,far:12}}><Review/></Canvas>)
