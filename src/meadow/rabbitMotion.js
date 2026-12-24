// How a rabbit moves (meadow and forest). walk() slides its ground point a.n along; the rabbit you see follows that
// point in whole hops. While it is down it does not slide or turn at all; it travels and turns only in the air. Poses
// are targets it eases towards, so nothing snaps. Lengths in the pose are thousandths, like the model's.
import * as T from 'three'
import {R} from '../world.js'

const {sin,cos,abs,sign,min,max,hypot,atan2,PI}=Math,{damp,clamp,lerp}=T.MathUtils
const sides=[-1,1],to=new T.Vector3(),across=new T.Vector3()
const ease=(v,a,b)=>T.MathUtils.smoothstep(v,a,b)
export const STRETCH=1.9,TALL=3 // seconds each of these takes
const REACH=.5 // further than this and it was moved, not walked
const span=(a,b)=>a.distanceTo(b)*R
function bearing(n,f,aim){ // signed turn from f to aim, on the ground at n
  across.crossVectors(n,f)
  return atan2(across.dot(aim),f.dot(aim))
}
const newHop=a=>({n:a.n.clone(),f:a.f.clone(),last:a.n.clone(),on:false,u:0,air:.2,down:9,pace:0,high:0,len:0,gone:0,left:0,leap:0,side:1,itch:1,yaw:0,
  // springs: the body's give and each ear; and the eased pose
  sq:0,sv:0,ear:[0,0],ev:[0,0],was:0,mood:'',since:0,ready:0,
  p:{four:0,y:46,pitch:0,hx:-.04,hy:0,hz:-.06,ears:0,lid:0,roll:0,long:1,reach:0,kick:0,wash:0,tall:0,speed:0,turn:0}})

/** one frame of travel for the visible rabbit. Call after walk(), with the same dt. */
export function hopAlong(a,dt,walking){
  const h=a.hop||=newHop(a)
  if(span(h.n,a.n)>REACH){h.n.copy(a.n);h.f.copy(a.f);h.last.copy(a.n);h.on=false;h.down=9;h.pace=0;h.leap=0}
  if(dt>0)h.pace=damp(h.pace,min(1.6,span(h.last,a.n)/dt),14,dt)
  h.last.copy(a.n)
  const cycle=1/(1.6+2.2*h.pace),fast=ease(h.pace,.5,1),stand=cycle*(.5-.12*fast)
  if(!h.on){
    h.down+=dt
    const off=span(h.n,a.n);h.yaw=bearing(h.n,h.f,a.f)
    // walking: a hop as soon as it has gathered itself. Still: only if it is really out of place
    const need=walking?off>.022||abs(h.yaw)>.2:off>.045||abs(h.yaw)>.62
    h.ready=need?1:0
    if(need&&h.down>=(walking?stand:.16)){
      h.on=true;h.u=0;h.gone=0;h.side=-h.side
      h.leap=a.joyful&&h.pace>.6?1:0;if(h.leap)a.joyful=false
      const far=max(off,h.pace*cycle*.8)
      h.air=h.leap?.44:walking&&h.pace>.12?cycle-stand:.17
      h.high=h.leap?.1:min(.036,.011+far*.12)
    }else return h
  }
  // in the air: head for where the ground point will be half way through the next stand
  const step=dt/h.air,left=1-h.u,k=step>=left?1:step/left;h.u=min(1,h.u+step)
  h.yaw=bearing(h.n,h.f,a.f)
  h.f.applyAxisAngle(h.n,clamp(h.yaw,-1.7,1.7)*k)
  to.copy(a.n).addScaledVector(a.f,h.pace*(walking?1:0)*((1-h.u)*h.air+stand*.5)/R)
  // never drift backwards when it stops short
  const ahead=across.copy(to).sub(h.n).dot(h.f)*R
  if(!walking&&ahead<0&&ahead>-.06)to.copy(h.n)
  h.left=span(h.n,to)*(1-k);const was=h.gone
  h.gone+=span(h.n,to)*k;h.len=h.gone+h.left
  h.n.lerp(to,k).normalize()
  h.f.addScaledVector(h.n,-h.f.dot(h.n)).normalize()
  if(h.u===1){h.on=false;h.down=0;h.left=0;h.sv-=(h.leap?9:3+3.4*fast)*(was>.02||h.leap?1:.55);h.leap=0}
  return h
}

// where a front paw rests: straight down to the grass from the shoulder. Slides the shoulder a little in the fur to reach.
const LEG=36
function plant(paw,s,four,py,pz,body){
  const c=cos(body.rotation.x),q=sin(body.rotation.x),dy=py-body.position.y,dz=pz+6
  const y=(dy*c+dz*q)/body.scale.y,z=(dz*c-dy*q)/body.scale.z,ly=y-15,lz=z-33,d=hypot(ly,lz)||1,slide=clamp(d-LEG,-20,20)
  paw.rotation.x=lerp(-.92,atan2(-lz,-ly),four);paw.rotation.z=-s*lerp(.65,.1,four)
  paw.position.set(s*lerp(27,24,four),15+four*slide*ly/d,33+four*slide*lz/d)
}
const flick=(t,rate,ph)=>max(0,cos(t*rate+ph))**22
// a head that looks about: holds a side, then turns quickly to the next
function glance(t,ph){const c=t*.55+ph,i=Math.floor(c);return lerp(sin((i-1)*2.4+ph*5),sin(i*2.4+ph*5),ease(c-i,0,.16))}

/** tilt: -1 to 1, a cocked head. food: it may graze. a.asleep and a.heed come from the forest's weather and visitors */
export function poseRabbit(a,t,dt,walking,tilt,food){
  const {nodes:b,hop:h}=a,p=h.p,body=b.body,head=b.head,own=t+a.i*1.67
  const mood=a.asleep?'asleep':walking||h.on?'go':a.heed?a.heed:a.mood&&a.mood!=='flee'&&a.mood!=='dash'?a.mood:food?'graze':'watch'
  if(mood!==h.mood){h.mood=mood;h.since=0;if(mood==='scratch'&&p.kick<.02)h.itch=h.side}
  h.since+=dt
  const at=h.since,air=h.on?h.u:0,fast=ease(h.pace,.45,1),breath=sin(own*2.6)
  // the pose it is heading for
  let four=0,y=46,pitch=0,hx=-.04,hy=.3*glance(own,a.i),hz=-.06,ears=0,lid=0,roll=0,long=1,reach=0,kick=0,wash=0,tall=0,sniff=.35,quick=8
  if(mood==='go'){four=1;y=41-3*fast;pitch=.2;hx=-.2;hy=clamp(h.yaw,-.6,.6)*.7;hz=0;ears=-.16-.4*fast;long=1+.07*fast;quick=13;sniff=0}
  else if(mood==='graze'){
    // nibble, pause, chew, look up
    const c=(own*.92+a.i*.7)%6.6
    if(food&&c<2.7){four=1;y=36;pitch=.36;hx=.46+.075*max(0,sin(c*17))*ease(sin(c*3.1),-.2,.3);hy=.16*sin(Math.floor(c/1.35)*2.6+a.i);ears=.07;sniff=1}
    else if(food&&c<3.4){four=1;y=36.5;pitch=.33;hx=.36;hy=.1;ears=.12;sniff=0}
    else if(food&&c<5){four=.8;y=41;pitch=.15;hx=.02+.03*sin(c*21);hy=.12;sniff=0}
    else{four=.45;y=44;pitch=.03;hx=-.12;ears=.08;sniff=1}
    hz=-.03
  }else if(mood==='tall'){
    // up on the haunches: left, right, then straight ahead
    tall=1;y=52;pitch=-.2;hx=.12;hy=at<.5?0:at<1.3?.62:at<2.2?-.6:at<2.8?.12:0;hz=.05*sign(hy);ears=.12;sniff=at>2.2?1:.3
  }else if(mood==='stretch'){
    // front paws out and rump up, then lean forward off the back feet
    if(at<.95){four=1;reach=1;y=43;pitch=.44;hx=-.72;ears=-.5;long=1.16;lid=.8}
    else{four=1;reach=.45;y=51;pitch=-.02;hx=-.3;ears=-.2;long=1.2}
    hy=0;sniff=0;quick=5.5
  }else if(mood==='scratch'){
    const go=ease(sin(at*4.4),-.5,-.1);kick=.35+.65*go;roll=.13;hz=.46;hx=.12;hy=.2;ears=-.12;lid=.7*go;four=.55;y=44;sniff=0
  }else if(mood==='wash'){
    wash=1;pitch=-.32;y=50;hx=.24;hy=0;hz=.16*sin(own*2.3);lid=.6;ears=-.15;sniff=0
  }else if(mood==='rest'||mood==='asleep'){
    const deep=mood==='asleep';four=.75;y=(deep?35:33.5)+1.2*breath;pitch=deep?.12:.02;hx=deep?.44:.2;hy=0;hz=deep?.16:0;ears=-.85;lid=deep?1:.9;sniff=0;quick=4
  }else if(mood==='sniff'){four=.8;y=43;pitch=.12;hx=.2;sniff=1}
  else if(mood==='look'){hx=-.2;hy=.1*glance(own,2);ears=.1}
  if(tilt&&mood!=='go'&&mood!=='rest'&&mood!=='asleep'&&mood!=='stretch')hz+=.27*sign(tilt)*min(1,abs(tilt)*2.2)
  // looks round first; the body follows with a small hop
  if(!h.on&&!walking&&mood!=='asleep'&&mood!=='rest')hy=clamp(hy+h.yaw,-.8,.8)
  const e=1-Math.exp(-quick*dt),soft=1-Math.exp(-7*dt)
  p.four+=(four-p.four)*e;p.y+=(y-p.y)*e;p.pitch+=(pitch-p.pitch)*e;p.hx+=(hx-p.hx)*(quick>8?e:1-Math.exp(-10*dt));p.hy+=(hy-p.hy)*e
  p.hz+=(hz-p.hz)*soft;p.ears+=(ears-p.ears)*soft;p.lid+=(lid-p.lid)*soft;p.roll+=(roll-p.roll)*soft;p.long+=(long-p.long)*e
  p.reach+=(reach-p.reach)*soft;p.kick+=(kick-p.kick)*(1-Math.exp(-14*dt));p.wash+=(wash-p.wash)*soft;p.tall+=(tall-p.tall)*soft
  // the arc of the hop, and the crouch before it
  const up=h.on?4*air*(1-air):0,high=h.high*1000,lift=high*up,strong=h.on||h.ready?min(1,h.high/.03+.3):0
  const crouch=!h.on&&h.ready&&walking?1:0
  // springs, in small even steps so every frame rate agrees
  const climb=dt>0?clamp((lift-h.was)/1000/dt,-1.2,1.2):0;h.was=lift
  p.speed=damp(p.speed,climb,30,dt)
  const n=max(1,Math.ceil(min(dt,.1)*120)),q=min(dt,.1)/n
  for(let k=0;k<n;k++){
    h.sv+=((-.075*crouch-h.sq)*520-h.sv*27)*q;h.sq=clamp(h.sq+h.sv*q*.55,-.17,.13)
    for(let i=0;i<2;i++){h.ev[i]+=((-p.speed*1.05-h.ear[i])*(i?300:250)-h.ev[i]*(i?10.5:9))*q;h.ear[i]=clamp(h.ear[i]+h.ev[i]*q,-.85,.6)}
  }
  const tip=h.on?strong*(-.2*ease(air,0,.2)+.42*ease(air,.35,.9)-.22*ease(air,.92,1)):0
  p.turn=damp(p.turn,tip,26,dt)
  const twist=h.leap?sin(PI*air):0,stretchy=1+(h.on?.05*up*strong:0)
  const tallY=1+.13*p.tall,sy=(1+h.sq)*tallY/Math.sqrt(stretchy),sw=1/Math.sqrt(max(.7,1+h.sq))
  body.scale.set(sw,sy+.006*breath,sw*p.long*stretchy)
  body.position.y=p.y+lift+1.1*breath*(1-p.four)+43*h.sq
  body.rotation.x=p.pitch+p.turn
  body.rotation.z=p.roll*h.itch+twist*.5*h.side
  body.rotation.y=twist*.34*h.side
  const nose=max(0,sin(own*1.9+sin(own*.7)))*sniff
  head.scale.set(1/body.scale.x,1/body.scale.y,1/body.scale.z)
  head.rotation.x=p.hx-.75*p.turn+.03*sin(t*11)*p.wash
  head.rotation.y=p.hy-twist*.3*h.side
  head.rotation.z=p.hz*(p.kick>.02?lerp(1,-h.itch,min(1,p.kick*1.6)):1)
  b.nose.position.y=.9*nose*sin(t*31);b.nose.scale.set(1+.1*nose*sin(t*31),1,1)
  const blink=max(0,1-abs((own%3.84)-1.3)*11,1-abs((own%9.7)-6.1)*11)
  b.eyes.scale.y=max(.064,1-max(.93*blink,.94*p.lid))
  b.puff.rotation.z=.12*sin(own*6)*(1-p.lid);b.puff.rotation.x=.5*p.speed;b.puff.position.y=-14+16*h.sq
  b.ground.scale.setScalar(1-.25*min(1,lift/45))
  const kicking=p.kick*sin(t*46)
  for(let i=0;i<2;i++){
    const s=sides[i],ear=b['ear'+s],foot=b['foot'+s],mine=s===h.itch
    ear.rotation.x=(a.kind||s<0?-.09:.06)+p.ears+h.ear[i]+(1-p.lid)*.3*flick(own,s<0?.83:.67,s*1.9)*sin(18*t)
    ear.rotation.z=-s*.355+s*.05*p.speed+.1*p.kick*s*(mine?1:0)
    // hind feet push until the rabbit has left them behind, trail, then swing in under it
    let fy=0,fz=21,fr=0,fx=s*28
    if(h.on){
      const push=.16,swing=ease(air,push,.97),back=min(h.gone*1000,26)
      fr=(.3+.7*strong)*(ease(air,0,push)-1.22*ease(air,push+.1,.8)+.22*ease(air,.85,1))
      fz=21-lerp(back,0,swing)-25*strong*sin(PI*clamp((air-push)/.8,0,1))*(1-air)
      fy=max(lift-13,lift*ease(air,push,.5)*(.9+.35*air),0) // a leg is only so long
    }
    // stretching leaves the toes where they are; scratching brings one foot up by the ear
    const k=mine?p.kick:0
    fx=lerp(fx,s*44,k);fy=lerp(fy,54+7*kicking,k);fz=lerp(fz,24,k);fr=lerp(fr,-1.05+.3*kicking,k)
    foot.position.set(fx,fy+hypot(10*cos(fr),22*sin(fr)),fz);foot.rotation.x=fr;foot.rotation.z=-s*.35*k
    b['haunch'+s].position.y=-16+17*k;b['haunch'+s].rotation.x=-.4*k+(h.on?.35*p.turn:0)
    // front paws tuck, reach, and touch down first
    let py=0,pz=39+36*p.reach
    if(h.on){
      const reach=ease(air,.3,.86),tuck=sin(PI*clamp(air/.88,0,1))
      py=(lift*.9+9*strong)*tuck;pz=air>.86?39+h.left*1000:lerp(39-10*tuck,39+min(34,h.len*140),reach)
    }
    const paw=b['paw'+s]
    plant(paw,s,p.four*(1-k*.4),py+11,pz,body)
    paw.rotation.x-=(.95+.25*sin(t*11)*s)*p.wash+.16*p.tall
  }
}
