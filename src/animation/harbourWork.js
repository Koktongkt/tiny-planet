// Applied after the cast's life layer. Keep all changes in the existing
// skeleton and leave carried items to their own grip/hand-off controllers.
import {beaconLevel} from '../world/harbourWater.js'
import {MathUtils} from 'three'
const ramp=MathUtils.smoothstep
const pulse=(t,a,b,c,d)=>ramp(t,a,b)*(1-ramp(t,c,d))
export function harbourPose(B,st,S){
 if(st.quayRig?.B!==B)st.quayRig={B,S}
 if(st.quayCrate){
   for(const side of ['L','R']){
     B['up'+side].rotation.set(-.62,0,side==='L'?.12:-.12)
     B['fo'+side].rotation.set(-1.03,0,0)
   }
   return
 }
 const job=st.quayJob
 if(!job || st.move>.12 || st.talking || st.act==='chat' || st.act==='wave')return
 const t=st.quayTime%8
 const w=(st.actW||0)*(st.lessMotion?.28:1)
 const hold=pulse(t,.28,1.18,4.85,5.85)*w
 const first=pulse(t,1,1.62,1.95,2.6)*w, second=pulse(t,2.68,3.30,3.65,4.36)*w
 const tug=first+second, swing=Math.sin(t*4.6)*hold
 const {head,chest,upR,upL,foL,foR}=B
 switch(job){
 case 'sunsetGonta':case 'sunsetOharu':{
   const first=job==='sunsetGonta'
   const elapsed=st.quayTime-(first?0:1.25)
   const glance=pulse(elapsed,1.2,2.45,4.85,6.6)*w
   head.rotation.y+=(first?1:-1)*glance*.49
   head.rotation.z+=(first?-.07:.11)*glance
   head.rotation.x+=pulse(elapsed,2.7,3.18,3.31,3.92)*w*.13
   break
 }
 case 'seaCast':{
   const glance=pulse(st.quayTime-(st.companionAt??-20),.32,1.06,2.36,3.42)*w
   head.rotation.x+=.19*glance
   head.rotation.y+=.38*glance
   break
 }
 case 'fishShop':case 'tackleShop':{
   const shooTime=st.quayTime-(st.shooAt??-20)
   const shoo=pulse(shooTime,0,.44,1.09,1.75)*w
   head.rotation.x+=.22*shoo
   upR.rotation.x-=1.33*shoo
   foR.rotation.x-=.85*shoo
   foR.rotation.z+=shoo*(.18+.33*Math.sin(shooTime*8))

   const hello=pulse(st.shopGreeting??10,0,.45,1.15,2)*w
   const work=hold*(1-hello)*(1-shoo)
   const fish=job==='fishShop'
   head.rotation.x+=.13*work+.14*hello
   head.rotation.z+=(fish?.1:-.065)*hello
   chest.rotation.x+=.14*work
   upR.rotation.x-=work*(1.15+.18*swing)+1.48*hello
   foR.rotation.x-=work*.38+hello*.91
   foR.rotation.z+=hello*.43*Math.sin((st.shopGreeting??0)*7)
   upR.rotation.y+=(fish?.52:.12)*swing
   upL.rotation.x-=work*(fish?.45:1)
   foL.rotation.x-=work*(fish?.26:.62+.23*tug)
   break
 }

 case 'moor':case 'mendNet':case 'holdNet':case 'teach':case 'knot':case 'knotLesson':case 'tryKnot':{
   const pull=job==='moor', knot=job.toLowerCase().includes('knot')
   const moving=job==='holdNet'?0:swing
   chest.rotation.x+=(pull?.32:.12)*hold-(pull?.39:.07)*tug
   head.rotation.x+=(knot?.32:.13)*hold-.15*second
   head.rotation.z+=.09*moving
   upL.rotation.x-=1.0*hold-.32*tug+.15*moving
   upR.rotation.x-=1.02*hold-.32*tug-.15*moving
   foL.rotation.x-=.61*hold+.54*tug+.24*moving
   foR.rotation.x-=.59*hold+.56*tug-.28*moving
   foL.rotation.z+=.46*hold+.19*moving
   foR.rotation.z-=.46*hold-.19*moving
   break
 }
 case 'sort':case 'wipe':case 'fetch':case 'deliver':case 'inspect':case 'order':
   head.rotation.x+=.25*hold
   chest.rotation.x+=.25*hold
   chest.rotation.y+=.15*swing
   upR.rotation.x-=1.12*hold
   foR.rotation.x-=.39*hold+.19*tug
   upR.rotation.y+=.42*swing
   break
 case 'unload':case 'offerLunch':
   chest.rotation.x+=.28*first
   head.rotation.x+=.21*first-.13*second
   break
 case 'shell':case 'showShell':case 'listen':
   head.rotation.x+=.29*hold-.18*second
   chest.rotation.x+=(job==='shell'?.51:.14)*hold-.20*second
   upR.rotation.x-=.84*hold
   foR.rotation.x-=1.05*second+.36*hold
   head.rotation.z+=.13*second
   break
 case 'skip':{
   const wind=pulse(t,.5,1.25,1.65,1.97)*w
   const toss=pulse(t,1.61,1.98,2.18,3.1)*w
   chest.rotation.y+=.61*wind-.57*toss
   chest.rotation.x+=.19*toss
   upR.rotation.x+=.72*wind-1.23*toss
   upR.rotation.z-=.64*wind+.52*toss
   foR.rotation.x-=.81*wind+.31*toss
   head.rotation.y-=.34*wind-.32*toss
   head.rotation.x+=.14*hold
   break
 }
 case 'balance':case 'steer':
   chest.rotation.z+=.17*Math.sin(t*2.7)*hold
   upR.rotation.z-=(job==='balance'?1.12:.42)*hold
   upL.rotation.z+=(job==='balance'?1.12:.42)*hold
   if(job==='steer'){
     upR.rotation.x-=1.08*hold+.31*swing
     upL.rotation.x-=1.08*hold-.31*swing
   }
   break
 case 'waveTrain':
   upR.rotation.x-=1.97*hold
   foR.rotation.x-=.63*hold
   foR.rotation.z+=.65*Math.sin(t*8)*hold
   head.rotation.x-=.14*hold
   break
 case 'horizon':
   upR.rotation.x-=1.37*hold
   foR.rotation.x-=1.07*hold
   foR.rotation.z-=.52*hold
   head.rotation.y+=.35*Math.sin(t*1.12)*hold
   break
 case 'beacon':{
   const look=pulse(st.quayTime%39,1,2.5,6,7.9)*w*beaconLevel.value
   head.rotation.x-=.29*look
   head.rotation.y+=.13*Math.sin(st.quayTime*.37)*look
   chest.rotation.x-=.07*look
   break
 }
 case 'breeze':case 'stars':case 'watchTrain':
   head.rotation.x-=.085*hold
   head.rotation.y+=.12*Math.sin(t*1.1)*hold
   chest.rotation.x-=.08*hold
   head.rotation.z+=.095*hold
   if(job==='breeze'&&st.seaGust){
     const lean=hold*ramp(st.seaGust,.31,.86)
     chest.rotation.x+=.095*lean
     head.rotation.z-=.12*lean
     upR.rotation.z-=.18*lean
   }
   if(st.quayWind)chest.rotation.z+=.075*swing
   break
 case 'shrug':case 'tease':case 'admireShell':case 'learn':case 'remind':case 'watchSkip':case 'browse':
   head.rotation.z+=.19*hold
   head.rotation.x+=.23*tug
   chest.rotation.x+=.09*tug
   if(job==='shrug'||job==='remind'){upR.rotation.x-=.68*hold;foR.rotation.x-=1.16*hold}
   break
 }
}
