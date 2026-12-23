import {Vector3} from 'three'
import {ease,stepBee} from './beeMotion.js'
import {reachHand} from '../art/chibi/cartGrip.js'
import {routeSpeed} from './controller.js'

export const signatures={
  B1:['Hive inspection',4],B2:['Honey in the light',5],B3:['Tending flowers',5],
  B4:['A gust under the brim',4],B5:['The honey table',5],B6:['Listening to the hive',4],
  B7:['Calling Koharu',4],B8:['Afternoon rest',5],
  C1:['Following a bee',5],C2:['Flower discovery',4],C3:['Butterfly chase',5],
  C4:['Bee bag adjustment',4],C5:['Skipping along',4],C6:['Almost a persimmon',4],
  C7:['Swinging boots',4],C8:['Bee surprise',4],C9:['A flower for you',4],C10:['Cloud watching',5]
}
const ramp=(t,a,b)=>ease((t-a)/(b-a))
const beat=(t,a,b,c,d)=>ramp(t,a,b)*(1-ramp(t,c,d))
const up=new Vector3(0,1,0)
const clamp=(x,r)=>Math.max(-r,Math.min(r,x))
const sides=['L','R']

// Each action has a clock independent of the walking phase. The caller places
// the targets in the same tangent frame as the feet and supplies the resolved
// distance after navigation. Studio paths are fixtures, not daily routes.
export function signatureCue(id,t){
  const seated=id==='B8'||id==='C7'
  const travel=id==='C1'||id==='C3'||id==='C5'
  const run=id==='C3'
  const pace=travel?beat(t,run?.55:.28,run?1.1:.96,signatures[id][1]-1,signatures[id][1]-.25):0
  return {seated,travel,pace,run}
}
export function signatureSpeed(id,t,st){
  const {pace,run}=signatureCue(id,t)
  return pace*routeSpeed(st,0,run?'run':'walk')
}

export function makeSignature(id,refs){
  const kid=id.startsWith('C')
  const point=new Vector3(),tip=new Vector3(),local=new Vector3(),forward=new Vector3()
  const life={idle:0,open:1,gx:0,gy:0,blush:0,squint:0,mood:'happy'}
  let t=0,weight=1,down=0
  function step(s,time,dt,distance,flat=true,normal=up){
    t=time
    const {seated,travel}=signatureCue(id,t)
    s.t+=dt
    s.signature=api
    s.act=seated?'sit':travel?null:'beeTask'
    s.actT=t
    s.actW=s.act?(s.entry??1):0
    s.greeting=true
    s.life=life
    life.mood='happy'
    life.open=beat(t,2.31,2.39,2.44,2.55)>.5?0:1
    life.squint=life.blush=life.gx=life.gy=0
    if(id==='B7'||id==='C3'||id==='C5'||id==='C9')life.mood='excited'
    if(id==='B6'||id==='B8'||id==='C10')life.squint=.95*beat(t,1.1,1.75,2.55,3.2)
    if(id==='C8'){
      life.mood=t>2.2?'excited':t>1.1?'focus':'happy'
      life.open=1-beat(t,1.24,1.34,1.62,1.79)
      life.squint=.86*beat(t,2.3,2.6,3.2,3.65)
      life.blush=beat(t,1.2,1.6,3.3,4)
    }
    if(id==='C9')life.blush=ramp(t,.8,2)
    forward.set(0,0,1).applyQuaternion(s.obj.quaternion)
    stepBee(s,dt,distance,normal,forward,{flat,weather:id==='B4'?'breezy':'clear'})
    weight=s.lessMotion?.25:1
  }
  function pose(B,S,s,r){
    if(s.talking)return
    const h=B.head.rotation,c=B.chest.rotation
    const w=(...args)=>beat(t,...args)
    const wave=Math.sin(t*5)
    down=0
    function hand(side,target,k=1){
      if(k<=0)return
      const fore=B['fo'+side]
      tip.subVectors(S['hd'+side],S['el'+side])
      fore.localToWorld(tip)
      tip.lerp(target,k)
      for(let i=0;i<4;i++)reachHand(B,S,side,tip)
    }
    function at(side,x,y,z,k){
      local.set(x,y,z)
      hand(side,s.obj.localToWorld(local),k)
    }
    function track(target,amount=1){
      target.getWorldPosition(point)
      s.obj.worldToLocal(point)
      const dy=point.y-(kid?.274:.39)
      const yaw=clamp(Math.atan2(point.x,Math.max(.01,point.z)),.94)
      const pitch=clamp(-Math.atan2(dy,Math.hypot(point.x,point.z)),.55)
      h.y+=amount*(yaw*.61-h.y)
      h.x+=amount*(pitch*.82-h.x)
      c.y+=amount*yaw*.2
      life.gx=yaw*.4*amount
      life.gy=-pitch*.38*amount
    }
    function bend(a){
      B.root.position.y-=(S.hipY-S.anY)*(1-Math.cos(a))
      for(const side of sides){
        B['th'+side].rotation.x-=a
        B['sh'+side+'n'].rotation.x+=2*a
        B['ft'+side].rotation.x-=a
      }
    }
    function spring(u,duration,height){
      const f=clamp(u/duration,1)
      const air=Math.max(0,4*f*(1-f))*weight
      const load=beat(u,-.32,-.08,-.06,.04)+beat(u,duration-.03,duration+.09,duration+.12,duration+.38)
      B.root.position.y+=height*air
      bend(.56*load*weight)
      c.x+=load*.24*weight
      return air
    }
    switch(id){
      case 'B1':{
        const lean=w(.22,1.3,2.7,3.77)
        c.x+=.17*lean;c.y+=.24*lean
        h.y+=.45*lean;h.x+=lean*(.16+.074*wave)
        h.z-=.14*w(1.12,1.72,2.28,2.8)
        hand('R',refs.hive.localToWorld(point.set(.017,.213,.094)),w(.2,1.05,2.9,3.7))
        break
      }
      case 'B2':{
        const lift=w(.24,1.84,3.54,4.8)
        h.y+=.51;h.x+=.28-.29*lift;h.z-=.14*lift
        c.y+=.18*lift
        at('R',.12+.029*lift,.195+.111*lift,.063+.011*wave,.98)
        B.upL.rotation.x-=.44*lift
        break
      }
      case 'B3':{
        down=w(.12,1,3.62,4.68)
        bend(1.24*down)
        B.thL.rotation.x+=1.08*down
        B.shLn.rotation.x-=1.02*down
        c.x+=.29*down;h.x+=.045*down
        const tend=w(.7,1.45,2.47,2.99)
        hand('R',refs.bloom.getWorldPosition(point),tend)
        const brush=w(2.68,3.14,4.15,4.65)
        const y=.216-.082*down
        at('L',-.016,y,.086,brush)
        at('R',.01+.024*Math.sin(t*17),y+.023,.09,brush)
        break
      }
      case 'B4':{
        const gust=w(.17,.87,2.58,3.62)
        c.z-=.12*gust;h.z-=.62*gust;h.x+=.2*gust
        B.upL.rotation.z-=.3*gust
        const catchHat=w(.24,.93,2.85,3.72)
        hand('R',r.farmHat.localToWorld(point.set(.089,-.008,.027)),catchHat)

        break
      }
      case 'B5':{
        const align=w(.13,.58,1.7,2.2),wipe=w(1.94,2.44,4.15,4.84)
        c.x+=.18*(align+wipe);h.x+=.085*(align+wipe)
        h.y+=.3*align-.27*wipe
        hand('R',refs.jar.localToWorld(point.set(0,.036,-.027)),align)
        hand('L',refs.cloth.localToWorld(point.set(0,.013,0)),wipe)
        break
      }
      case 'B6':{
        const listen=w(.14,1.21,2.63,3.75)
        c.z-=.2*listen;h.z-=.25*listen;h.y-=.44*listen
        h.x+=.13*listen-.21*w(2.69,3,3.28,3.65)
        B.upL.rotation.y-=.44*listen
        B.foL.rotation.x+=.54*listen
        break
      }
      case 'B7':{
        const call=w(.18,.68,1.83,2.53),beckon=w(1.46,2,3.36,3.93)
        h.y-=.45*(call+.67*beckon);h.x-=.065*call;c.x+=.14*call
        at('R',.056,.317,.09,call)
        B.upL.rotation.x-=1.36*beckon
        B.foL.rotation.x-=(.75+.53*Math.sin((t-2)*10))*beckon
        B.upL.rotation.z-=.28*beckon
        break
      }
      case 'B8':{
        const settle=ramp(t,.05,1.22)
        c.x-=.16*settle;h.y+=.48*Math.sin(t*1.15-.6);h.x-=.15*settle
        for(const side of sides)at(side,side==='R'?.056:-.056,.189,.079,settle)
        break
      }
      case 'C1': case 'C3':{
        track(refs.visitor)
        const reach=id==='C1'?w(1.03,1.63,2.63,3.23):w(2.42,3.05,3.7,4.37)
        B.upR.rotation.x-=reach*(1.46+B.upR.rotation.x)
        B.upR.rotation.z-=.29*reach
        B.foR.rotation.x-=.55*reach
        h.z+=.13*reach
        break
      }
      case 'C2':{
        const squat=w(.2,1.04,2.95,3.8)
        bend(1.06*squat)
        c.x+=.27*squat;h.x+=.12*squat;h.z+=.32*w(1.3,1.96,2.26,2.87)
        hand('R',refs.bloom.getWorldPosition(point),w(.87,1.5,2.46,3))
        B.upL.rotation.z-=.38*squat
        break
      }
      case 'C4':{
        const lift=w(.32,1.04,2.85,3.78)
        h.x+=.29*lift;c.x+=.068*lift
        for(const side of sides)hand(side,r.farmBag.localToWorld(point.set(side==='L'?-.041:.037,-.007,.01)),lift)
        break
      }
      case 'C5':{
        for(let j=0;j<3;j++){
          const u=t-1.01-j*.8,air=spring(u,.29,.042)
          const side=j===1?'R':'L'
          B['sh'+side+'n'].rotation.x+=air*.93
          B['up'+side].rotation.z+=(j===1?1:-1)*air*.82
          h.z+=(j===1?.1:-.1)*air
        }
        break
      }
      case 'C6':{
        const air=spring(t-1.92,.39,.087)
        track(refs.fruit,w(.1,.58,3.32,3.97))
        const reach=w(.52,1.13,2.25,2.98)
        B.upR.rotation.z+=reach*1.66+air*.15
        B.upR.rotation.y-=.88*reach
        B.foR.rotation.z+=reach*.4
        B.upL.rotation.z-=air*.86
        break
      }
      case 'C7':{
        const swing=Math.sin(t*5.6)*weight
        B.shLn.rotation.x+=.48*swing;B.shRn.rotation.x-=.48*swing
        B.ftL.rotation.x+=.15*swing;B.ftR.rotation.x-=.15*swing
        h.z+=.09*swing;c.z-=.048*swing
        B.upL.rotation.x+=.62;B.upR.rotation.x+=.62
        break
      }
      case 'C8':{
        const flinch=w(1.1,1.36,1.62,2.2),laugh=w(2.12,2.47,3.19,3.83)
        track(refs.visitor,1-laugh)
        c.x-=.17*flinch;h.x+=.1*flinch
        bend(.46*flinch+.24*weight*beat(t,2.2,2.4,3.2,3.8)*(1+Math.sin(t*17)))
        for(const side of sides){
          B['up'+side].rotation.z+=(side==='L'?-1:1)*flinch
          B['fo'+side].rotation.x-=.82*flinch
        }
        at('R',.026,.22,.072,laugh)
        h.z+=.16*laugh
        break
      }
      case 'C9':{
        const give=ramp(t,1.08,2.33)
        h.z+=.24*(1-give)-.11*give
        c.x+=.16*give;h.x-=.14*give
        const arc=Math.sin(Math.PI*give)
        at('R',.032+.08*arc,.124+.055*give,-.053+.137*give)
        B.upL.rotation.x+=.94*(1-give)
        break
      }
      case 'C10':{
        const sit=s.entry??1
        B.root.position.y-=(S.hipY-S.lr[0]-.003)*sit
        c.x-=.22*sit;h.x-=(.27+.08*Math.sin(t*2))*sit;h.y+=.51*Math.sin(t*.9)*sit
        for(const side of sides){
          const sign=side==='L'?-1:1
          B['th'+side].rotation.set(-1.6*sit,0,sign*.23*sit)
          B['sh'+side+'n'].rotation.x=.17*sit
          B['ft'+side].rotation.x=(.46+.13*Math.sin(t*2+sign))*sit
          B['up'+side].rotation.x+=1.08*sit
          B['fo'+side].rotation.x+=.3
        }
        break
      }
    }
    if(id==='B2'||id==='C9'){
      tip.subVectors(S.hdR,S.elR)
      B.foR.localToWorld(tip)
      const item=kid?refs.flower:refs.jar
      item.parent.worldToLocal(tip)
      item.position.copy(tip)
      if(kid)item.rotation.z=.49-1.35*ramp(t,1,2.42)
      else{
        item.position.y-=.014
        item.position.x+=.022
        item.rotation.set(.08,.93*Math.sin(t*2.17),-.13*wave)
      }
    }
  }
  function dress(r){
    if(id==='B4'){
      const gust=beat(t,.06,.68,2.64,3.56)
      r.farmHat.rotation.z-=.28*gust
      r.farmHat.position.x=.009*gust
    }
    if(id==='B3')r.farmDress.scale.y-=.39*down
    if(id==='C4'){
      const k=beat(t,.67,1.4,2.49,3.31)
      r.farmBag.position.y+=.023*k
      r.farmBag.position.x-=.013*k
      r.farmBag.rotation.z-=.26*k
      r.bagStrap.scale.y-=.19*k
      r.bagStrap.rotation.z-=.12*k
    }
  }
  const api={step,pose,dress}
  return api
}
