// Harbour chart coordinates in the east deck's tangent plane, units in game scale.
// A berth owns its dry stop, approach, heading and low-speed line in/out.
import {east,west,skerries,markers,boats,crossing} from './harbourPlan.js'
import {coastRocks} from './coastRocks.js'
import {postLines} from './coastFinds.js'
import {sanctuary} from './tideSanctuary.js'
import {THIRD} from './thirdBuoy.js'
import {height,R,SEA_LAT,SEA_W,ZONES,zv} from '../world.js'
import {WATER_DROP} from './shoreSetting.js'
import {Vector3} from 'three'
// Keep the authored pier coordinates. Extend the chart by arc length
// beyond the last marker so it stays finite across the far coast.
const radius=R+SEA_W-WATER_DROP
const bay=zv(ZONES.harbour),bayEdge=Math.cos(ZONES.harbour.r*1.1),seaEdge=Math.sin(SEA_LAT+.02)
const join=8.5,edge=Math.atan(join/R),scale=R+join*join/R
function chart(n,out){
 const x=n.dot(east.side),z=n.dot(east.fwd),d=n.dot(east.n)
 const r=Math.hypot(x,z)
 const k=r*R<=join*d?R/d:(join+scale*(Math.atan2(r,d)-edge))/r
 out.x=x*k;out.z=z*k
 return out
}
export function project(n){
 const {x,z}=chart(n,{})
 return [x,z]
}
export function normal(x,z,out=new Vector3()){
 const r=Math.hypot(x,z)
 if(r<=join)return out.copy(east.n).multiplyScalar(R).addScaledVector(east.side,x).addScaledVector(east.fwd,z).normalize()
 const a=edge+(r-join)/scale,k=Math.sin(a)/r
 return out.copy(east.n).multiplyScalar(Math.cos(a)).addScaledVector(east.side,x*k).addScaledVector(east.fwd,z*k)
}
// Parallel transport along the short arc from a to b. No longitude
// or north vector is needed at the pole.
function transport(v,a,b){
 const k=-v.dot(b)/(1+a.dot(b))
 return v.addScaledVector(a,k).addScaledVector(b,k)
}
export function heading(b,n,out=new Vector3()){
 out.copy(east.fwd).multiplyScalar(Math.cos(b.h)).addScaledVector(east.side,Math.sin(b.h))
 return transport(out,east.n,n)
}
const westPoint=x=>project(west.at(.42,x))
export const docks=[
 {id:'market',name:'Fish market',dry:east.at(-.225,-.31),at:project(boats[0].n),gate:[-1.32,-.122],angle:0,exit:-.89},
 {id:'light',name:'Lighthouse',dry:west.at(.42,.18),at:westPoint(.79),gate:project(west.at(.53,1.15)),angle:.39,exit:.63}
]
export const fishingPier=project(boats[1].n)
export const obstacles=[...[...skerries,...coastRocks].map(p=>[...project(p.n),p.s*1.5]),...postLines.flat().map(p=>[...project(p.n),.06]),...markers.map(p=>[...project(p.n),.10]),[...project(sanctuary.n),.84],...crossing.map(p=>[...project(p.n),.264])]
const limits=obstacles.map(([x,z,r])=>({n:normal(x,z),dot:Math.cos((r+.25)/radius)}))
const bell=Math.cos(.35/radius) // the third buoy, from the day it's there
const {hypot,sin,cos,abs,atan2}=Math
const angle=a=>atan2(sin(a),cos(a))
const ease=t=>t*t*(3-2*t)
const curve=(a,b,t)=>a+(b-a)*t
const gap=(a,b)=>hypot(a.x-b.x,a.z-b.z)
const dist=(a,[x,z])=>hypot(a.x-x,a.z-z)
const xy=([x,z],h)=>({x,z,h})
// Round the corners of the actual deck footprint, leaving the open water
// beside each landing navigable. Each hull sample carries its own radius.
function hitsDeck(d,x,z){
 const dx=Math.max(d.minX-x,0,x-d.maxX),dz=Math.max(d.start-z,0,z-d.finish)
 return dx*dx+dz*dz<.26**2
}
// A moored boat needs less room alongside than end-on, and less room off
// its bow when the skiff lies across it. Project both hulls onto the cabin
// boat's two axes: a plain circle closed the visible gap to the buoy.
function blocksPassage(p,g){
 if(gap(p,g)>=1.04)return false
 const x=p.x-g.x,z=p.z-g.z,turned=abs(sin(p.h-g.h))
 return abs(x*cos(g.h)-z*sin(g.h))<.59+.24*turned&&abs(x*sin(g.h)+z*cos(g.h))<1.04-.22*turned
}
// The player hull is a capsule. Sample both ends during turns as well as translations.
const centre=new Vector3(),bow=new Vector3(),probe=new Vector3(),sample={}
export function clear(p){
 normal(p.x,p.z,centre)
 heading(p,centre,bow)
 for(const l of [-.223,0,.223]){
  probe.copy(centre).addScaledVector(bow,l/radius).normalize()
  const {x,z}=chart(probe,sample)
  if((probe.y>seaEdge&&probe.dot(bay)<bayEdge)||height(probe)>-.266)return false
  if(hitsDeck(east,x,z))return false
  const dot=probe.dot(west.n)
  if(dot>.98&&hitsDeck(west,probe.dot(west.side)*R/dot,probe.dot(west.fwd)*R/dot))return false
  for(const limit of limits)if(probe.dot(limit.n)>limit.dot)return false
  if(THIRD.out&&probe.dot(THIRD.n)>bell)return false
 }
 return true
}
// The cabin boat backs off the pier, follows the buoy channel, fishes and comes home.
// Keyframes specify seconds, x, z and unwrapped bow angle. No passenger model.
const route=[
 [0,...fishingPier,-Math.PI],[5,-1.55,1.32,-4.12],[10,-2.16,1.57,-5.66],
 [15,-2.33,2.48,-.04],[23,-2.46,4.54,-.29],[30,-3.47,4.9,-1.37],
 [36,-4.63,4.62,-1.85],[44,-5.55,4.56,-2.18],[49,-5.79,4.27,-2.51],
 [63,-5.88,4.2,-2.95],[69,-5.57,3.99,-4.52],[77,-4.05,4.14,-4.76],
 [85,-2.64,3.68,-4.00],[91,-2.38,2.57,-3.34],[97,-2.12,1.55,-3.72],
 [103,-1.49,1.08,-4.32],[109,...fishingPier,-Math.PI]
]
export function fishingPose(t){
 const i=route.findIndex(k=>k[0]>t)
 if(i<=0)return {...xy(fishingPier,-Math.PI),label:'Moored'}
 const a=route[i-1],b=route[i],prev=route[i-2]||a,next=route[i+1]||b
 const u=(t-a[0])/(b[0]-a[0]),q=ease(u)
 const at=j=>curve(a[j],b[j],q)+u*(1-u)*.5*((1-u)*(i===1?0:b[j]-prev[j])-u*(i===route.length-1?0:next[j]-a[j]))
 return {x:at(1),z:at(2),h:a[3]+angle(b[3]-a[3])*q,label:t<10?'Casting off':t<44?'Outbound':t<64?'Fishing':t<100?'Homeward':'Mooring'}
}
// A short bow-out manoeuvre. Carry the incoming velocity into the curve
// and feather out at the berth. No remote capture or intermediate stops.
function manoeuvre(from,to,launch){
 const length=gap(from,to),turn=angle(to.h-from.h)
 const duration=Math.max(1.7,length*5.7,abs(turn)*3.15)
 const side=launch?Math.sign(turn):Math.sign(-turn)
 const v=from.v||0,w=from.yaw||0
 const dx=v*sin(from.h)-.143*Math.sign(v)*w*cos(from.h)
 const dz=v*cos(from.h)+.143*Math.sign(v)*w*sin(from.h)
 return {time:0,duration,to,pose(t){
   const u=ease(t),carry=t*(1-t)**3*duration
   const bow=side*length*.12*4*u*(1-u)
   const along=atan2(to.x-from.x,to.z-from.z)
   return {x:curve(from.x,to.x,u)+dx*carry+bow*cos(along),
     z:curve(from.z,to.z,u)+dz*carry-bow*sin(along),
     h:from.h+turn*(launch?u*u*(2-u):u)+w*carry}
 }}
}
function safePath(leg){
 for(let i=0;i<=32;i++)if(!clear(leg.pose(i/32)))return false
 return true
}
export function voyage(repeat=true){
 const next={},origin=new Vector3(),dest=new Vector3(),fwd=new Vector3(),side=new Vector3()
 const p={...xy(docks[0].at,0),mode:'ashore',dock:docks[0],v:0,yaw:0,elapsed:0,touch:0}
 const slide={}
 let trip=repeat?-11:null,leg,delay=0
 const g=Object.assign(fishingPose(trip??-1),{v:0}) // moored until she sails: her hull leans by this speed
 function dockingLeg(d){
   const stern=cos(p.h-d.angle)<0
   const to=xy(d.at,d.angle+(stern?Math.PI:0))
   return manoeuvre({...p},to,false)
 }
 function nearby(){
   if(p.mode!=='helm'||abs(p.v)>.16||abs(p.yaw)>.43||gap(g,p)<1.04)return
   return docks.find(d=>dist(p,d.at)<.59&&dist(p,d.gate)<.44&&
     abs(cos(p.h-d.angle))>.39&&dist(g,d.gate)>1.04&&safePath(dockingLeg(d)))
 }
 function action(){
   if(p.mode==='ashore'){p.mode='boarded';return true}
   if(p.mode==='boarded'){
     const d=p.dock
     if(dist(g,d.gate)<1.04)return false
     p.exit=d===docks[0]&&dist(g,fishingPier)>1.35?-.43:d.exit
     leg=manoeuvre({...p},xy(d.gate,p.exit+(p.stern?Math.PI:0)),true)
     if(!safePath(leg))return false
     p.mode='launch';p.block='';delay=0
     return true
   }
   const d=nearby()
   if(!d)return false
   p.dock=d
   p.stern=cos(p.h-d.angle)<0
   leg=dockingLeg(d)
   p.mode='dock'
   return true
 }
 // Why the skiff may not take pose q ('' when it may).
 function refuse(q){
  if(blocksPassage(q,g)&&(!blocksPassage(p,g)||gap(q,g)<gap(p,g)))return 'Give Gonta room'
  return clear(q)?'':'Shallows · steer away'
 }
 // A touch must never freeze the helm. Fend the hull off by the few
 // millimetres it overlaps, keeping the turn if it can and the heading if
 // it can't. Returns the closest free pose to q, or null in a dead stop.
 function fend(q){
  const reach=hypot(q.x-p.x,q.z-p.z)+.46*abs(q.h-p.h)+.0015
  const course=atan2(q.x-p.x,q.z-p.z)
  for(const h of [q.h,p.h]){
   for(const r of [.5,1,1.5])for(const a of [1.57,-1.57,2.36,-2.36,Math.PI]){
    slide.x=q.x+r*reach*sin(course+a);slide.z=q.z+r*reach*cos(course+a);slide.h=h
    if(!refuse(slide))return slide
   }
   if(h===p.h)break
  }
  return null
 }
 function step(dt,throttle,steer){
  p.elapsed+=dt
  if(trip!==null){
  const target=fishingPose(trip+dt)
  const reserved=leg&&['launch','dock'].includes(p.mode)&&(dist(target,p.dock.gate)<1.04||dist(target,p.dock.at)<1.04)
  const crossing=reserved||gap(target,p)<1.04&&gap(target,p)<gap(g,p)
  if(crossing){g.label='Giving way';g.v=0}
  else{
    trip+=dt
    if(trip>145)trip=-5
    const next=fishingPose(trip)
    g.v=gap(g,next)/dt*(trip>0&&trip<9?-1:1)
    Object.assign(g,next)
  }
  if(!repeat&&trip>=109)trip=null
  }
  if(p.mode==='ashore'||p.mode==='boarded')return
  if(p.mode!=='helm'){
   const {to,duration}=leg
   const t=Math.min(1,(leg.time+dt)/duration)
   const next=leg.pose(t)
   leg.time+=dt
   p.v=((next.x-p.x)*sin(p.h)+(next.z-p.z)*cos(p.h))/dt
   p.yaw=angle(next.h-p.h)/dt
   Object.assign(p,next)
   if(t===1){
    Object.assign(p,to)
    p.v=p.yaw=0
    p.departing=p.mode==='launch'
    p.mode=p.departing?'helm':'ashore'
    p.returned=!p.departing
   }
   return
  }
  // On straight throttle, gently follow the fairway until clear of the neighbour.
  // Steering input always takes precedence and cancels this assistance.
  if(p.departing){
    const direction=p.stern?-1:1
    if((abs(steer)>.09&&(abs(p.v)>.015||abs(throttle)>.1))||throttle*direction<-.1||p.z>1.72)p.departing=false
    else if(p.v*direction>0){
      const goal=p.exit*(1-ease(Math.min(1,Math.max(0,(p.z+.03)/1.05))))
      steer=direction*Math.max(-1,Math.min(1,angle(p.h-goal-(p.stern?Math.PI:0))*2.5))
    }
  }
  const harbour=p.z<2.65&&p.x> -4.5&&p.x<1.2
  const vmax=harbour?.55:1.04
  const opposing=p.v*throttle<0
  if(opposing&&abs(p.v)<.022){delay=.26;p.v=0}
  delay=Math.max(0,delay-dt)
  const goal=opposing||delay>0?0:throttle*(throttle<0?.32:vmax)
  p.v+=(goal-p.v)*(1-Math.exp(-dt*(opposing?3.7:!throttle?(harbour?2.7:1.47):1.28)))
  if(!throttle&&abs(p.v)<.009)p.v=0
  // Held against something, the oar still throws water past the rudder.
  p.touch=Math.max(0,p.touch-dt)
  const flow=p.touch&&abs(p.v)<.12?.12*throttle:p.v
  const turn=-steer*Math.min(1,abs(flow)*4.6)*Math.sign(flow)*(1.27-.52*abs(flow))
  p.yaw+=(turn-p.yaw)*(1-Math.exp(-dt*4.2))
  const h=p.h+dt*p.yaw
  const advance=p.v*dt, swing=.143*Math.sign(p.v)*dt*p.yaw
  if(!advance&&!p.yaw){p.block='';return}
  next.h=h
  // Preserve the dock manoeuvres and ease into surface-distance steering
  // through the channel. Offshore a steady helm follows a great circle.
  const blend=ease(Math.min(1,Math.max(0,(hypot(p.x,p.z)-3.6)/1.4)))
  if(blend>0){
    normal(p.x,p.z,origin)
    heading(next,origin,fwd)
    side.crossVectors(origin,fwd)
    dest.copy(origin).addScaledVector(fwd,advance/radius).addScaledVector(side,-swing/radius).normalize()
    chart(dest,next)
    transport(fwd,origin,dest)
    transport(fwd,dest,east.n)
    next.h=atan2(fwd.dot(east.side),fwd.dot(east.fwd))
  }
  if(blend<1){
    const x=p.x+advance*sin(h)-swing*cos(h),z=p.z+advance*cos(h)+swing*sin(h)
    next.x=blend?curve(x,next.x,blend):x
    next.z=blend?curve(z,next.z,blend):z
    next.h=h+blend*angle(next.h-h)
  }
  p.block=''
  const why=refuse(next)
  if(!why){Object.assign(p,next);return}
  p.touch=.6
  const to=fend(next)
  if(!to){p.block=why;p.v=p.yaw=0;return}
  // Keep only the speed actually made good along the bow.
  const made=((to.x-p.x)*sin(p.h)+(to.z-p.z)*cos(p.h))/dt*Math.sign(p.v)
  p.v=made>.012?Math.sign(p.v)*Math.min(abs(p.v),made):0
  if(!p.v)p.block=why
  if(to.h===p.h)p.yaw=0
  p.x=to.x;p.z=to.z;p.h=to.h
 }
 return {p,g,nearby,action,get fishing(){return trip!==null},depart(){if(trip===null)trip=0},tick(dt,t=0,s=0){
   while(dt>1e-8){const chunk=Math.min(dt,1/60);step(chunk,t,s);dt-=chunk}
 }}
}
