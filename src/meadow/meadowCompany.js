import {Vector3} from 'three'
import {careProps,hideProps,careAnimation,reachCare} from './cloudCare.js'
import {MILL,WIND_COMPASS,RIDGE_REST,KITE_STAKE} from '../world/meadowLayout.js'
import {point,shift} from './meadowMotion.js'
import {gap} from './animalVisits.js'
import {actors,bodyRadius,insideBlocker} from '../world/blockers.js'
import {ACT,startAct} from '../act.js'
import {atPlanet} from '../game/prompt/anchors.js'
import {available} from '../game/store.js'
import {TALK} from '../talk/state.js'

const gen='genji',suz='miller girl',sis='big sister',kid='toddler',hana='basket girl'
const spot=(n,at,act='look')=>({n,at,act})
const focal=point(-1.34,-.52),flowers=point(-2.7,1.47)
const pair=(n,at,act)=>({[gen]:spot(shift(n,-.21,0),at,act),[suz]:spot(shift(n,.21,0),at,act)})
export const outings={
 sails:()=>({[gen]:spot(point(3.44,1.93),MILL,'count')}),
 hay:()=>({[gen]:spot(point(3.5,3.72),point(3.52,4.22))}),
 wind:()=>({[gen]:spot(point(2.86,2.12),focal,'breeze')}),
 grain:()=>({[suz]:spot(shift(focal,0,.28),focal)}),
 flowers:()=>({[suz]:spot(shift(flowers,0,.24),flowers)}),
 brush:n=>({[gen]:spot(shift(n,-.315,0),n)}),
 feed:n=>({[suz]:spot(shift(n,.315,0),n)}),
 rest:n=>pair(shift(n,0,.58),n,'sit'),
 watch:n=>pair(shift(n,0,.59),n),
 stroll:()=>pair(point(-.42,1.33),focal),
 sunset:()=>pair(RIDGE_REST,focal,'sit'),
 kite:()=>({[kid]:spot(shift(KITE_STAKE,-.35,-.28),MILL),[sis]:spot(shift(KITE_STAKE,-.73,-.18),KITE_STAKE)}),
 discover:()=>({[kid]:spot(shift(focal,.23,.27),focal),[sis]:spot(shift(focal,-.2,.42),focal)}),
 momo:n=>({[kid]:spot(shift(n,.34,0),n),[sis]:spot(shift(n,.56,.31),shift(n,.34,0))}),
 butterfly:()=>({[hana]:spot(shift(flowers,.26,.18),flowers)}),
 herbs:()=>({'old lady':spot(point(-5.35,2.27),point(-5.6,2.44))}),
 ridge:()=>({grandpa:spot(RIDGE_REST,point(-4,1),'sit')}),
 notes:()=>({scholar:spot(shift(WIND_COMPASS.n,0,-.54),WIND_COMPASS.n)}),
 family:n=>({'farm wife':spot(shift(n,-.28,.4),n),yui:spot(shift(n,-.34,0),n)})
}
const flockScenes=new Set(['brush','feed','rest','watch','momo','family'])
const residents=['sails','grain','hay','brush','flowers','feed','wind','stroll','watch','rest']
const visitors=['momo','discover','kite','butterfly','herbs','notes','family','ridge']
/** whose turn it is, in order: two from the mill, then a visitor */
export const turns={residents,visitors}
export function company(visits,review){
 let current=null,delay=8,index=0,guest=0,sunset=false
 const walks=new Map(),tools=careProps()
 /** is a villager brushing or feeding this sheep now? */
 const tending=s=>current?.s===s&&current.time>0&&['brush','feed'].includes(current.name)
 function care(s,model){
   const c=current
   if(!tending(s))return
   const job=c.job??={contact:new Vector3(),kind:c.name,dur:4}
   job.t=c.time%4
   careAnimation(job,model,tools)
 }
 function finish(){
   if(!current)return
   hideProps(tools)
   if(current.s)visits.slots.release(current.s,'company10')
   for(const [key,w] of walks){
     if(review||!w.origin){walks.delete(key);continue}
     w.dest=spot(w.origin,w.origin);w.returning=true;w.age=0;w.route=null
   }
   current=null;delay=15
 }
 function begin(name){
   if(!outings[name])return
   finish()
   let s,stops=null
   const free=o=>!o.visit&&!o.partner&&!o.held&&!['sleep','sit','rise','rest'].includes(o.action)
   if(name==='family'){
     // Turn the pair together so another grazing sheep cannot occupy either
     // mark. If the first sheep is hemmed in, call on the next.
     const clear=({n})=>!insideBlocker(n,{who:'villager',grow:.08})&&
       visits.flock.every(o=>gap(o.n,n)>bodyRadius.sheep+bodyRadius.villager+.04)&&
       actors.available(n,bodyRadius.villager+.02)
     for(const o of visits.flock)if(free(o)&&!stops){
       const both=outings[name](o.n),pair=Object.values(both)
       for(let i=0;i<16&&!pair.every(clear);i++)for(const dest of pair)dest.n.applyAxisAngle(o.n,Math.PI/8)
       if(pair.every(clear)){s=o;stops=both}
     }
     if(!s||!visits.slots.reserve(s,'company10'))return
   }else if(flockScenes.has(name)){
     s=visits.flock.find(free)
     if(!s||!visits.slots.reserve(s,'company10'))return
   }
   stops??=outings[name](s?.n)
   current={name,s,stops,time:0,elapsed:0,joined:0}
   for(const [key,dest] of Object.entries(stops)){
     if(insideBlocker(dest.n,{who:'villager',grow:.05})){
       const center=dest.n
       for(let i=0;i<36;i++){
         const d=.12+.1*Math.floor(i/9),p=shift(center,d*Math.sin(7*i),d*Math.cos(7*i))
         if(!insideBlocker(p,{who:'villager',grow:.08})){dest.n=p;break}
       }
     }
     walks.set(key,{dest})
   }
 }
 function move(npc,dt,route,hold){
   const w=walks.get(npc.key)
   const st=npc.st
   st.meadowMoment=null
   if(!w||!npc.n||!npc.ready)return
   if(!w.origin){
     if(!review&&(st.millHidden||st.millCarry||st.holdBale||st.cart||st.quayHidden||hold))return
     w.origin=npc.n.clone()
     w.fwd=w.dest.at.clone().projectOnPlane(w.dest.n).normalize()
   }
   const n=review&&!(current?.name==='grain'&&current.time>6)?w.dest.n.clone():npc.n.clone()
   const dest=w.dest
   if(!w.route)w.route=review?[dest.n]:route(n,dest.n)
   while(w.route.length>1&&gap(n,w.route[0])<.032)w.route.shift()
   const goal=w.route[0]||dest.n,d=gap(n,goal)
   w.arrived=gap(n,dest.n)<.036
   if(w.returning&&w.age>120){w.route=null;w.age=0}
   w.age=(w.age||0)+dt
   if(w.arrived&&w.returning){walks.delete(npc.key);return}
   const moving=!w.arrived&&!hold
   if(moving)n.lerp(goal,Math.min(1,dt*.38/Math.max(d,.001))).normalize()
   const look=moving?goal:dest.at
   if(gap(n,look)>.002)w.fwd.lerp(look.clone().projectOnPlane(n).normalize(),Math.min(1,dt*7)).normalize()
   if(w.arrived&&!hold&&current){
     const t=current.time
     st.meadowMoment=current.name;st.momentTime=t;st.meadowKid=npc.key===kid
     if(npc.w.mill){st.millTime=t;st.millCarry=null;st.millSeat=false;st.millHidden=false}
     if(npc.key===kid&&current.name==='kite'&&!window.__kiteMove)current.kite=n
     if(npc.key==='scholar')st.study='inscription'
   }
   return {n,fwd:w.fwd,act:w.arrived&&!hold?dest.act:null,moving}
 }
 function tick(dt,hour,rain){
   if(!review&&(rain||hour<6||hour>=20)){finish();sunset=false;return}
   if(!current){
     if(!review&&!walks.size&&(delay-=dt)<=0){
       delay=4
       if(hour>=17&&!sunset){begin('sunset');sunset=true}
       else begin(++index%3===0?visitors[guest++%visitors.length]:residents[(index-1-Math.floor(index/3))%residents.length])
     }
     return
   }
   const c=current
   c.elapsed+=dt
   if(c.time>0||[...walks.values()].every(w=>w.arrived))c.time+=dt
   if(c.s){
     c.s.elapsed+=dt
     const target=Object.values(c.stops)[c.name==='family'?1:0]
     visits.drive.face(c.s,c.name==='brush'?shift(c.s.n,0,-1):target.n,dt)
     if(c.time>0&&c.s.action==='idle'&&['momo','feed','family'].includes(c.name))visits.drive.play(c.s,'greet')
   }
   if(c.name==='grain'&&c.time>6&&c.time<11){
     c.trail??=c.stops[suz].n.clone()
     const distance=Math.min(.68,(c.time-6)*.15)
     c.stops[suz].n.copy(shift(c.trail,distance,0))
     c.stops[suz].at.copy(shift(c.trail,distance+.16,-.18))
     walks.get(suz).route=null
   }
   if(!review&&(c.time>15||c.elapsed>120))finish()
 }
 function offer({consider,P,pp}){
   const c=current
   if(!c||!c.time||TALK.open||ACT.kind||P.marketSeat||visits.job||P.h>.04||c.joined>c.time)return
   const target=Object.values(c.stops)[0]
   const d=gap(P.n,c.s?.n||target.n)
   if(d>.63)return
   const label={grain:'Scatter grain',momo:'Watch Momo',ridge:'Sit with Ishi',brush:'Help brush'}[c.name]
   if(!label||c.name==='brush'&&!available(c.s.id))return
   const icon={grain:'wheat',momo:'look',ridge:'leaf',brush:'wool'}[c.name]
   consider({kind:'ext',id:'join-'+c.name,verb:label,icon,at:atPlanet(pp.clone(),.42),act:()=>{
     if(current!==c)return
     P.face.copy(target.at).projectOnPlane(P.n).normalize();P.fwd.copy(P.face)
     if(c.name==='brush'){
       visits.slots.release(c.s,'company10')
       hideProps(tools);visits.begin(c.s,'brush');finish();return
     }else if(c.name==='grain')startAct('feed',{dur:1.8})
     else {
       visits.sit()
       if(!P.marketSeat)startAct('meadowWatch',{dur:3.4,sound:false,lock:0})
     }
     c.joined=c.time+4
   }},0,1)
   return true
 }
 return {care,tending,begin,finish,move,tick,offer,get current(){return current},walks}
}
export function gesture(B,st,S){
 const k=st.meadowMoment,t=st.momentTime
 if(!k)return
 const pulse=Math.sin(3*t),w=Math.min(1,t*2)
 const bend=['brush','feed','herbs','flowers','hay','family'].includes(k)||k==='butterfly'&&t<4
 if(bend){
   B.chest.rotation.x+=w*(.39+.07*pulse)
   B.head.rotation.x+=.19*w
   B.upR.rotation.x-=w*(.9+.24*pulse)
   B.foR.rotation.x-=.22*w
 }else if(k==='grain'||k==='kite'||k==='butterfly'){
   B.upR.rotation.x-=w*(1.16+.5*pulse)
   B.upR.rotation.z+=w*.42*Math.cos(3*t)
   B.head.rotation.x+=w*(k==='grain'?.29:-.27)
 }else if(k==='momo'||k==='discover'){
   B.head.rotation.z+=w*.19*Math.sin(2*t)
   B.head.rotation.x+=w*.29
   if(st.siblingEvent||st.meadowKid)B.root.position.y+=.055*Math.max(0,pulse)**2
   else B.upR.rotation.x-=w*(.48+.25*pulse)
 }else if(k==='notes'){
   B.head.rotation.x+=.24*w
   B.foR.rotation.x-=w*(1.35+.09*Math.sin(t*12))
 }else B.head.rotation.y+=w*.24*Math.sin(t*.95)
 if(k==='brush'||k==='feed')reachCare(window.meadowLife?.company.current?.job,B,S,w)
}
