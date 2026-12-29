import {Vector3} from 'three'
import {careProps,hideProps,careAnimation,reachCare} from './cloudCare.js'
import {MILL,WIND_COMPASS,RIDGE_REST,KITE_STAKE} from '../world/meadowLayout.js'
import {point,shift} from './meadowMotion.js'
import {gap} from './animalVisits.js'
import {meadowRoute} from './visitRoute.js'
import {actors,bodyRadius,insideBlocker,navRoute} from '../world/blockers.js'
import {standing,occupied} from '../npc/makeWay.js'
import {COMPANY} from '../npc/neighbours.js'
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
/** move any mark that is inside something solid to the nearest open ground */
export function settle(stops){
 for(const dest of Object.values(stops))if(insideBlocker(dest.n,{who:'villager',grow:.05})){
   const center=dest.n
   for(let i=0;i<36;i++){
     const d=.12+.1*Math.floor(i/9),p=shift(center,d*Math.sin(7*i),d*Math.cos(7*i))
     if(!insideBlocker(p,{who:'villager',grow:.08})){dest.n=p;break}
   }
 }
 return stops
}
export const WALK=.38 // units a second on the way there and back
/** The two from the mill take these in turn while the player is in the meadow. Everyone else comes by booking (npc/diary.js). */
export const turns={residents}
const BEAT=15,BREATH=9 // a visitor busies themselves this long, then only stands or sits a while
const LATE=6 // minutes on the spot that still make the walk worthwhile
/** the bookings of a day may start this many minutes late, after a reload or a long chat */
export const lastStart=b=>b.back-2*b.walk-LATE
export function company(visits,review){
 // The mill's two have one scene at a time. Each party of visitors has its own, so several can be here together.
 let turn=null,delay=8,index=0,sunset=false,wait=0,busy=null
 const guests=[],came=new Set()
 const walks=new Map(),tools=careProps()
 /** is a villager brushing or feeding this sheep now? */
 const tending=s=>turn?.s===s&&turn.time>0&&['brush','feed'].includes(turn.name)
 function care(s,model){
   const c=turn
   if(!tending(s))return
   const job=c.job??={contact:new Vector3(),kind:c.name,dur:4}
   job.t=c.time%4
   careAnimation(job,model,tools)
 }
 /** end one scene, or all of them. Whoever came walks home. */
 function finish(c){
   if(!c){if(turn)finish(turn);while(guests.length)finish(guests[0]);return}
   if(c===turn){turn=null;hideProps(tools);delay=15}
   else if(guests.includes(c))guests.splice(guests.indexOf(c),1)
   else return
   if(c.s)visits.slots.release(c.s,'company10')
   for(const [key,w] of walks){
     if(w.scene!==c)continue
     w.scene=null
     if(review||!w.origin){walks.delete(key);continue}
     w.dest=spot(w.origin,w.origin);w.returning=true;w.age=0;w.route=null
   }
 }
 const clash=(a,b)=>Object.values(a).some(p=>Object.values(b).some(q=>gap(p.n,q.n)<.8))
 /** start a scene now. Without a booking or `beside` it is the only one. */
 function begin(name,booking=null,beside=!!booking){
   if(!outings[name])return
   const guest=visitors.includes(name)
   if(!beside)finish()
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
   if(guest){if(turn&&clash(stops,turn.stops))finish(turn)}
   else if(guests.some(g=>clash(stops,g.stops))){if(s)visits.slots.release(s,'company10');return}
   const scene={name,s,stops,booking,time:0,elapsed:0,joined:0}
   if(guest)guests.push(scene);else turn=scene
   for(const [key,dest] of Object.entries(settle(stops)))walks.set(key,{dest,guest,scene})
   return scene
 }
 /** No nearer the next point for a second or so: somebody is standing in the way, so walk round them. */
 function goRound(npc,w,n,goal,left,dt){
   if(w.goal!==goal||left<w.left-.05){w.goal=goal;w.left=left;w.held=0;return}
   if((w.held+=dt)<1.2)return
   w.held=0;w.left=left
   while(w.route.length>1&&occupied(npc,w.route[0],COMPANY))w.route.shift()
   const extra=standing(npc,n,w.route[0],COMPANY)
   if(extra.length)w.route.splice(0,1,...navRoute(n,w.route[0],{who:'villager',extra}))
 }
 function move(npc,dt,route,hold){
   const w=walks.get(npc.key)
   const st=npc.st
   st.meadowMoment=null;st.momentLeft=9
   if(!w||!npc.n||!npc.ready)return
   const current=w.scene
   if(!w.origin){
     if(!review&&(npc.farmInvite||busy?.(npc.key)||st.millHidden||st.millCarry||st.holdBale||st.cart||st.quayHidden||hold||npc.w.mill&&gap(npc.n,MILL)>6))return // on the way to the village with the cart
     w.origin=npc.n.clone()
     w.fwd=w.dest.at.clone().projectOnPlane(w.dest.n).normalize()
   }
   // Nobody remarks on what they were doing before.
   npc.stage='meadow'
   const n=review&&!(current?.name==='grain'&&current.time>6)?w.dest.n.clone():npc.n.clone()
   const dest=w.dest
   if(!w.route)w.route=review?[dest.n]:w.guest?meadowRoute(n,dest.n,route):route(n,dest.n)
   while(w.route.length>1&&gap(n,w.route[0])<.032)w.route.shift()
   const goal=w.route[0]||dest.n,d=gap(n,goal)
   w.arrived=gap(n,dest.n)<.036
   if(w.returning&&w.age>120){w.route=null;w.age=0}
   w.age=(w.age||0)+dt
   if(w.arrived&&w.returning){walks.delete(npc.key);return}
   const rising=st.act==='sit'&&st.actW>.08 // up from the seat before the first step
   const moving=!w.arrived&&!hold&&!rising
   if(moving)goRound(npc,w,n,goal,d,dt)
   if(moving)n.lerp(goal,Math.min(1,dt*WALK/Math.max(d,.001))).normalize()
   const look=moving?goal:dest.at
   if(gap(n,look)>.002)w.fwd.lerp(look.clone().projectOnPlane(n).normalize(),Math.min(1,dt*7)).normalize()
   if(w.arrived&&!hold&&current){
     const t=current.time,u=current.booking?t%(BEAT+BREATH):t
     if(!current.booking||t>0&&u<BEAT){st.meadowMoment=current.name;st.momentTime=u;if(current.booking)st.momentLeft=BEAT-u}
     st.meadowKid=npc.key===kid
     if(npc.w.mill){st.millTime=t;st.millCarry=null;st.millSeat=false;st.millHidden=false}
     if(npc.key===kid&&current.name==='kite'&&!window.__kiteMove)current.kite=n
     if(npc.key==='scholar')st.study='inscription'
   }
   return {n,fwd:w.fwd,act:w.arrived&&!hold?dest.act:null,moving}
 }
 const away=who=>{for(const key of who)if(walks.has(key))return true;return false}
 const mill=[gen,suz]
 // `now`: the village clock, {day, minute, visits, wet, busy}. Without one nobody is booked.
 function tick(dt,hour,rain,near=true,now=null){
   busy=now?.busy
   const shut=!review&&(rain||now?.wet||hour<6||hour>=20)
   if(shut){sunset=false;finish()}
   else if(!review){
     if(!near&&turn)finish(turn)
     follow(dt,now)
   }
   for(let i=guests.length-1;i>=0;i--)play(guests[i],dt)
   if(turn)play(turn,dt)
   else if(!review&&!shut&&near&&!away(mill)&&(delay-=dt)<=0){
     delay=4
     if(hour>=17&&!sunset)sunset=!!begin('sunset',null,true)
     else begin(residents[index++%residents.length],null,true)
   }
 }
 // Visitors keep to their booking, whether or not the player is there to see it.
 function follow(dt,now){
   for(let i=guests.length-1;i>=0;i--){
     const b=guests[i].booking
     if(b&&(!now||now.day!==b.day||now.minute<b.from||now.minute>=b.back-b.walk))finish(guests[i])
   }
   if(!now||(wait-=dt)>0)return
   wait=1
   for(const b of came)if(b.day!==now.day)came.delete(b)
   for(const b of now.visits)if(!came.has(b)&&now.minute>=b.from&&now.minute<=lastStart(b)&&!away(b.who)&&begin(b.name,b))came.add(b)
 }
 function together(c){
   for(const w of walks.values())if(w.scene===c&&!w.arrived)return false
   return true
 }
 function play(c,dt){
   c.elapsed+=dt
   if(c.time>0||together(c))c.time+=dt
   if(c.s){
     c.s.elapsed+=dt
     const target=Object.values(c.stops)[c.name==='family'?1:0]
     visits.drive.face(c.s,c.name==='brush'?shift(c.s.n,0,-1):target.n,dt)
     if(c.time>0&&(!c.booking||c.time%(BEAT+BREATH)<BEAT)&&c.s.action==='idle'&&['momo','feed','family'].includes(c.name))visits.drive.play(c.s,'greet')
   }
   if(c.name==='grain'&&c.time>6&&c.time<11){
     c.trail??=c.stops[suz].n.clone()
     const distance=Math.min(.68,(c.time-6)*.15)
     c.stops[suz].n.copy(shift(c.trail,distance,0))
     c.stops[suz].at.copy(shift(c.trail,distance+.16,-.18))
     walks.get(suz).route=null
   }
   if(!review&&!c.booking&&(c.time>15||c.elapsed>120))finish(c)
 }
 /** the visitors' scene of this name, if it is on */
 function guest(name){for(const g of guests)if(g.name===name)return g}
 function offer(ask){
   if(joinIn(turn,ask))return true
   for(const g of guests)if(joinIn(g,ask))return true
 }
 function joinIn(c,{consider,P,pp}){
   if(!c||!c.time||TALK.open||ACT.kind||P.marketSeat||visits.job||P.h>.04||c.joined>c.time)return
   const target=Object.values(c.stops)[0]
   const d=gap(P.n,c.s?.n||target.n)
   if(d>.63)return
   const label={grain:'Scatter grain',momo:'Watch Momo',ridge:'Sit with Ishi',brush:'Help brush'}[c.name]
   if(!label||c.name==='brush'&&!available(c.s.id))return
   const icon={grain:'wheat',momo:'look',ridge:'leaf',brush:'wool'}[c.name]
   consider({kind:'ext',id:'join-'+c.name,verb:label,icon,at:atPlanet(pp.clone(),.42),act:()=>{
     if(turn!==c&&!guests.includes(c))return
     P.face.copy(target.at).projectOnPlane(P.n).normalize();P.fwd.copy(P.face)
     if(c.name==='brush'){
       visits.slots.release(c.s,'company10')
       hideProps(tools);visits.begin(c.s,'brush');finish(c);return
     }else if(c.name==='grain')startAct('feed',{dur:1.8})
     else {
       visits.sit()
       if(!P.marketSeat)startAct('meadowWatch',{dur:3.4,sound:false,lock:0})
     }
     c.joined=c.time+4
   }},0,1)
   return true
 }
 return {care,tending,begin,finish,move,tick,offer,guest,get turn(){return turn},get guests(){return guests},get current(){return turn||guests[0]||null},walks}
}
export function gesture(B,st,S){
 const k=st.meadowMoment,t=st.momentTime
 if(!k)return
 const pulse=Math.sin(3*t),w=Math.min(1,t*2,st.momentLeft*2)
 const stoops=['brush','feed','herbs','flowers','hay','family'].includes(k),waves=['grain','kite','butterfly'].includes(k)
 if(stoops||waves){
   // Hana bends over the flowers first, then straightens up as the butterflies rise.
   const bend=stoops?w:k==='butterfly'?w*Math.min(1,Math.max(0,2*(4.25-t))):0,wave=waves?w-bend:0
   B.chest.rotation.x+=bend*(.39+.07*pulse)
   B.head.rotation.x+=.19*bend+wave*(k==='grain'?.29:-.27)
   B.upR.rotation.x-=bend*(.9+.24*pulse)+wave*(1.16+.5*pulse)
   B.upR.rotation.z+=wave*.42*Math.cos(3*t)
   B.foR.rotation.x-=.22*bend
 }else if(k==='momo'||k==='discover'){
   B.head.rotation.z+=w*.19*Math.sin(2*t)
   B.head.rotation.x+=w*.29
   if(st.siblingEvent||st.meadowKid)B.root.position.y+=.055*Math.max(0,pulse)**2
   else B.upR.rotation.x-=w*(.48+.25*pulse)
 }else if(k==='notes'){
   B.head.rotation.x+=.24*w
   B.foR.rotation.x-=w*(1.35+.09*Math.sin(t*12))
 }else B.head.rotation.y+=w*.24*Math.sin(t*.95)
 if(k==='brush'||k==='feed')reachCare(window.meadowLife?.company.turn?.job,B,S,w)
}
