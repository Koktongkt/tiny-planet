// One environmental event and at most one seller away from the counter.
// Time comes from the same simulation clock as the waves and cloth.
import {R} from '../world.js'
import {east} from '../world/harbourPlan.js'
import {merchants} from './harbourLife.js'

export const outside={
 mio:{n:east.at(1.283,.765),at:east.at(1.15,-.4),stage:'marketSide',act:'look'},
 nagi:{n:east.at(-1.209,.85),at:east.at(-1.02,-.4),stage:'marketSide',act:'look'}
}
const market={mio:east.at(.68,.24),nagi:east.at(-.54,.22)}
const duration={gust:6,fish:4.6,gull:19,sunset:34,crab:11,drift:16,moon:13}
export const eventOrder=['fish','drift','gust','crab','fish','gust','drift']
const near=(a,b,d)=>a&&b&&a.distanceToSquared(b)<(d/R)**2
export function makeHarbourEvents(){
 let turn=0,nextWalk=22,nextEvent=14,index=0,lastSun=-1,lastMoon=-1
 const indoor={mio:0,nagi:0}
 const state={event:null,visit:null,age:0,gain:0,
   begin(name,now){
     if(state.event||!duration[name])return false
     state.event=name;state.start=now;state.age=0
     nextEvent=now+duration[name]+34+(index*13%23)
     return true
   },
   tick(now,day,period,f,phase,wet,people,player,afloat=false){
     const night=period==='night',dry=!wet&&!afloat
     const low=Math.abs(Math.cos(phase))<.44
     const sunset=period==='evening'&&f>.025&&f<.31&&day%3!==1
     if(state.event){
       state.age=now-state.start
       if(!dry||night!==(state.event==='moon')||state.age<0||state.age>=duration[state.event]||
         (state.event==='crab'&&!low)||(state.event==='sunset'&&!sunset))state.event=null
     }
     if(dry&&!state.event){
       const cycle=Math.floor(now/173)
       if(night&&now%173>=48&&now%173<52&&lastMoon!==cycle){
         state.begin('moon',cycle*173+48);lastMoon=cycle
       }else if(sunset&&lastSun!==day){
         lastSun=day;state.begin('sunset',now)
         if(state.visit)state.visit.golden=true
         else nextWalk=now
       }else if(!night&&now>=nextEvent){
         const pick=eventOrder[index++%eventOrder.length]
         state.begin(low&&index%2===1?'crab':pick==='crab'?'drift':pick,now)
       }
     }
     state.gain=state.event?Math.sin(Math.PI*state.age/duration[state.event])**2:0
     const v=state.visit
     if(!v&&(now<nextWalk||state.event==='gust'||state.event==='fish'||state.event==='crab'))return
     if(!dry||night||(period==='evening'&&f>=.32)){
       state.visit=null;nextWalk=now+8;return
     }
     const key=v?.key??((state.event==='sunset'?day:turn)%2?'nagi':'mio')
     const actor=people.find(o=>o.key===key)
     const spot=outside[key],work=merchants.find(m=>m.key===key).work
     const occupied=near(player,market[key],.53)||near(player,spot.n,.28)||
       people.some(o=>o!==actor&&o.ready&&!o.st.quayHidden&&
         (near(o.n,spot.n,.29)||near(o.n,market[key],.34)||o.quayReady?.at===work.at))
     const closed=period==='morning'&&f<(key==='mio'?.55:.16)
     const cancel=closed||occupied||!actor?.ready||actor.w?.talking||actor.st.shop?.guest||
       (state.event==='gull'&&key==='mio')
     if(v){
       if(actor?.quayReady===spot&&v.arrived==null)v.arrived=now
       if(cancel||now-v.start>38||(v.arrived!=null&&now-v.arrived>=v.stay)){
         state.visit=null;nextWalk=Math.max(now+14,v.start+59)
       }
     }else if(!cancel&&actor.quayReady===work&&actor.st.move<.1){
       const golden=state.event==='sunset'
       state.visit={key,start:now,stay:golden?19:13+(turn*7%8),golden,variant:indoor[key]++%4}
       turn+=turn%2===(key==='mio'?0:1)?1:2
     }else{turn++;nextWalk=now+6}
   }
 }
 return state
}
export const harbourEvents=makeHarbourEvents()

const breaks={mio:['air','apron','inspect','shade'],nagi:['stretch','rod','cap','watch']}
export function outsideAction(visit,now,passing){
 const elapsed=now-(visit.arrived??now)
 if(passing&&visit.wave==null&&elapsed<visit.stay-2.3)visit.wave=now
 if(visit.wave!=null&&now-visit.wave<2.2)return {action:'welcome',u:(now-visit.wave)/2.2}
 const first=elapsed<visit.stay*.52
 const action=visit.golden?'sunset':breaks[visit.key][(visit.variant+(first?0:1))%4]
 return {action,u:visit.golden?elapsed/visit.stay:first?elapsed/(visit.stay*.52):(elapsed/visit.stay-.52)/.48}
}
