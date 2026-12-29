import {shelter} from '../world/wildlifeWeather.js'
import {wildlife} from './wildlife.js'
import {actors,bodyRadius,insideBlocker} from '../world/blockers.js'
import {meadowVisits} from './meadowVisits.js'
import React,{useMemo,useEffect} from 'react'
import {useFrame} from '@react-three/fiber'
import {Vector3,Matrix4} from 'three'
import {R,height} from '../world.js'
import {wind} from '../world/wind.js'
import {meadowGust} from '../world/meadowBloom.js'
import {millYard,WIND_DIR,WIND_SIDE} from '../world/meadowLayout.js'
import {rot,fixed} from '../time/clock.js'
import {T} from '../common.jsx'
import {WEATHER,NPCS} from '../talk/state.js'
import {G,available} from '../game/store.js'
import {diary,minuteAt} from '../npc/diary.js'
import {isWet} from '../npc/dayChoice.js'
import {pendingRemedy} from '../world/forestStops.js'
import {cloudSheep} from './cloudSheep.js'
import {bindSheep} from './cloudMotion.js'
import {makeFlock,turning} from './cloudFlock.js'

const side=new Vector3(),matrix=new Matrix4(),up=new Vector3(),forward=new Vector3(),probe=new Vector3()
function slope(n,d,r){
  const a=height(probe.copy(n).addScaledVector(d,r/R).normalize())
  const b=height(probe.copy(n).addScaledVector(d,-r/R).normalize())
  return (a-b)/(2*r)
}
// The visitors' clock. With a pinned time of day (?t=, ?phase=) nobody is booked, because nobody could ever leave.
const busy=key=>key==='old lady'&&pendingRemedy(G.s.taken) // somebody is waiting for their remedy
const now={day:0,minute:0,visits:[],wet:false,busy}
let book=null
function villageClock(){
  if(fixed)return null
  if(!book){
    if(!NPCS.some(o=>o.key==='yui')||!NPCS.some(o=>o.key==='genji'))return null // the walkers are still arriving
    book=diary(NPCS.map(o=>({...o.w,key:o.key})))
  }
  now.day=G.s.day;now.minute=minuteAt(rot.a);now.wet=isWet(T.rain,WEATHER.kind)
  now.visits=book.visitsOn(now.day)
  return now
}
const review=import.meta.env.VITE_FLOCK_REVIEW==='1' && new URLSearchParams(location.search).has('flockCam')
export default function CloudFlock({sheep,game}){
  const sim=useMemo(()=>{
    // The review build can try other settings: &spacing=1.9&graze=.75
    const ask=review&&new URLSearchParams(location.search)
    const tick=makeFlock(sheep,ask?{spacing:+ask.get('spacing')||undefined,graze:+ask.get('graze')||undefined}:undefined)
    const models=sheep.map(()=>cloudSheep())
    const poses=models.map(bindSheep)
    if(review){
      const {n,fwd}=millYard(-2.15,.19,.31)
      const target=n.clone().multiplyScalar(R+height(n)+.13)
      const eye=target.addScaledVector(fwd,1.91).addScaledVector(n,1.12)
      const cam=eye.clone().normalize()
      window.sheepCamera={cam,ch:eye.length()-R-height(cam),look:n,lh:.13}
      window.reviewFlock=sheep
    }
    return {tick,poses,models,clock:0,stand:millYard(-3.55,.18).n}
  },[sheep])
  const visits=useMemo(()=>meadowVisits(game,sheep,sim),[game,sheep,sim])
  const life=useMemo(()=>wildlife(visits,review,sim.models),[visits,sim])
  useEffect(()=>{
    life.init()
    if(review)window.cloudReview={visits,sim,game,makeFlock}
    const cleanup=visits.init()
    return ()=>{life.dispose();cleanup();for(const s of sheep)actors.remove(s)}
  },[life,visits,sim,game])
  useFrame(({camera,gl},delta)=>{
    if(review){
      camera.fov=32
      camera.updateProjectionMatrix()
      if(game.P&&!window.careTest)game.P.n.copy(sim.stand)
    }
    const dt=Math.min(.05,delta)
    sim.clock+=dt
    const weather=WEATHER.kind
    const hour=(12+rot.a*12/Math.PI+24)%24,rain=shelter(T)
    visits.update(dt,hour,rain)
    sim.tick(dt,hour,rain,/cloud/.test(weather),game.P?.n)
    for(let i=0;i<sheep.length;i++){
      const s=sheep[i],model=sim.models[i],turn=turning(s,dt)
      actors.place(s,s.n,bodyRadius.sheep,p=>!insideBlocker(p,{who:'pet',grow:.16}))
      s.pos.copy(s.n).multiplyScalar(R+height(s.n)+.002)
      model.position.copy(s.pos)
      // Keep footprints and routes current outside the visible meadow.
      model.visible=review||!game.P||s.n.distanceToSquared(game.P.n)<(6.5/R)**2
      window.flockGrass?.[i].copy(s.pos)
      if(!model.visible)continue
      side.crossVectors(s.n,s.f)
      up.copy(s.n).addScaledVector(side,-slope(s.n,side,.059)).addScaledVector(s.f,-slope(s.n,s.f,.083)).normalize()
      forward.copy(s.f).projectOnPlane(up).normalize()
      model.quaternion.setFromRotationMatrix(matrix.makeBasis(side.crossVectors(up,forward),up,forward))
      const gust=meadowGust(s.pos.dot(WIND_DIR),s.pos.dot(WIND_SIDE),wind.time.value)
      sim.poses[i](s.action,s.action==='sleep'?Math.min(s.elapsed,2.5):s.elapsed,sim.clock,s.travel,s.speed,weather==='storm'?1:.12+.82*gust,!available(s.id),s.span,turn)
      visits.animate(s,model)
      life.company.care(s,model)
    }
    life.update(dt,hour,rain,review?null:villageClock())
    if(review&&window.snapFlock){
      window.snapFlock=false
      queueMicrotask(()=>window.saveFlock(gl.domElement.toDataURL()))
    }
  },-1)
  return <><primitive object={life.group}/>{sim.models.map((o,i)=><primitive key={i} object={o}/>)}</>
}
