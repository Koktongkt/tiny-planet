// Harbour chart coordinates in the east deck's tangent plane, units in game scale.
// A berth owns its dry stop, approach, heading and low-speed line in/out.
import {east,west,skerries,markers,boats,crossing} from './harbourPlan.js'
import {sanctuary} from './tideSanctuary.js'
import {height,R} from '../world.js'
export const project=n=>[n.dot(east.side)*R/n.dot(east.n),n.dot(east.fwd)*R/n.dot(east.n)]
export const normal=(x,z)=>east.at(z,x)
const westPoint=x=>project(west.at(.42,x))
export const docks=[
 {id:'market',name:'Fish market',dry:east.at(-.225,-.31),at:project(boats[0].n),gate:[-1.32,-.122],angle:0,exit:-.89},
 {id:'light',name:'Lighthouse',dry:west.at(.42,.18),at:westPoint(.79),gate:project(west.at(.53,1.15)),angle:.39,exit:.63}
]
export const fishingPier=project(boats[1].n)
export const obstacles=[...skerries.map(p=>[...project(p.n),p.s*1.5]),...markers.map(p=>[...project(p.n),.10]),[...project(sanctuary.n),.84],...crossing.map(p=>[...project(p.n),.264])]
const {hypot,sin,cos,abs,atan2}=Math
const angle=a=>atan2(sin(a),cos(a))
const ease=t=>t*t*(3-2*t)
const curve=(a,b,t)=>a+(b-a)*t
const gap=(a,b)=>hypot(a.x-b.x,a.z-b.z)
const dist=(a,[x,z])=>hypot(a.x-x,a.z-z)
const xy=([x,z],h)=>({x,z,h})
// The player hull is a capsule. Sample both ends during turns as well as translations.
export function clear(p){
 for(const l of [-.223,0,.223]){
  const x=p.x+l*sin(p.h),z=p.z+l*cos(p.h)
  if(hypot(x+2,z-4.4)>8.8||z< -1.5)return false
  if(x>-.80&&x<1.8&&z> -1.45&&z<2.09)return false
  const n=normal(x,z)
  if(n.dot(west.side)*R/n.dot(west.n)<.67&&n.dot(west.side)*R/n.dot(west.n)>-.71&&Math.abs(n.dot(west.fwd)*R/n.dot(west.n))<.99)return false
  if(height(n)>-.266)return false
  for(const [a,b,r] of obstacles)if(hypot(x-a,z-b)<r+.25)return false
 }
 return true
}
// The cabin boat backs off the pier, follows the buoy channel, fishes and comes home.
// Keyframes specify seconds, x, z and unwrapped bow angle. No passenger model.
const route=[
 [0,...fishingPier,-Math.PI],[5,-1.55,1.32,-4.12],[10,-2.16,1.57,-5.66],
 [15,-2.33,2.48,-.04],[23,-2.46,4.54,-.29],[30,-3.47,5.2,-1.37],
 [36,-4.63,5.02,-1.85],[44,-5.55,4.56,-2.18],[49,-5.79,4.27,-2.51],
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
 const p={...xy(docks[0].at,0),mode:'ashore',dock:docks[0],v:0,yaw:0,elapsed:0}
 let trip=repeat?-11:null,leg,delay=0
 const g=fishingPose(trip??-1)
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
     leg=manoeuvre({...p},xy(d.gate,d.exit+(p.stern?Math.PI:0)),true)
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
      const goal=p.dock.exit*(1-ease(Math.min(1,Math.max(0,(p.z+.03)/1.05))))
      steer=direction*Math.max(-1,Math.min(1,angle(p.h-goal-(p.stern?Math.PI:0))*2.5))
    }
  }
  const harbour=p.z<2.65&&p.x> -4.5&&p.x<1.2
  const vmax=harbour?.47:.96
  const opposing=p.v*throttle<0
  if(opposing&&abs(p.v)<.022){delay=.26;p.v=0}
  delay=Math.max(0,delay-dt)
  const goal=opposing||delay>0?0:throttle*(throttle<0?.32:vmax)
  p.v+=(goal-p.v)*(1-Math.exp(-dt*(opposing?3.7:!throttle?(harbour?2.7:1.47):1.28)))
  if(!throttle&&abs(p.v)<.009)p.v=0
  const turn=-steer*Math.min(1,abs(p.v)*4.6)*Math.sign(p.v)*(1.27-.52*abs(p.v))
  p.yaw+=(turn-p.yaw)*(1-Math.exp(-dt*4.2))
  const h=p.h+dt*p.yaw
  const advance=p.v*dt, swing=.143*Math.sign(p.v)*dt*p.yaw
  const next={x:p.x+advance*sin(h)-swing*cos(h),z:p.z+advance*cos(h)+swing*sin(h),h}
  p.block=''
  if(!clear(next)||gap(next,g)<1.04&&gap(next,g)<gap(p,g)){
    p.block=gap(next,g)<1.04?'Give Gonta room':'Shallows · steer away'
    p.v=0;p.yaw=0
  }else Object.assign(p,next)
 }
 return {p,g,nearby,action,get fishing(){return trip!==null},depart(){if(trip===null)trip=0},tick(dt,t=0,s=0){
   while(dt>1e-8){const chunk=Math.min(dt,1/60);step(chunk,t,s);dt-=chunk}
 }}
}
