import { Vector3 } from 'three'
import { reachHand } from '../art/chibi/cartGrip.js'

const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
const pulse=(t,a,b,c,d)=>smooth((t-a)/(b-a))*smooth((d-t)/(d-c))
const exchanges={
  note:{transfer:1.75,childGives:false},
  seed:{transfer:1.8,childGives:false},
  straw:{transfer:2.3,childGives:true},
}
export function handoffOwner(kind,t){
  const {transfer,childGives}=exchanges[kind]
  if(kind==='seed'&&t>=3.9)return 'soil'
  return (t<transfer)===childGives?'child':'parent'
}

// Move one upright prop between the palms while both hands support it.
export function handoffPoint(out,kind,t,parent,child,soil){
  const {transfer,childGives}=exchanges[kind]
  const mix=smooth((t-transfer+.14)/.28)
  out.copy(parent).lerp(child,childGives?1-mix:mix)
  if(kind==='seed')out.lerp(soil,smooth((t-3.65)/.25))
  return out
}

// Both actors share one meeting point. Resolve in world space so unequal rig
// scales and the rotation of the entire pair cannot separate the grips.
export function createHandoff(kind,passes=kind==='note'?2:1){
  const {transfer,childGives}=exchanges[kind]
  const contact=new Vector3(),palm=new Vector3()
  return function pose(B,S,st,child,anchor,bed){
    if(!anchor||!st.actW||st.talking||st.move>.05)return
    const t=st.familyTime, u=t-transfer
    const giver=child===childGives
    const arrive=giver?-.97:-.68
    const reach=pulse(u,arrive-.54,-.18,.16,giver?.88:.67)
    const amount=st.actW*st.accent*(kind==='note'?.38:1)*(st.lessMotion?.25:1)
    const watch=pulse(u,-1.42,-.53,.22,.94)
    const reply=pulse(u,.36,.74,.8,1.18)
    B.head.rotation.x+=amount*(child?.28*watch-.12*reply:.085*watch+.16*reply)
    B.head.rotation.y+=amount*(child?.62:-.62)*pulse(t,0,.62,child&&!childGives?2.4:3.25,child&&!childGives?3.2:4.4)
    B.head.rotation.z+=amount*(child?.13:-.07)*pulse(u,-1.7,-1.1,-.56,.12)
    if(!child&&childGives){
      B.head.rotation.z-=amount*.13*watch
      B.head.rotation.x-=amount*.215*watch
      B.chest.rotation.z-=amount*.15*pulse(t,0,.73,3,4)
    }
    B.chest.rotation.x+=amount*(child?.03:.045)*watch
    if(child){
      if(childGives){
        const relax=amount*smooth((u-.4)/.82)
        B.upR.rotation.x+=.78*relax
        B.foR.rotation.x+=.21*relax
        B.upL.rotation.x+=.52*relax
        B.foL.rotation.x+=.36*relax
      }
      B.upL.rotation.x+=amount*(.46*watch+.32*reply)
      B.foL.rotation.x-=amount*.38*watch
    }
    const planting=child&&!childGives&&bed?pulse(t,2.65,3.65,4.1,4.8):0
    if(reach>0||planting>0){
      if(planting)bed.getWorldPosition(contact)
      else anchor.localToWorld(contact.set(child?-.017:.017,0,0))
      const side=child?'R':'L'
      palm.copy(S['hd'+side]).sub(S['el'+side])
      B['fo'+side].localToWorld(palm)
      palm.lerp(contact,(reach+planting)*st.actW)
      for(let i=0;i<passes;i++)reachHand(B,S,side,palm)
    }
  }
}
