// Review draft only: the game never imports this. An agile capuchin rig (two-bone limbs, sprung body and tail) and a
// staged run of six monkeys, for KT to judge the motion. World units, planet-local; the pair comes from climbDraft.js.
import * as THREE from 'three'
import {boughs,boughMesh,swingVine,surface,bark,flex,sag} from './climbDraft.js'
import {forestMonkey} from '../src/world/forestMonkey.js'
const {sin,cos,PI,min,max,sqrt,exp,floor}=Math
const V=(x,y,z)=>new THREE.Vector3(x,y,z),lerp=THREE.MathUtils.lerp,cl=x=>min(1,max(0,x)),ease=x=>{x=cl(x);return x*x*(3-2*x)}
const MM=.001,Y=V(0,1,0),BACK=V(0,0,-1)
const ARM=[76,76],LEG=[56,56],FORE=[50,50]
const basis=new THREE.Matrix4()
const face=(fwd,up)=>{const u=up.clone().normalize(),f=fwd.clone().projectOnPlane(u).normalize();return new THREE.Quaternion().setFromRotationMatrix(basis.makeBasis(u.clone().cross(f),u,f))}

/** An actor holds one world-space pose and eases toward the next one. Planted hands and feet are exact. */
export function agile(parent,kind='capuchin'){
  const heavy=kind==='silver'?.55:1,model=forestMonkey(kind),root=model.root,get=n=>root.getObjectByName(n);parent.add(root)
  const body=get('body'),head=get('head'),brush=get('brush'),travel=get('travel'),seated=[get('seat'),get('tail'),get('arm1'),get('arm-1')],ears=[get('ear1'),get('ear-1')]
  const limbs=[-1,1].flatMap(s=>['hand','foot'].map(e=>({s,hand:e==='hand',paw:get(e+s),a:get(e+'upper'+s),b:get(e+'lower'+s)})))
  get('ground').visible=false
  const mouth=get('mouth'),smile=get('smile'),eyes=[get('eye-1'),get('eye1')],fruit=get('persimmon'),maple=get('maple'),pale=kind==='silver'?get('moonleaf'):null
  function mood(P,t,inv){const o=cl(P.open||0);smile.visible=o<.3;mouth.visible=!smile.visible;mouth.scale.set(.83+.17*o,.48+.52*o,1);mouth.position.set(0,-27-2*o,67-1.6*o)
    const blink=min(1,Math.abs((t+(P.seed||0))%2.9-1.4)/.08);for(const e of eyes)e.scale.y=max(.07,min(blink,1-(P.shut||0)))
    for(const [m,v] of [[fruit,P.fruit],[maple,P.leaf],[pale,P.pale]]){if(!m)continue;m.visible=!!v;if(v){m.position.copy(v.at.clone().sub(S.p).applyQuaternion(inv).divideScalar(MM));m.rotation.set(...(v.rot||[0,0,0]));m.scale.setScalar(v.s??1)}}}
  const S={p:V(0,0,0),q:new THREE.Quaternion(),h:new THREE.Quaternion(),hand:[V(0,0,0),V(0,0,0)],foot:[V(0,0,0),V(0,0,0)],tail:V(0,0,0),tv:V(0,0,0),v:V(0,0,0),fresh:true,squash:0}
  const bone=(m,a,b)=>{const d=b.clone().sub(a);m.position.lerpVectors(a,b,.5);m.scale.y=d.length()*.5+5;m.quaternion.setFromUnitVectors(Y,d.normalize())}
  // two-bone reach: elbows and knees bend toward the pole
  const reach=(o,start,goal,[m1,m2],pole,fours)=>{const d=goal.clone().sub(start),L=d.length(),tuck=fours?min(1,max(.45,L*.555/m1)):o.hand?min(1,max(.58,L*.6/m1)):1,l1=m1*tuck,l2=m2*tuck,D=min(L,(l1+l2)*1.06),dir=d.divideScalar(L||1),end=start.clone().addScaledVector(dir,D)
    const c=(l1*l1+D*D-l2*l2)/(2*D||1),h=sqrt(max(0,l1*l1-c*c)),j=start.clone().addScaledVector(dir,min(c,l1)).addScaledVector(pole.clone().addScaledVector(dir,-pole.dot(dir)).normalize(),h)
    bone(o.a,start,j);bone(o.b,j,end);if(!o.hand)o.a.scale.x=o.a.scale.z=1.32;o.paw.position.copy(end)}
  function set(P,dt,t){ // P: {p,q,look,up,hand:[],foot:[],plant:[hl,hr,fl,fr],tail,snap}
    travel.visible=true;for(const o of seated)o.visible=false
    const was=S.p.clone(),k=(r)=>S.fresh||P.snap?1:1-exp(-r*heavy*dt)
    S.p.lerp(P.p,k(34));S.q.slerp(P.q,k(20))
    const v=S.p.clone().sub(was).divideScalar(dt||1);S.v.lerp(v,k(18))
    root.position.copy(S.p);root.quaternion.copy(S.q);root.updateMatrixWorld(true)
    const inv=S.q.clone().invert(),local=w=>w.clone().sub(S.p).applyQuaternion(inv).divideScalar(MM)
    // the face stays level and leads the turn
    const hq=face(P.look,P.up||P.lookUp);S.h.slerp(hq,k(13));const lh=inv.clone().multiply(S.h),lim=lh.angleTo(new THREE.Quaternion());head.quaternion.identity().slerp(lh,min(1,1.25/max(lim,1e-3)))
    const pitch=max(0,1-Y.clone().applyQuaternion(S.q).dot(P.lookUp)) // tuck the neck in when he goes flat
    head.position.set(0,97-16*min(1,pitch),4+16*min(1,pitch));body.position.set(0,0,0);body.rotation.set(0,0,0)
    S.squash=lerp(S.squash,P.squash||0,k(24));body.scale.set(1+.5*S.squash,1-S.squash,1+.5*S.squash)
    for(const o of limbs){const i=o.s<0?0:1,store=(o.hand?S.hand:S.foot)[i],goal=(o.hand?P.hand:P.foot)[i],planted=P.plant?.[(o.hand?0:2)+i]
      if(planted)store.lerp(goal,k(70));else store.lerp(goal,k(26))
      reach(o,o.hand?V(o.s*30,25,6):V(o.s*21,-27,2),local(store),o.hand?(P.fours?FORE:ARM):LEG,P.fours?(o.hand?V(o.s*.25,-1,.1):V(o.s*.3,.9,.45)):o.hand?V(o.s*.42,-.85,-.5):V(o.s*.7,.25,.9),P.fours)}
    // tail: a sprung tip that trails the body and hangs with gravity
    const rootT=V(0,-18,-28),base=rootT.clone().multiplyScalar(MM).applyQuaternion(S.q).add(S.p),len=.125
    if(P.tail){S.tail.copy(P.tail);S.tv.set(0,0,0)}
    else {const rest=base.clone().add((P.tailDir?V(...P.tailDir):heavy<1&&P.fours?V(0,-1,-.42):V(0,.35,-1)).normalize().multiplyScalar(len).applyQuaternion(S.q)).addScaledVector(P.lookUp,-.02)
      if(S.fresh)S.tail.copy(rest);S.tv.addScaledVector(rest.sub(S.tail),150*dt).multiplyScalar(exp(-9*dt));S.tail.addScaledVector(S.tv,dt);const d=S.tail.clone().sub(base);S.tail.copy(base).addScaledVector(d.normalize(),len)}
    brush.position.copy(rootT);brush.quaternion.setFromUnitVectors(BACK,S.tail.clone().sub(base).applyQuaternion(inv).normalize())
    mood(P,t,inv)
    for(let i=0;i<2;i++)ears[i].rotation.z=(i?1:-1)*(.08*sin(t*9)+min(.3,S.v.length()*.12))
    S.fresh=false
  }
  function sit(pos,fwd,up,t,action,u,i){root.position.copy(pos);root.quaternion.copy(face(fwd,up));body.scale.setScalar(1);head.quaternion.identity();model.activity(t,action,cl(u),i);S.fresh=true;for(const o of limbs)o.a.scale.x=o.a.scale.z=1}
  return {set,sit,S,model}
}

const planar=(o,X,Yy,Z,r,u,f)=>o.clone().addScaledVector(r,X*MM).addScaledVector(u,Yy*MM).addScaledVector(f,Z*MM)
/** Every move takes a surface or a lane and a time, and returns one pose. The same moves serve boughs, bark and ground. */
export function moveSet({n,x,side,wood}){
  // ---- reusable moves ----
  const off=(p,q,X,Yy,Z)=>p.clone().add(V(X,Yy,Z).multiplyScalar(MM).applyQuaternion(q))
  // hand over hand under a bough: the body pendulums from each grip and twists into the next reach
  const SP=.118
  function swingUnder(l,u0,time,T=.33){
    const k=max(0,floor(time/T)),w=cl(time/T-k),s=k%2?1:-1,grip=j=>l.at(u0+j*SP/l.L,-.35),G0=grip(k),G1=grip(k+1),Gp=grip(k-1),dir=G1.clone().sub(G0).normalize(),c=cos(PI*w)
    const xoff=-SP*.5*c,p=G0.clone().addScaledVector(dir,xoff).addScaledVector(n,-sqrt(.186**2-xoff*xoff)-.014*sin(PI*w)),up=G0.clone().sub(p).normalize().addScaledVector(dir,-.42-.12*c).normalize()
    const q=face(dir.clone().applyAxisAngle(n,-s*.62*c),up),free=Gp.clone().lerp(G1,ease(w)).addScaledVector(n,-.115*sin(PI*w)).addScaledVector(side,(s>0?-1:1)*.02*sin(PI*w)*(x.clone().cross(n).dot(side)>0?1:-1))
    const kick=sin(PI*w),hand=[],plant=[];hand[s<0?0:1]=G0;hand[s<0?1:0]=free;plant[s<0?0:1]=true;plant[s<0?1:0]=w<.06||w>.94
    return {p,q,look:dir,lookUp:n,hand,plant,foot:[off(p,q,-24,-74+12*kick,18-46*kick+10*s),off(p,q,24,-70+12*kick,24-46*kick-10*s)]}
  }
  // bounding along the top: hands catch, back arches, feet land past the hands
  function bound(l,from,to,time,speed=.78,{st=.17,hold=.42,phases=[0,.92,.5,.42],pitch:lean=1.12,flex:arch=.34,lift=.045,bob=.017,high=.055,wide=.017}={}){
    const total=Math.abs(to-from)*l.L,dirn=Math.sign(to-from),d=min(total,time*speed),ph=d/st,pos=dd=>l.at(from+dirn*cl(dd/total)*total/l.L,.96),here=pos(d),ahead=pos(min(total,d+.03)),dir=(d<total-.03?ahead.clone().sub(here):here.clone().sub(pos(d-.03))).normalize()
    const c=ph%1,p=here.clone().addScaledVector(n,high+bob*sin(2*PI*(c-.12))),pitch=lean+arch*sin(2*PI*(c+.1)),r=n.clone().cross(dir).normalize(),q=face(dir,n).premultiply(new THREE.Quaternion().setFromAxisAngle(r,pitch))
    const planted=(phase,lead,i)=>{const e=ph+phase,j=floor(e),w=e-j,s=(j-phase)*st+lead,on=pos(max(0,min(total,s+hold*st))),nx=pos(max(0,min(total,s+hold*st+st)));const m=w<hold?0:ease((w-hold)/(1-hold));return {v:on.lerp(nx,m).addScaledVector(n,lift*sin(PI*m)).addScaledVector(r,(i?1:-1)*wide),on:w<hold}}
    const half=hold*st/2,h=[planted(phases[0],.034-half,0),planted(phases[1],.034-half,1)],f=[planted(phases[2],-.034-half,0),planted(phases[3],-.034-half,1)]
    return {p,q,look:dir,lookUp:n,hand:h.map(o=>o.v),foot:f.map(o=>o.v),plant:[h[0].on,h[1].on,f[0].on,f[1].on],squash:-.05*sin(2*PI*c),fours:true,done:d>=total}
  }
  // a free leap: spring, stretch, tuck, reach for the landing
  function leap(p0,p1,h,u,dir,{lat=0}={}){
    u=cl(u);const p=p0.clone().lerp(p1,u).addScaledVector(n,4*h*u*(1-u)).addScaledVector(side,lat*sin(PI*u)),r=n.clone().cross(dir).normalize(),pitch=lerp(.55,1.0,ease(u*2))-.75*ease((u-.62)/.38)
    const q=face(dir,n).premultiply(new THREE.Quaternion().setFromAxisAngle(r,pitch)),st=sin(PI*cl(u*1.25)),tuck=ease((u-.35)/.3)
    return {p,q,look:dir,lookUp:n,squash:-.1*st*(1-tuck),hand:[off(p,q,-34-26*st,70+34*tuck,40),off(p,q,34+26*st,78+30*tuck,44)],foot:[off(p,q,-24,-88+46*tuck,-22+52*tuck),off(p,q,24,-96+48*tuck,-30+62*tuck)]}
  }
  function crouch(l,u,dir,k){const s=l.at(u,.96),r=n.clone().cross(dir).normalize(),p=s.clone().addScaledVector(n,.062-.018*k),q=face(dir,n).premultiply(new THREE.Quaternion().setFromAxisAngle(r,.62+.3*k))
    return {p,q,look:dir,lookUp:n,squash:.13*k,plant:[1,1,1,1],hand:[-1,1].map(i=>s.clone().addScaledVector(dir,.052).addScaledVector(r,.019*i)),foot:[-1,1].map(i=>s.clone().addScaledVector(dir,-.012).addScaledVector(r,.021*i))}}
  // scrambling up bark: diagonal pairs, quick reaches, hips swinging side to side
  function scramble(F,ang,y0,y1,time,rate=5.6){
    const step=.085,tot=(y1-y0)/step,e=min(tot,time*rate),j=floor(e),w=cl(e-j),m=ease(w*1.35),at=(y,da)=>{const h=surface(wood,y,ang+da);return {p:h.p.applyMatrix4(F.matrix),n:h.n.transformDirection(F.matrix)}}
    const yc=y0+(j+m)*step,wob=.055*sin(PI*e),c=at(yc,wob),up=n.clone().projectOnPlane(c.n).normalize(),p=c.p.clone().addScaledVector(c.n,.062+.008*sin(PI*w)),q=face(c.n.clone().negate(),up.clone().applyAxisAngle(c.n,-wob*3.2))
    const limb=(odd,s,lift)=>{const mine=(j+odd)%2,base=y0+(mine?j+1:j)*step+lift,mv=mine?-step+2*step*m:0;const h=at(base+(mine?mv-step+step:0),s*.21);return h.p.addScaledVector(h.n,.008+(mine?.03*sin(PI*m):0))}
    return {p,q,look:up.clone().multiplyScalar(.55).addScaledVector(c.n,-.6).addScaledVector(up.clone().cross(c.n),.5*sin(time*2.1)),lookUp:up.clone().addScaledVector(c.n,.5),hand:[limb(0,-1.9,.125),limb(1,1.9,.125)],foot:[limb(1,-1.35,-.07),limb(0,1.35,-.07)],plant:[(j%2)===0,(j%2)===1,(j%2)===1,(j%2)===0].map(o=>o),done:e>=tot}
  }
  return {off,swingUnder,bound,leap,crouch,scramble}
}

export function troop(pair,climbMat,climbInk,{wood=bark().wood,solo=null}={}){
  const g=new THREE.Group(),{a,b}=pair,mk=(t,o)=>{const n=t.o.clone().normalize(),x=o.o.clone().sub(t.o).projectOnPlane(n).normalize(),z=x.clone().cross(n).normalize(),f=new THREE.Group()
    f.position.copy(t.o);f.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,n,z));f.scale.setScalar(t.s);g.add(f);f.updateMatrix();return f}
  const span=a.o.distanceTo(b.o),FA=mk(a,b),FB=mk(b,a),BA=boughs(2,3,(span-.44)/2/a.s,true),BB=boughs(2,5,(span-.44)/2/b.s,true),ma=boughMesh(BA.k),mb=boughMesh(BB.k);FA.add(ma);FB.add(mb)
  const n=a.o.clone().add(b.o).normalize(),x=b.o.clone().sub(a.o).projectOnPlane(n).normalize(),side=pair.side.clone().projectOnPlane(n).normalize()
  const lane=(F,m,c)=>{const L=c.getLength()*F.scale.x;return {L,at:(u,h=0)=>{const q=c.getPointAt(cl(u)),r=lerp(.047,.021,cl(u)**.85);if(q.x>0)q.y-=(m.dip||0)*sag(q.x);q.y+=r*h;return q.applyMatrix4(F.matrix)}}}
  const A=lane(FA,ma,BA.curves[0]),B=lane(FB,mb,BB.curves[0]),B2=lane(FB,mb,BB.curves[1])
  // the vine
  const hook=A.at(.97).add(B.at(.97)).multiplyScalar(.5).addScaledVector(n,.62),VL=.74,vg=swingVine(VL).geo,vine=new THREE.Group();for(const m of [climbMat,climbInk]){const q=new THREE.Mesh(vg,m);q.frustumCulled=false;vine.add(q)}g.add(vine)
  const vineAt=th=>{const down=n.clone().multiplyScalar(-cos(th)).addScaledVector(x,sin(th));vine.position.copy(hook);vine.quaternion.setFromRotationMatrix(basis.makeBasis(x.clone().multiplyScalar(cos(th)).addScaledVector(n,sin(th)),down.clone().negate(),x.clone().cross(n)));return down}
  const cast=Array.from({length:6},(_,i)=>agile(g,i===0&&solo||'capuchin'));if(solo)cast.slice(1).forEach(m=>g.remove(m.model.root))

  const {off,swingUnder,bound,leap,crouch,scramble}=moveSet({n,x,side,wood})
  // ---- the run ----
  const inward=x.clone(),W=4.6,T={brach:.3,launch:1.62,catch:1.86,free:3.18,land:3.50}
  const Bdir=x,hip=(d,th)=>hook.clone().addScaledVector(d,.52+.135)
  function theta(t){if(t<T.catch)return .02*sin(t*1.6);if(t<T.free){const s=t-T.catch;return -(.02)+(.36+.2*ease(s/1.1))*sin(W*s)}const s=t-T.free;return .5*exp(-1.25*s)*sin(W*(T.free-T.catch)+W*s)}
  let clock=-1
  function tick(t,dt){
    const land2=4.72,dip=(s,k=.011)=>s<0?0:k*ease(s*7)+.011*exp(-5*s)*sin(9*s)
    flex(ma,t<T.launch?.008*sin(t*2*PI/.33)*ease((t-.3)*3)+.008:.008*exp(-5*(t-T.launch)));flex(mb,dip(t-T.land)+dip(t-land2,.004))
    const th=theta(t),down=vineAt(th),tang=x.clone().multiplyScalar(cos(th)).addScaledVector(n,sin(th))
    const [m1,m2,m3,m4,m5,m6]=cast
    // 1: under the bough, onto the vine, across, along the other bough
    const grip=hook.clone().addScaledVector(down,.50),onVine=()=>{const s=t-T.catch,om=cos(W*s),p=grip.clone().addScaledVector(down,.15).addScaledVector(tang,-.062),up=down.clone().negate().addScaledVector(tang,-.22*om).normalize(),q=face(tang.clone().applyAxisAngle(n,.18*sin(W*s*.5)),up),k=max(-1,min(1,om))
      return {p,q,look:x,lookUp:n,plant:[1,ease(s*7)>.9,0,0],hand:[grip.clone().addScaledVector(down,-.014),grip.clone().addScaledVector(down,.026)],foot:[off(p,q,-20,-72+26*k,30+48*k),off(p,q,22,-82+22*k,22+46*k)],squash:-.05*Math.abs(om)}}
    const u0=.2
    if(t<T.launch)m1.set(swingUnder(A,u0,max(0,t-T.brach)+(t<T.brach?.165+.03*sin(t*5):.165)),dt,t)
    else if(t<T.catch){const u=(t-T.launch)/(T.catch-T.launch),e=grip.clone().addScaledVector(n,-.15).addScaledVector(x,-.062);m1.from??=m1.S.p.clone();const P=leap(m1.from,e,.05,u,x);P.hand[0].lerp(grip,ease(u*1.3));P.q=face(x,n.clone().addScaledVector(x,.35));m1.set(P,dt,t)}
    else if(t<T.free)m1.set(onVine(),dt,t)
    else if(t<T.land){m1.off??=m1.S.p.clone();m1.set(leap(m1.off,B.at(.86,.96).addScaledVector(n,.055),.075,(t-T.free)/(T.land-T.free),x),dt,t)}
    else {const s=t-T.land;if(s<.17)m1.set(crouch(B,.86,x,sin(PI*cl(s/.17))),dt,t);else {const P=bound(B,.86,.27,s-.17,.72);if(!P.done)m1.set(P,dt,t);else {m1.done??=t;const r=t-m1.done;if(r<.16)m1.set(crouch(B,.27,x,.5),dt,t);else m1.sit(B.at(.27,.98),x.clone().lerp(side,ease((r-.16)/.3)),n,t,r<1.7?'look':'eat',(r-.16)/2.2%1,1)}}}
    // 2: waits by the trunk, then chases and clears the gap in one leap
    if(t<3.42)m2.sit(A.at(.10,.98),side.clone().addScaledVector(x,ease((t-.5)*2)*1.1),n,t+3,t<1.2?'scratch':'look',t<1.2?t/1.2:(t-1.2)/2.2,1)
    else {const s=t-3.42,P=bound(A,.13,.93,s,.8);if(!P.done&&!m2.gone)m2.set(P,dt,t);else {m2.gone??=t;const r=t-m2.gone;if(r<.1)m2.set(crouch(A,.93,x,r*9),dt,t);else if(r<.5){m2.off??=m2.S.p.clone();m2.set(leap(m2.off,B.at(.88,.96).addScaledVector(n,.055),.13,(r-.1)/.4,x,{lat:.075}),dt,t)}
      else if(r<.68)m2.set(crouch(B,.88,x,sin(PI*(r-.5)/.18)),dt,t);else {const Q=bound(B,.88,.70,r-.68,.6);if(!Q.done)m2.set(Q,dt,t);else {m2.done??=t;m2.sit(B.at(.70,.98),x.clone().lerp(side,ease((t-m2.done)/.3)),n,t,'copycat',(t-m2.done)/2.4,2)}}}}
    // 3: hangs by the tail from the high bough and bats at leaves
    {const l=B2.at(.74,-.2),sw=.34*sin(t*2.7)+.07*sin(t*6.1),ax=x.clone(),dn=n.clone().multiplyScalar(-cos(sw)).addScaledVector(ax,sin(sw)).normalize(),p=l.clone().addScaledVector(dn,.155),q=face(side.clone().addScaledVector(ax,.3*sin(t*1.3)),dn),bat=max(0,sin(t*2.7+.6))**3
      m3.set({p,q,look:side.clone().addScaledVector(ax,.6*sw),lookUp:dn.clone().multiplyScalar(-1),up:dn,tail:l,hand:[off(p,q,-46-22*bat,96-20*bat,30+44*bat),off(p,q,44,104,24+20*sin(t*2.7-.7))],foot:[off(p,q,-30,-62,34),off(p,q,28,-70,24+10*sin(t*5))]},dt,t)}
    // 4: on the far tree's high bough, minding his own business
    m4.sit(B2.at(.4,.98),side.clone().addScaledVector(x,.2),n,t+1.4,t%4.6<2.5?'groom':'yawn',(t%4.6<2.5?(t%4.6)/2.5:(t%4.6-2.5)/2.1),0)
    // 5: scrambles up the trunk in bursts, then takes the empty bough
    {const ang=Math.atan2(side.dot(V(0,0,1).transformDirection(FA.matrix)),side.dot(V(1,0,0).transformDirection(FA.matrix)))*.8,burst=[[.9,.62],[1.95,.9],[3.6,9]];let e=0;for(const [s,d] of burst)e+=max(0,min(d,t-s))
      const P=scramble(FA,ang,.16,.60,e*.9,3.6);if(!P.done)m5.set(P,dt,t);else {m5.top??=t;const r=t-m5.top;m5.off??=m5.S.p.clone();if(r<.32)m5.set(leap(m5.off,A.at(.26,.96).addScaledVector(n,.055),.05,r/.32,x),dt,t);else if(r<.5)m5.set(crouch(A,.26,x,sin(PI*(r-.32)/.18)),dt,t);else m5.sit(A.at(.26,.98),x.clone().lerp(side,ease((r-.5)/.35)),n,t,'look',(r-.5)/3,3)}}
    // 6: down on the ground, foraging, then up on his toes to watch
    {const gp=pair.ground;m6.sit(gp,side.clone().addScaledVector(x,-.35).lerp(x.clone().multiplyScalar(-.4).addScaledVector(side,.8),ease(t-2)),n,t+.7,t<2.4?'forage':t<4.8?'catch':'leaf',t<2.4?t/2.4:t<4.8?(t-2.4)/2.4:(t-4.8)/2.8,3)}
  }
  function at(t){if(t<=clock)return;if(clock<0){clock=0;tick(0,1/60)}while(clock<t-1e-6){const dt=min(1/60,t-clock);clock+=dt;tick(clock,dt)}}
  return {g,at,total:7}
}

// ================= the same body on the ground =================
// spot: {o,f} a point and a facing. Every action returns a pose for the agile rig, u seconds in.
const lerp3=(a,b,k)=>a.map((v,i)=>lerp(v,b[i],k))
export function groundActs(n){
  const frame=({o,f})=>{const fw=f.clone().projectOnPlane(n).normalize(),r=n.clone().cross(fw);return {fw,r,W:(X,Yy,Z)=>planar(o,X,Yy,Z,r,n,fw),q:(lean=0,yaw=0,roll=0)=>face(fw,n).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(lean,yaw,roll,'YXZ'))),dir:(yaw,pitch=0)=>fw.clone().applyAxisAngle(n,yaw).addScaledVector(n,pitch)}}
  // quick glances with long holds, never a slow pan
  const glance=(u,k,seed=0)=>{const i=floor(u*k+seed),a=w=>sin(w*12.99+seed*7)*.75,w=cl(((u*k+seed)%1)/.14);return lerp(a(i-1),a(i),ease(w))}
  const seat=(F,u,{y=47,z=0,x=0,lean=.05,yaw=0,roll=0,hands,look,feet,open=0,shut=0,squash=0,...rest}={})=>({tailDir:[.95,.42+.12*sin(u*2.3),-.3+.25*sin(u*1.7)],p:F.W(x,y+1.3*sin(u*2.6),z),q:F.q(lean,yaw,roll),look:look||F.dir(0),lookUp:n,open,shut,squash,
    hand:(hands||[[-24,24,46],[24,24,46]]).map(h=>F.W(...h)),foot:(feet||[[-36,13,40],[36,13,40]]).map(h=>F.W(...h)),plant:[0,0,1,1],...rest})
  const pop=(u,a,b,k=.12)=>ease((u-a)/k)*ease((b-u)/k)
  return {
    frame,seat,
    forage(s,u,seed=0){const F=frame(s),cyc=u%1.7,rake=cyc<1.05,w=u*4.6,a=w%1,b=(w+.5)%1,h=q=>[lerp(94,56,ease(q/.6))+(q>.6?lerp(0,38,ease((q-.6)/.4)):0),q>.6?26*sin(PI*(q-.6)/.4):0],[z1,y1]=h(a),[z2,y2]=h(b),nib=pop(cyc,1.08,1.66,.1)
      const mouthAt=[14,92,62],mix=(g,k)=>g.map((v,i)=>lerp(v,mouthAt[i],k))
      return seat(F,u,{y:44+7*nib,z:-8+8*nib,lean:.82-.62*nib,yaw:rake?.13*sin(w*PI):0,look:F.dir(rake?.16*sin(w*PI):glance(u,2.2,seed),rake?-1.15:.02),hands:[rake?[-18,13+y1,z1]:[-30,13,60],mix([18,13+(rake?y2:0),rake?z2:70],nib)],plant:[!rake,0,1,1],open:nib*(.35+.4*Math.abs(sin(u*26)))})},
    eat(s,u,seed=0){const F=frame(s),cyc=u%1.9,bite=pop(cyc,.1,1.15,.12),nib=bite*Math.abs(sin(u*21)),hy=lerp(48,88,bite),hz=lerp(62,72,bite),turnK=u*2.4+sin(u*5)
      return seat(F,u,{lean:.12+.08*bite,roll:.05*sin(u*1.7),look:F.dir((1-bite)*glance(u,1.6,seed),-.18*bite-.05*nib),hands:[[-17,hy+2*sin(u*21),hz],[17,hy-2*sin(u*21),hz]],feet:[[-34,13+7*(1-bite)*max(0,sin(u*6)),42],[34,13,42]],open:bite*(.25+.6*Math.abs(cos(u*21))),fruit:{at:F.W(0,hy+3,hz+9),rot:[turnK,0,.4],s:1-.1*(u%5.7)/5.7},seed})},
    scratch(s,u){const F=frame(s),k=pop(u%2.3,.08,2.1,.16),j=sin(u*46)
      return seat(F,u,{x:-9*k,y:46,lean:.1,yaw:.22*k,roll:-.34*k,look:F.dir(.55*k,.1),shut:.9*k,open:.35*k,hands:[[-46,13,22],[30,40,46]],feet:[[-38,13,36],[lerp(36,90,k)+4*j*k,lerp(13,94,k)+9*j*k,lerp(40,44,k)+7*j*k]],plant:[1,0,1,0]})},
    lookout(s,u,seed=0){const F=frame(s),up=pop(u,.12,2.05,.13),bounce=exp(-7*max(0,u-.2))*sin(20*max(0,u-.2)),g=glance(u,2.4,seed)
      return seat(F,u,{y:lerp(45,84+7*bounce,up),z:4*up,lean:lerp(.3,-.02,up),yaw:.35*g*up,look:F.dir(g*1.25*up,.12*up),hands:[[-34-6*up,lerp(24,70,up),lerp(46,20,up)],[lerp(24,62,up),lerp(24,lerp(66,152,ease((u-.45)*6)),up),lerp(46,lerp(20,78,ease((u-.45)*6)),up)]],feet:[[lerp(-36,-20,up),13,lerp(40,4,up)],[lerp(36,20,up),13,lerp(40,4,up)]],squash:-.06*bounce*up+.1*pop(u,0,.14,.06),open:.5*pop(u,.5,1,.1)})},
    wave(s,u){const F=frame(s),up=pop(u,.08,2.05,.12),hop=max(0,sin(u*7.2))**2*up*(u<1.4?1:0),w=sin(u*15)
      return seat(F,u,{y:lerp(46,82,up)+26*hop,lean:-.04*up,roll:-.13*up+.05*w*up,look:F.dir(0,.12),hands:[[-52,58+22*hop,18],[lerp(30,124,up)+20*w*up,lerp(30,168-7*Math.abs(w),up)+18*hop,20]],feet:[[-20,13+22*hop,4],[20,13+22*hop,6]],plant:[0,0,hop<.05,hop<.05],open:.95*up,squash:.09*(up*(1-hop)*Math.abs(sin(u*7.2))<.05?1:0)*up})},
    stretch(s,u){const F=frame(s),k=ease(u/.45)*ease((2.3-u)/.3),a=ease((u-.9)/.35) // a long cat stretch, then a shake
      const sh=pop(u,1.65,2.15,.08)*sin(u*48);return seat(F,u,{y:lerp(47,50,k),z:-14*k,lean:lerp(.05,1.2,k*(1-a)),roll:.16*sh,look:F.dir(.2*sh,lerp(0,.55,k*(1-a))),hands:[[-26,13+30*a,lerp(46,112,k*(1-a))],[26,13+30*a,lerp(46,112,k*(1-a))]],feet:[[-24,13,-20*k+20],[24,13,-20*k+20]],plant:[1,1,1,1],open:pop(u,.35,1.15,.15),shut:pop(u,.3,1.25,.15),squash:-.09*k*(1-a)})},
    nap(s,u){const F=frame(s),k=ease(u/.6),br=sin(u*2.1);return seat(F,u,{y:lerp(47,39,k)+1.6*br,z:-6,lean:lerp(.05,.92,k),roll:.2*k,look:F.dir(.35*k,-.25*k),shut:k,hands:[[-16,16,88],[20,16,82]],feet:[[-32,13,18],[34,13,24]],plant:[1,1,1,1],squash:.05*k+.02*br,tail:k>.5?F.W(104,14+2*br,18):undefined,tailDir:[1,-.1,.2]})},
    // a forward roll: tucked tight, hands to the ears
    roll(s,u,len=.3,T=.52){const F=frame(s),k=cl(u/T),a=2*PI*ease(k),r=F.r,q=new THREE.Quaternion().setFromAxisAngle(r,a).multiply(face(F.fw,n)),p=F.W(0,54+16*sin(PI*k),len*1000*k)
      const L=(X,Yy,Z)=>p.clone().add(V(X,Yy,Z).multiplyScalar(MM).applyQuaternion(q));return {p,q,look:F.fw.clone().applyAxisAngle(r,a),lookUp:n.clone().applyAxisAngle(r,a),hand:[L(-34,34,48),L(34,34,48)],foot:[L(-26,-18,54),L(26,-18,54)],squash:.12*sin(PI*k),shut:.8,free:true}},
    contemplate(s,u){const F=frame(s),k=ease(u/.9),br=sin(u*1.3),up=pop(u,3.1,5.2,.5)
      return seat(F,u,{y:46+2.2*br,lean:-.02,look:F.dir(.25*up,-.12*k+.5*up),shut:k*(1-up),hands:[[-46,34+br,36],[46,34+br,36]],feet:[[-20,13,46],[22,13,34]],squash:.02*br,tailDir:[1,.05,.15]})},
    moonleaf(s,u){const F=frame(s),grab=ease((u-.7)/.35),hold=grab*(1-ease((u-3.2)/.6)),down=ease((u-3.2)/.6),fall=ease(u/.9)
      const h=[lerp(lerp(24,34,ease(u/.6)),lerp(10,18,down),grab),lerp(lerp(24,150,ease(u/.6)),lerp(84,22,down),grab),lerp(lerp(46,58,ease(u/.6)),lerp(76,92,down),grab)]
      const leafAt=grab<.05?F.W(30+26*(1-fall)*sin(u*5),lerp(300,162,fall),62):F.W(h[0]+4,h[1]+(down>.9?-8:12),h[2]+7)
      return seat(F,u,{lean:.06+.3*down,look:F.dir(.1*(1-grab)+.1*sin(u*1.1)*hold,lerp(.55,lerp(-.28,-.7,down),grab)),hands:[lerp3([-30,24,44],[-14,74,72],hold),h],shut:.25*hold,pale:{at:leafAt,rot:[lerp(0,-1.35,down),0,(1-grab)*sin(u*5)*.8]},tailDir:[1,.05,.15]})},
    groom(s,u,seed=0){const F=frame(s),w=u*3.3+seed,a=w%1,b=(w+.5)%1,pk=q=>[8*sin(q*2*PI),q<.5?0:16*sin(PI*(q-.5)*2),q<.5?0:-20*sin(PI*(q-.5)*2)],A=pk(a),B=pk(b),nib=pop(u%2.6,2.05,2.5,.1)
      return seat(F,u,{lean:.26,yaw:.06*sin(w*3),look:F.dir(.12*sin(w*2),-.2),hands:[[-22+A[0],72+A[1],84+A[2]],[lerp(22+B[0],8,nib),lerp(64+B[1],92,nib),lerp(84+B[2],66,nib)]],open:.5*nib})},
  }
}
/** Straight test lane on the ground. */
export const groundLane=(o,f,L,n)=>({L,at:u=>o.clone().addScaledVector(f,cl(u)*L).addScaledVector(n,.0125)})
export const WALK={st:.15,hold:.6,phases:[0,.5,.47,.97],pitch:1.02,flex:.03,lift:.022,bob:.003,high:.078,wide:.026}
export const DASH={st:.23,hold:.36,phases:[0,.9,.5,.41],pitch:1.05,flex:.24,lift:.045,bob:.018,high:.086,wide:.025}
