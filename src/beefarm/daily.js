// All positions are in the farm's east/north frame. Actions never mutate player harvest state.
import {marketVisit,counters,openCounter} from './squareVisits.js'
import {visits,entrance,outingDay,playSession,playPartner} from './visits.js'
import {crossesMarketFence} from '../world/square.js'
import {entersWater} from '../world/playerWater.js'
import {Vector3} from 'three'
import {R} from '../world.js'
import {actors,auditSpots,bodyRadius,nearCache,nearList,insideBlocker,usedBy,navRoute,pushOut} from '../world/blockers.js'
import {routeSpeed} from '../animation/controller.js'
import {easePace} from '../animation/pivot.js'
import {steer} from '../npc/makeWay.js'
import {COMPANY,hurry} from '../npc/neighbours.js'
import {signatures,signatureSpeed} from '../animation/beeSignatures.js'
import {periodAt} from '../talk/state.js'
import {chance} from '../npc/moments.js'
import {pt,facing,BENCH,HIVES,TABLE} from './layout.js'

export function farmPeriod({phase=0,rain=0}){
  const p=periodAt(phase)
  if(p==='night')return p
  if(rain>.12)return 'rain'
  return p==='day'&&Math.sin(phase)>.45?'afternoon':p
}
const stop=(id,x,y,fx=x,fy=y-1)=>({id,n:pt(x,y),face:facing(x,y,fx,fy)})
const seat=id=>stop(id,BENCH.x-.035,BENCH.y,BENCH.fx,BENCH.fy)
const [h,,l]=HIVES
const inspect=stop('B1',h.x+.293,h.y-.075,h.x+.08,h.y-.48)
const listen=stop('B6',l.x+.33,l.y,l.x+.25,l.y-.5)
const tend=stop('B3',.74,-.43,1,-.97)
const table=stop('B5',TABLE.x-.012,TABLE.y-.253,TABLE.x+.04,TABLE.y)
const jar=stop('B2',1.49,.186,1.81,-.32)
const call=stop('B7',.6,.24,1.61,-.77)
const breeze=stop('B4',.94,-.34)
const flower=stop('C2',1.78,-.58,2.1,-1)
const bag=stop('C4',1.65,-.97)
const chase=stop('C3',1.65,-.71,3,-1.47)
const fruit=stop('C6',2.01,-1.69,1.73,-2.04)
const cloud=stop('C10',2.62,-1.48,2.13,-2.15)
const gift=stop('C9',1.63,-.31,1,-1)
const bee=stop('C1',1.49,-.48,2.6,-1.1)
const skip=stop('C5',2.71,-1.19,1.77,-.8)
const surprise=stop('C8',1.87,-1.26)
const home=[stop('home',.245,.678),stop('home',.53,.642)]
export const rounds={
 morning:[[inspect,tend,listen,jar],[flower,bee,bag,skip]],
 day:[[table,jar,tend,inspect,listen],[chase,fruit,bag,surprise,flower,seat('C7'),skip]],
 afternoon:[[seat('B8'),breeze,tend,listen,jar],[cloud,skip,flower,fruit,bag,chase]],
 evening:[[call,table,jar],[gift,bag,seat('C7')]],
 rain:[[],[]],night:[[],[]]
}
// The same stops in a new order for every round, so no two mornings look alike. The day opens with the same
// job for each (Mitsuki packs at the honey table, Koharu chases a butterfly) because their trips to the square leave from
// there. The evening keeps its way home, and no stop comes twice running from one round to the next.
const dealt=(list,...words)=>list.map(s=>[chance(...words,s.id),s]).sort((a,b)=>a[0]-b[0]).map(p=>p[1])
export function roundOf(period,i,day=0,lap=0){
  const list=rounds[period][i]
  if(period==='evening'||list.length<3)return list
  const opens=period==='day'&&!lap
  const order=opens?[list[0],...dealt(list.slice(1),'round',day,period,i,lap)]:dealt(list,'round',day,period,i,lap)
  if(!lap||opens)return order
  const before=roundOf(period,i,day,lap-1).at(-1)
  return order[0]===before?[...order.slice(1),order[0]]:order
}
for(const [i,name] of ['mitsuki','koharu'].entries()){
  const locations=new Set([...counters,home[i],visits[i],{n:entrance},...Object.values(rounds).flatMap(pair=>pair[i])])
  auditSpots('villager',name,[...locations].map(stop=>stop.n))
}
const bench=pt(BENCH.x,BENCH.y)
const approach=pt(BENCH.x-.255,BENCH.y)
const seated=id=>id==='C7'||id==='B8'||id==='E6'||id==='G9'
const travelling=id=>['C1','C3','C5'].includes(id)
export function dailyWalker(kid,record={}){
  const i=Number(kid),radius=kid?bodyRadius.child:bodyRadius.villager
  const n=home[i].n.clone(),face=home[i].face.clone(),next=new Vector3(),dir=new Vector3()
  const cache=nearCache(),opts={who:'villager',list:[],skip:null,pad:.014}
  const play=playSession(n),market=marketVisit(kid,n,radius)
  let meeting=null,extra=null,resume=null
  const valid=p=>!insideBlocker(p,opts)&&!crossesMarketFence(n,p)&&!entersWater(n,p)
  let trip=false,inSquare=false,returning=false,day,people,now,played=false
  const visiting=()=>trip
  let period='',index=0,goal=home[i],path=[],mode='inside',time=0,stuck=0,lap=0
  const set=m=>{mode=m;time=stuck=0}
  function plan(){
    const exitPoint=goal.approach||approach
    const list=roundOf(period,i,day,lap)
    goal=meeting||(trip?(extra||visits[i]):list[index]||home[i])
    if(goal.id==='B4'&&!windy)goal=call
    if(!meeting&&seated(goal.id)&&!actors.available(goal.n,radius,n))goal=kid?bag:tend
    // Reserve only the last approach through the usable seat footprint.
    opts.skip=usedBy(n)
    const exit=opts.skip.size||n.distanceTo(bench)*R<.15
    const enter=seated(goal.id)
    const route=(a,b)=>navRoute(a,b,{who:'villager'})
    const start=exit?exitPoint:n,end=enter?(meeting?.approach||approach):goal.n
    path=(trip&&!extra)||returning?[...route(start,entrance),...route(entrance,end)]:route(start,end)
    if(exit)path.unshift(exitPoint)
    if(enter)path.push(goal.n)
    set('walk')
  }
  let windy=false
  function leave(){
    if(!meeting)return
    meeting=null
    plan()
  }
  function advance(){
    if(meeting){leave();return}
    // Pack after the honey table. Koharu sets off independently after her chase.
    if(!trip&&period==='day'&&!lap&&!index&&outingDay(day,kid)&&record.day!==day){
      trip=true;record.day=day;played=false;plan();return
    }
    if(trip){
      if(!extra&&mode==='rest'&&people&&(!kid?record.delivered===day:true)){
        extra=market.choose(day,people,now)
        if(extra){plan();return}
      }
      market.release();extra=null;trip=false;returning=inSquare
    }
    index++
    if(index>=rounds[period][i].length&&period!=='evening'){
      index=0;lap++
    }
    plan()
  }
  function turn(to,dt){
    dir.copy(to).projectOnPlane(n).normalize()
    const angle=face.angleTo(dir)
    next.crossVectors(face,dir)
    face.applyAxisAngle(n,Math.min(angle,dt*(kid?5:3.6))*(next.dot(n)<0?-1:1)).projectOnPlane(n).normalize()
    return angle
  }
  // self: the person walking, once they are connected to the others (npc/neighbours.js).
  let self=null
  const easing={},round=(a,b,extra)=>navRoute(a,b,{who:'villager',extra})
  function move(dest,length,step=0){
    next.copy(n).lerp(dest,Math.min(1,length/Math.max(.00001,n.distanceTo(dest)*R))).normalize()
    if(step&&self&&path.length)steer(self,next,path,length/step,COMPANY,valid,step,round)
    pushOut(next,opts)
    if(!valid(next))return 0
    actors.place(n,next,radius,valid)
    const dist=n.distanceTo(next)*R
    n.copy(next)
    return dist
  }
  function tick(s,dt,sky){
    day=sky.day;people=sky.people;now=sky.now
    // Release a social partner immediately, but keep the current waypoint,
    // work clock and delivery state until the player's interaction finishes.
    if(sky.paused){
      if(mode==='playing'){play.stop();set('rest')}
      if(mode==='conversation'){
        market.release()
        set(resume.mode);time=resume.time;resume=null
      }
      return 0
    }
    const p=farmPeriod(sky)
    windy=sky.kind==='breezy'||sky.wind>.65
    // Keep the door clear if the player has stopped there. Retry on the next
    // simulation step without skipping the first part of the round.
    if(mode==='inside'&&period!==p&&rounds[p][i].length&&!actors.available(n,radius,n))return 0
    if(period!==p){
      meeting=null
      if(trip){trip=false;returning=inSquare}
      play.stop();market.release();extra=null;resume=null
      period=p;index=lap=0
      if(mode==='inside'&&rounds[p][i].length)actors.place(n,n,radius)
      if(mode!=='inside'||rounds[p][i].length)plan()
    }
    if(mode==='inside')return 0
    time+=dt
    opts.list=nearList(cache,n)
    for(const b of opts.list)if(b.what==='farmBench'){
      if((seated(goal.id)&&path.length<=1)||n.distanceTo(b.n)*R<.144)opts.skip.add(b)
      else opts.skip.delete(b)
    }
    if(mode==='paired')return 0
    if(mode==='conversation'){
      const target=!sky.busy&&market.step(dt,people,now,resume.mode==='perform'?extra.host:null)
      if(target){turn(target,dt);return 0}
      market.release()
      set(resume.mode);time=resume.time;resume=null
    }
    // A passerby can stop for a brief exchange along the walk to the stall.
    // No pursuit or new route. Resume the same waypoint after the greeting.
    if((extra||returning)&&period==='day'&&people&&!sky.busy&&mode==='walk'&&time>.4){
      if(market.start(people,now,null)){
        resume={mode,time};set('conversation');return 0
      }
    }
    if(mode==='playing'){
      const friend=!sky.busy&&play.active(now)
      if(friend){turn(friend.n,dt);return 0}
      play.stop();set('rest')
    }
    if(trip&&!extra&&kid&&!played&&people&&!sky.busy&&now!=null&&mode==='perform'){
      const friend=playPartner(n,people,now)
      if(friend){played=true;play.begin(friend,now);set('playing');return 0}
    }
    if(mode==='walk'){
      if(extra&&!openCounter(extra,n,radius,people)){advance();return 0}
      if(seated(goal.id)&&!actors.available(goal.n,radius,n)){advance();return 0}
      const target=path[0]||goal.n
      const angle=turn(target,dt)
      const left=n.distanceTo(target)*R
      const speed=routeSpeed(s,.32,trip||returning?'brisk':'walk')*(kid?1.08:.94)
      const cadence=s.pilot?.pace,pace=self?easePace(easing,angle>.72?0:hurry(cadence),dt,cadence):1
      const d=angle>.72?0:move(target,Math.min(left,dt*speed*pace*Math.min(1,.32+left*10)),dt)
      if(n.distanceTo(target)*R<.004){
        if(target.distanceToSquared(entrance)<1e-12){inSquare=trip;returning=false}
        path.shift()
        if(!path.length)set('settle')
      }else if(d<dt*.025&&angle<.72){
        stuck+=dt
        if(stuck>1.6){
          if(goal.id==='home'||returning)plan()
          else advance()
        }
      }else stuck=0
      return d
    }
    if(mode==='settle'){
      if(turn(goal.face,dt)<.08&&time>.45){
        if(meeting)set('paired')
        else if(goal.id==='home'){set('inside');actors.remove(n)}
        else if(extra&&!sky.busy&&market.start(people,now,extra.host)){
          resume={mode:'perform',time:3.8};set('conversation')
        }else set('perform')
      }
    }else if(mode==='perform'){
      if(visiting()){
        if(!kid&&!extra&&time>=2)record.delivered=day
        if(time>=goal.duration)set('rest')
      }else if(time>=signatures[goal.id][1])set('rest')
      else if(travelling(goal.id)){
        dir.copy(n).addScaledVector(face,1/R).normalize()
        return move(dir,dt*signatureSpeed(goal.id,time,s))
      }
    }else if(!s.hobby&&time>(seated(goal.id)||goal.id==='C10'?.1:1.6+((index*7+lap*3+i*2)%5)))advance()
    return 0
  }
  return {n,face,tick,leave,connect(person){self=person},
    get free(){return !trip&&!returning&&!meeting&&!seated(goal.id)&&['walk','settle','rest'].includes(mode)},
    get joined(){return !!meeting},
    join(mark){meeting=mark;plan()},
    stride:move,turn,
    dispose:()=>{play.stop();market.release();actors.remove(n)},get trip(){return trip},get delivered(){return day!=null&&record.delivered===day},get mode(){return mode},get id(){return goal.id},get time(){return time}}
}
