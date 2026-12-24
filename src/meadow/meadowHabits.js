// What each meadow rabbit and songbird does by itself, between the shared moments in wildlife.js. Every animal has its
// own clock and seed, wanders its own patch, and now and then calls on a neighbour (meadowHomes.js).
import {R} from '../world.js'
import * as T from 'three'
import {navRoute,actors} from '../world/blockers.js'
import {mulberry32} from '../world/scatter.js'
import {gap,turn,offset} from './animalVisits.js'
import {shift,walk,level} from './meadowMotion.js'
import {STRETCH,TALL} from './rabbitMotion.js'
import {planFlight,alongFlight} from './birdMotion.js'
import {PATCH,goodSpot,clearLeg,perchOf} from './meadowHomes.js'

const {sin,cos,PI,min,max}=Math,from=new T.Vector3(),flat=new T.Vector3()
export function makeHabit(a,trait){
  Object.assign(a,trait,{rng:mulberry32(6011+a.i*97),mood:'graze',left:1+a.i*.7,route:[],fast:false,away:0,lift:0,flight:null,perched:false})
}
// a clear place within a patch, reached in a straight line unless it will be routed there
function spotNear(a,centre,reach,least=.12,routed=false){
  for(let k=0;k<14;k++){
    const ang=a.rng()*2*PI,d=least+(reach-least)*Math.sqrt(a.rng()),n=shift(centre,d*cos(ang),d*sin(ang))
    if(goodSpot(n,a)&&(!a.rabbit||routed||clearLeg(a.n,n)))return n
  }
  return null
}
const settle=(a,mood,secs)=>{a.mood=mood;a.left=secs*(.7+.6*a.rng());a.route.length=0;a.fast=false}
/** returns whether it is moving this frame */
export function rabbitHabit(a,player,friends,dt){
  const d=gap(a.n,player),r=a.rng
  a.left-=dt;a.away=max(0,a.away-dt)
  // too close: away, and the shyer the further
  if(d<a.shy&&a.mood!=='flee'){
    flat.copy(a.n).sub(player).projectOnPlane(a.n).normalize();let to=null
    for(const swing of [0,.5,-.5,1.1,-1.1,1.8,-1.8]){const n=offset(a.n,from.copy(flat).applyAxisAngle(a.n,swing),.35+a.shy*.7);if(goodSpot(n,a)&&clearLeg(a.n,n)&&gap(n,a.home)<PATCH*2.4){to=n;break}}
    if(to){a.mood='flee';a.joyful=false;a.route=[to];a.fast=true;a.left=4}
  }
  if(a.route.length){
    // something is in the way for good: think again
    if((a.trip=(a.trip||0)+dt)>16){a.trip=0;settle(a,'watch',2);return false}
    const pace=a.mood==='flee'||a.fast?.95:.36+.03*a.i,going=walk(a,a.route[0],dt,pace)
    if(!going){
      if(gap(a.n,a.route[0])<.05)a.route.shift();else if((a.stuck=(a.stuck||0)+1)>8){a.route.length=0;a.stuck=0}
      if(!a.route.length)settle(a,a.mood==='flee'?'watch':'graze',a.wait)
    }else a.stuck=0
    return going
  }
  a.trip=0
  if(a.left>0)return false
  if(a.mood==='rest'){a.mood='stretch';a.left=STRETCH;return false} // up from a doze: a good stretch first
  const roll=r(),centre=a.away>0&&a.guest?a.guest.n:a.home
  if(a.follow&&d<1.7&&d>.62&&roll<.5){ // the curious one comes to see
    const n=offset(player,from.copy(a.n).sub(player).projectOnPlane(player),.5);if(goodSpot(n,a)&&clearLeg(a.n,n)&&gap(n,a.home)<PATCH*1.7){a.route=[n];return false}}
  if(a.away<=0&&(a.guest||gap(a.n,a.home)>PATCH)){a.guest=null;if(go(a,spotNear(a,a.home,PATCH*.6,.05,true)))return false}
  if(roll<a.call*.22&&!a.guest){ // a call on the nearest neighbour, for a while
    const host=friends.filter(o=>o!==a&&o.rabbit&&!o.guest&&o.away<=0).sort((x,y)=>gap(a.n,x.n)-gap(a.n,y.n))[0]
    if(host&&gap(host.n,a.n)<4.6){const n=spotNear(a,host.n,.42,.26,true);if(n&&go(a,n)){a.guest=host;a.away=26+16*r();return false}}
  }
  if(roll<a.run){ // a burst of speed for the joy of it
    const n1=spotNear(a,centre,PATCH,.4);if(n1){const n2=shift(n1,.4*(r()-.5),.4*(r()-.5));a.route=goodSpot(n2,a)&&clearLeg(n1,n2)?[n1,n2]:[n1];a.fast=true;a.mood='dash';a.joyful=r()<(a.joy||0);return false}}
  const pick=r()
  if(pick<a.rest)settle(a,'rest',a.wait*2.6)
  else if(pick<a.rest+.12)settle(a,'wash',3.4)
  else if(pick<a.rest+.22)settle(a,'watch',3)
  else if(pick<a.rest+.31){a.mood='tall';a.left=TALL}
  else if(pick<a.rest+.37)settle(a,'scratch',2.6)
  else{const n=spotNear(a,centre,a.guest?.45:PATCH*.95);if(n)a.route=[n];settle2(a)}
  return false
}
const settle2=a=>{a.mood='graze';a.left=a.wait*(.5+a.rng());a.fast=false}
function go(a,to){
  if(!to)return false
  const route=navRoute(a.n,to,{who:'pet'});if(!route.length)return false
  a.route=route;a.mood='graze';a.fast=false;return true
}
/** set off through the air to n (lift: how high the landing is). how: more of planFlight's options */
export function flyTo(a,n,lift=0,arc=.34,how){
  const d=gap(a.n,n),mid=!!a.flight&&a.flight.t>0,from0=mid?a.air:a.lift;actors.remove(a);a.perched=false
  const swing=(a.rng()<.5?-1:1)*min(.2,d*.16)
  a.flight=Object.assign(planFlight(d,{from:from0,to:lift,arc:arc*min(1,.35+d*.3),side:swing,mid,...how}),{from:a.n.clone(),to:n.clone()})
  a.air=from0;a.lift=0
}
export function fly(a,dt){
  const f=a.flight,down=alongFlight(f,dt)
  flat.copy(f.to).sub(f.from).cross(f.from).normalize() // to its right
  from.copy(a.n);a.n.copy(f.from).lerp(f.to,f.m).addScaledVector(flat,f.out/R).normalize()
  // it looks where it is going, and has turned that way before it leaves the ground
  if(f.t<=0)turn(a.n,a.f,f.to,dt*2.5);else if(f.m<.93)turn(a.n,a.f,from.subVectors(a.n,from).multiplyScalar(20).add(a.n),dt*2)
  level(a);a.air=f.t<=0?f.l0:f.up+.013
  if(down){a.flight=null;a.air=0;a.lift=f.l1;a.perched=f.l1>0;a.left=a.wait*(.6+.8*a.rng())}
}
/** a gust takes it off its feet: up, round and down again further along. False: nowhere to land, so it holds on */
export function blow(a){
  for(let k=0;k<16;k++){
    const n=shift(a.n,(a.rng()-.5)*1.1,(k<11?1.5:.9)-.6*a.rng())
    if(!goodSpot(n,a)||gap(n,a.home)>2.6)continue
    flyTo(a,n,0,.62,{pace:.62,glide:1,side:(a.rng()<.5?-1:1)*(.24+.14*a.rng()),crouch:.1});return true
  }
  return false
}
export function birdHabit(a,player,all,dt){
  a.left-=dt
  const near=gap(a.n,player)<.34,mate=all[a.mate]
  if(near||a.left<=0||mate?.flight&&!a.flight&&a.left>.5&&mate.flight.t>.12&&gap(a.n,mate.flight.to)>.6){
    // with its mate, to its own lookout, or to another patch of seeds
    let to=null,lift=0
    if(mate?.flight)to=spotNear(a,mate.flight.to,.3,.12)
    else{
      const high=a.perch&&perchOf(a.perch),taken=high&&all.some(o=>o!==a&&(o.perched&&gap(o.n,high.n)<.2||o.flight&&gap(o.flight.to,high.n)<.2))
      if(high&&!a.perched&&!taken&&a.rng()<.55){to=shift(high.n,.05*(a.rng()-.5),.05*(a.rng()-.5));lift=high.lift}else to=spotNear(a,a.home,PATCH*(near?1.2:.9),near?.5:.2)
    }
    if(to)flyTo(a,to,lift);else a.left=1.5
    return false
  }
  // a few hops between pecks
  if(!a.perched&&a.left>1&&(a.hop=(a.hop??1)-dt)<0){a.hop=1.6+2.4*a.rng();const n=shift(a.n,.13*(a.rng()-.5),.13*(a.rng()-.5));if(goodSpot(n,a,.05))a.goal.copy(n)}
  return !a.perched&&gap(a.n,a.goal)>.025&&gap(a.n,a.goal)<.3&&walk(a,a.goal,dt,.21)
}
