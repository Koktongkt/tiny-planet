import React,{useEffect,useMemo} from 'react'
import {useFrame,createPortal} from '@react-three/fiber'
import {Group,Matrix4,Vector3} from 'three'
import {R,height} from '../world.js'
import {T} from '../common.jsx'
import {TOUCH} from '../touch.jsx'
import {G} from '../game/store.js'
import {wind} from '../world/wind.js'
import {honeyDelivery} from './delivery.js'
import {NPCS,TALK,WEATHER,registerLocal} from '../talk/state.js'
import {MARKET_SEAT_TOP} from '../world/marketSeat.js'
import {makeProp} from '../props/kit.js'
import '../art/vegetation/recipes.js'
import '../props/items/beefarm.js'
import {ButterflyWings,flap,wings} from '../ButterflyWings.jsx'
import {Mitsuki,Koharu} from '../characters/villagers/BeeFamily.jsx'
import {stepBee,ease} from '../animation/beeMotion.js'
import {makeSignature,signatures} from '../animation/beeSignatures.js'
import {pairedMotion} from '../animation/beeTogether.js'
import {gathering} from './gathering.js'
import {farmCompany} from './company.js'
import {SLOTS,callBee} from './bees.js'
import {companyMotion} from '../animation/beeCompany.js'
import {familyClock} from './together.js'
import {dailyWalker} from './daily.js'
import {makeLocal} from '../npc/neighbours.js'
import {HOME_S,frame,HIVES,TABLE} from './layout.js'

// Retain the day stamps when the models unload while visiting another region.
const records=[{},{}]
const topics={
  B1:'hive',B6:'hive',B2:'honey',B5:'honey',B3:'flowers',B8:'bench',
  C1:'bee',C2:'flowers',C3:'flowers',C7:'bench',C8:'bee',C9:'flowers',
  F6:'pip',F7:'pip',F8:'pip',G6:'bee',G9:'bench',delivery:'delivery'
}
// Where they are between two jobs, for the small things that happen by chance (npc/moments.js)
const spares={B1:'hive',B6:'hive',B2:'honey',B5:'honey',B3:'flowers',B4:'breeze',B7:'breeze',
  C1:'bee',C8:'bee',C2:'flowers',C9:'flowers',C3:'flowers',C4:'bag',C5:'skip',C10:'skip',C6:'fruit'}
function resident(kid){
  const record=records[Number(kid)]
  const walk=dailyWalker(kid,record),obj=new Group()
  const st={obj,seed:kid?3:1,contextual:true,phase:0,move:0,t:0,travel:0,actW:0}
  const key=kid?'koharu':'mitsuki'
  const npc={key,st,obj,n:walk.n,h:kid?.371:.575,ready:false,w:{talking:false}}
  const local=makeLocal(npc)
  walk.connect(npc)
  const gaze=new Vector3(),front=new Vector3(),sceneFace=new Vector3()
  let chatTime=0,turned=false
  const refs={visitor:new Group(),flower:makeProp('vegFlower',{pal:{petal:'#ff9785'}}),bloom:new Group()}
  const {visitor,flower,bloom}=refs
  // Only a mark: one of the farm's own bees flies there (bees.js).
  const bee=new Group(),props=new Group(),beeAt=new Vector3(),beeWay=new Vector3()
  visitor.add(bee)
  flower.add(bloom);bloom.position.y=.062
  flower.scale.setScalar(kid?1.12:1.5)
  obj.add(visitor,flower)
  if(kid){
    refs.fruit=new Group()
    refs.fruit.position.set(.15,.44,.15)
    refs.wings=new Group()
    visitor.add(refs.wings)
    obj.add(refs.fruit)
  }else{
    const h=HIVES[0]
    const hive=refs.hive=new Group(),table=new Group()
    frame(h.x,h.y,h.x+1,h.y+h.turn).decompose(hive.position,hive.quaternion,hive.scale)
    frame(TABLE.x,TABLE.y,TABLE.fx,TABLE.fy).decompose(table.position,table.quaternion,table.scale)
    refs.jar=makeProp('honey-jar')
    refs.cloth=new Group()
    refs.display=makeProp('honey-jar')
    table.add(refs.display,refs.cloth)
    obj.add(refs.jar)
    props.add(hive,table)
  }
  const delivery=kid?null:honeyDelivery(props)
  const sky={people:NPCS}
  const social=companyMotion()
  const clips={},basis=new Matrix4(),side=new Vector3()
  function update(dt,moment,step,visit,travel){

    sky.phase=T.phase;sky.rain=T.rain;sky.kind=WEATHER.kind
    sky.day=G.s.day;sky.now=wind.time.value;sky.busy=!!TALK.open||G.ui.panel==='gift'
    const talking=npc.w.talking||(G.ui.panel==='gift'&&G.ui.gift===key)
    st.talking=talking
    const scene=npc.scene // for one talk in a story: by the hive with her (stories/things/scenes.js). The day waits, and goes on after it.
    if(scene)moment=visit=null
    sky.paused=talking||!!scene
    const d=walk.tick(st,dt,sky)
    const {id,time:t}=walk,n=npc.n=scene?scene.n:walk.n,mode=scene?'rest':walk.mode
    const face=scene?sceneFace.copy(scene.at).projectOnPlane(n).normalize():walk.face
    npc.ready=obj.visible=mode!=='inside'
    if(!talking)npc.stage=topics[id]||(walk.trip?'market':undefined)
    st.spare=mode==='rest'&&!walk.trip&&!moment&&visit?.index!==Number(kid)&&spares[id]||null
    const seated=mode==='perform'&&(id==='B8'||id==='C7')
    const action=!talking&&mode==='perform'&&!walk.trip?id:''
    if(!kid&&TALK.keeper){
      const keeper=TALK.keeper
      if(!talking&&id==='delivery'&&mode==='perform')keeper.honeyVisit={n:walk.n,t}
      else if(keeper.honeyVisit?.n===walk.n)delete keeper.honeyVisit
    }
    if(!kid){
      refs.jar.visible=action==='B2'
      refs.cloth.visible=action==='B5'
      const pull=action==='B5'?ease((t-.55)/1.1)*(1-ease((t-4.1)/.9)):0
      refs.display.position.set(-.01-.03*pull,.16+.009*Math.sin(Math.PI*pull),.03+.065*pull)
      refs.cloth.position.set(.077+.038*Math.sin(t*5),.164,.087+.005*Math.sin(t*4))
    }
    if(!obj.visible){local.leave();delivery?.(st,walk);return}
    obj.position.copy(n).multiplyScalar(R+height(n))
    // Face the player independently of the saved route heading.
    const player=window.__player?.n
    if(talking&&!seated&&player){
      gaze.copy(player).projectOnPlane(n).normalize()
      turned=true
    }else{
      gaze.copy(face)
      st.turnFor?.(gaze)
      gaze.projectOnPlane(n).normalize()
      if(st.hobby)turned=true
    }
    // Round to her and back again on their feet, never in one jump. The walk goes on from the way they are turned.
    if(turned&&!talking&&!st.hobby&&(mode==='walk'||mode==='rest')){face.copy(front).projectOnPlane(n).normalize();gaze.copy(face);turned=false}
    const angle=front.angleTo(gaze)
    if(turned&&!seated&&angle>.02)front.projectOnPlane(n).normalize().applyAxisAngle(n,Math.min(angle,dt*4)*(side.crossVectors(front,gaze).dot(n)<0?-1:1))
    else{front.copy(gaze);if(!talking&&!st.hobby)turned=false}
    chatTime=talking?chatTime+dt:0
    // The shared layers: noticing, making way, weather, bumps. Signatures,
    // paired moments and visits are authored and keep the pose (st.scene).
    local.join()
    local.update(dt,front,{own:true,talking,seated,stage:npc.stage,
      scene:!talking&&!!(moment||visit?.index===Number(kid)||action||mode==='conversation'||mode==='playing')})
    obj.quaternion.setFromRotationMatrix(basis.makeBasis(side.crossVectors(n,front),n,front))
    delivery?.(st,walk)
    visitor.visible=['C1','C3','C8','B8'].includes(action)
    if(visitor.visible){
      visitor.scale.setScalar(1)
      const chase=id==='C3'
      bee.visible=!chase
      if(kid)refs.wings.visible=chase
      if(chase)flap(refs.wings,t)
      if(id==='C8')visitor.position.set(-.29+.29*ease(t/1.22)+.42*ease((t-1.6)/1.1),.32+.038*Math.sin(t*5),.134)
      else if(id==='B8')visitor.position.set(.32*Math.sin(t*1.64),.22+.075*Math.sin(t*2.7),.215)
      else visitor.position.set(.08*Math.sin(t*2.3),.3+.062*Math.sin(t*3.45),.225+.2*ease((t-3.6)/1.4))
      visitor.rotation.y=t*1.6
    }
    flower.visible=['B3','C2','C9'].includes(action)
    if(flower.visible)flower.scale.setScalar(kid?1.12:1.5)
    if(flower.visible&&id!=='C9'){
      flower.position.set(kid?.058:.087,0,kid?.094:.119)
      flower.rotation.z=.16*Math.sin(t*5)*ease(t-1)
    }
    st.seatSurface=moment?.id==='E6'||moment?.id==='G9'||seated?MARKET_SEAT_TOP*HOME_S-.004:null
    if(talking){
      st.entry=1;st.signature=null;st.life=null;st.greeting=false
      st.act=seated?'sit':'chat';st.actW=1;st.actT=chatTime;st.t+=dt
      stepBee(st,dt,0,n,front,{social:true})
    }else if(visit?.index===Number(kid)){
      social(st,dt,travel,n,face,visit)
    }else if(moment){step(st,dt,travel,n,face)}else if(action){
      const clip=clips[id]??=makeSignature(id,id==='B5'?{...refs,jar:refs.display}:refs)
      st.entry=ease(Math.min(t,signatures[id][1]-t)/.48)
      clip.step(st,t,dt,d,false,n)
    }else{
      st.entry=1;st.greeting=false;st.signature=null;st.life=null
      st.act=mode==='walk'?null:'look';st.actW=st.act?1:0;st.actT=t
      if(mode==='conversation'){
        st.act=t<1&&kid?'wave':t<1.85?'chat':'look'
        st.greeting=true
      }
      if(mode==='playing'){
        // A wave, then two short jumps in response to Momo's play animation.
        st.act=t<1.1||t>=3.5?'wave':'hop'
        st.actT=st.act==='wave'?t:(t-1.1)%1.2
        st.greeting=true
      }
      st.t+=dt
      stepBee(st,dt,d,n,face,{weather:WEATHER.kind})
    }
  }
  // One of the farm's bees to wherever a scene has set its mark, or to where a small moment asks for one.
  const call=(slot,node)=>callBee(slot,node.localToWorld(beeAt),beeWay.transformDirection(node.matrixWorld))
  st.bee=(i,root,x,y,z,yaw=0)=>{beeAt.set(x,y,z);beeWay.set(Math.sin(yaw),0,Math.cos(yaw));call(SLOTS[key]+i,root)}
  const visit=()=>{
    if(!obj.visible||!visitor.visible||!bee.visible)return
    beeAt.setScalar(0);beeWay.set(0,0,1)
    call(SLOTS.visitor+Number(kid),visitor)
  }
  return {st,walk,refs,props,update,npc,local,visit}
}
function Local({a,kid=false}){
  const {st,refs,props,walk}=a
  useEffect(()=>registerLocal(a.npc),[a])
  useEffect(()=>()=>{a.local.leave();walk.dispose()
    if(TALK.keeper?.honeyVisit?.n===walk.n)delete TALK.keeper.honeyVisit
  },[walk])
  const Model=kid?Koharu:Mitsuki
  return <>
    <primitive object={props}/>
    <primitive object={st.obj}><Model st={st} touch={TOUCH}/></primitive>
    {kid?createPortal(<ButterflyWings material={wings[2]}/>,refs.wings):
      createPortal(<mesh><boxGeometry args={[.056,.006,.034]}/><meshToonMaterial color="#ffedd6"/></mesh>,refs.cloth)}
  </>
}
export default function Residents(){
  const family=useMemo(()=>{
    const mother=resident(false),child=resident(true),light=new Group()
    const motion=pairedMotion(mother,child,light)
    const pair=[mother.walk,child.walk]
    const clock=familyClock(pair,records[0]),company=farmCompany(pair,records[0])
    return {mother,child,light,motion,clock,company,sky:{},start:[new Vector3(),new Vector3()],dist:[0,0]}
  },[])
  const {mother,child,light,motion,clock,company,sky,start,dist}=family
  useEffect(()=>()=>{company.stop();gathering.amount=0},[company])
  useFrame((_,delta)=>{
    if(!mother.st.pilot||!child.st.pilot)return
    const dt=Math.min(delta,.05)
    sky.kind=WEATHER.kind;sky.dusk=T.dusk;sky.phase=T.phase;sky.rain=T.rain;sky.day=G.s.day;sky.busy=!!TALK.open||G.ui.panel==='gift'
    start[0].copy(mother.walk.n);start[1].copy(child.walk.n)
    const moment=clock.tick(dt,sky)
    sky.now=wind.time.value
    const visit=clock.active?null:company.tick(dt,sky,NPCS,window.__dog)
    if(moment||visit){
      dist[0]=start[0].distanceTo(mother.walk.n)*R
      dist[1]=start[1].distanceTo(child.walk.n)*R
    }
    gathering.amount=moment?.id==='G10'?ease(Math.min(moment.t/2,(moment.spec.length-moment.t)/2)):0
    motion.sync(moment)
    mother.update(dt,moment,motion.steps[0],visit,dist[0])
    child.update(dt,moment,motion.steps[1],visit,dist[1])
    motion.prepare(moment)
    mother.visit();child.visit()
  },-2)
  return <>
    <Local a={mother}/><Local a={child} kid/>
    <primitive object={light}>
      <mesh><sphereGeometry args={[.009,8,6]}/><meshBasicMaterial color="#ffffa1" toneMapped={false}/></mesh>
      <mesh><sphereGeometry args={[.024,8,6]}/><meshBasicMaterial color="#f1ff88" transparent opacity={.24} depthWrite={false}/></mesh>
    </primitive>
  </>
}
