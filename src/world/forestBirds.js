// The forest's songbirds. They have no trees of their own: they perch on the climbing trees' boughs like the monkeys
// (climbTrees.js), and make room. The moment a monkey wants a bough, the bird on it is off to another free one, or up
// into the leaves until one is free. Now and then a bird comes down to look for food on the ground (KT, 24 December 2026).
import {Vector3,MathUtils} from 'three'
import {R,height} from '../world.js'
import {actors,legBlocked} from './blockers.js'
import {nearWalk,walks as groveWalks,planting,basin} from './forestLayout.js'
import {beds,caps,counter} from './forestStops.js'
import {HOUSES} from './village.js'
import {nearNorthWalk,northWalks} from './northWood.js'
import {critter,step,walk,level} from '../meadow/meadowMotion.js'
import {gap,turn,clear} from '../meadow/animalVisits.js'

const {sin,cos,PI,min,max}=Math,room={who:'pet',grow:.08}
const REACH=3.6,WARY=.62,SEAT=.8 // how far it flies, how near she may come on the ground, where on a bough it sits
const at=(n,h=0)=>n.clone().normalize().multiplyScalar(R+height(n)+h)
const smooth=x=>MathUtils.smoothstep(x,0,1)
const VERGE=.17,open=n=>clear(n,.08)&&!nearWalk(n,.13)&&!nearNorthWalk(n,.13)
// Where a bird looks for food: the bare verge of a footpath. The bushes, ferns and stones all keep further back. Not
// among the planted beds and mushrooms, nor in a garden
const planted=()=>[planting.n,basin.n,counter,...caps,...beds.map(b=>b.n)]
let verges=null
function verge(){
  const kept=planted(),bare=q=>open(q)&&kept.every(n=>gap(n,q)>.6)&&HOUSES.every(h=>gap(h,q)>1.3)
  return verges??=[...northWalks,...groveWalks].flatMap(c=>{
    const count=Math.ceil(c.getLength()*R/.4),out=[]
    for(let i=1;i<count;i++){const n=c.getPointAt(i/count).normalize(),side=c.getTangentAt(i/count).cross(n).normalize()
      for(const s of [1,-1]){const q=n.clone().addScaledVector(side,s*VERGE/R).normalize();if(bare(q))out.push(q)}}
    return out
  })
}

const seats=new WeakMap() // canopy: one seat per bough, shared by every bird
export function seatsOf(canopy){
  if(!canopy)return []
  let list=seats.get(canopy)
  if(!list)seats.set(canopy,list=canopy.lanes.map(lane=>{
    const {tree}=lane,perch=lane.at(SEAT,.95,new Vector3()),end=perch.clone().normalize()
    return {lane,tree:tree.t,perch,end,base:end,dir:lane.dir,friend:lane.at(SEAT-.14/lane.length,.95,new Vector3()),
      crown:tree.at(lane.dir.dot(tree.x)*.2,1.36,lane.dir.dot(tree.z)*.2,new Vector3())}
  }))
  return list
}

/** homes: the parts of the wood it lives in, a different one each day ({ end } is a point on the ground) */
export function forestBird(group,kind,seed,homes,call=()=>{}){
  const a=critter(group,kind,0,0);a.forest=true
  let canopy=null,index=0,assigned=-1,elapsed=seed*3.1,stay=28+seed*3,trips=seed
  let site=null,mode='away' // perch, ground, crown, fly, or away (nobody near)
  let flight=null,wait=0,hop=0,rest=0
  const goal=new Vector3(),arc=new Vector3(),from=new Vector3(),guests=()=>canopy?.register.guests
  const hold=s=>{const g=guests();if(!g)return;for(const [lane,who] of g)if(who===a)g.delete(lane);if(s?.lane)g.set(s.lane,a)}
  const taken=s=>canopy.register.busy(s.lane)||(guests().has(s.lane)&&guests().get(s.lane)!==a)
  const near=(n,reach)=>seatsOf(canopy).map(s=>({s,d:gap(n,s.end)})).filter(x=>x.d<reach).sort((p,q)=>p.d-q.d)
  // a free seat it can fly straight to. far: rather a change of view than the next bough along
  function seat(n,far=0){
    const list=near(n,REACH).filter(x=>x.s!==site&&!taken(x.s)&&!legBlocked(n,x.s.end,room))
    if(!list.length)return null
    const pick=list.filter(x=>x.d>far);return (pick.length?pick:list)[pick.length?(trips*7+seed)%min(4,pick.length):0].s
  }
  // a bit of verge near by to look for food on, away from everybody
  function patch(n,player){
    const list=verge().map(q=>({q,d:gap(n,q)})).filter(x=>x.d<2.4&&x.d>.25&&gap(x.q,player)>WARY+.3&&actors.available(x.q,.32,a)&&!legBlocked(n,x.q,room)).sort((p,q)=>p.d-q.d)
    if(!list.length)return null
    const {q}=list[(trips*5+seed)%min(5,list.length)];return {end:q,perch:at(q,.003),ground:true}
  }
  function go(to,speed=1,bow=.24){
    flight={to,from:a.model.position.clone(),n0:a.n.clone(),t:0,speed,bow,dur:max(.55,gap(a.n,to.end)/1.15/speed)}
    hold(to);a.perched=false;mode='fly';trips++
  }
  const leaves=s=>({end:s.crown.clone().normalize(),perch:s.crown,crown:true,last:s})
  // make room: another bough, or the leaves above
  function flee(){const last=site,next=seat(a.n);go(next||leaves(last?.crown?.isVector3?last:flight.to),2.1,.16);call(false)}
  function land(){
    const {to}=flight;flight=null;site=to;a.n.copy(to.end);a.air=.02
    if(to.crown===true){mode='crown';wait=2.5;return}
    if(to.ground){mode='ground';a.air=0;a.travel=0;stay=8+4*sin(elapsed)+seed;hop=1;goal.copy(a.n);return}
    mode='perch';a.perched=true;stay=17+seed*2+6*sin(elapsed)
  }
  // out of sight: start the day in its part of the wood
  function arrive(){
    const n=homes[index].end,free=canopy?near(n,9).map(x=>x.s).filter(s=>!taken(s)):[]
    flight=null;site=free[0]||{end:n,perch:at(n,.003),ground:true};hold(site)
    a.n.copy(site.end);a.f.copy(site.dir||homes[index].dir).projectOnPlane(a.n).normalize();goal.copy(a.n)
    mode=site.lane?'perch':'ground';a.perched=!!site.lane;a.air=site.lane?.02:0;stay=(site.lane?12:20)+seed*3
  }
  function hide(){a.model.visible=false;actors.remove(a);hold(null);mode='away';flight=null}
  function share(c){hold(null);canopy=c;arrive();if(!a.model.visible){hold(null);mode='away'}}
  /** still: a duet or a call keeps it where it is, unless a monkey comes */
  function update(dt,player,friend,still,day,shelter,period){
    if((mode==='away'||gap(player,a.n)>3.55)&&(!still||shelter||mode==='away')){
      if(assigned!==day){assigned=day;index=(day+Math.floor(day/(seed+2))+seed*2)%homes.length;arrive()}
      else if(mode==='away')arrive()
      if(gap(player,a.n)>3.55){hide();return}
    }
    elapsed+=dt;stay-=dt;a.model.visible=true
    const quiet=shelter||period==='evening'
    if(mode==='perch'){
      if(taken(site))flee()
      else if(!still&&!quiet&&stay<=0){
        const food=trips%3!==1&&patch(a.n,player),next=food||seat(a.n,.8)
        if(next)go(next);else stay=5
      }else{
        // a look round now and then
        turn(a.n,a.f,from.copy(a.n).addScaledVector(site.dir,.2*cos(elapsed*.23+seed)).add(arc.crossVectors(a.n,site.dir).multiplyScalar(.2*sin(elapsed*.31+seed))),dt)
        step(a,elapsed,dt,false,.4*sin(elapsed*3),false,false)
        a.model.position.copy(site.perch);a.model.rotateY(.73*sin(elapsed*.96))
      }
    }else if(mode==='ground'){
      const close=gap(player,a.n)<WARY||!actors.available(a.n,.17,a)
      if(canopy&&(stay<=0||quiet||close)){
        const next=seat(a.n)
        if(next){go(next,close?1.9:1,.12);if(close)call(true)}
        else if(close){const s=near(a.n,9)[0]?.s;if(s)go(leaves(s),2.1,.1)}else stay=2
      }else{
        // a few hops, then a good look through the leaves
        if((hop-=dt)<0){hop=1.9+1.1*sin(elapsed*1.7)+.2*seed;goal.copy(a.n).addScaledVector(arc.copy(a.f).applyAxisAngle(a.n,1.5*sin(elapsed*2.9)),(.09+.05*sin(elapsed))/R).normalize();if(!open(goal)||gap(goal,site.end)>.17)goal.copy(site.end)}
        const going=gap(a.n,goal)>.02&&walk(a,goal,dt,.24)
        step(a,elapsed,dt,going,going?0:.3*max(0,sin(elapsed*.9)),!going&&sin(elapsed*1.3+seed)>-.45,false)
      }
    }else if(mode==='crown'){
      step(a,elapsed,dt,false,0,false,false);a.model.position.copy(site.perch)
      if((wait-=dt)<0){wait=1;const next=seat(site.last.end);if(next)go(next)}
    }
    if(mode==='fly'){
      if(flight.to.lane&&taken(flight.to))flee() // somebody got there first
      const f=flight;f.t=min(1,f.t+dt/f.dur);const u=smooth(f.t)
      a.f.copy(f.to.perch).sub(a.model.position).projectOnPlane(a.n);if(a.f.lengthSq()<1e-8)a.f.copy(f.to.perch).sub(f.from).projectOnPlane(a.n);level(a)
      a.n.lerpVectors(f.n0,f.to.end,u).normalize();a.air=.1
      step(a,elapsed,dt,false,0,false,false)
      a.model.position.lerpVectors(f.from,f.to.perch,u).addScaledVector(arc.copy(a.n),f.bow*sin(PI*u))
      if(f.t===1)land()
    }
  }
  arrive();mode='away'
  return {update,hide,share,a,homes,get site(){return site},get mode(){return mode},get flying(){return mode==='fly'||mode==='crown'}}
}
