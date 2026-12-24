// How a monkey gets about: the same planted gait on ground and boughs, leaps, swings, bark and vine. Each move writes one
// pose (monkeyRig.js) for one moment. Distances are world units, rig offsets thousandths, times seconds.
// Bodies keep their own width away from trunks: see CLEAR and tests/unit/monkey-moves.test.mjs.
import {Vector3,Quaternion,MathUtils} from 'three'
import {facing,clearPose} from './monkeyRig.js'
import {gripAt,GRIP} from './climbTrees.js'

const {sin,cos,PI,max,min,floor,sqrt}=Math,MM=.001,lerp=MathUtils.lerp
export const ease=x=>{x=min(1,max(0,x));return x*x*(3-2*x)}
const V=()=>new Vector3()
const a=V(),b=V(),c=V(),d=V(),e=V(),r=V(),q=new Quaternion()
/** body centre to bark while climbing: the face (.075 ahead of the spine) stays off the trunk */
export const CLEAR=.09
const put=(out,P,x,y,z)=>out.set(x,y,z).multiplyScalar(MM).applyQuaternion(P.q).add(P.p)
const pitch=(P,dir,n,angle)=>{r.crossVectors(n,dir).normalize();facing(dir,n,P.q).premultiply(q.setFromAxisAngle(r,angle))}

/** On all fours. st: stride. hold: the share of it a paw is down. Paws land centred under the shoulders and hips. */
export const WALK={st:.15,hold:.6,phase:[0,.5,.47,.97],pitch:1.02,arch:.03,lift:.022,bob:.003,high:.078,wide:.026}
export const DASH={st:.23,hold:.36,phase:[0,.9,.5,.41],pitch:1.05,arch:.24,lift:.045,bob:.018,high:.086,wide:.025}
export const FORE=.034,HIND=-.034
export function makeGait(){return {travel:0,mode:null,down:[V(),V(),V(),V()],from:[V(),V(),V(),V()],held:[false,false,false,false]}}
/** surface(ahead, side, out): the point `ahead` in front of the body and `side` to its right, on whatever it walks on.
 *  moved: world units since the last call. */
export function gait(P,G,surface,dir,n,moved,mode=WALK){
  clearPose(P);const start=G.mode===null;G.mode=mode;G.travel+=moved
  const {st,hold}=mode,ph=G.travel/st,beat=ph%1;surface(0,0,a)
  P.p.copy(a).addScaledVector(n,mode.high+mode.bob*sin(2*PI*(beat-.12)))
  pitch(P,dir,n,mode.pitch+mode.arch*sin(2*PI*(beat+.1)))
  for(let i=0;i<4;i++){
    const hand=i<2,side=(i%2?1:-1)*mode.wide,home=hand?FORE:HIND,w=(ph+mode.phase[i])%1,down=G.down[i]
    const out=hand?P.hand[i]:P.foot[i-2]
    if(w<hold){
      // it landed half a stance ahead of its joint and leaves half a stance behind it
      if(!G.held[i]||start){surface(home+(hold/2-w)*st,side,down);G.held[i]=true}
      surface(home+(hold/2-w)*st,side,b);if(b.distanceToSquared(down)>.0016)down.copy(b) // a sharp turn: step again
      out.copy(down);P.plant[i]=true
    }else{
      if(G.held[i]||start){G.from[i].copy(start?surface(home,side,b):down);G.held[i]=false}
      const m=(w-hold)/(1-hold);surface(home+hold*st/2+(1-w)*st,side,b)
      out.lerpVectors(G.from[i],b,ease(m)).addScaledVector(n,mode.lift*sin(PI*m))
    }
  }
  P.look.copy(dir);P.up.copy(n);P.fours=true;P.squash=mode===DASH?-.05*sin(2*PI*beat):0
  P.ground.copy(a);P.face.copy(dir);P.shade=1
  return P
}
/** a free leap from p0 to p1 (body centres): spring, stretch, tuck, then reach for the landing */
export function leap(P,p0,p1,h,u,dir,n){
  clearPose(P);u=min(1,max(0,u));P.p.lerpVectors(p0,p1,u).addScaledVector(n,4*h*u*(1-u))
  pitch(P,dir,n,lerp(.55,1,ease(u*2))-.75*ease((u-.62)/.38))
  const s=sin(PI*min(1,u*1.25)),t=ease((u-.35)/.3)
  put(P.hand[0],P,-34-26*s,70+34*t,40);put(P.hand[1],P,34+26*s,78+30*t,44)
  put(P.foot[0],P,-24,-88+46*t,-22+52*t);put(P.foot[1],P,24,-96+48*t,-30+62*t)
  P.look.copy(dir);P.up.copy(n);P.squash=-.1*s*(1-t);P.face.copy(dir)
  return P
}
/** remember a pose, and pass from it into whatever pose has just been written: between bough, bark and ground. The body
 *  bows out along `out` on the way, so it goes round corners instead of through them. */
export function snapshot(P,S={p:V(),q:new Quaternion(),look:V(),hand:[V(),V()],foot:[V(),V()]}){
  S.p.copy(P.p);S.q.copy(P.q);S.look.copy(P.look);for(const i of [0,1]){S.hand[i].copy(P.hand[i]);S.foot[i].copy(P.foot[i])}return S
}
export function pass(P,S,k,n,lift,out,bow){
  k=min(1,max(0,k));const m=ease(k),arc=sin(PI*k);e.copy(n).multiplyScalar(lift*arc).addScaledVector(out,bow*arc)
  P.p.lerpVectors(S.p,P.p,m).add(e);q.copy(P.q);P.q.copy(S.q).slerp(q,m);P.look.lerpVectors(S.look,P.look,m)
  // let go, reach, take hold
  for(const i of [0,1]){const h=ease(k*1.5-.5*i*.4),f=ease(k*1.5-.35);P.hand[i].lerpVectors(S.hand[i],P.hand[i],h).add(e);P.foot[i].lerpVectors(S.foot[i],P.foot[i],f).add(e)}
  P.plant[0]=P.plant[1]=P.plant[2]=P.plant[3]=false;P.squash=-.06*arc;return P
}
/** hands and feet down, folding by k: before a leap and after a landing */
export function crouch(P,surface,dir,n,k){
  clearPose(P);surface(0,0,a);P.p.copy(a).addScaledVector(n,.064-.014*k);pitch(P,dir,n,.62+.3*k)
  for(const i of [0,1]){const s=i?.021:-.021;surface(.052,s,P.hand[i]);surface(-.012,s,P.foot[i])}
  P.plant[0]=P.plant[1]=P.plant[2]=P.plant[3]=true
  P.look.copy(dir);P.up.copy(n);P.squash=.13*k;P.ground.copy(a);P.face.copy(dir);P.shade=1
  return P
}
/** Hand over hand under a bough. go: how far along (world units), sign: +1 toward the tip. The body swings like a
 *  pendulum from each grip and twists into the next reach. */
export const HOLD=.118,DROP=.186
export function underswing(P,lane,u0,go,sign,s0=1){
  clearPose(P);const n=lane.tree.n,k=max(0,floor(go/HOLD)),w=min(1,go/HOLD-k),s=(k%2?1:-1)*s0,step=sign*HOLD/lane.length
  lane.at(u0+k*step,-.35,a);lane.at(u0+(k+1)*step,-.35,b);lane.at(u0+(k-1)*step,-.35,c)
  d.subVectors(b,a).normalize();const cw=cos(PI*w),sw=sin(PI*w),off=-HOLD*.5*cw
  P.p.copy(a).addScaledVector(d,off).addScaledVector(n,-sqrt(DROP*DROP-off*off)-.014*sw)
  e.subVectors(a,P.p).normalize().addScaledVector(d,-.42-.12*cw).normalize()
  r.copy(d).applyAxisAngle(n,-s*.62*cw);facing(r,e,P.q)
  const grip=s<0?0:1,free=1-grip;P.hand[grip].copy(a)
  r.crossVectors(n,d).normalize();P.hand[free].lerpVectors(c,b,ease(w)).addScaledVector(n,-.115*sw).addScaledVector(r,(free?1:-1)*.02*sw)
  P.plant[grip]=true;P.plant[free]=w<.06||w>.94
  put(P.foot[0],P,-24,-74+12*sw,18-46*sw+10*s);put(P.foot[1],P,24,-70+12*sw,24-46*sw-10*s)
  P.look.copy(d);P.up.copy(n);P.face.copy(d);P.ground.copy(P.p);P.firm=90 // a held grip sets the body's place
  return P
}
/** On the swinging vine, facing the way it is going. sign: +1 along the vine's x. */
export const VINE_DROP=.15
export function onVine(P,v,sign,held){
  clearPose(P);gripAt(v,GRIP,a);d.subVectors(v.hook,a).normalize() // up the vine
  c.copy(v.x).multiplyScalar(sign*cos(v.angle)).addScaledVector(v.n,sign*sin(v.angle)) // the way it swings
  const k=max(-1,min(1,sign*v.spin/2.2))
  P.p.copy(a).addScaledVector(d,-VINE_DROP).addScaledVector(c,-.062)
  b.copy(d).addScaledVector(c,-.22*k).normalize();facing(c,b,P.q)
  P.hand[0].copy(a).addScaledVector(d,.014);P.hand[1].copy(a).addScaledVector(d,-.026)
  P.plant[0]=true;P.plant[1]=held>.13
  // the legs pump the swing
  put(P.foot[0],P,-20,-72+26*k,30+48*k);put(P.foot[1],P,22,-82+22*k,22+46*k)
  P.look.copy(v.x).multiplyScalar(sign);P.up.copy(v.n);P.squash=-.05*Math.abs(k);P.face.copy(P.look);P.ground.copy(P.p);P.firm=90
  return P
}
/** Over the bark. y: tree-space height, ang: bearing, climbed: distance so far (drives the limbs), dy and da: the way it
 *  is going, as a unit vector up and round the trunk. Diagonal pairs reach in turn and hold still in between. */
export const RUNG=.085,MOUNT=.215 // a climb starts above the flared roots
export function scramble(P,can,tree,y,ang,climbed,dy=1,da=0){
  clearPose(P);const s=climbed/RUNG,j=floor(s),w=s-j,m=ease(w*1.35),sway=.055*sin(PI*s),surge=(m-w)*RUNG
  y+=surge*dy;ang+=surge*da/.155
  can.trunk(tree,y,ang+sway,a,b);P.p.copy(a).addScaledVector(b,CLEAR+.006*sin(PI*w)+.018*ease((.28-y)/.07)) // a little further out over the roots
  c.copy(tree.n).addScaledVector(b,-tree.n.dot(b)).normalize() // up along the bark
  d.copy(c).applyAxisAngle(b,-sway*3.2);e.copy(b).negate();facing(e,d,P.q)
  for(let i=0;i<4;i++){
    const hand=i<2,right=i%2,moving=((j+(hand?right:1-right))%2)===0,sgn=right?1:-1
    const along=moving?-RUNG/2+RUNG*m:RUNG/2-RUNG*m,out=hand?P.hand[i]:P.foot[i-2]
    can.trunk(tree,y+(hand?.13:-.07)+along*dy,ang-sgn*(hand?.42:.3)+along*da/.155,out,b);out.addScaledVector(b,.012+(moving?.026*sin(PI*m):0))
    P.plant[i]=!moving
  }
  can.trunk(tree,y,ang,a,b);P.up.copy(tree.n).addScaledVector(b,.5).normalize()
  P.look.copy(c).multiplyScalar(dy<-.3?-.35:.55).addScaledVector(b,-.55).addScaledVector(r.crossVectors(c,b),.45*sin(s*.8)-.5*da)
  P.face.copy(P.look);P.ground.copy(P.p);P.firm=60
  return P
}
/** from sitting on a bough to hanging under it, round its outer side (k 0 to 1), or back up again (1 to 0) */
export function flip(P,lane,u,k,out){
  clearPose(P);const n=lane.tree.n,ang=PI*k;lane.at(u,0,a)
  b.copy(n).multiplyScalar(cos(ang)).addScaledVector(out,sin(ang)) // from the bough to the body
  P.p.copy(a).addScaledVector(b,lerp(.075,.186,ease(k))+.03*sin(ang))
  // upright at both ends, leaning back against the arms on the way round
  c.copy(n).addScaledVector(b,-.9*sin(ang)).normalize();d.copy(out).multiplyScalar(-1).addScaledVector(lane.dir,.35+.5*k);facing(k<.12?out:d,c,P.q)
  const wide=.034;for(const i of [0,1])P.hand[i].copy(a).addScaledVector(lane.dir,(i?1:-1)*wide).addScaledVector(b,.03)
  P.plant[0]=P.plant[1]=k>.08;put(P.foot[0],P,-24,-62,30);put(P.foot[1],P,24,-70,22)
  P.look.copy(lane.dir).addScaledVector(out,.4);P.up.copy(n);P.face.copy(lane.dir);P.ground.copy(P.p);P.firm=50
  return P
}
/** Head down from the tail, swaying, batting at nothing much. Faces `out`, a level direction away from the trunk. */
export function tailHang(P,lane,u,t,out,k=1){
  clearPose(P);const n=lane.tree.n;lane.at(u,-.2,a);const sw=(.3*sin(t*2)+.06*sin(t*4.6))*k
  d.copy(n).multiplyScalar(-cos(sw)).addScaledVector(lane.dir,sin(sw)).normalize()
  P.p.copy(a).addScaledVector(d,lerp(.186,.155,ease(k)))
  // from hanging by the hands it lets go and rolls over, head down
  const over=(1-ease(k))*PI;c.copy(d).multiplyScalar(cos(over)).addScaledVector(lane.dir,sin(over)).normalize()
  b.copy(out).addScaledVector(lane.dir,.3*sin(t));facing(b,c,P.q)
  const bat=max(0,sin(t*2+.6))**3
  put(P.hand[0],P,-46-22*bat,96-20*bat,30+44*bat);put(P.hand[1],P,44,104,24+20*sin(t*2-.7))
  put(P.foot[0],P,-30,-62,34);put(P.foot[1],P,28,-70,24+10*sin(t*3.7))
  if(k<1)for(const i of [0,1]){r.copy(a).addScaledVector(lane.dir,(i?1:-1)*.034);P.hand[i].lerp(r,1-ease(k*1.6))}
  P.tail=e.copy(a);P.look.copy(out).addScaledVector(lane.dir,.5*sw);P.up.copy(c);P.face.copy(out);P.ground.copy(P.p)
  return P
}
/** a forward roll: tucked tight, half a body length along */
export const ROLL=.3
export function roll(P,o,dir,n,k){
  clearPose(P);k=min(1,max(0,k));const turn=2*PI*ease(k);r.crossVectors(n,dir).normalize()
  facing(dir,n,P.q).premultiply(q.setFromAxisAngle(r,turn))
  P.p.copy(o).addScaledVector(dir,ROLL*k).addScaledVector(n,.054+.03*sin(PI*k))
  put(P.hand[0],P,-34,34,48);put(P.hand[1],P,34,34,48);put(P.foot[0],P,-26,-18,54);put(P.foot[1],P,26,-18,54)
  P.look.copy(dir).applyAxisAngle(r,turn);P.up.copy(n).applyAxisAngle(r,turn);P.shut=.8;P.squash=.12*sin(PI*k)
  P.ground.copy(o).addScaledVector(dir,ROLL*k);P.face.copy(dir);P.shade=.9
  return P
}
