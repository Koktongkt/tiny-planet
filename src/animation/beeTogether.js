import {Vector3} from 'three'
import {reachHand} from '../art/chibi/cartGrip.js'
import {ease,stepBee} from './beeMotion.js'

const ramp=(t,a,b)=>ease((t-a)/(b-a))
const beat=(t,a,b,c,d)=>ramp(t,a,b)*(1-ramp(t,c,d))

// All hand targets and the one transferable flower share the same world frame.
export function pairedMotion(mother,child,light){
  const mom=mother.st.obj,kid=child.st.obj
  const flower=child.refs.flower,bee=child.refs.visitor
  const point=new Vector3(),other=new Vector3(),grip=new Vector3(),tip=new Vector3()
  const local=(obj,x,y,z)=>obj.localToWorld(point.set(x,y,z))
  let t,id,weight,hair,hat
  function sync(moment){
    if(!moment)return
    t=moment.t;id=moment.id
    weight=beat(t,0,.52,moment.spec.length-.6,moment.spec.length)
  }
  function prepare(moment){
    light.visible=false
    if(!moment)return
    if(id==='E1'||id==='E4'){
      const walk=id==='E4'
      grip.copy(local(kid,walk?-.11:.037,walk?.21:.147,walk?.04:.091))
      other.copy(local(mom,walk?.11:-.037,walk?.213:.223,walk?.04:.103))
      grip.lerp(other,walk?.5:ramp(t,.65,2.1)*.5+ramp(t,2.65,3.9)*.5)
      if(!walk){
        flower.visible=true
        flower.scale.setScalar(1.42*weight)
        flower.position.copy(grip)
        kid.worldToLocal(flower.position)
        flower.position.y-=.018
        flower.rotation.z=.15*Math.sin(t*2)
      }
    }
    if(id==='E6'){
      bee.visible=true
      bee.children[0].visible=true
      child.refs.wings.visible=false
      bee.position.set(.24*Math.sin(1.4*t)-.12,.35+.05*Math.sin(4*t),.25)
      bee.rotation.y=t*2
      bee.scale.setScalar(weight)
    }
    if(id==='G6'&&hat){
      const away=1-beat(t,.18,1.73,4.85,6.68)
      bee.visible=true;bee.children[0].visible=true;child.refs.wings.visible=false
      bee.position.copy(local(hat,.057,.011,.072))
      kid.worldToLocal(bee.position)
      bee.position.x+=away*(t<3?-.32:.35)
      bee.position.y+=away*(.084+.031*Math.sin(t*8))
      bee.position.z+=away*.15
      bee.rotation.y=.62+away*t
      bee.scale.setScalar(weight)
    }
    if(id==='E9'||id==='G10'){
      light.visible=true
      light.position.copy(local(kid,-.22+.24*Math.sin(1.15*t),.36+.12*Math.cos(1.6*t)+.24*ramp(t,id==='G10'?9:4,id==='G10'?11:6),.21))
      light.scale.setScalar(weight*(1+.25*Math.sin(8*t)))
    }
  }
  function actor(small){
    const life={idle:0,open:1,gx:0,gy:0,blush:0,squint:0,mood:'happy'}
    const obj=small?kid:mom
    function pose(B,S,st,r){
      if(small)hair=r
      else hat=r.farmHat
      if(id==='E1'||id==='E5')st.pairOffset=true
      const h=B.head.rotation,c=B.chest.rotation
      function hand(side,target,k=1){
        if(k<=0)return
        tip.subVectors(S['hd'+side],S['el'+side])
        B['fo'+side].localToWorld(tip)
        tip.lerp(target,k*weight)
        for(let j=0;j<3;j++)reachHand(B,S,side,tip)
      }
      function bend(a){
        B.root.position.y-=(S.hipY-S.anY)*(1-Math.cos(a))
        for(const side of ['L','R']){
          B['th'+side].rotation.x-=a
          B['sh'+side+'n'].rotation.x+=2*a
          B['ft'+side].rotation.x-=a
        }
      }
      const nod=Math.sin(5*t)
      if(['E1','E2','E5','E7'].includes(id)){
        h.x+=(small?-.28:.22)*weight
        h.y+=(small?.04:.17)*weight
      }
      switch(id){
        case 'E1':{
          const give=beat(t,.48,1.8,2.75,3.72)
          B.root.position.z=.014*give
          c.x+=give*(small?.16:.29)
          // Follow the flower once, then meet each other's gaze.
          const glance=small?beat(t,.45,1.35,1.88,2.9):beat(t,1,1.96,2.67,3.8)
          h.z=h.z*(1-weight)+(small?.038:-.032)*glance
          h.x=h.x*(1-weight)+weight*((small?-.23:.16)+.09*glance)
          h.y=h.y*(1-weight)+weight*(small?.04:.17)
          hand(small?'R':'L',grip,small?1-ramp(t,2.5,3.25):ramp(t,1.12,2.15))
          if(!small)hand('R',local(mom,.052,.257,.102),ramp(t,2.82,3.64))
          break
        }
        case 'E2':case 'E7':{
          const clip=id==='E2',hold=beat(t,.32,1.24,3.18,4.19)
          st.pairOffset=true
          B.root.position.z=(small?.022:.027)*hold
          if(small){
            h.z+=(clip?-.19:.13)*hold
            h.x+=(clip?.49:.31)*hold;h.y+=.17*hold
            c.z+=.05*hold
            hand('R',local(kid,.048,.159,.085),hold)
          }else{
            bend((clip?.12:.37)*hold)
            c.x+=.085*hold;h.x-=.25*hold;c.y+=.13*hold
            const brush=Math.sin((t-1.38)*5)*beat(t,1.2,1.55,2.93,3.22)
            const target=clip?hair?.daisy:hair?.pollen
            if(target)hand('L',local(target,clip?0:.009*brush,clip?.004*brush:0,.005),hold)
            h.z+=.11*hold
          }
          break
        }
        case 'E3':{
          const u=t-(small?1.04:0),lean=beat(u,.24,1.24,2.86,4.18)
          c.x+=.36*lean;h.x+=.15*lean
          h.z+=lean*(.21+.06*Math.sin(u*6))
          h.y+=(small?-.64:.69)*(weight-lean)
          bend(.33*lean)
          hand(small?'L':'R',local(obj,small?-.059:.075,small?.203:.252,.148),lean)
          break
        }
        case 'E4':
          c.z+=(small?.061:-.038)*weight
          h.y+=(small?-.62:.53)*beat(t,.42,1.24,2.64,3.78)
          h.x+=(small?-.29:.21)*weight
          hand(small?'L':'R',grip)
          break
        case 'E5':{
          const hug=beat(t,1.63,2.25,3.81,4.68)
          B.root.position.z=(small?.038:.029)*hug
          if(!small){bend(.77*hug);c.x+=.22*hug;h.z+=.24*hug}
          else{h.z-=.22*hug;h.x+=.17*hug;c.x+=.25*hug}
          for(const side of ['L','R']){
            const sign=side==='L'?-1:1
            hand(side,local(obj,sign*((small?.119:.17)-.082*hug),small?.19:.24,.045+.134*hug),beat(t,.2,1.23,3.99,4.78))
          }
          break
        }
        case 'E6':{
          if(small){
            B.shLn.rotation.x+=.44*nod*weight
            B.shRn.rotation.x-=.44*nod*weight
          }
          h.y+=weight*(.43*Math.sin(t*1.4)+(small?-.28:.28))
          h.x-=.14*weight
          c.x-=.12*weight
          hand('R',local(obj,.046,small?.174:.197,.079),weight)
          break
        }
        case 'G6':{
          const notice=beat(t,1.2,2.05,5,6.48)
          if(small){
            h.x-=.53*notice;h.y-=.26*notice
            c.x-=.11*notice
            hand('R',local(kid,.093,.295,.134),beat(t,1.86,2.56,4.8,5.54))
          }else{
            h.y+=.53*beat(t,2.37,3.2,5.1,6.2)
            h.z-=.11*notice
            hand('L',local(mom,-.121,.396,.09),beat(t,3.2,3.9,5.3,6.4))
          }
          break
        }
        case 'G9':{
          const sleep=beat(t,1.26,3.8,9.55,11.67)
          // The child sits to the mother's left in the bench's local frame.
          if(small){
            c.z-=.39*sleep;h.z-=.28*sleep
            h.x+=.18*sleep+.12*beat(t,.54,1.12,1.42,1.87)
            c.x+=.023*Math.sin(t*2.8)*sleep
            hand('R',local(obj,.075,.174,.078),weight)
          }else{
            c.z+=.045*sleep;h.y-=.42*sleep;h.x+=.15*sleep
            hand('L',local(kid,.084,.227,-.064),beat(t,2.22,4,9.74,11.18))
          }
          break
        }
        case 'G10':case 'E9':{
          obj.worldToLocal(point.copy(light.position))
          h.y+=Math.atan2(point.x,point.z)*.72*weight
          h.x-=Math.atan2(point.y-(small?.27:.39),.28)*.76*weight
          if(small)hand('R',light.position,beat(t,.6,1.3,3.6,4.8))
          else hand('R',local(mom,.117,.334,.105),beat(t,2.3,3.3,4.55,5.42))
          break
        }
      }
    }
    const api={pose,dress(r){
      if(!small)return
      if(r.daisy&&id==='E2'){
        r.daisy.rotation.z=.55*beat(t,.16,.7,1.43,2.57)
        r.daisy.position.y=.031-.007*beat(t,.16,.7,1.6,2.8)
      }
      if(r.pollen&&id==='E7'){
        r.pollen.visible=t<2.45
        r.pollen.scale.setScalar(beat(t,0,.32,1.48,2.45))
      }
    }}
    return (st,dt,d,n,face)=>{
      st.t+=dt;st.greeting=true;st.signature=api;st.life=life
      st.act=id==='E6'||id==='G9'?'sit':d>0?null:'beeTask'
      st.actW=weight;st.actT=t
      life.mood=id==='E1'||id==='E5'?'excited':'happy'
      life.squint=id==='E5'||small&&['E2','E7'].includes(id)?beat(t,1.67,2.09,3.12,3.67):0
      life.blush=life.squint
      life.open=1-beat(t,3.62,3.7,3.79,3.88)
      if(id==='G9'&&small){
        life.open*=1-beat(t,1.27,2.4,9.93,10.82)
        life.squint=1-life.open;life.mood='happy'
      }
      stepBee(st,dt,d,n,face,{social:true})
    }
  }
  return {sync,prepare,steps:[actor(false),actor(true)]}
}
