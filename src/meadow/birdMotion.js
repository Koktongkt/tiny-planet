// How a songbird moves (meadow and forest): the shape of a flight, and every pose of the bird. A controller plans a
// flight with planFlight(), steps it with alongFlight(), and puts the bird where that says. poseBird() draws the
// crouch, wingbeats, glides, flare and touchdown from the same clock, so feet and wings always agree with the path.
// Lengths in the pose are thousandths, like the model's. A bird with spread wings is always on its way somewhere.
import * as T from 'three'

const {sin,cos,abs,min,max,floor,PI}=Math,{damp,clamp,lerp}=T.MathUtils
const sides=[-1,1],ease=(v,a,b)=>T.MathUtils.smoothstep(v,a,b)
/** KT's pick, B medium, 24 December 2026 (docs/animals.md). beat: wingbeats a second. arc: height of a flight. bound: how much it glides between beats. lean: tilt of the body */
export const FEEL={beat:6,arc:1,bound:.8,lean:1}

// It gathers speed at once, holds it, and brakes well before the landing
const A=.2,B=.58,K=.84,ramp=x=>x*x*x-x**4/2,WAY=1-A/2-K*(1-B)/2
const along=u=>((u<A?A*ramp(u/A):A/2+u-A)-(u>B?K*(1-B)*ramp((u-B)/(1-B)):0))/WAY
/** d: how far. from, to: heights at either end. side: how wide it swings out. pace: units a second. glide: 0 to 1, how
 *  much of the way it rides the wind. crouch: seconds it gathers itself first. mid: it is in the air already */
export function planFlight(d,{from=0,to=0,arc=.3,side=0,pace=1.05,glide=0,crouch=.17,mid=false}={}){
  return {t:mid?0:-crouch,dur:max(.72,d/pace),l0:from,l1:to,arc:arc*FEEL.arc,side,glide,crouch,mid,u:0,m:0,up:from,out:0}
}
/** one frame of it: m the share of the way (0 to 1), up the height, out the swing sideways. True once it is down */
export function alongFlight(f,dt){
  f.t+=dt
  const u=f.u=clamp(f.t/f.dur,0,1),rise=min(1,u/.48);f.m=along(u)
  f.up=lerp(f.l0,f.l1,f.m)+f.arc*rise*(2-rise)*(1-ease(u,.44,1))
  f.out=f.side*sin(PI*u)**2
  return f.t>=f.dur
}

const newPose=()=>({beat:0,pitch:0,pv:0,sq:0,sv:0,bank:0,yaw:0,down:9,air:false,nip:0,tuck:0})
// a head that looks about: holds a side, then turns quickly to the next
function glance(t,ph){const c=t*.8+ph,i=floor(c);return lerp(sin((i-1)*2.4+ph*5),sin(i*2.4+ph*5),ease(c-i,0,.14))}
/** pecking: three quick taps, then up for a look round. 0 upright, 1 beak in the grass */
export function peck(t){
  const c=t%3.3;if(c>1.74)return 0
  const p=c%.58,tap=ease(p,0,.12)*(1-ease(p,.2,.36))
  return max(tap,.42*ease(c,0,.12)*(1-ease(c,1.4,1.7)))
}

/** air: how far the body is drawn above the model's feet. fly: wings out. a.flight is the flight it is on. A visitor
 *  that is moved by hand sets a.coming (0 to 1, how near to landing) instead. */
export function poseBird(a,t,dt,{walking,tilt,food,fly,air}){
  const {nodes:b,i}=a,body=b.body,p=a.pose||=newPose(),f=a.flight,own=t+i*1.67
  dt=min(dt,.1)
  const gather=f&&f.t<0?ease(f.t,-f.crouch,-.03):0
  let take=0,flare=0,glide=0,pitch=0,bank=0
  if(fly){
    const since=f?f.t:9,left=f?f.dur-f.t:9
    take=f&&!f.mid?1-ease(since,.12,.42):0
    flare=f?1-ease(left,.1,.42):a.coming||0
    const cruise=(1-take)*(1-flare),c=((f?since:own)*1.7+i*.31)%1,from=lerp(.62,.24,f?.glide||0)
    glide=cruise*(f?.glide?1:FEEL.bound)*ease(c,from,from+.1)*(1-ease(c,.9,1))
    p.beat+=2*PI*FEEL.beat*(1+.3*take+.2*flare)*dt
    pitch=(-.5*take+.2*cruise-.66*flare-.06*glide)*FEEL.lean
    if(f)bank=clamp(f.side*2.6,-.55,.55)*cos(2*PI*f.u)*cruise*FEEL.lean
    p.down=0
  }else{
    if(p.air){p.sv-=2.6;p.pv+=2.2} // touchdown: it gives at the knees and tips forward
    p.down+=dt
    pitch=.3*gather
  }
  p.air=fly
  p.bank=damp(p.bank,bank,9,dt)
  // springs, in small even steps so every frame rate agrees
  const n=max(1,Math.ceil(dt*120)),q=dt/n
  for(let k=0;k<n;k++){
    p.pv+=((pitch-p.pitch)*300-p.pv*25)*q;p.pitch+=p.pv*q
    p.sv+=((-.2*gather-p.sq)*460-p.sv*21)*q;p.sq=clamp(p.sq+p.sv*q,-.26,.16)
  }
  const still=!fly&&!walking&&!gather&&p.down>.5
  p.nip=damp(p.nip,still&&food?peck(own):0,30,dt)
  const trill=still&&p.nip<.1&&!food?max(0,sin(own*1.7))**6:0
  p.yaw=damp(p.yaw,still&&p.nip<.25&&!tilt?.55*glance(own,i):0,16,dt)
  a.run=damp(a.run||0,walking?1:0,18,dt)
  // hops along the ground, and one small one to find its feet after landing
  const leap=max(a.run*max(0,sin(PI*((a.travel/.086)%1))),still||fly||gather?0:.55*max(0,sin(PI*(p.down-.17)/.2))*(p.down>.17&&p.down<.37?1:0))
  const amp=(1+.22*take-.3*flare)*(1-.94*glide),stroke=sin(p.beat),lift=air*1000+leap*16
  body.scale.set(1-.45*p.sq,1+p.sq,1-.45*p.sq)
  body.position.y=39+34*p.sq+lift+(fly?-1.9*amp*stroke:1.1*sin(5*own)*(1-p.nip))-p.nip*10
  body.rotation.set(p.nip*1.02+p.pitch-.35*trill,p.yaw,tilt*.32+p.bank+(fly?0:.05*sin(own*3)))
  const blink=max(0,1-abs((own%3.84)-1.3)*11)
  b.bill.rotation.x=-trill*(.35+.26*sin(32*t));b.chin.rotation.x=-b.bill.rotation.x
  b.ground.visible=!fly&&!(air>.012);b.ground.scale.setScalar(1-.22*leap)
  // wings stay up for a moment after touchdown, then fold
  const open=fly||p.down<.12,size=fly?(f&&!f.mid?lerp(.6,1,ease(f.t,0,.09)):1):lerp(1,.62,p.down/.12)
  p.tuck=damp(p.tuck,fly?(1-.55*take)*(1-flare):0,12,dt)
  for(const s of sides){
    b['eye'+s].scale.y=1-.93*blink
    const wing=b['spread'+s]
    b['wing'+s].visible=!open;wing.visible=open
    // the wing closes a little on the way up, sweeps back in a glide and cups forward to brake
    wing.rotation.z=s*(fly?.36+.34*flare-.2*glide+amp*1.04*stroke:1.15)
    wing.rotation.y=s*(-.22+.3*max(0,cos(p.beat))*amp+.42*glide-.25*flare)
    wing.rotation.x=.3*flare-.18*cos(p.beat)*amp
    wing.scale.setScalar(size)
    const foot=b['feet'+s]
    foot.position.set(9*s,lift+7*p.tuck+3*take-2*flare,4+7*flare-4*take)
    foot.rotation.x=-.96*p.tuck-.35*take
    const tail=b['tail'+s]
    tail.rotation.x=.41+(fly?-.5*flare+.08*stroke*amp:.1*sin(own*6)+.4*sin(p.down*26)*Math.exp(-5*p.down))
    tail.rotation.y=-s*(.19+.38*flare+.12*take)
  }
}
