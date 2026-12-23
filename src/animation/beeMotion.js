import {advanceMotion} from './controller.js'
import {Vector3} from 'three'
import {boundedSpring} from '../physics/springs.js'
import {createHandoff, handoffPoint, handoffOwner} from './handoff.js'

export const ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
const pulse=(t,a,b,c,d)=>ease((t-a)/(b-a))*ease((d-t)/(d-c))

// A review or a route supplies the distance actually covered, and an
// independent facing vector. The shared controller owns stride and braking.
export function stepBee(s,dt,distance,up,forward,{flat=false,social=false,weather='clear',detail=true}={}){
  if(!s.pilot)return
  advanceMotion(s,distance,dt,s.pilot)
  const speed=distance/Math.max(.001,dt)
  const kid=s.motionDriver.name==='Koharu'
  const target=ease((speed/s.pilot.speed-1)/(kid?.55:.15))
  s.fast=(s.fast||0)+(target-(s.fast||0))*(1-Math.exp(-12*dt))
  s.liftBoost=s.fast*(kid?.72:.18)
  s.workTime=s.sampleWork(s.act,s.actT||0)
  s.stepIdle(dt,social||s.talking,false,'',true)
  s.motionDriver.step(s,dt,up,forward,detail,flat,!!s.talking,social,weather)
}

// One anchor in the pair's tangent frame, one label. Never retain another
// actor's grip if either participant walks away or starts talking.
export function labelPair(anchor,parent,child){
  const p=new Vector3(),c=new Vector3(),gap=new Vector3()
  const available=s=>s.act==='passLabel'&&!s.talking&&s.move<=.05&&s.actW>0
  const active=()=>{
    if(!anchor || !parent.obj || !child.obj)return false
    if(!available(parent)||!available(child))return false
    parent.obj.getWorldPosition(p)
    child.obj.getWorldPosition(c)
    return Math.abs(gap.subVectors(p,c).length()-.264)<.014
  }
  return {
    active,anchor,
    update(mesh,t){
      const shown=active()&&parent.palm&&child.palm
      mesh.visible=!!shown
      if(!shown)return
      p.copy(parent.palm)
      c.copy(child.palm)
      handoffPoint(mesh.position,'note',t,p,c)
      mesh.parent.worldToLocal(mesh.position)
      mesh.userData.owner=handoffOwner('note',t)
    }
  }
}

export function familyAction(kid){
  return (a,B,mix,st)=>{
    const t=st.actT||0
    if(a==='wave'){
      const wave=Math.sin(t*(kid?10:6))*(st.lessMotion?.08:.28)
      mix(B.upR,'z',(kid?1.27:1.19)+wave*.46)
      mix(B.upR,'x',.08)
      mix(B.upR,'y',kid?-.75:-.42)
      mix(B.foR,'z',.67+wave)
      mix(B.foR,'x',-.54)
      mix(B.head,'z',kid?.13:-.08)
      mix(B.chest,'y',-.15)
    }else if(a==='look'){
      // The installed idle layer supplies the occasional longer glance.
      mix(B.head,'x',kid?-.12:.08)
      mix(B.head,'y',.08*Math.sin(t*1.4))
    }else if(a==='labelCheck'&&!st.talking&&st.move<.05){
      const lift=pulse(st.workTime??t,0,1,2.7,4)
      mix(B.upR,'z',-.45)
      mix(B.upR,'x',-.32-.77*lift)
      mix(B.foR,'x',-.46-.62*lift)
      mix(B.head,'x',.26-.1*lift)
      mix(B.head,'y',.28)
    }else if(a==='passLabel'){
      mix(B.head,'y',kid?.42:-.42)
      mix(B.head,'x',kid?-.16:.19)
    }else return false
    return true
  }
}

export function familyLife(kid){
  return (B,st,dt,t,r,prev,state,S)=>{
    if(st.pairOffset){B.root.position.z=0;st.pairOffset=false}
    if(st.signature){st.signature.pose(B,S,st,r);return}
    const m=st.move,fast=st.fast||0
    if(m>.001&&!st.act){
      B.chest.rotation.x+=m*fast*(kid?.13:.05)
      B.head.rotation.x-=m*fast*.06
      for(const side of ['L','R']){
        B['fo'+side].rotation.x-=fast*m*(kid?.72:.31)
        B['up'+side].rotation.x*=1+fast*.24
      }
    }
    if(st.act==='hop'&&kid&&!st.talking){
      const u=st.actT
      const bend=.57*pulse(u,0,.23,.25,.36)+.64*pulse(u,.68,.79,.83,1.12)
      const f=Math.min(1,Math.max(0,(u-.35)/.34))
      const air=4*f*(1-f)
      B.root.position.y+=.069*air-(S.hipY-S.anY)*(1-Math.cos(bend))
      B.chest.rotation.x+=.3*bend
      for(const side of ['L','R']){
        B['th'+side].rotation.x-=bend
        B['sh'+side+'n'].rotation.x+=2*bend
        B['ft'+side].rotation.x-=bend
        B['up'+side].rotation.x+=.66*bend-air
      }
    }
    if(st.act==='passLabel'&&st.labelPair?.active()){
      st.accent=1
      st.familyTime=st.actT
      prev.pass??=createHandoff('note',8)
      prev.pass(B,S,st,kid,st.labelPair.anchor)
    }
    st.honeyPose?.(B,S)
    // Palm coordinates follow the fitted skeleton even with a rotated parent.
    if(st.act==='passLabel'||st.act==='labelCheck'){
      const side=st.act==='passLabel'&&!kid?'L':'R'
      if(!st.palm)st.palm=new Vector3()
      st.palm.subVectors(S['hd'+side],S['el'+side])
      B['fo'+side].localToWorld(st.palm)
    }
  }
}

// Keep the fast and slow parts independent. Angles are offsets from rest,
// never integrated onto last frame's transform.
export function familyDress(r,st,dt){
  const motion=st.secondary?.motion
  if(!motion)return
  const {pitch,roll,cloth,settle}=motion
  const seated=st.act==='sit'?st.actW:0
  const k=st.lessMotion?.25:1
  const step=Math.sin(st.phase)*st.move*k
  const impact=st.act==='hop'?k*pulse(st.actT,.68,.74,.79,.96):0
  if(r.braid){
    r.braid.rotation.set(-.21*pitch-.09*step,.12*roll,.16*cloth)
    r.farmHat.position.x=0
    r.farmHat.rotation.set(.05*pitch,.018*cloth,.06*roll)
    r.farmDress.scale.set(1,1-.4*seated,1+.25*seated)
    r.farmDress.rotation.set(-.05*Math.abs(cloth)-.14*seated,.055*step,.038*roll)
    r.apron.rotation.x-=.09*seated
  }else if(r.tuftL){
    if(r.daisy){r.daisy.rotation.z=0;r.daisy.position.y=.031}
    if(r.pollen)r.pollen.visible=false
    r.lagL??=boundedSpring(15,.49,.55)
    r.lagR??=boundedSpring(18,.54,.55)
    const bounce=.44*pitch+.3*impact
    r.tuftL.rotation.z=-r.lagL(bounce+.15*step,dt)
    r.tuftR.rotation.z=r.lagR(bounce-.15*step,dt)
    r.tuftL.rotation.y=.24*cloth
    r.tuftR.rotation.y=-.21*cloth
    r.farmBag.rotation.set(-.29*Math.abs(pitch)-.4*seated,.15*roll,.23*cloth+.12*step)
    r.farmBag.position.y=.164+.005*settle+.018*seated
    r.farmBag.position.x=.048+.008*step+.004*roll
    r.bagStrap.rotation.z=(r.farmBag.position.x-.048)/.101
    r.bagStrap.scale.y=1-(r.farmBag.position.y-.164)/.101
  }
  const squash=1-.055*Math.abs(pitch)-.07*impact
  r.leftSleeve.scale.y=r.rightSleeve.scale.y=squash
  st.signature?.dress(r)
}
