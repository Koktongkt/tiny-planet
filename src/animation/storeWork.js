import {reachHand} from '../art/chibi/cartGrip.js'
import {MathUtils,Vector3} from 'three'

const ease=MathUtils.smoothstep
const pulse=(t,a,b,c,d)=>ease(t,a,b)*(1-ease(t,c,d))
export const jobs={opening:5.2,sweep:6,restock:6,straighten:5,inventory:11.2,wrap:7,serve:6,delivery:6,closing:11.8}
export const ledgerStart={inventory:2.4,closing:3}
export function shopClock(name,t){
  return name in ledgerStart?Math.max(0,t-ledgerStart[name]):t
}
export function storeTravel(name,t){
  if(name in ledgerStart)return -.125*ease(t,ledgerStart[name],ledgerStart[name]+1.45)
  if(name==='straighten')return -.087*ease(t,3,4.35)
  if(name==='delivery')return .392*ease(t,0,4.65)
  return 0
}
const goal=new Vector3(),actual=new Vector3()
const sides=[-1,1],broomGrips=[['L',.341],['R',.24]]
export function beginWork(st,shop,name){
  shop.name=name
  shop.station.visible=name in jobs
  for(const part of shop.station.children)part.visible=part.userData.actions.includes(name)
  st.shop=shop.station.visible?shop:null
}
// Keep the jar on the wood until the receiving palm has taken its weight.
export function counterJar(out,t){
  return out.set(-.094,.225,.106+.067*ease(t,1.72,3.04))
}
export function serveItem(shop,right){
  const item=shop.parts.goods
  counterJar(item.position,shop.t)
  shop.station.worldToLocal(goal.copy(right))
  item.position.lerp(goal,ease(shop.t,3.35,3.85))
  if(item.position.z<.244)item.position.y=Math.max(item.position.y,.225)
}
export function receiveItem(shop,B,S){
  const t=shop.t,w=pulse(t,2.45,3.3,4.41,5.34)
  B.head.rotation.x+=.18*pulse(t,1.8,2.8,3.8,4.55)
  B.chest.rotation.x+=.15*w
  if(!w)return
  counterJar(goal,t)
  goal.z+=.091*ease(t,3.64,4.44)
  goal.y+=.045*ease(t,3.45,3.92)
  shop.station.localToWorld(goal)
  B.foL.localToWorld(actual.subVectors(S.hdL,S.elL))
  goal.lerp(actual,1-w)
  for(let i=0;i<5;i++)reachHand(B,S,'L',goal)
}
// Work surface space. All equipment and the actor share the same station parent.
export function shopPose(B,st){
  const {name,t}=st.shop
  const h=B.head.rotation,b=B.chest.rotation,f=st.life
  const w=pulse(t,0,.48,jobs[name]-.5,jobs[name])*(st.lessMotion?.35:1)
  if(name==='sweep'){
    const phase=t*Math.PI*1.45
    h.x+=.27*w;h.y+=.29*Math.sin(phase-.4)*w
    b.z+=.11*Math.sin(phase)*w;b.x+=.1+.07*Math.cos(phase)
    B.hips.rotation.z+=.04*Math.sin(phase)*w
  }else if(name==='delivery'){
    b.x-=.065;h.x+=.08+.1*Math.cos(t*1.3);f.squint=.24
  }else if(name==='serve'){
    h.y-=.24*w;h.x+=.18*pulse(t,.2,.65,.78,1.16)+.25*pulse(t,1,1.5,2,2.6)
    f.arc=pulse(t,4.1,4.6,5.1,5.6);b.x+=.13*f.arc
  }else if(!(name in ledgerStart)||t<ledgerStart[name]){
    const weight=w*(1-ease(t,(ledgerStart[name]||jobs[name])-.5,ledgerStart[name]||jobs[name]))
    const side=name==='inventory'?Math.round(Math.cos(3*t)):name==='wrap'?Math.sin(2*t):Math.cos(1.2*t)
    h.x+=weight*(.24+.065*Math.cos(5*t));h.y+=.28*side*weight
    b.x+=.09*weight;b.y+=.09*side*weight
    f.gx=side*weight;f.gy=-weight;f.squint=.31*weight
    if(name==='straighten')h.z+=.18*pulse(t,3.55,4.1,4.45,4.95)
    if(name==='opening')f.arc=pulse(t,3.97,4.32,4.6,5)
  }
}
export function shopContact(B,S,st,aim){
  const {name,t,parts:p,station}=st.shop
  const grip=(side,x,y,z,w=1)=>{
    if(w<=0)return
    station.localToWorld(goal.set(x,y,z))
    const upper=B['up'+side]
    upper.position.z+=(name==='restock'?.017:.012)*w
    actual.copy(aim(B,S,side,goal,w))
    if(w===1){
      for(let i=0;i<5&&actual.distanceToSquared(goal)>1e-8;i++){
        reachHand(B,S,side,goal)
        B['fo'+side].localToWorld(actual.subVectors(S['hd'+side],S['el'+side]))
      }
      st.contacts++
      st.contactError=Math.max(st.contactError,actual.distanceTo(goal))
    }
  }
  if(name==='delivery'){
    const place=ease(t,4.84,5.55)
    const y=.258+.005*Math.sin(st.phase*2)*st.move
    B.root.localToWorld(goal.set(0,y,.103))
    station.worldToLocal(goal)
    p.box.position.copy(goal).lerp(actual.set(.06,.248,.115),place)
    p.box.rotation.y=st.shop.yaw
    for(const d of sides){
      p.box.localToWorld(goal.set(d*.081,0,-.025))
      station.worldToLocal(goal)
      grip(d<0?'L':'R',goal.x,goal.y,goal.z,1-ease(t,5.56,6))
    }
  }
  if(name==='sweep'){
    const a=1.45*Math.PI*t,u=Math.sin(a)
    const tilt=.68+.11*u, x=.172+.05*u
    const z=.08+.005*Math.cos(a)
    p.broom.position.set(x,.009,z)
    p.broom.rotation.z=tilt
    for(const [side,len] of broomGrips)grip(side,x-len*Math.sin(tilt),.009+len*Math.cos(tilt),z)
    for(let i=0;i<p.dust.children.length;i++){
      const m=p.dust.children[i]
      const life=(t*1.45+i*.137)%1
      m.position.set(x-.09*life*Math.cos(a),.008+.055*life,z+.015*Math.sin(i*4))
      m.scale.setScalar(.005*Math.sin(life*Math.PI)*Math.abs(Math.cos(a)))
    }
  }
  if(name==='opening'||name==='closing'){
    const opening=name==='opening',u=ease(t,.57,1.56)
    p.sign.rotation.y=Math.PI*(opening?1-u:u)
    const tidy=opening?0:ease(t,1.67,2.7)
    p.sign.position.x=.082+.068*tidy
    grip('R',p.sign.position.x+.033*Math.cos(p.sign.rotation.y),.255,.098-.033*Math.sin(p.sign.rotation.y),pulse(t,0,.55,opening?1.56:2.7,opening?2.05:3))
    const v=ease(t,2.05,opening?3.4:2.6)
    p.tray.position.set(-.082-.056*tidy,.199,.104+.024*(opening?v:1-v))
    grip('L',p.tray.position.x,.22,p.tray.position.z-.024,pulse(t,1.6,2,opening?3.45:2.6,opening?3.94:2.98))
    if(opening)grip('R',.06,.245,.102,pulse(t,2.5,3.07,3.4,3.9))
  }
  if(name==='inventory'){
    for(let i=0;i<3;i++){
      const v=t-i*.64
      grip('R',.146-.043*i,.254,.092,pulse(v,0,.27,.43,.65))
    }
  }
  if(name==='restock'||name==='straighten'){
    const load=name==='restock'
    for(let i=0;i<2;i++){
      const d=i?-1:1,j=i?p.jarL:p.jarR
      const v=t-i*(load?2.65:1.43)
      const u=ease(v,.56,load?1.96:1.04)
      const lift=load?.069*pulse(v,.51,.93,1.59,2.02):0
      const x=d*((load?.151:.107)*(1-u)+.045*u)
      const y=.233+(load?.018*u:.018)+lift
      const z=.118+(load?.003:.014)*(1-u)
      j.position.set(x,y,z)
      j.rotation.y=d*(1-u)*.84
      grip(i?'L':'R',x,y,z-.022,pulse(v,.03,.5,load?2.02:1.04,load?2.52:1.41))
    }
  }
  if(name==='wrap'){
    const rise=.038*pulse(t,5,5.49,6.03,6.53)
    p.pack.position.set(0,.199+rise,.112)
    for(const d of sides){
      const v=t-(d<0?0:1.26),a=ease(v,.46,1.52)*Math.PI
      const flap=d<0?p.flapL:p.flapR
      flap.rotation.z=d*a
      flap.position.y=.002+.036*ease(v,.46,.99)+(d>0?.004:0)
      const side=d<0?'L':'R'
      grip(side,d*(.045+.031*Math.cos(a)),.205+flap.position.y+.031*Math.sin(a),.092,pulse(v,0,.46,1.52,1.85))
      const knot=pulse(t,3.06,3.65,3.83,4.55)
      grip(side,d*(.063-.043*knot),.25+.01*knot,.099,pulse(t,2.96,3.26,4.48,4.9))
      grip(side,d*.052,.22+rise,.098,pulse(t,4.57,5,6.53,7))
    }
    p.string.scale.setScalar(Math.max(.001,ease(t,3.05,3.8)))
    p.knot.scale.setScalar(Math.max(.001,ease(t,3.73,4.47)))
  }
  if(name==='serve'){
    const u=ease(t,1.72,3.04)
    B.upL.position.z+=.048*u*(1-ease(t,3.3,3.94))
    grip('L',-.094,.229,.085+.061*u,pulse(t,.9,1.56,3.28,3.94))
  }
}
