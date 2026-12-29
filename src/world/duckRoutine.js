import { duckDay, gatheringDay } from '../animals/encounters.js'
import {bankTrip} from "./shoreWildlife.js"
import {MathUtils as M} from 'three'
import {family,centre,side,facing,duckPose} from './duckFamily.js'
import {waterRadius as R} from './lakeRide.js'
import {bankSeat} from './lakeBank.js'
import {duckPass} from './lakeEvents.js'
import {shelter} from './wildlifeWeather.js'

const ease=(t,a,b)=>M.smoothstep(t,a,b)
const pulse=(t,a,b,c,d)=>ease(t,a,b)*(1-ease(t,c,d))
const mix=M.lerp
export function pointOnLake(out,x,z){
  return out.copy(centre).multiplyScalar(Math.sqrt(R*R-x*x-z*z)).addScaledVector(side,x).addScaledVector(facing,z).normalize()
}
export function newBrood(){
  return {birds:family.map(()=>({})),active:false,visit:-Infinity,last:-Infinity,
    gatherDay:-1,gather:-1,near:0,alarm:0,flight:0,sx:0,sz:0,side:0,watch:0,wasSeated:false}
}

// One clock for the whole brood. A quiet arrival on the bank can bring forward
// one encounter, without restarting an active pass or replaying it on standing.
export function updateBrood(b,t,day,sky,p){
  const dt=M.clamp(t-b.last,0,.1)
  b.last=t
  const seated=p?.marketSeat?.n===bankSeat.n
  const resting=p?.rowing?.idle>3 && p.n.dot(centre)>Math.cos(1.85/R)
  const wet=shelter(sky)
  const normal=duckPass(t,day,sky.day,sky.rain||0)
  const trip=(t+day*13+160)%197
  const allowed=duckDay(day,sky.day,wet)
  if(!allowed)b.visit=-Infinity
  const specialDay=gatheringDay(day)
  const clear=allowed&&sky.day>.52&&(sky.wet||0)<.5&&seated
  if(!clear||b.gatherDay!==day||t-b.visit>=26)b.gather=-1
  if((!seated||b.onBank)&&allowed&&trip>=74&&trip<93&&t-b.visit>64){
    bankTrip(b,trip-74,t)
    if(p?.rowing&&centre.dot(p.n)>.92){
      const x=side.dot(p.n)*R,z=facing.dot(p.n)*R
      for(const bird of b.birds){
        const gap=Math.abs(x-bird.x)
        if(gap<.64)bird.z=Math.max(bird.z,z+Math.sqrt(.64**2-gap**2))
      }
    }
    b.wasSeated=seated
    return
  }
  b.onBank=false
  // An ordinary rest only sometimes draws the ducks. A special visit uses
  // their normal pass, so a second flock cannot appear in the same lane.
  const invite=seated&&!b.wasSeated&&(day%3===1||specialDay)
  if(allowed&&(invite||(resting&&!b.wasResting))&&normal===1&&t-b.visit>100){
    b.visit=t
    if(clear&&specialDay&&b.gatherDay!==day){
      b.gatherDay=day
      b.gather=0
    }
  }
  if(b.gather>=0)b.gather=t-b.visit
  b.wasResting=resting
  const stood=b.wasSeated&&!seated
  b.wasSeated=seated
  const since=t-b.visit
  const a=since<32?since:since<64?32:normal*32
  if(!allowed||a>=32){
    b.active=false;b.watch=b.alarm=b.flight=b.near=b.side=b.sx=b.sz=0
    return
  }
  const reset=!b.active||a<b.age
  b.age=a;b.active=true
  const cloudy=sky.kind==='cloudy'||sky.kind==='overcast'||sky.sunShadowScale<.6
  if(reset)b.special=seated||since<32||(Math.floor((t+day*13+160)/197)+day)%3!==0
  const special=b.special
  const px=p?.n?side.dot(p.n)*R:99,pz=p?.n?facing.dot(p.n)*R:99
  const local=p?.n&&centre.dot(p.n)>.92
  const boat=local&&p.rowing
  const approach=pulse(a,1,6,8,12)
  const fast=local&&!boat&&!seated&&(p.move>.48||p.h>.09||p.gs>.52)
  b.alarm=Math.max(0,b.alarm-dt)
  if((fast||stood)&&Math.hypot(px-b.x,pz-b.z)<1.12)b.alarm=2.3
  b.near=M.damp(b.near,seated&&!b.alarm?1:0,1.85,dt)
  b.flight=M.damp(b.flight,ease(b.alarm,0,1),4,dt)
  const shy=b.flight
  const wait=special?pulse(a,16.9,18.7,20.5,22.1):0
  const rest=pulse(a,cloudy?21.5:22.1,24,cloudy?28.3:27,29.4)
  const x=1.61-.077*a-.77*ease(a,8.1,18.8)-.35*ease(a,28,32)+.077*(M.clamp(a-18.4,0,2.6)+M.clamp(a-24,0,3))
  const open=special?.18:-.32
  const z=mix(open,.44,ease(a,10,16))+.09*Math.sin(a*.57)+.11*rest
  b.x=x
  b.z=mix(z,.83,approach*b.near)-.29*shy
  // Pick a side perpendicular to the approaching hull. Hold that side while
  // the bow crosses the lane and leave room for the entire trailing line.
  const cx=x+.37-px,cz=b.z-pz
  const gap=boat?Math.hypot(cx,cz):99
  if(gap<2.05&&!b.side){
    const bow=p.rowing.bow||p.fwd,ax=-facing.dot(bow),az=side.dot(bow)
    let sign=cx*ax+cz*az>0?1:-1
    if(Math.abs(ax)>.7&&Math.abs(px)>.8)sign=px*ax>0?-1:1
    b.ax=sign*ax;b.az=sign*az;b.side=1
  }
  if(gap>2.24)b.side=0
  const width=b.side?Math.max(0,.83+.43*Math.abs(b.ax)-cx*b.ax-cz*b.az):0
  const shift=width*(1-ease(gap,1.04,2.04))
  b.sx=M.damp(b.sx,b.side?b.ax*shift:0,4,dt)
  b.sz=M.damp(b.sz,b.side?b.az*shift:0,4,dt)
  const evade=ease(Math.hypot(b.sx,b.sz),0,.55)
  const calm=(1-evade)*(1-shy)
  b.fade=pulse(a,0,1.6,30.4,32)
  b.watch=approach*b.near*calm
  for(let i=0;i<4;i++){
    const o=b.birds[i],{lag,lane}=family[i]
    const pause=i===3&&special?pulse(a,15.6,18.35,19.15,21.7):0
    const check=i===0?Math.max(wait,pulse(a,9.3,10,10.2,11.2)*.63):0
    const preen=pulse(a-i*.52,23,23.7,24.45,25.25)*calm
    const dive=pulse(a-i*.6,10.65,11.34,11.76,12.48)*calm
    const shake=special?pulse(a-i*.26,26.6,26.84,27.14,27.5)*calm:0
    const hurry=i===3&&special?pulse(a,18.25,18.8,21.3,22):0
    const beat=t*(3.1+i*.18)+i*2.4
    const spread=1-(cloudy?.16:.12)*rest-.08*approach*b.near
    const ox=M.clamp(x+b.sx,-2.08,1.77)+lag*spread+.255*pause+.009*Math.sin(beat)
    const oz=b.z+lane+.035*Math.cos(a*1.4+i)+pause*.165+.045*i*rest
    const maxZ=Math.min(.95-.67*ease(ox,1.36,1.78),.74-.12*ease(ox,1.14,1.43)+.21*(1-ease(ox,.33,.58)))
    const depth=M.clamp(oz+b.sz,-.57,Math.min(maxZ,.99-.51*ease(-ox,1.55,2.08)))
    const dx=reset?0:ox-o.x,dz=reset?0:depth-o.z
    o.x=ox;o.z=depth
    o.land=o.lift=0
    const turn=M.clamp(dz/Math.max(.085*dt,Math.abs(dx),.0001),-1,1)
    const look=(-check*1.28+pause*.91)*calm
    const goal=-Math.PI/2+mix(.58*turn,Math.atan2(dz,-dx),evade*ease(Math.abs(dx)+Math.abs(dz),.001,.01))+look+.82*b.watch-.28*rest*calm
    const delta=goal-o.yaw
    o.yaw=reset?goal:o.yaw+Math.atan2(Math.sin(delta),Math.cos(delta))*(1-Math.exp(-4.4*dt))
    duckPose(o,i,t)
    o.glance+=calm*(-check*1.38+pause*.38-preen*1.74)+b.watch*.54
    const notice=calm*pulse(a-i*.55,3.3,4.2,6.2,7.5)*(1-b.watch)
    o.glance+=notice*1.07
    // A resting boat draws the chicks' attention without relaxing hull clearance.
    if(resting&&i>0){
      const curiosity=pulse(a-.46*i,5,6,8,9)*(1-ease(gap,1.6,2.6))
      const angle=Math.atan2(px-ox,pz-depth)-o.yaw
      o.glance+=curiosity*M.clamp(Math.atan2(Math.sin(angle),Math.cos(angle)),-1.05,1.05)
      o.tilt+=.28*curiosity
    }
    o.tilt+=notice*.31
    o.nod-=notice*.12
    o.nod+=.39*dive+.52*preen+.26*pause-.17*check
    o.tilt+=.25*check+.22*preen+.23*shake*Math.sin(a*25)
    o.pitch=1.08*dive-.11*hurry+.06*rest
    o.roll=.055*Math.sin(beat)+.115*hurry*Math.sin(beat*3)+.14*shake*Math.sin(a*25)
    o.bob+=.011*hurry*Math.sin(beat*3)-.016*dive
    o.wake=mix(1-.9*Math.max(rest,wait,pause,dive,b.watch),1.52,hurry)
    // A quiet pass or an interrupted gesture should keep the eyes open.
    o.smile=i>0&&(shake>.28||(i===2&&wait*calm>.8&&a>18.3&&a<19.35))
    o.ring=Math.max(dive,shake,hurry)
  }
  if(boat&&gap<2.4)clearHull(b,px,pz)
}

// A turn or a stop can put the hull across the original avoidance line.
// Translate the whole brood by the shortest safe amount, keeping its spacing.
// The hull extends .41 fore/aft. Reserve another .22 for the adult and wash.
function clearHull(b,px,pz){
  let closest=Infinity
  for(const o of b.birds)closest=Math.min(closest,(o.x-px)**2+(o.z-pz)**2)
  if(closest>=.63**2)return
  let best=Infinity,bx=0,bz=0
  for(let i=0;i<24;i++){
    const nx=Math.sin(i*Math.PI/12),nz=Math.cos(i*Math.PI/12)
    let distance=0
    for(const o of b.birds)distance=Math.max(distance,.64-(o.x-px)*nx-(o.z-pz)*nz)
    if(distance>=best)continue
    const dx=nx*distance,dz=nz*distance
    let valid=true
    for(const o of b.birds){
      const x=o.x+dx,z=o.z+dz
      if(x< -2.36||x>2.5||z< -.62||z>.95-.67*ease(Math.abs(x),1.36,2.04)){valid=false;break}
    }
    if(valid){best=distance;bx=dx;bz=dz}
  }
  b.sx+=bx;b.sz+=bz
  for(const o of b.birds){o.x+=bx;o.z+=bz}
}
