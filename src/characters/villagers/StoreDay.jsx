import React,{useLayoutEffect,useMemo,useRef} from 'react'
import {useFrame} from '@react-three/fiber'
import {Matrix4,Vector3,MathUtils} from 'three'
import {T,q} from '../../common.jsx'
import {G} from '../../game/store.js'
import {routeSpeed} from '../../animation/controller.js'
import {rot,DAY_SEC} from '../../time/clock.js'
import {NPCS,WEATHER} from '../../talk/state.js'
import {R,height} from '../../world.js'
import {SLOTS} from '../../world/square.js'
import {MARKET_SEAT_TOP} from '../../world/marketSeat.js'
import {HOME_S} from '../../home/yard.js'
import {STORE_STAFF_Z,STORE_SCALE,storeFloor} from '../../world/storeFit.js'
import {makeStation} from '../../props/items/masaru.js'
import {jobs,beginWork} from '../../animation/storeWork.js'
import {duration} from '../../animation/masaru.js'
import {stepKeeper} from '../../animation/storeActor.js'
import {attention,duty,keeperTasks,makeStoreDay,minuteAt} from '../../npc/masaruDay.js'
import {shopWalker,stops} from '../../npc/masaruRoute.js'
import {TOUCH} from '../../touch.jsx'
import Masaru from './Masaru.jsx'

const fit=HOME_S*STORE_SCALE
const outdoors=['look','glasses','content','pockets','look']
function outdoorAction(at,count){
  if(at==='bench')return 'sit'
  if(at==='sweep'&&count%3!==2)return 'sweep'
  if(at==='front'&&count%6===0)return 'wave'
  if(at==='board'&&count%3===0)return 'note'
  if((at==='kiko'||at==='daikichi')&&count%4===0)return count?'listen':'bow'
  return outdoors[Math.floor(Math.random()*outdoors.length)]
}
function visitor(p){
  return p&&p.distanceToSquared(stops.counter.n)<(.82/R)**2&&p.dot(SLOTS.store.fwd)>.26/R
}
function createDay(store){
  const st={contextual:true,manualClips:true,phase:0,t:0,move:0,seed:0,actW:0,accent:1}
  const walk=shopWalker(),shop=makeStation(),greet=attention()
  const mat=new Matrix4(),side=new Vector3(),scale=store.scale.x
  const counter=new Vector3(0,storeFloor(fit)*scale,STORE_STAFF_Z*scale)
    .applyQuaternion(store.quaternion).add(store.position)
  const stock=shop.parts.stock.clone()
  let day,plan,choose,last,queued,count=0,now=0,t=0,end=0,rest=0,sleeping=false
  function stride(ds,dt){
    stock.visible=true
    st.act=null;st.actW=0;st.t=now;st.seatSurface=null
    st.pilot.advance(st,ds,dt)
    st.stepIdle(dt,false,false,null,true)
    st.motionDriver.step(st,dt,walk.n,walk.face,true,true,false,false,WEATHER.kind)
  }
  function frame(base,root,dt){
    const m=minuteAt(rot.a),wet=T.rain>.08||/rain|storm|drizzle/.test(WEATHER.kind)
    if(day!==G.s.day||!plan){
      day=G.s.day;plan=makeStoreDay(day);choose=keeperTasks()
    }
    const speed=routeSpeed(st,.14,'brisk')*scale/fit
    const want=duty(plan,m,wet,1440/(DAY_SEC*speed))
    if(want==='sleep'&&(sleeping||last===undefined||walk.at==='home')){
      sleeping=true;base.visible=false;stock.visible=true;walk.dispose();return
    }
    if(want==='arrival'&&last===undefined)walk.step('home',0,0)
    sleeping=false;base.visible=true
    now+=dt
    const dest=want==='sleep'?'home':want==='arrival'?'counter':want
    const ds=walk.step(dest,dt,speed)
    const {n,face,at}=walk
    if(q.has('storeAudit'))window.__storeAudit={m,want,at,job:shop.name,t,wet,ds,service:st.service}
    if(at!==last){
      count=t=end=rest=0;last=at;queued=null
      beginWork(st,shop,'idle')
      root.position.setScalar(0);root.rotation.y=0
    }
    if(at==='counter'){
      base.position.copy(counter);base.quaternion.copy(store.quaternion)
    }else{
      base.position.copy(n).multiplyScalar(R+height(n)+.012)
      base.quaternion.setFromRotationMatrix(mat.makeBasis(side.crossVectors(n,face).normalize(),n,face))
      if(walk.inside)base.position.addScaledVector(n,storeFloor(fit)*scale*(1-MathUtils.smoothstep(n.distanceTo(SLOTS.store.n)*R,.375,.51)))
    }
    const near=at==='counter'&&(visitor(window.__player?.n)||NPCS.some(o=>o.ready&&visitor(o.n)))
    st.service=greet(dt,near)
    st.serviceTime=st.service?(st.serviceTime||0)+dt:0
    if(!at)return stride(ds*fit/scale,dt)
    if(t>=end+rest){
      queued??=want==='arrival'?'look':at==='counter'?choose(m,now,wet,WEATHER.kind==='breezy'):outdoorAction(at,count++)
      // Walk to the box and back from the shelves between independent clips.
      // Keep the equipment fixed to the work surface while the root moves.
      const pos=root.position
      const dx=(queued==='delivery'?-.332:0)-pos.x,dz=-pos.z
      const distance=Math.hypot(dx,dz)
      if(distance>.001){
        const step=st.service?0:Math.min(distance,dt*st.pilot.speed)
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
    stock.visible=at!=='counter'||!shop.station.visible
    const advance=st.service?0:dt
    t+=advance
    stepKeeper(st,root,shop,Math.min(t,end),advance)
    if(shop.name==='sit'){
      st.seatSurface=(MARKET_SEAT_TOP-.012)*fit/scale
      st.actW=Math.min(1,t/.6)
      if(t>2)t-=1
    }
  }
  return {frame,st,shop,stock,counter,dispose(){walk.dispose();shop.dispose();if(q.has('storeAudit'))delete window.__storeAudit}}
}
export default function StoreDay({store}){
  const base=useRef(),root=useRef()
  const day=useMemo(()=>createDay(store),[store])
  useLayoutEffect(()=>()=>day.dispose(),[day])
  useFrame((_,raw)=>day.frame(base.current,root.current,Math.min(.08,raw)),-2)
  return <>
    <primitive object={day.stock} position={day.counter} quaternion={store.quaternion} scale={store.scale.x/fit}/>
    <group ref={base} scale={store.scale.x/fit}>
      <primitive object={day.shop.station}/>
      <group ref={root}><Masaru st={day.st} touch={TOUCH}/></group>
    </group>
  </>
}
