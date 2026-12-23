import {Vector3} from 'three'
import {ease,stepBee} from './beeMotion.js'
import {reachHand} from '../art/chibi/cartGrip.js'

// The child's palm follows the animated nose, including Pip's sniff and sit.
export function companyMotion(){
  const target=new Vector3(),palm=new Vector3()
  let cue,t,id,guest
  const signature={dress(){},pose(B,S,st){
    const h=B.head.rotation,c=B.chest.rotation
    const w=ease(t/.76)*ease((4.6-t)/.72)
    const sniff=id==='F6'
    const bend=(sniff?.87:.63)*w
    B.root.position.y-=(S.hipY-S.anY)*(1-Math.cos(bend))
    for(const side of ['L','R']){
      B['th'+side].rotation.x-=bend
      B['sh'+side+'n'].rotation.x+=2*bend
      B['ft'+side].rotation.x-=bend
    }
    c.x+=.38*w;h.x+=.17*w;h.z-=.13*w
    B.upL.rotation.x-=.46*w
    if(!cue.nose)return
    cue.nose.getWorldPosition(target)
    if(!sniff){
      const stroke=.5-.5*Math.cos(Math.PI*2*ease((t-.82)/3.04)*3)
      target.addScaledVector(guest.n,.062+.009*stroke)
        .addScaledVector(guest.f,-.043-.042*stroke)
    }
    B.foR.localToWorld(palm.subVectors(S.hdR,S.elR))
    palm.lerp(target,w)
    for(let i=0;i<3;i++)reachHand(B,S,'R',palm)
  }}
  return (st,dt,d,n,face,scene)=>{
    ;({cue,t,id,guest}=scene)
    st.entry=1;st.greeting=true;st.life=null;st.signature=null
    st.t+=dt;st.actT=t
    if(id==='F6'||id==='F7'){
      st.signature=signature;st.act='beeTask'
    }else if(id==='F8'){
      st.act=t<.85?'wave':t<4.25?null:t<5.6?'hop':'look'
      if(st.act==='hop')st.actT=t-4.25
    }else if(id==='F5'){
      st.act=t<.9||t>3.3?'wave':'hop'
      if(st.act==='hop')st.actT=(t-.9)%1.2
    }else{
      st.act=t<1?'wave':t<1.8||t>5.6?'chat':'look'
    }
    st.actW=st.act?1:0
    stepBee(st,dt,d,n,face,{social:true})
  }
}
