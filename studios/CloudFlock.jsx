import {actors,bodyRadius,insideBlocker} from '../src/world/blockers.js'
import {meadowVisits} from './meadowVisits.js'
import React,{useMemo,useEffect} from 'react'
import {useFrame} from '@react-three/fiber'
import {Vector3,Matrix4} from 'three'
import {R,height} from '../src/world.js'
import {wind} from '../src/world/wind.js'
import {meadowGust} from '../src/world/meadowBloom.js'
import {millYard,WIND_DIR,WIND_SIDE} from '../src/world/meadowLayout.js'
import {rot} from '../src/time/clock.js'
import {T} from '../src/common.jsx'
import {WEATHER} from '../src/talk/state.js'
import {available} from '../src/game/store.js'
import {cloudSheep} from './cloudSheep.js'
import {bindSheep} from './cloudMotion.js'
import {makeFlock} from './cloudFlock.js'

const side=new Vector3(),matrix=new Matrix4(),up=new Vector3(),forward=new Vector3(),probe=new Vector3()
function slope(n,d,r){
  const a=height(probe.copy(n).addScaledVector(d,r/R).normalize())
  const b=height(probe.copy(n).addScaledVector(d,-r/R).normalize())
  return (a-b)/(2*r)
}
const review=new URLSearchParams(location.search).has('flockCam')
export default function CloudFlock({sheep,game}){
  const sim=useMemo(()=>{
    const tick=makeFlock(sheep)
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
  useEffect(()=>{
    if(review)window.cloudReview={visits,sim,game}
    const cleanup=visits.init()
    return ()=>{cleanup();for(const s of sheep)actors.remove(s)}
  },[visits,sim,game])
  useFrame(({camera,gl},delta)=>{
    if(review){
      camera.fov=32
      camera.updateProjectionMatrix()
      if(game.P&&!window.careTest)game.P.n.copy(sim.stand)
    }
    const dt=Math.min(.05,delta)
    sim.clock+=dt
    const weather=WEATHER.kind
    const hour=(12+rot.a*12/Math.PI+24)%24,rain=T.rain>.08||/rain|storm|drizzle/.test(weather)
    visits.update(dt,hour,rain)
    sim.tick(dt,hour,rain,/cloud/.test(weather),game.P?.n)
    for(let i=0;i<sheep.length;i++){
      const s=sheep[i],model=sim.models[i]
      actors.place(s,s.n,bodyRadius.sheep,p=>!insideBlocker(p,{who:'pet',grow:.16}))
      s.pos.copy(s.n).multiplyScalar(R+height(s.n)+.002)
      model.position.copy(s.pos)
      side.crossVectors(s.n,s.f)
      up.copy(s.n).addScaledVector(side,-slope(s.n,side,.059)).addScaledVector(s.f,-slope(s.n,s.f,.083)).normalize()
      forward.copy(s.f).projectOnPlane(up).normalize()
      model.quaternion.setFromRotationMatrix(matrix.makeBasis(side.crossVectors(up,forward),up,forward))
      const gust=meadowGust(s.pos.dot(WIND_DIR),s.pos.dot(WIND_SIDE),wind.time.value)
      sim.poses[i](s.action,s.action==='sleep'?Math.min(s.elapsed,2.5):s.elapsed,sim.clock,s.travel,s.speed,weather==='storm'?1:.12+.82*gust,!available(s.id))
      visits.animate(s,model)
      window.flockGrass?.[i].copy(s.pos)
    }
    if(review&&window.snapFlock){
      window.snapFlock=false
      queueMicrotask(()=>window.saveFlock(gl.domElement.toDataURL()))
    }
  },-1)
  return sim.models.map((o,i)=><primitive key={i} object={o}/>)
}
