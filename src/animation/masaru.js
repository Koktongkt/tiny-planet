import {shopContact,shopPose} from './storeWork.js'
import {MathUtils,Vector3,Quaternion,Euler} from 'three'
import {reachHand} from '../art/chibi/cartGrip.js'
import {createHandoff} from './handoff.js'

const step=MathUtils.smoothstep
export const beat=(t,a,b,c,d)=>step(t,a,b)*(1-step(t,c,d))
export const expressions=['content','focus','confused','surprise','shy','sleepy','laugh']
export const duration={glasses:2.5,pockets:3.1,look:4.3,wave:2.4,bow:2.25,listen:2.8,sit:4,
  ledger:8.8,note:3.8,pencil:15.8,content:2.2,focus:2.4,confused:2.6,surprise:2,shy:2.8,sleepy:3.5,laugh:2.6}

// One clock for the two hands, the expression and both tools. The short
// ledger action enters the writing beat without the search.
export function cues(a,t,out={}){
  const story=a==='pencil', short=a==='ledger', writing=story||short
  // Stretch only the two journeys between ear and paper.
  const clock=short?t+7:t
  const u=!writing||clock<=8.35?clock:
    clock<9.85?8.35+(clock-8.35)*.85/1.5:
    clock<=13.1?9.2+(clock-9.85)*1.45/3.25:
    clock<14.55?10.65+(clock-13.1)*.7/1.45:clock-3.2
  out.storyTime=u
  out.stroke=(u-9.42)/1.06
  const span=duration[a]||0
  const w=span?beat(t,0,.42,span-.51,span):0
  out.weight=w
  out.book=writing?beat(t,.65,1.39,span-1.48,span-.69):0
  out.pen=writing?beat(u,8.35,9.2,10.65,11.35):0
  out.write=writing?beat(u,9.21,9.42,10.48,10.64):0
  out.left=writing?beat(t,.06,.65,span-.69,span-.07):0
  out.right=writing?beat(u,7.76,8.34,11.36,12.12):0
  out.pat=a==='pockets'?beat(t,.2,.68,2.3,2.9):story?beat(t,1.6,2.08,3.35,3.92):0
  out.scratch=story?beat(t,4.9,5.55,6.5,7.12):a==='shy'?beat(t,.28,.97,1.88,2.54):0
  out.scan=story?beat(t,3.24,3.83,4.76,5.38):0
  out.adjust=a==='glasses'?beat(t,.1,.79,1.45,2.23):0
  out.face=expressions.includes(a)?a:short?'focus':''
  out.expression=w
  if(story){
    const beats=storyFaces.find(row=>u>=row[1]&&u<row[2])
    out.face=beats?.[0]||''
    out.expression=beats?beat(u,beats[1],beats[1]+.18,beats[2]-.2,beats[2]):0
  }
  return out
}
const storyFaces=[['focus',.48,1.68],['confused',1.68,5.87],['surprise',5.87,6.85],
  ['shy',6.85,7.42],['laugh',7.42,8.25],['focus',8.77,11.14],['content',11.28,12.52]]

// Called only while the actor is free. A rare opportunity is sampled once
// per quiet pause. The routine planner owns the decision to start an action.
export function masaruPause(random=Math.random){
  let next=0,signature=0
  return (now,free)=>{
    if(!free||now<next)return null
    next=now+28+24*random()
    const draw=random()
    if(draw<.045&&now>=signature){signature=now+300;return 'pencil'}
    return draw<.21?'glasses':draw<.36?'pockets':draw<.6?'look':null
  }
}

export function masaruLife(B,st,dt,time,refs,mem){
  const free=!st.manualClips&&!st.act&&!st.talking&&!st.wave&&!st.actionPose&&st.move<.05
  if(!free){mem.quiet=0;mem.pauseAction=null}
  else {
    mem.quiet=(mem.quiet||0)+dt
    if(mem.quiet>=.72&&mem.quiet-dt<.72){
      mem.choose??=masaruPause()
      mem.pauseAction=mem.choose(time,true)
      mem.started=time
    }
    if(time-mem.started>=duration[mem.pauseAction])mem.pauseAction=null
  }
  const a=st.act||mem.pauseAction,t=mem.pauseAction?time-mem.started:st.actionTime||0
  const f=st.life=mem.masaruFace??={lie:0,idle:0,blink:2.8}
  const c=st.masaru=cues(a,t,st.masaru)
  c.time=t;c.action=a
  const e=c.face,w=c.expression,k=st.lessMotion?.25:1
  const h=B.head.rotation,b=B.chest.rotation
  f.blink-=dt
  if(f.blink<0)f.blink=2.9+Math.random()*1.6
  f.open=f.blink<.115?0:1
  f.mood='happy';f.arc=f.squint=f.blush=f.gx=f.gy=f.brow=f.wide=0
  b.x+=k*.016*Math.sin(time*1.85)
  if(e==='content'){
    f.arc=w;h.x+=.09*w*k;h.z+=.08*w*k
  }else if(e==='focus'){
    if(w>.4)f.mood='focus'
    f.squint=.47*w;f.gy=-w;f.brow=-.002*w
    h.x+=.19*w*k;b.x+=.06*w*k;f.gx=.8*Math.sin(t*5)*w
  }else if(e==='confused'){
    f.brow=.0048*w;f.gx=-.85*w
    h.z+=.19*w*k;h.y-=.24*w*k
    if(w>.4)f.mood='focus'
  }else if(e==='surprise'){
    if(w>.34)f.mood='excited'
    f.wide=w;f.brow=.003*w;h.x-=.2*w*k;b.x-=.10*w*k
    for(const s of [-1,1])B[s<0?'upL':'upR'].rotation.z+=s*.34*w*k
  }else if(e==='shy'){
    f.blush=2*w;f.squint=.55*w;f.gx=-w;f.gy=-.75*w
    h.x+=.15*w*k;h.y-=.14*w*k
  }else if(e==='sleepy'){
    const yawn=beat(t,.86,1.32,2.22,2.65)
    f.mood=yawn>.32?'excited':w>.37?'sleepy':'happy'
    f.open*=1-yawn;h.x+=k*(.24*w-.52*yawn);b.x+=.1*w*k
    B.upL.rotation.x-=.86*yawn;B.foL.rotation.x-=1.47*yawn
  }else if(e==='laugh'){
    const chuckle=Math.sin(15*t)*w*k
    f.arc=w;f.blush=w
    if(w>.32)f.mood='excited'
    b.x+=.09*w*k+.055*chuckle;h.x+=.074*chuckle-.15*w*k
    B.upL.rotation.z-=.11*chuckle;B.upR.rotation.z+=.11*chuckle
  }
  const weight=c.weight*k
  if(a==='bow'){b.x+=.39*weight;h.x+=.18*weight;f.arc=c.weight}
  if(a==='wave'){B.upR.rotation.z-=.71*c.weight;B.foR.rotation.z+=(.22+.3*Math.sin(8*t))*c.weight*k;f.arc=beat(t,.55,.83,1.23,1.46);h.z+=.06*weight}
  if(a==='listen'){h.y+=.28*weight;h.z-=.1*weight;h.x+=.14*k*beat(t,.65,1,1.15,1.55)}
  if(a==='look'){h.y+=.38*weight*Math.sin(t*1.55);f.gx=Math.sin(t*1.55+.4)}
  h.x+=.24*c.pat+.12*c.scan+.08*c.adjust
  h.y+=.53*c.scan*Math.sin(4*t)
  b.y+=.17*c.scan*Math.sin(4*t)
  const ear=c.scratch+c.right*(1-c.pen)
  h.z-=.27*ear;h.x+=.09*ear
  if(c.book){h.x+=.035*c.book;b.x+=.025*c.book}
  if(a==='sit')h.y+=.23*weight*Math.sin(t*1.8)
  if(st.shop)shopPose(B,st)
  if(st.doze&&a==='sleepy'){
    const drop=beat(t,1.32,2.28,2.43,2.68)*(1-st.service)
    h.x+=.65*drop;b.x+=.28*drop;f.open*=1-drop
    f.wide=beat(t,2.52,2.68,2.78,2.92)
  }
  if(st.service){
    h.x+=st.service*(.12*Math.sin(st.serviceTime*4)-.11)
    f.arc=st.service;f.gy*=1-st.service
  }
  if(st.company){
    const {kind,t:u}=st.company
    const w=beat(u,0,.6,4.9,5.6)*k
    const nod=beat(u,.6,1.3,1.55,2.15)+.6*beat(u,3.1,3.6,3.8,4.25)
    f.arc=w*beat(u,1.5,2.1,4.3,5)
    if(kind==='bread'){b.x+=.21*nod;h.x+=.14*nod;h.z-=.1*w}
    if(kind==='noodles'){b.z+=.055*w*Math.sin(4*u);h.x+=.13*w*Math.sin(8*u);f.arc=w}
    if(kind==='tea'){b.x+=.32*nod;h.x+=.16*nod;h.z+=.08*w}
    if(kind==='seeds'){h.z-=.13*w;h.x+=.17*nod;f.gy=-.6*w}
    if(kind==='honey'){h.y-=.21*w;h.x+=.19*nod;f.gy=-.6*w}
    if(kind==='produce'){h.y+=.21*w*Math.sin(3*u);h.x+=.23*w;f.gy=-w}
    if(kind==='curiosity'){h.x+=.26*w;h.z+=.12*w;f.gy=-w}
  }
  if(st.pip){
    const u=st.pip,w=beat(u,0,.7,3.9,4.6)
    h.x+=.32*w;b.x+=.48*w;f.arc=w
    B.root.position.y-=.014*w
    for(const leg of [B.thL,B.thR])leg.rotation.x-=.61*w
    for(const shin of [B.shLn,B.shRn])shin.rotation.x+=1.03*w
  }
  st.masaruBones=B
}

// All grip targets below are in the rig's rest frame. Convert through the
// actual bone parents so yaw, scale and terrain are respected.
const basePoint=new Vector3(),hand=new Vector3(),target=new Vector3(),home=new Vector3(),tip=new Vector3()
const rot=new Quaternion(),base=new Quaternion(),angles=new Euler()
function palm(B,S,side,v){
  return B['fo'+side].localToWorld(v.subVectors(S['hd'+side],S['el'+side]))
}
function aim(B,S,side,goal,w){
  const upper=B['up'+side],fore=B['fo'+side]
  upper.rotation.x-=w*.46
  fore.rotation.x-=w*1.08
  upper.rotation.z+=(side==='L'?-1:1)*.16*w
  palm(B,S,side,hand).lerp(goal,w)
  reachHand(B,S,side,hand)
  return palm(B,S,side,hand)
}
function orient(obj,root,x,y,z,w){
  obj.parent.getWorldQuaternion(base).invert()
  root.getWorldQuaternion(rot)
  base.multiply(rot).multiply(rot.setFromEuler(angles.set(x,y,z)))
  obj.quaternion.slerp(base,w)
}
export function masaruContact(r,st,S){
  const B=st.masaruBones,c=st.masaru,t=c?.time
  if(!B||!r.notebook)return
  const root=B.root,book=r.notebook,pen=r.pencil
  const reach=c.scratch+c.right*(1-c.pen)
  B.head.position.subVectors(B.head.userData.rest,B.head.parent.userData.rest)
  B.head.position.y-=.023*reach
  B.head.position.x-=.019*reach
  B.upL.position.subVectors(B.upL.userData.rest,B.upL.parent.userData.rest)
  B.upR.position.subVectors(B.upR.userData.rest,B.upR.parent.userData.rest)
  B.upR.position.y+=.018*reach
  B.upR.position.z+=.016*reach+.016*c.pen
  st.contacts=st.contactError=0
  const seated=st.act==='sit'?st.actW:0
  r.apron.rotation.x-=.94*seated
  r.sashEnds.rotation.x-=.84*seated
  book.position.set(0,.011,0);book.rotation.set(0,0,.11)
  pen.position.set(.077,-.005,.009);pen.rotation.set(-.87,0,-.44)
  r.cover.rotation.y=-2.76*c.book
  st.strokeX=st.elbowX=st.tipError=st.gripError=0
  if(c.left){
    book.getWorldPosition(home)
    target.set(-.036,.207,.094)
    root.localToWorld(target)
    home.lerp(target,c.book)
    home.y+=Math.sin(c.book*Math.PI)*.023
    aim(B,S,'L',home,c.left)
    if(c.book){
      root.localToWorld(target.set(.018*c.book,.008*c.book,.004*c.book))
      root.getWorldPosition(basePoint)
      target.sub(basePoint).add(hand)
      book.parent.worldToLocal(target)
      book.position.lerp(target,step(c.book,0,.13))
      orient(book,root,-1.05,.1,-.12,c.book)
    }
  }
  if(c.pat){
    const u=t-(c.action==='pencil'?1.35:0)
    for(const side of ['L','R']){
      if(side==='L'&&c.left)continue
      const cross=beat(u,1,1.49,1.87,2.24)
      target.set(side==='L'?-.064:.071-.089*cross,.155+.012*Math.sin(12*u),.067+.025*cross+.01*Math.cos(12*u))
      root.localToWorld(target)
      aim(B,S,side,target,c.pat)
    }
  }
  if(c.action==='sleepy'){
    r.hair.localToWorld(target.set(-.014,-.049,.077))
    aim(B,S,'L',target,beat(t,.55,1.22,2.23,2.78))
  }
  if(c.adjust){
    r.hair.localToWorld(target.set(.043,-.022+.004*Math.sin((t-.88)*4),.055))
    aim(B,S,'R',target,c.adjust)
  }
  if(c.scratch||c.right){
    pen.getWorldPosition(home)
    if(c.scratch){
      r.hair.localToWorld(target.set(.076,-.01+.005*Math.sin(t*16),.014))
      home.lerp(target,c.scratch)
    }
    if(c.pen){
      // The pencil is rigid in the grip. Compute a page-space stroke, then
      // solve backwards from graphite to palm, forearm and upper arm.
      const u=MathUtils.clamp(c.stroke,0,1)
      const line=step(u,.42,.58)
      const x=step(u,0,.42)-line+step(u,.58,1)
      const lift=beat(u,.42,.49,.51,.58)
      const wobble=Math.sin(x*Math.PI*8)
      book.localToWorld(tip.set(-.009+.018*x,.007-.013*line+.003*wobble,.004+.007*lift))
      orient(pen,root,-.32,.08,2.08+.045*wobble*c.write,c.pen)
      pen.getWorldPosition(basePoint)
      pen.localToWorld(target.set(0,.0295,0))
      target.sub(basePoint).negate().add(tip)
      root.localToWorld(basePoint.set(0,.011*(1-c.write),0))
      root.getWorldPosition(hand)
      target.add(basePoint.sub(hand))
      home.lerp(target,c.pen)
      const arc=Math.sin(Math.PI*c.pen)
      root.localToWorld(target.set(.028*arc,0,.048*arc))
      root.getWorldPosition(basePoint)
      home.add(target.sub(basePoint))
    }
    aim(B,S,'R',home,c.scratch+c.right)
    if(c.pen){
      if(c.pen===1){
        for(let i=0;i<10&&hand.distanceToSquared(home)>1e-14;i++){reachHand(B,S,'R',home);palm(B,S,'R',hand)}
        palm(B,S,'R',hand)
      }
      pen.parent.worldToLocal(target.copy(hand))
      pen.position.lerp(target,step(c.pen,0,.004))
      if(c.write===1){
        pen.localToWorld(target.set(0,.0295,0))
        st.tipError=target.distanceTo(tip)
        st.strokeX=root.worldToLocal(hand).x
        st.elbowX=root.worldToLocal(B.foR.getWorldPosition(target)).x
      }
      palm(B,S,'R',hand)
      st.gripError=pen.getWorldPosition(target).distanceTo(hand)
    }
  }
  if(st.shop)shopContact(B,S,st,aim)
  if(st.pip){
    const u=st.pip
    target.set(.018+.015*Math.sin(7*u),.186+.009*Math.cos(9*u),.162)
    root.localToWorld(target)
    aim(B,S,'R',target,beat(u,.45,1.35,3.74,4.45))
  }
  if(st.visitProp&&st.company){
    const {kind,t:u}=st.company,obj=st.visitProp
    const up=beat(u,.15,1.21,4.36,5.42)
    const sip=kind==='tea'?beat(u,2.16,2.89,3.26,3.97):0
    const height=kind==='seeds'?.245:kind==='tea'?.235:.219
    obj.position.set(0,.15+up*(height-.15)+.059*sip,.109+.017*up-.016*sip)
    obj.rotation.x=-.46*sip
    obj.scale.setScalar(Math.max(.001,beat(u,.14,.66,4.92,5.44)))
    const width=kind==='tea'?.021:kind==='seeds'?.029:.045
    for(const side of ['L','R']){
      obj.localToWorld(target.set(side==='L'?-width:width,-.007,0))
      aim(B,S,side,target,up)
    }
  }
  if(st.sample){
    const u=st.sampleTime,lift=beat(u,.44,1.27,2.1,2.96)
    const jar=st.sample
    const offer=st.extra?step(u,.56,2.88):0
    jar.position.set(-.11+.049*lift+.035*offer,.225+(st.extra?.028:.064)*lift-.005*offer,.114+.026*lift+.037*offer)
    jar.rotation.y=.32*lift*Math.sin(3*u)
    jar.scale.setScalar(st.extra?.78:1)
    jar.localToWorld(target.set(0,0,-.021))
    aim(B,S,'L',target,beat(u,0,.44,2.96,3.4))
  }
}
export const passNote=createHandoff('note')
