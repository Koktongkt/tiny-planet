import React,{useLayoutEffect,useMemo,useRef} from 'react'
import {useFrame} from '@react-three/fiber'
import {Matrix4,Vector3,MathUtils} from 'three'
import {T,q} from '../../common.jsx'
import {G} from '../../game/store.js'
import {routeSpeed} from '../../animation/controller.js'
import {rot,DAY_SEC} from '../../time/clock.js'
import {HOME} from '../../home/state.js'
import {company,surprises,talkDistance,shopStage} from '../../npc/masaruCompany.js'
import {NPCS,WEATHER,TALK} from '../../talk/state.js'
import {R,height} from '../../world.js'
import {SLOTS} from '../../world/square.js'
import {MARKET_SEAT_TOP} from '../../world/marketSeat.js'
import {STORE_STAFF_Z,MASARU_HEIGHT,KEEPER_SCALE,storeFloor} from '../../world/storeFit.js'
import {makeStation,visitProps} from '../../props/items/masaru.js'
import {jobs,beginWork} from '../../animation/storeWork.js'
import {duration} from '../../animation/masaru.js'
import {stepKeeper} from '../../animation/storeActor.js'
import {attention,duty,keeperTasks,makeStoreDay,minuteAt} from '../../npc/masaruDay.js'
import {shopWalker} from '../../npc/masaruRoute.js'
import {makeLocal} from '../../npc/neighbours.js'
import {TOUCH} from '../../touch.jsx'
import Masaru from './Masaru.jsx'

const outdoors=['look','glasses','content','pockets','look']
function outdoorAction(at,count){
  if(at==='bench')return 'sit'
  if(at==='sweep'&&count%3!==2)return 'sweep'
  if(at==='front'&&count%6===0)return 'wave'
  if(at==='board'&&count%3===0)return 'note'
  if((at==='kiko'||at==='daikichi')&&count%4===0)return count?'listen':'bow'
  return outdoors[Math.floor(Math.random()*outdoors.length)]
}
function createDay(store){
  const st={contextual:true,manualClips:true,phase:0,t:0,move:0,seed:0,actW:0,accent:1}
  const walk=shopWalker(),shop=makeStation(),greet=attention()
  const mat=new Matrix4(),side=new Vector3(),scale=store.scale.x
  const counter=new Vector3(0,storeFloor()*scale,STORE_STAFF_Z*scale)
    .applyQuaternion(store.quaternion).add(store.position)
  const stock=shop.parts.stock.clone(),sample=shop.parts.goods.clone()
  sample.visible=false
  const parcel=shop.parts.pack.clone(),visits=visitProps()
  parcel.position.set(0,.199,.112);parcel.visible=false
  const friends=company(),rare=surprises()
  const keeper={key:'masaru',w:{talking:false},st,n:walk.n,h:MASARU_HEIGHT,
    distance:p=>talkDistance(walk.at||(!walk.inside&&'path'),walk.n,p)}
  let showing=0,showLater=false,extra=false,wasTalking=false
  const facing=new Vector3(),behind=new Vector3(0,0,1).applyQuaternion(store.quaternion),world={n:walk.n,quaternion:null}
  const local=makeLocal(keeper)
  walk.connect(keeper)
  let day,plan,choose,last,queued,count=0,now=0,t=0,end=0,rest=0,sleeping=false
  function stride(ds,dt){
    stock.visible=true
    st.act=null;st.actW=0;st.t=now;st.seatSurface=null
    st.pilot.advance(st,ds,dt)
    st.stepIdle(dt,false,false,null,true)
    st.motionDriver.step(st,dt,walk.n,keeper.facing,true,true,false,false,WEATHER.kind)
  }
  function frame(base,root,dt){
    const m=minuteAt(rot.a),wet=T.rain>.08||/rain|storm|drizzle/.test(WEATHER.kind)
    if(day!==G.s.day||!plan){
      day=G.s.day;plan=makeStoreDay(day);choose=keeperTasks()
    }
    const speed=routeSpeed(st,.14,'brisk')*KEEPER_SCALE
    const want=duty(plan,m,wet,1440/(DAY_SEC*speed))
    const talking=keeper.w.talking
    if(!talking&&want==='sleep'&&(sleeping||last===undefined||walk.at==='home')){
      local.leave();friends.release();keeper.ready=keeper.pipReady=false;sample.visible=false;sleeping=true;base.visible=false;stock.visible=true;walk.dispose();return
    }
    if(want==='arrival'&&last===undefined)walk.step('home',0,0)
    sleeping=false;base.visible=true
    now+=dt
    // A small moment is seen through before the next errand (characters/rig/moment.js).
    const dest=st.hobby&&walk.at?walk.at:want==='sleep'?'home':want==='arrival'?'counter':want
    const dog=window.__dog
    const pip=dog?.visitKey==='masaru'&&dog.state==='visitGreet'&&!talking&&!st.hobby
    const ds=talking||pip?0:walk.step(dest,dt,speed)
    const {n,face,at}=walk
    if(q.has('storeAudit'))window.__storeAudit={m,want,at,job:shop.name,t,wet,ds,service:st.service}
    // A shelf reach or a box lift must not move the player's tap target.
    keeper.obj=base
    keeper.ready=!!at||!walk.inside
    keeper.stage=shopStage(at,shop.name)
    if(at!==last){
      friends.release()
      showing=0;showLater=extra=false;sample.visible=parcel.visible=false;st.sample=null
      count=t=end=rest=0;last=at;queued=null
      beginWork(st,shop,'idle')
      root.position.setScalar(0);root.rotation.y=0
    }
    if(at==='counter'){
      base.position.copy(counter);base.quaternion.copy(store.quaternion)
    }else{
      base.position.copy(n).multiplyScalar(R+height(n)+.012)
      if(walk.inside)base.position.addScaledVector(n,storeFloor()*scale*(1-MathUtils.smoothstep(n.distanceTo(SLOTS.store.n)*R,.375,.51)))
    }
    const player=HOME.inside||HOME.alt?null:window.__player
    const near=keeper.ready&&keeper.distance(player)<(at==='counter'?.62:.72)
    const welcome=greet(dt,near,talking)
    let cue=friends.step(at,n,NPCS,now,talking||pip||near||!!TALK.open||!!queued||!!st.hobby)
    const honey=keeper.honeyVisit
    if(!cue&&honey&&at==='counter'&&!near&&!st.hobby&&!talking&&!pip&&!TALK.open&&!queued&&
      honey.n.distanceTo(n)*R<.7&&['look','content','focus','idle'].includes(shop.name)){
      cue={kind:'honey',other:honey.n,t:honey.t}
    }
    keeper.pipReady=!cue&&!talking&&!st.hobby&&!wet&&(at==='front'||at==='watch')
    if(st.company!==cue)st.visitProp=visits.show(cue?.kind)
    st.company=cue
    st.pip=pip?dog.t:0
    const other=talking?player?.n:pip?dog.n:cue?.other
    if(other&&at!=='counter'&&at!=='bench'){
      facing.copy(other).projectOnPlane(n).normalize()
      face.lerp(facing,Math.min(1,dt*7)).normalize()
    }
    // The shared layers: turning on his feet, noticing, weather, bumps. A
    // visit, Pip or his own welcome keeps the pose (st.scene).
    local.join()
    const behindCounter=at==='counter'
    const heading=local.update(dt,behindCounter?behind:face,{talking,stage:keeper.stage,indoors:walk.inside,own:behindCounter,
      seated:at==='bench'||behindCounter,scene:!!(cue||pip||st.service>.05&&!talking)})
    if(!behindCounter)base.quaternion.setFromRotationMatrix(mat.makeBasis(side.crossVectors(n,heading).normalize(),n,heading))
    world.quaternion=base.quaternion
    if(talking&&!wasTalking&&at==='counter')showLater=true
    wasTalking=talking
    st.service=talking?1:welcome
    st.serviceTime=st.service?(st.serviceTime||0)+dt:0
    const paused=!!(st.service||cue||pip)
    if(!at){st.spare=null;return stride(ds/KEEPER_SCALE,dt)}
    // Between two jobs his hands are free, and that is where a small moment fits.
    if(st.hobby&&shop.name!=='look'){beginWork(st,shop,'look');t=end=duration.look}
    if(!st.hobby)st.spare=end&&t>=end&&!queued&&!paused&&!showing&&!showLater&&at!=='bench'?at==='counter'?shopStage(at,shop.name):at:null
    if(!st.hobby&&t>=end+rest&&(!paused||!end)){
      if(!queued&&at==='counter'&&want==='counter'&&!showLater){
        const special=rare(m,now,wet,shop.name)
        if(special==='perfect')queued='straighten'
        else if(special==='extra'){extra=true;queued='look'}
        else queued=special
      }
      if(showLater&&!queued)queued='look'
      queued??=want==='arrival'?'look':at==='counter'?choose(m,now,wet,WEATHER.kind==='breezy'):outdoorAction(at,count++)
      // Walk to the box and back from the shelves between independent clips.
      // Keep the equipment fixed to the work surface while the root moves.
      const pos=root.position
      const dx=(queued==='delivery'?-.332:0)-pos.x,dz=-pos.z
      const distance=Math.hypot(dx,dz)
      if(distance>.001){
        const step=paused?0:Math.min(distance,dt*st.pilot.speed)
        pos.x+=dx*step/distance;pos.z+=dz*step/distance
        root.rotation.y=Math.atan2(dx,dz)
        beginWork(st,shop,'idle')
        return stride(step,dt)
      }
      beginWork(st,shop,queued)
      t=0;end=jobs[queued]??duration[queued]
      rest=queued==='sit'?0:1+Math.random()*4
      queued=null
    }
    stock.visible=at!=='counter'||(!shop.station.visible&&!extra)
    // Leave both hands and their props intact during interrupted work.
    // Present a sample during the next free beat if both hands were occupied.
    const free=at==='counter'&&['look','content','focus'].includes(shop.name)
    if(free&&(showLater||extra||cue?.kind==='curiosity'&&cue.t<.5)&&!showing){
      showing=.001;showLater=false
    }
    if(showing){
      showing+=dt
      if(showing>=3.4){showing=0;extra=false}
    }
    parcel.visible=extra&&!!showing
    sample.visible=!!showing
    st.sample=showing?sample:null;st.sampleTime=showing
    st.extra=extra
    st.doze=shop.name==='sleepy'&&at==='counter'
    const advance=paused||showing?0:dt
    t+=advance
    stepKeeper(st,root,shop,Math.min(t,end),advance,world)
    if(shop.name==='sit'){
      st.seatSurface=(MARKET_SEAT_TOP-.012)/KEEPER_SCALE
      st.actW=Math.min(1,t/.6)
      if(t>2)t-=1
    }
  }
  return {frame,keeper,st,shop,stock,sample,parcel,visits,counter,dispose(){
    local.leave()
    friends.release()
    if(TALK.keeper===keeper)TALK.keeper=null
    if(TALK.near===keeper)TALK.near=null
    visits.dispose();walk.dispose();shop.dispose();if(q.has('storeAudit'))delete window.__storeAudit}}
}
export default function StoreDay({store}){
  const base=useRef(),root=useRef()
  const day=useMemo(()=>createDay(store),[store])
  useLayoutEffect(()=>{TALK.keeper=day.keeper;return ()=>day.dispose()},[day])
  useFrame((_,raw)=>day.frame(base.current,root.current,Math.min(.08,raw)),-2)
  return <>
    <primitive object={day.stock} position={day.counter} quaternion={store.quaternion} scale={KEEPER_SCALE}/>
    <group ref={base} scale={KEEPER_SCALE}>
      <primitive object={day.shop.station}/>
      <primitive object={day.sample}/>
      <primitive object={day.parcel}/>
      <primitive object={day.visits.group}/>
      <group ref={root}><Masaru st={day.st} touch={TOUCH}/></group>
    </group>
  </>
}
