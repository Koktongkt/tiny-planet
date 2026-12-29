// Runtime adapter for the same helm used by sea.html. Never replace the lake ride.
import {Vector3} from 'three'
import {R,SEA_W,height} from '../world.js'
import {harbourLift} from './harbourPlan.js'
import {swell,waveHeight,vesselHeave} from './harbourSwell.js'
import {WATER_DROP} from './shoreSetting.js'
import {turnBack} from './boatTurn.js'
import {docks,normal,voyage,heading} from './seaHelm.js'
export const waterline=R+SEA_W-WATER_DROP
export {heading}
export function seaRide(save,changed){
 const sim=voyage(false),{p,g}=sim
 const berth=docks.find(d=>d.id===save.seaDock)||docks[0]
 Object.assign(p,{dock:berth,x:berth.at[0],z:berth.at[1],h:berth.angle})
 const seat=new Vector3()
 let transfer=null
 function walk(player,on){
   const target=on?normal(p.x,p.z):p.dock.dry
   const end=on?target.clone().addScaledVector(heading(p,target),-.259/waterline).normalize():target
   const from=player.n.clone(),start=height(from)+player.h
   const finish=on?waterline-R+.11:height(end)+harbourLift(end)
   transfer={start,finish,from,end,on,target,time:0}
   player.sailing=true
   player.skiff=p
   player.target=null
   player.move=player.gs=player.vy=player.v=0
 }
 function interact(player,notify){
   if(transfer)return
   const was=p.mode
   if(was==='ashore'&&player.n.distanceTo(p.dock.dry)*R>.47)return
   if(!sim.action()){notify('Wait for Gonta to pass');return}
   if(was==='ashore')walk(player,true)
   if(was==='boarded')notify(p.stern?'Reverse gently to leave':'Ease forward to leave')
 }
 function prompt(player,notify){
   if(transfer)return
   let label
   if(p.mode==='ashore'){
     if(player.n.distanceTo(p.dock.dry)*R>.47||player.marketSeat||player.rowing||player.moveTrolley||player.vy>.01)return
     label='Board skiff'
   }else if(p.mode==='boarded')label='Cast off'
   else if(p.mode==='helm'){
     const dock=sim.nearby()
     if(dock)label='Dock at '+dock.name
   }
   if(!label)return
   return {id:'skiff-'+label,kind:'ext',icon:'boat',verb:label,name:'',act:()=>interact(player,notify)}
 }
 function step(player,dt,throttle,steer){
   const was=p.mode
   sim.tick(dt,throttle,steer)
   if(was==='dock'&&p.mode==='ashore'){
     save.seaDock=p.dock.id
     changed()
     walk(player,false)
   }
   if(!player.sailing)return
   player.target=null
   player.move=player.gs=player.vy=0
   if(transfer){
     const a=transfer
     const t=Math.min(1,(a.time+=dt)/.84),u=t*t*(3-2*t)
     player.n.lerpVectors(a.from,a.end,u).normalize()
     const lift=a.on?waveHeight(a.target,swell)+vesselHeave(a.target,swell):0
     player.h=a.start+(a.finish+lift-a.start)*u+.097*Math.sin(Math.PI*t)-height(player.n)
     player.fwd.subVectors(a.end,a.from).projectOnPlane(player.n).normalize()
     if(t===1){player.sailing=a.on;if(!a.on)player.skiff=null;transfer=null}
     return
   }
   const n=normal(p.x,p.z),f=heading(p,n)
   seat.copy(n).multiplyScalar(waterline+.11+waveHeight(n,swell)+vesselHeave(n,swell)).addScaledVector(f,-.259)
   player.n.copy(seat).normalize()
   f.projectOnPlane(player.n).normalize()
   if(p.bow){p.bow.copy(f);player.fwd.projectOnPlane(player.n).normalize();turnBack(player,p,dt)}
   else player.fwd.copy(f)
   player.h=seat.length()-R-height(player.n)
 }
 return {p,g,step,prompt,save,get seated(){return p.mode!=='ashore'&&!transfer},
  get fishing(){return sim.fishing},sendGonta:sim.depart}
}
