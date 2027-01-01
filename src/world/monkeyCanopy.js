// A monkey's life in the climbing trees. Every monkey runs its own small plan: perch, wander, hang, swing across to the
// next tree, change level, come down. One register (climbTrees.js) says who holds which stretch of bough and which vine,
// so nobody meets head on. The family (monkeyFamily.js) decides who goes up and what happens on the ground.
import {Vector3} from 'three'
import {mulberry32} from './scatter.js'
import {gripAt,GRIP} from './climbTrees.js'
import {makeGait,gait,leap,crouch,underswing,onVine,scramble,tailHang,flip,snapshot,pass,ease,WALK,DASH,MOUNT,VINE_DROP} from './monkeyMoves.js'
import {act,tempo,pace,monkeyDay} from './monkeyActs.js'

const {sin,cos,PI,min,max,abs,sign}=Math,V=()=>new Vector3()
// how often each temperament would rather: stay put, wander, cross, change level, hang by the tail, leap the gap
const TASTE=[
  {stay:2.4,stroll:1.8,cross:4,level:1.5,hang:1,gap:.3},  // explorer
  {stay:1.8,stroll:1.8,cross:4.6,level:1,hang:2,gap:1},   // trickster
  {stay:4,stroll:1.6,cross:2.4,level:1,hang:.8,gap:0},    // companion
  {stay:3.6,stroll:1,cross:2,level:2,hang:1,gap:0},       // shy: keeps to the high bough
  {stay:5,stroll:1.6,cross:2,level:1,hang:0,gap:0},       // Silver
  {stay:1.2,stroll:1.6,cross:4,level:1,hang:1.3,gap:4},   // daredevil
  {stay:4,stroll:1,cross:1.4,level:.8,hang:3,gap:0},      // dawdler
]
const STAY=[52,46,58,56,34,56,66],GROUND=[22,20,22,18,40,16,20]
export const groundSpell=(i,k)=>GROUND[i]*(.75+.5*k)
const REST={nap:9,groom:6,eat:5.5,look:4,listen:4.5,lookout:3.4,scratch:4,tail:4,leaf:5,stretch:3.4,yawn:3,peek:3.6,contemplate:8,wave:2.6,idle:4}
const HOP=.44,LEAP=.45,W=3.7 // seconds, seconds, radians a second on the vine

export function canopyLife(can,pose){
  const P=pose,F={o:V(),f:V(),n:null,gaze:V()},p=V(),q=V(),d=V(),up=V(),reg=can.register
  const wrap=x=>Math.atan2(sin(x),cos(x))
  const chasing=()=>life.flyers.filter(a=>a.air?.chase).length
  const life={flyers:[],P,enter,spawn,update,leave,wave,call,spots}
  const bough=(A,ahead,side,out)=>{const l=A.lane;d.crossVectors(l.tree.n,l.dir).multiplyScalar(A.way);return l.at(A.u+A.way*ahead/l.length,.96,out).addScaledVector(d,side)}
  /** a free place to rest on this lane, nearest to `want`: at one end or the other, so a friend fits beside it */
  function berth(a,lane,want){
    let best=null;for(let u=lane.sit;u<=.93;u+=.04)if(reg.free(a,lane,u,.21)&&(best===null||abs(u-want)<abs(best-want)))best=u
    return best
  }
  function make(a,tree){
    const rng=mulberry32(9107+a.i*131+Math.round(a.clock*7)+a.slot*17)
    return a.air={tree,lane:null,u:0,way:1,steps:[],t:0,from:V(),to:V(),dir:V(),gait:makeGait(),y:MOUNT,ang:0,climbed:0,rng,left:STAY[a.i]*(.75+.5*rng()),chase:false,tour:null,tries:0,beat:0,out:1,name:null,was:snapshot(P),kept:snapshot(P)}
  }
  /** start on a bough, for a monkey first seen from afar */
  function spawn(a,tree){
    const A=make(a,tree),lane=tree.lanes.filter(l=>!reg.guests.has(l)).map(l=>[l,berth(a,l,A.rng()<.5?l.sit:.93)]).filter(x=>x[1]!==null).sort(()=>A.rng()-.5)[0]
    if(!lane){a.air=null;return false}
    A.lane=lane[0];A.u=lane[1];reg.claim(a,A.lane,A.u);settle(a,3+4*A.rng());a.model.reset();life.flyers.push(a);return true
  }
  /** from the ground at the foot of a tree: { n, ang } from spots() */
  function enter(a,tree,foot){
    const A=make(a,tree),lane=pickLane(a,tree);if(!lane||!reg.claimBark(a,tree)){a.air=null;return false}
    snapshot(P,A.was);A.lane=lane[0];A.u=lane[1];reg.claim(a,A.lane,A.u);A.ang=foot.ang;A.foot=foot
    A.steps.push({k:'mount'},...climbTo(A,A.lane),{k:'hop',u:A.u},{k:'land'});life.flyers.push(a);return true
  }
  function pickLane(a,tree){
    const taste=a.i===3?1:a.i===2?-1:0,list=tree.lanes.map(l=>[l,berth(a,l,l.sit)]).filter(x=>x[1]!==null)
    if(!list.length)return null
    return list.sort((x,y)=>(y[0].high?taste:0)-(x[0].high?taste:0)||x[0].id-y[0].id)[0]
  }
  // the bearing beside a bough from which a monkey hops on: the nearer side, unless another bough is in the way there
  function beside(lane,ang){
    const side=[lane.ang+.95,lane.ang-.95].map(x=>({x,off:abs(wrap(x-ang)),room:min(PI,...lane.tree.lanes.filter(l=>l!==lane).map(l=>abs(wrap(x-l.ang))))}))
    return side.sort((p,q)=>(q.room>.62)-(p.room>.62)||p.off-q.off)[0].x
  }
  const step=lane=>lane.high?.5:.46 // how high on the bark it hops from
  function climbTo(A,lane){
    const near=A.ang+wrap(beside(lane,A.ang)-A.ang)
    // turn round the trunk low down, below every bough, then go straight up
    return [{k:'bark',y:MOUNT+.03,ang:near},{k:'bark',y:step(lane),ang:near}]
  }
  /** clear ground round a tree where it can be climbed: the family checks reach and collisions */
  function spots(tree){
    return Array.from({length:10},(_,i)=>{const ang=i/10*2*PI,o=can.trunk(tree,.05,ang,V());d.subVectors(o,tree.o).projectOnPlane(tree.n).normalize()
      return {ang,n:tree.o.clone().addScaledVector(d,.16*tree.s+.18).normalize()}})
  }
  function settle(a,len,name=null){
    const A=a.air;name??=choose(a);len??=(REST[name]||4)*(.8+.5*A.rng());A.steps.push({k:'act',name,len})
  }
  function choose(a){
    const A=a.air,day=monkeyDay(a.i,a.slot++),r=A.rng()
    if(r<.42&&!['forage','roll','leaf','stretch'].includes(day))return day
    return ['look','eat','groom','lookout','scratch','peek','tail','listen','idle'][Math.floor(A.rng()*9)]
  }
  const alone=(a,lane)=>reg.clear(a,lane,0,1)
  // ---- what next ----
  function plan(a){
    const A=a.air,l=A.lane,w=TASTE[a.i]
    if(A.tour&&onward(a))return
    if(A.left<=0&&a.mayLand!==false){down(a);return}
    // now and then a journey: from tree to tree, to the far end of its three or four
    if(l.tree.size>2&&A.rng()<.13*w.cross){const mates=can.trees.filter(t=>t.group===l.tree.group),far=abs(mates[0].i-l.tree.i)>abs(mates.at(-1).i-l.tree.i)?mates[0]:mates.at(-1);A.tour=far;A.tries=0;if(onward(a))return}
    const across=landing(a,l),open=across!==null,others=l.tree.lanes.filter(q=>q!==l)
    const bag=[['stay',w.stay],['stroll',w.stroll],['level',others.length&&reg.clear(a,l,0,A.u)?w.level:0],['hang',!l.high||alone(a,l)?w.hang:0],
      ['cross',open?w.cross:0],['gap',open&&abs(l.link.vine.angle)<.06?w.gap:0]]
    let roll=A.rng()*bag.reduce((s,x)=>s+x[1],0),pick='stay';for(const [n,k] of bag)if((roll-=k)<=0){pick=n;break}
    if(pick==='cross')cross(a,across,A.rng()<.55);else if(pick==='gap')jumpGap(a,across)
    else if(pick==='stroll'){const to=berth(a,l,A.u>(l.sit+.93)/2?l.sit:.93);if(to!==null&&abs(to-A.u)*l.length>.06&&reg.clear(a,l,A.u,to)){reg.claim(a,l,to);A.steps.push({k:'go',u:to})}settle(a)}
    else if(pick==='hang'){if(A.u>=l.hang)A.steps.push({k:'over',down:true},{k:'dangle',len:7+7*A.rng()},{k:'over',down:false});settle(a)}
    else if(pick==='level'){change(a,others[Math.floor(A.rng()*others.length)]);settle(a)}
    else settle(a)
  }
  // where it would sit across the gap from the end of this bough, if the way and the vine are free
  function landing(a,l){
    if(!l.link||l.link.vine.owner||!reg.clear(a,l,a.air.u,1))return null
    const to=l.link.to,u=berth(a,to,to.sit);return u!==null&&reg.clear(a,to,u,1)?u:null
  }
  // over the bark to another bough of the same tree
  function change(a,to){
    const A=a.air,l=A.lane,u=berth(a,to,to.sit);if(u===null||!reg.clear(a,l,0,A.u)||!reg.claimBark(a,l.tree))return false
    reg.claim(a,to,u);A.steps.push(...inward(A,l),{k:'off'},...relevel(A,l,to),{k:'swap',lane:to,u},{k:'hop',u},{k:'land'});return true
  }
  // the next leg of a journey. It waits a little for a neighbour in the way, then thinks of something else
  function onward(a){
    const A=a.air,l=A.lane,way=sign(A.tour.i-l.tree.i),next=l.tree.lanes.find(q=>q.link&&sign(q.link.to.tree.i-l.tree.i)===way)
    if(!next){A.tour=null;return false}
    if(next===l){const u=landing(a,l);if(u!==null&&cross(a,u,!A.chase&&A.rng()<.4,A.chase)){A.tries=0;return true}}
    else if(change(a,next)){settle(a,1.3,'look');A.tries=0;return true}
    if(++A.tries>4){A.tour=null;return false}
    settle(a,1.8,'look');return true
  }
  // step onto the bark beside this bough, down below the boughs, round, and up beside the other
  function relevel(A,from,to){A.ang=wrap(beside(from,from.ang+(sin(from.ang)>=0?.5:-.5)));A.y=step(from);return [{k:'bark',y:.3,ang:A.ang},...climbTo(A,to)]}
  const inward=(A,l)=>A.u>l.stand?[{k:'go',u:l.stand}]:[]
  function cross(a,u,under=false,chase=false){
    const A=a.air,l=A.lane,v=l.link.vine,to=l.link.to;if(!reg.claimVine(a,v))return false
    reg.claim(a,l,.95);reg.claim(a,to,u,.2,.9);A.chase=chase
    if(under&&A.u>=l.hang&&A.u<.8)A.steps.push({k:'over',down:true},{k:'under',u:.93});else A.steps.push({k:'go',u:.93,fast:true},{k:'ready'})
    A.steps.push({k:'reach'},{k:'vine'},{k:'fly',lane:to},{k:'land'},{k:'go',u,fast:true});settle(a,A.tour&&A.tour!==to.tree?1.4:3.2,'look')
    if(!chase)invite(a,l);return true
  }
  function jumpGap(a,u){
    const A=a.air,l=A.lane,to=l.link.to;if(!reg.claimVine(a,l.link.vine))return
    reg.claim(a,l,.95);reg.claim(a,to,u,.2,.9)
    A.steps.push({k:'go',u:.94,fast:true},{k:'ready'},{k:'gap',lane:to},{k:'land'},{k:'go',u,fast:true});settle(a,3,'lookout');invite(a,l)
  }
  // a playful neighbour in the same tree gives chase a moment later. Never more than two at once
  function invite(a,lane){
    if(a.i===4||chasing())return
    const tree=a.air.tree,free=b=>b!==a&&b.i!==4&&b.i!==6&&b.air.name&&!['nap','groom'].includes(b.air.name)&&!b.air.tour
    const mate=life.flyers.find(b=>free(b)&&b.air.tree===tree)||life.flyers.find(b=>free(b)&&b.air.tree.group===tree.group&&b.air.tree!==lane.link.to.tree)
    if(!mate||mate.air.rng()>.85)return
    const B=mate.air;a.air.chase=B.chase=true;B.steps.length=0;B.t=0;B.name=null;B.tour=null;B.steps.push({k:'act',name:'lookout',len:1.5})
    if(B.tree===tree)B.steps.push({k:'follow',lane});else{B.tour=lane.link.to.tree;B.tries=0} // or it comes over from further along
  }
  function down(a){
    const A=a.air,l=A.lane;if(!reg.clear(a,l,0,A.u)||l.tree.climber){settle(a,2.5,'look');return}
    const at=l.ang,list=spots(l.tree).filter(s=>a.canLand(s.n)).sort((s,t)=>abs(wrap(s.ang-at))-abs(wrap(t.ang-at)))
    if(!list.length){A.left=8;settle(a,4);return}
    const foot=list[0],first=relevel(A,l,l)[0];A.foot=foot;reg.claimBark(a,l.tree);a.reserve(foot.n)
    A.steps.push(...inward(A,l),{k:'off'},{...first,ang:first.ang},{k:'bark',y:MOUNT,ang:first.ang+wrap(foot.ang-first.ang)},{k:'jumpDown'},{k:'gone'})
  }
  /** a wave from the bough, in answer to hers */
  function wave(a){const A=a.air;if(!A?.name)return false;A.steps.length=0;A.t=0;A.name=null;A.steps.push({k:'act',name:'wave',len:2.6});return true}
  /** she holds up a persimmon: finish the move in hand, then come down */
  function call(a){
    const A=a.air,l=A?.lane;if(!A?.name||A.name==='nap'||!reg.clear(a,l,0,A.u)||l.tree.climber||!spots(l.tree).some(s=>a.canLand(s.n)))return false
    A.left=0;A.steps.length=0;A.t=0;A.name=null;A.called=true;down(a);return true
  }
  function leave(a){reg.leave(a);const i=life.flyers.indexOf(a);if(i>=0)life.flyers.splice(i,1);a.air=null}

  // ---- one frame ----
  const STEP={
    mount(a,A){ // from the ground onto the bark, turning in to face it on the way
      const t=A.t;if(t<.16){groundCrouch(a,A,t/.16);P.p.addScaledVector(away(P.p,A.tree),.07*(1-t/.16));return false} // room to turn side-on
      if(t-.16<=1/15&&A.stage!=='mount'){A.stage='mount';snapshot(A.was,A.kept)}
      scramble(P,can,A.tree,A.y,A.ang,0);pass(P,A.kept,(t-.16)/LEAP,A.tree.n,.07,away(P.p,A.tree),.075);return t>=.16+LEAP
    },
    bark(a,A,s,dt){
      const tree=A.tree,dy=s.y-A.y,da=(s.ang-A.ang)*.155,left=Math.hypot(dy,da)
      // quick bursts with a breath between them
      A.beat+=dt;const go=(A.beat%1.5<1.05||left<.05)?.23*pace(a.i):0,step=min(left,go*dt)
      if(left>1e-5){A.y+=dy/left*step;A.ang+=da/left*step/.155;A.climbed+=step}
      scramble(P,can,tree,A.y,A.ang,A.climbed,left>1e-5?dy/left:1,left>1e-5?da/left:0);return left-step<1e-4
    },
    hop(a,A,s){ // off the bark and up onto the bough, round the outside
      const l=A.lane;if(!s.on){s.on=true;A.u=s.u;A.way=1;snapshot(A.was,A.kept)}
      surfaceCrouch(A,.4);pass(P,A.kept,A.t/HOP,l.tree.n,.05,away(A.kept.p,l.tree),.05);return A.t>=HOP
    },
    off(a,A,s){ // and back again
      const l=A.lane;if(!s.on){s.on=true;snapshot(A.was,A.kept)}
      scramble(P,can,l.tree,A.y,A.ang,A.climbed);pass(P,A.kept,A.t/HOP,l.tree.n,.02,away(P.p,l.tree),.085);return A.t>=HOP
    },
    swap(a,A,s){reg.release(a,s.lane);A.lane=s.lane;A.u=s.u;scramble(P,can,A.tree,A.y,A.ang,A.climbed);return true},
    ready(a,A){surfaceCrouch(A,ease(A.t/.16));return A.t>=.18},
    land(a,A){if(A.tree.climber===a)reg.freeBark(a)
      const k=A.t/.24;surfaceCrouch(A,sin(PI*min(1,k)));A.lane.load+=.012*A.u;return k>=1},
    go(a,A,s,dt){
      const l=A.lane,left=(s.u-A.u)*l.length;if(!s.on){s.on=true;A.gait.mode=null;if(abs(left)>.01)A.way=sign(left)}
      const scoot=A.way<0&&A.u<l.stand,v=(scoot?.14:s.fast?.6:.2)*pace(a.i),step=min(abs(left),v*dt);A.u+=sign(left)*step/l.length;reg.at(a,l,A.u)
      // too close to the trunk to face it: it sits and scoots the last bit
      if(scoot){A.gait.mode=null;surfaceSit(a,A);return abs(left)-step<1e-4}
      gait(P,A.gait,(x,y,out)=>bough(A,x,y,out),d2(A),l.tree.n,step,s.fast?DASH:WALK);P.shade=0;return abs(left)-step<1e-4
    },
    act(a,A,s,dt){
      const l=A.lane,n=l.tree.n;if(!s.on){s.on=true;A.name=s.name;d.crossVectors(n,l.dir);p.copy(a.player).multiplyScalar(l.tree.o.length()).sub(l.at(A.u,1,q));A.out=d.dot(p)>=0?1:-1}
      F.o.copy(l.at(A.u,.98,q));F.n=n;F.f.crossVectors(n,l.dir).multiplyScalar(A.out).addScaledVector(l.dir,A.lane.high?.12:.2)
      const watch=a.range<1.5&&!['nap','eat','groom','tail','leaf'].includes(s.name);if(watch)F.gaze.copy(a.player).multiplyScalar(l.tree.o.length()).sub(F.o)
      act(P,s.name,{o:F.o,f:F.f,n,gaze:watch?F.gaze:null},A.t*tempo(s.name,a.i),s.len*tempo(s.name,a.i),a.i,a.i===4);P.shade=0
      if(A.t>=s.len){A.name=null;return true}
    },
    over(a,A,s){const l=A.lane;d.crossVectors(l.tree.n,l.dir).multiplyScalar(A.out);const k=ease(A.t/.55);flip(P,l,A.u,s.down?k:1-k,d);return A.t>=.55},
    dangle(a,A,s){const l=A.lane;q.crossVectors(l.tree.n,l.dir).multiplyScalar(A.out);const k=min(1,A.t/.5,(s.len-A.t)/.5);tailHang(P,l,A.u,A.t*.8+a.i,q,k);return A.t>=s.len},
    under(a,A,s,dt){
      const l=A.lane;if(!s.on){s.on=true;s.u0=A.u;s.go=0}const total=(s.u-s.u0)*l.length;s.go=min(total,s.go+.27*pace(a.i)*dt);A.u=s.u0+s.go/l.length;reg.at(a,l,A.u)
      underswing(P,l,s.u0,s.go,1);l.load+=.008*A.u;return s.go>=total-1e-5
    },
    reach(a,A,s){ // a short leap to the vine, one hand first
      const v=A.lane.link.vine,way=v.lanes[0]===A.lane?1:-1;if(!s.on){s.on=true;s.a0=v.angle;A.from.copy(a.pos);A.sign=way}
      v.spin=0;v.angle=s.a0*(1-ease(A.t/.3))-way*.1*ease(A.t/.3);gripAt(v,GRIP,p);A.to.copy(p).addScaledVector(v.n,-VINE_DROP).addScaledVector(v.x,-way*.062);const k=A.t/.34
      leap(P,A.from,A.to,.04,k,d.copy(v.x).multiplyScalar(way),v.n);P.hand[0].lerp(p,ease(k*1.4));return k>=1
    },
    vine(a,A,s,dt){
      const v=A.lane.link.vine,g=A.sign;if(!s.on){s.on=true;A.held=0}A.held+=dt;const h=A.held,ph=W*h-.25,big=.34+.2*ease(h/1.3)
      v.angle=g*big*sin(ph);v.spin=g*big*W*cos(ph);onVine(P,v,g,h);return ph>=2*PI-.1
    },
    fly(a,A,s){
      const to=s.lane;if(!s.on){s.on=true;A.from.copy(a.pos);const v=A.lane.link.vine;v.owner=null;reg.release(a,to);A.lane=to;A.tree=to.tree;A.u=.86;A.way=-1;to.at(.86,.96,A.to).addScaledVector(to.tree.n,.055)}
      leap(P,A.from,A.to,.08,A.t/LEAP,d.subVectors(A.to,A.from).projectOnPlane(to.tree.n).normalize(),to.tree.n);return A.t>=LEAP
    },
    gap(a,A,s){ // the whole gap in one leap, beside the vine
      const to=s.lane;if(!s.on){s.on=true;A.from.copy(a.pos);reg.release(a,to);A.lane=to;A.tree=to.tree;A.u=.88;A.way=-1;to.at(.88,.96,A.to).addScaledVector(to.tree.n,.055);A.dir.crossVectors(to.tree.n,to.dir).multiplyScalar(.085)}
      const k=A.t/.56;leap(P,A.from,A.to,.14,k,d.subVectors(A.to,A.from).projectOnPlane(to.tree.n).normalize(),to.tree.n);p.copy(A.dir).multiplyScalar(sin(PI*min(1,k)));shift(P,p)
      if(k>=1){to.link.vine.owner=null;return true}
    },
    follow(a,A,s){ // watch the leader go, then after it: round to the same bough first, if need be
      const l=A.lane;surfaceSit(a,A);if(A.t>9){A.chase=false;settle(a);return true}
      if(l!==s.lane){if(!change(a,s.lane))return false;A.steps.push({k:'follow',lane:s.lane});return true}
      const u=landing(a,l);return u!==null&&cross(a,u,false,true)
    },
    jumpDown(a,A,s){
      if(!s.on){s.on=true;snapshot(A.was,A.kept)}
      groundCrouch(a,A,.7);pass(P,A.kept,A.t/LEAP,A.tree.n,.03,away(P.p,A.tree),.06);return A.t>=LEAP
    },
    gone(a,A){const k=A.t/.2;groundCrouch(a,A,.7*(1-k));return k>=1},
  }
  const flat=V(),far=V(),side=V(),foot=V(),turned=V()
  const away=(at,tree)=>side.subVectors(at,tree.o).projectOnPlane(tree.n).normalize()
  const d2=A=>far.copy(A.lane.dir).multiplyScalar(A.way)
  function shift(P,by){P.p.add(by);for(const x of P.hand)x.add(by);for(const x of P.foot)x.add(by)}
  const surfaceCrouch=(A,k)=>{crouch(P,(x,y,out)=>bough(A,x,y,out),d2(A),A.lane.tree.n,k);P.shade=0}
  function surfaceSit(a,A){const l=A.lane;F.f.crossVectors(l.tree.n,l.dir).multiplyScalar(A.out);act(P,'look',{o:l.at(A.u,.98,F.o),f:F.f,n:l.tree.n,gaze:null},1+A.t,9,a.i,a.i===4);P.shade=0}
  let groundAt=()=>{},overRoots=()=>{}
  // beside the trunk, never head-on to it
  function groundCrouch(a,A,k){
    foot.copy(A.foot.n);flat.copy(foot).sub(A.tree.n).projectOnPlane(foot).normalize()
    turned.crossVectors(foot,flat).normalize();up.crossVectors(foot,turned).normalize();A.dir.copy(turned)
    crouch(P,(x,y,out)=>groundAt(far.copy(foot).multiplyScalar(10.4).addScaledVector(turned,x).addScaledVector(up,y).normalize(),out),turned,foot,k);overRoots(foot,A.tree);return false
  }
  life.ground=(f,over=()=>{})=>{groundAt=f;overRoots=over}
  /** returns false when the monkey has come down (a.n is then the ground it stands on) */
  function update(a,dt){
    const A=a.air;A.left-=dt;if(!A.steps.length)plan(a)
    let s=A.steps[0];A.t+=dt
    const done=STEP[s.k](a,A,s,dt)
    a.pos.copy(P.p);snapshot(P,A.was);a.model.set(P,dt,a.clock)
    if(done){
      A.steps.shift();A.t=0
      if(a.active&&A.steps[0]?.k==='land')globalThis.__tpAudio?.fx?.('branch_flex',{source:a.pos,range:2.2,vol:.6})
      if(s.k==='gone'){const called=A.called;a.last=A.tree.group;a.n.copy(A.foot.n);a.f.copy(A.dir);leave(a);a.called=called;return false}
      if(s.k==='land'&&!A.steps.some(x=>x.k==='go'||x.k==='follow'))A.chase=false
      if(s.k==='go'&&A.chase&&A.steps[0]?.k==='act')A.chase=false
    }
    a.n.copy(P.p).normalize();if(A.lane&&A.name)A.lane.load+=.006*A.u
    return true
  }
  return life
}
