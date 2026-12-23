// One body for everything a monkey does: ground, bark, bough and vine (KT, 23 December 2026). It holds one pose in planet
// space and eases toward the next: arms and legs have real elbows and knees, planted hands and feet stay exactly where
// they are, and the tail trails on a spring. Moves (monkeyMoves.js) and actions (monkeyActs.js) only write poses.
// Rig units are thousandths; planted limits and speeds are world units and seconds.
import {Vector3,Quaternion,Matrix4,MathUtils} from 'three'

const {sin,sqrt,min,max,abs,exp}=Math,MM=.001,lerp=MathUtils.lerp
const V=(x=0,y=0,z=0)=>new Vector3(x,y,z)
export const UP=V(0,1,0)
const BACK=V(0,0,-1)
// long arms for hanging, short ones on all fours, where the hind legs are the longer pair
export const REACH={arm:76,fore:50,leg:56}
export const STRETCH=1.06,HELD=1.22 // a hand that holds on may stretch a little further than one that reaches

/** What a move or an action fills in. Vectors are planet space; the rig never keeps references to them. */
export function makePose(){
  return {p:V(),q:new Quaternion(),look:V(0,0,1),up:V(0,1,0),hand:[V(),V()],foot:[V(),V()],plant:[false,false,false,false],
    fours:false,tail:null,trail:null,wrap:false,squash:0,open:0,shut:0,firm:34,
    fruit:{on:false,at:V(),r:[0,0,0],s:1},leaf:{on:false,at:V(),r:[0,0,0],s:1},pale:{on:false,at:V(),r:[0,0,0],s:1},
    ground:V(),shade:0,face:V(0,0,1),p2:V()}
}
export function clearPose(P){
  P.fours=P.wrap=false;P.tail=P.trail=null;P.squash=P.open=P.shut=0;P.firm=34
  P.fruit.on=P.leaf.on=P.pale.on=false;P.shade=0
  P.plant[0]=P.plant[1]=P.plant[2]=P.plant[3]=false
  return P
}
const _m=new Matrix4(),_u=V(),_f=V(),_r=V()
/** the rotation that faces `fwd` with `up` up */
export function facing(fwd,up,out){
  _u.copy(up).normalize();_f.copy(fwd).addScaledVector(_u,-fwd.dot(_u))
  if(_f.lengthSq()<1e-10)_f.set(_u.y,_u.z,_u.x).addScaledVector(_u,-(_u.y*_u.x+_u.z*_u.y+_u.x*_u.z))
  _f.normalize();return out.setFromRotationMatrix(_m.makeBasis(_r.crossVectors(_u,_f),_u,_f))
}

export function monkeyRig(root,silver){
  const get=n=>root.getObjectByName(n),body=get('body'),head=get('head'),brush=get('brush'),wrapped=get('tail'),shade=get('ground')
  const mouth=get('mouth'),smile=get('smile'),eyes=[get('eye-1'),get('eye1')],ears=[get('ear-1'),get('ear1')]
  const props={fruit:get('persimmon'),leaf:get('maple'),pale:silver?get('moonleaf'):null}
  const limbs=[]
  for(const s of [-1,1])for(const e of ['hand','foot'])limbs.push({s,i:s<0?0:1,hand:e==='hand',paw:get(e+s),a:get(e+'upper'+s),b:get(e+'lower'+s)})
  // Silver settles later than the others move
  const heavy=silver?.6:1
  const S={p:V(),q:new Quaternion(),h:new Quaternion(),hand:[V(),V()],foot:[V(),V()],tail:V(),pull:V(),v:V(),squash:0,open:0,shut:0,fresh:true}
  const was=V(),start=V(),goal=V(),dir=V(),pole=V(),joint=V(),end=V(),mid=V(),base=V(),rest=V(),axis=V()
  const inv=new Quaternion(),turn=new Quaternion(),none=new Quaternion()
  const local=(w,out)=>out.copy(w).sub(S.p).applyQuaternion(inv).divideScalar(MM)
  function bone(mesh,a,b){axis.subVectors(b,a);const l=axis.length();mesh.position.copy(a).add(b).multiplyScalar(.5);mesh.scale.y=l*.5+5;mesh.quaternion.setFromUnitVectors(UP,axis.divideScalar(l||1))}
  function bend(o,length,fours,held){
    dir.subVectors(goal,start);const L=dir.length()||1
    // a near reach folds small instead of winging the elbow out
    const l=length*(fours?min(1,max(.45,L*.555/length)):o.hand?min(1,max(.58,L*.6/length)):1),D=min(L,2*l*(held?HELD:STRETCH))
    dir.divideScalar(L);end.copy(start).addScaledVector(dir,D)
    pole.addScaledVector(dir,-pole.dot(dir));if(pole.lengthSq()<1e-6)pole.set(o.s,0,0);pole.normalize()
    joint.copy(start).addScaledVector(dir,D/2).addScaledVector(pole,sqrt(max(0,l*l-D*D/4)))
    bone(o.a,start,joint);bone(o.b,joint,end);o.paw.position.copy(end)
    if(!o.hand)o.a.scale.x=o.a.scale.z=1.32
  }
  function set(P,dt,t){
    dt=min(.06,max(1/240,dt))
    const snap=S.fresh,k=r=>snap?1:1-exp(-r*heavy*dt)
    was.copy(S.p);S.p.lerp(P.p,snap?1:1-exp(-P.firm*dt));S.q.slerp(P.q,k(20))
    if(!snap)S.v.lerp(was.subVectors(S.p,was).divideScalar(dt),k(18));else S.v.set(0,0,0)
    root.position.copy(S.p);root.quaternion.copy(S.q);inv.copy(S.q).invert()
    // the face stays level and leads the turn, within a neck's reach
    facing(P.look,P.up,turn);S.h.slerp(turn,k(13));turn.multiplyQuaternions(inv,S.h);if(turn.w<0)turn.set(-turn.x,-turn.y,-turn.z,-turn.w)
    head.quaternion.identity().slerp(turn,min(1,1.25/max(turn.angleTo(none),1e-3)))
    const flat=min(1,max(0,1-axis.copy(UP).applyQuaternion(S.q).dot(P.up)))
    body.position.set(0,0,0);body.rotation.set(0,0,0);head.position.set(0,97-16*flat,4+16*flat)
    S.squash=lerp(S.squash,P.squash,k(24));body.scale.set(1+.5*S.squash,1-S.squash,1+.5*S.squash)
    for(const o of limbs){
      const held=(o.hand?S.hand:S.foot)[o.i],to=(o.hand?P.hand:P.foot)[o.i]
      const planted=P.plant[(o.hand?0:2)+o.i]
      if(planted||snap)held.copy(to);else held.lerp(to,1-exp(-26*dt))
      start.set(o.s*(o.hand?30:21),o.hand?25:-27,o.hand?6:2);local(held,goal)
      if(P.fours)pole.set(o.s*(o.hand?.25:.3),o.hand?-1:.9,o.hand?.1:.45);else pole.set(o.s*(o.hand?.42:.7),o.hand?-.85:.25,o.hand?-.5:.9)
      bend(o,o.hand?(P.fours?REACH.fore:REACH.arm):REACH.leg,P.fours,planted)
    }
    // tail: a sprung tip that trails the body and hangs a little. A tail-hang holds it, and Silver wraps it to sit.
    const wrap=silver&&P.wrap;brush.visible=!wrap;if(silver)wrapped.visible=wrap
    base.set(0,-18,-28).multiplyScalar(MM).applyQuaternion(S.q).add(S.p)
    if(P.tail){S.tail.copy(P.tail);S.pull.set(0,0,0)}
    else{
      if(P.trail)rest.copy(P.trail);else if(silver&&P.fours)rest.set(0,-1,-.42);else rest.set(0,.35,-1)
      rest.normalize().multiplyScalar(.125).applyQuaternion(S.q).add(base).addScaledVector(P.up,-.02)
      if(snap)S.tail.copy(rest)
      S.pull.addScaledVector(rest.sub(S.tail),150*dt).multiplyScalar(exp(-9*dt));S.tail.addScaledVector(S.pull,dt)
      rest.subVectors(S.tail,base);if(rest.lengthSq()<1e-9)rest.set(0,0,-1).applyQuaternion(S.q);S.tail.copy(base).addScaledVector(rest.normalize(),.125)
    }
    brush.position.set(0,-18,-28);brush.quaternion.setFromUnitVectors(BACK,rest.subVectors(S.tail,base).applyQuaternion(inv).normalize())
    // expression
    S.open=lerp(S.open,P.open,k(22));S.shut=lerp(S.shut,P.shut,k(18));const o=min(1,max(0,S.open))
    smile.visible=o<.3;mouth.visible=!smile.visible;mouth.scale.set(.83+.17*o,.48+.52*o,1);mouth.position.set(0,-27-2*o,67-1.6*o)
    const blink=min(1,abs((t+(silver?.4:0))%3.3-1.7)/.09)
    for(let i=0;i<2;i++){eyes[i].scale.y=max(.07,min(blink,1-S.shut));ears[i].rotation.z=(i?1:-1)*(.05*sin(t*9)*min(1,S.v.length()*3)+.06*max(0,sin(t*1.7+i*2.6))**12+min(.3,S.v.length()*.12))}
    for(const n in props){const m=props[n],v=P[n];if(!m)continue;m.visible=v.on;if(v.on){local(v.at,m.position);m.rotation.set(v.r[0],v.r[1],v.r[2]);m.scale.setScalar(v.s)}}
    // the blob shadow and Silver's wrapped tail lie on what they rest on, whatever the body does
    shade.visible=P.shade>.02;facing(P.face,P.up,turn).premultiply(inv)
    if(shade.visible){local(mid.copy(P.ground).addScaledVector(P.up,.0015),shade.position);shade.quaternion.copy(turn);shade.scale.setScalar(.35+.65*P.shade)}
    if(wrap){local(mid.copy(P.ground).addScaledVector(P.up,.02).addScaledVector(P.face,-.019),wrapped.position);wrapped.quaternion.copy(turn)}
    S.fresh=false
  }
  return {root,set,reset(){S.fresh=true},state:S}
}
