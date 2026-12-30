import {shopPose,actionFrame} from './shopActions.js'
import {MathUtils,Vector3} from 'three'
import {reachHand} from '../art/chibi/cartGrip.js'

const ramp=MathUtils.smoothstep
const pulse=(t,a,b,c,d)=>ramp(t,a,b)*(1-ramp(t,c,d))
export function sellerCues(st,fish){
 if(st.shop){
   const {name,reach,lift}=actionFrame(st.shop,st.lessMotion)
   const show=name==='present'||name==='float'
   return {work:['welcome','bye','call','talk','neighbour','shoo','rest','cap','watch','air','stretch','shade','sunset','listen'].includes(name)?0:reach*(1-(show?1:.38)*lift),glance:0,hello:name==='welcome'?reach:0,shoo:name==='shoo'?reach:0}
 }
 const time=st.quayTime??0
 const t=time%(fish?8:9.6)
 const w=st.quayJob&&!st.talking&&st.act!=='chat'&&st.act!=='wave'&&st.move<=.12?st.actW||0:0
 const shooTime=time-(st.shooAt??-20)
 const shoo=fish?pulse(shooTime,0,.44,1.09,1.75)*w:0
 const hello=pulse(st.shopGreeting??10,0,.45,1.15,2)*w*(1-shoo)
 const free=w*(1-hello)*(1-shoo)
 const work=free*(fish?pulse(t,.28,1.18,4.85,5.85):pulse(t,.62,1.88,5.6,6.86))
 const glance=free*(fish?pulse(t,5.46,6.38,6.83,7.88):pulse(t,6.4,7.65,8.42,9.54))
 return {work,glance,hello,shoo,shooTime,t}
}

export function sellerLife(fish){
 return (B,st,dt,t,refs,mem,_,S)=>{
   const face=mem.face??={mood:'happy',open:1,gx:0,gy:0,squint:0,blush:0,idle:0,lie:0,arc:0,blinkT:fish?2.1:3.3}
   st.life=face
   face.mood=st.shop?.action==='call'||st.shop?.action==='present'&&st.shop.u>.32&&st.shop.u<.68?'excited':'happy'
   face.blinkT-=dt
   if(face.blinkT<0)face.blinkT=(fish?2.7:3.5)+Math.random()*1.9
   face.open=face.blinkT<.12||(st.shop?.action==='air'&&st.shop.u>.23&&st.shop.u<.77)?0:1
   const {work,glance,hello,shoo}=sellerCues(st,fish)
   const k=1-Math.exp(-8*dt)
   face.gx+=((fish?-.52:.44)*glance+.22*shoo-face.gx)*k
   face.gy+=(.24*shoo-.72*work-face.gy)*k
   face.squint+=(.25*hello+.09*work-face.squint)*k
   const strength=st.lessMotion?.24:1
   const breath=Math.sin(t*(fish?2.15:1.66))*strength
   B.chest.rotation.x+=.016*breath
   B.head.rotation.y+=(fish?-.32:.37)*glance*strength
   B.head.rotation.z+=(fish?-.07:.035)*glance*strength
   st.momentPose?.(B,S)
 }
}

const tip=new Vector3(),target=new Vector3(),scale=new Vector3()
export function sellerPose(B,st,S,fish){
 if(st.shop)return shopPose(B,st,S,fish)
 const {work,hello,shoo,shooTime,t}=sellerCues(st,fish)
 const strength=st.lessMotion?.28:1
 const wave=hello*strength, away=shoo*strength
 const stroke=Math.sin(t*(fish?3.65:2.65))*strength
 B.head.rotation.x+=.22*away+.18*work+.14*wave
 B.head.rotation.z+=(fish?.1:-.065)*wave
 B.chest.rotation.x+=.17*work
 B.upR.rotation.x-=1.33*away+1.48*wave
 B.foR.rotation.x-=.85*away+.91*wave
 B.foR.rotation.z+=away*(.18+.33*Math.sin(shooTime*8))+wave*.43*Math.sin((st.shopGreeting??0)*7)
 if(!work)return
 // Counter dimensions are in world units. Transform through the stationary
 // rig frame so breathing and leaning don't displace a planted palm.
 const mesh=B.root.parent
 const unit=mesh.getWorldScale(scale).y
 for(const side of ['R','L']){
   const right=side==='R'
   const x=(right?1:-1)*(fish?(right?.068+.035*stroke:.08):.056+.014*stroke)
   B['up'+side].rotation.x-=.96*work
   const elbow=B['fo'+side]
   elbow.rotation.x-=.46*work
   elbow.localToWorld(tip.subVectors(S['hd'+side],S['el'+side]))
   mesh.localToWorld(target.set(x,fish?.245:.254,.105).divideScalar(unit))
   reachHand(B,S,side,tip.lerp(target,work))
 }
}
