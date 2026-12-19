import {MathUtils,Vector3} from 'three'
import {reachHand} from '../art/chibi/cartGrip.js'

const smooth=MathUtils.smoothstep
const pulse=(u,a,b,c,d)=>smooth(u,a,b)*(1-smooth(u,c,d))
const tip=new Vector3(),target=new Vector3(),scale=new Vector3()
const liftJobs=new Set(['present','weigh','rod','float','polish','wind','ice','sort'])
export function actionFrame(shop,quiet){
 const {action:name,u}=shop
 const reach=pulse(u,0,.17,.82,1)
 const lift=pulse(u,.17,.37,.63,.82)
 const focus=pulse(u,.28,.43,.56,.68)
 const beat=Math.sin(u*Math.PI*6)
 const stroke=Math.sin(u*Math.PI*8)*(quiet?.2:1)
 return {name,u,reach,lift,focus,beat,stroke}
}
export function shopPose(B,st,S,fish){
 const {name,u,reach,lift,focus,beat,stroke}=actionFrame(st.shop,st.lessMotion)
 const gain=st.lessMotion?.32:1
 const w=(st.actW??1)*reach
 const {head,chest,upR,upL,foR,foL}=B
 const side=fish?1:-1
 const nod=pulse(u,.27,.44,.48,.75)
 if(!w)return
 const k=w*gain
 switch(name){
 case 'air':case 'watch':case 'sunset':
   head.rotation.x-=(name==='air'?.24:.095)*k
   head.rotation.y+=side*.23*beat*k
   chest.rotation.z+=.052*beat*k
   for(const sign of [-1,1]){
     const upper=sign>0?upR:upL,fore=sign>0?foR:foL
     upper.rotation.x+=.69*k;fore.rotation.x-=.31*k
     fore.rotation.z-=sign*.58*k
   }
   return
 case 'apron':
   head.rotation.x+=.29*k
   chest.rotation.x+=.14*k
   upL.rotation.x-=.46*k;upR.rotation.x-=.46*k
   foL.rotation.x-=(.54+.26*stroke)*k;foR.rotation.x-=(.54-.26*stroke)*k
   foR.rotation.z-=(.88+.21*beat)*k;foL.rotation.z+=(.88+.21*beat)*k
   return
 case 'inspect':case 'listen':case 'crab':
   head.rotation.y+=(name==='inspect'?-.92:side*.43)*k
   chest.rotation.y+=(name==='inspect'?-.53:.13*side)*k
   head.rotation.x+=(name==='listen'?.08:.31+.09*beat)*k
   chest.rotation.x+=(name==='crab'?.44:.14)*k
   if(name==='crab'){
     B.root.position.y-=.024*k
     for(const leg of ['L','R']){
       B['th'+leg].rotation.x-=.58*k
       B['sh'+leg+'n'].rotation.x+=1.16*k
       B['ft'+leg].rotation.x-=.58*k
     }
   }
   return
 case 'shade':
   upR.rotation.x-=2.32*k;foR.rotation.x-=.66*k;foR.rotation.z-=.6*k
   head.rotation.y+=.39*k*beat;head.rotation.x+=.24*k
   return
 case 'stretch':
   upR.rotation.z+=2.29*k;upL.rotation.z-=2.29*k
   chest.rotation.x-=.13*k;chest.rotation.z+=.115*k*beat
   head.rotation.x-=.21*k
   return
 }
 if(['welcome','bye','neighbour','talk','call','shoo','gust','cap'].includes(name)){
   const wave=name==='welcome'||name==='bye'||name==='neighbour'
   const brim=name==='cap'||(!fish&&name==='gust')
   const shoo=name==='shoo'
   const call=name==='call'
   const chat=name==='talk'||name==='neighbour'
   const turn=name==='neighbour'?-side*1.03:chat?.15*beat:shoo?-.23:0
   head.rotation.y+=turn*w*gain
   chest.rotation.y+=.38*turn*w*gain
   chest.rotation.x+=w*gain*(wave&&!fish?.25*nod:shoo?.21:.05)
   head.rotation.x+=w*gain*(brim?.46:call?-.17:chat?.13*beat:shoo?.16:.18*nod)
   head.rotation.z+=w*gain*(brim?-.18:fish?.12:-.06)
   const arm=w*gain
   if(brim){
     upR.rotation.x-=arm*(2.51+.08*stroke)
     upR.rotation.z-=.08*arm
     foR.rotation.x-=.36*arm
     foR.rotation.z-=.065*arm
   }else if(name==='gust'){
     chest.rotation.y-=.45*arm
     upL.rotation.x-=.36*arm;foL.rotation.x-=.69*arm
     upL.rotation.z+=.43*arm
     head.rotation.y-=.45*arm
   }else if(call){
     upR.rotation.x-=1.38*arm;foR.rotation.x-=1.22*arm
     foR.rotation.z+=.66*arm
     upL.rotation.x-=1.56*arm;foL.rotation.x-=.88*arm
     foL.rotation.z+=.55*stroke*arm
   }else if(shoo){
     upL.rotation.x-=1.19*arm;foL.rotation.x-=.42*arm
     upR.rotation.x-=(1.52+.27*stroke)*arm
     foR.rotation.x-=.93*arm;foR.rotation.z+=.69*stroke*arm
   }else if(name!=='bye'||fish){
     upR.rotation.x-=(fish?1.61:1.17)*arm
     foR.rotation.x-=(fish?1.02:.91)*arm
     foR.rotation.z+=(fish?.65:.26)*beat*arm
   }
   if(brim||call){
     const mesh=B.root.parent
     const unit=mesh.getWorldScale(scale).y
     foR.localToWorld(tip.subVectors(S.hdR,S.elR))
     if(brim)target.set(.098,.39+.009*stroke,.055)
     else target.set(.041,.344,.107)
     mesh.localToWorld(target.divideScalar(unit))
     reachHand(B,S,'R',tip.lerp(target,arm))
   }
   return
 }
 const looking=name==='rest'
 const show=name==='present'||name==='float'
 const concentration=looking?0:1-(show?.98:liftJobs.has(name)?.38:0)*lift
 head.rotation.x+=w*(.23*concentration+(name==='weigh'?.14*focus:0))
 head.rotation.y+=w*gain*(looking?side*.48*beat:name==='weigh'?.36*lift:name==='wipe'?.2*stroke:.065*beat)
 head.rotation.z+=w*gain*(show?.15*lift:name==='rod'?-.11*lift:.04*beat)
 chest.rotation.x+=w*(looking&&!fish?.28:.17-.105*lift)
 if(looking&&fish)return
 const mesh=B.root.parent,unit=mesh.getWorldScale(scale).y
 for(const hand of ['R','L']){
   const r=hand==='R',sign=r?1:-1
   let x=sign*.069,y=fish?.244:.253,z=.104
   switch(name){
   case 'present':case 'weigh':
     x=sign*.052+(name==='weigh'?.047*lift:0)
     y+=.012+(name==='weigh'?.068:.05)*lift
     z-=.005*lift
     break
   case 'pack':case 'rain':
     x=sign*(.079-.044*lift);z+=.015*lift;y+=.01+.029*lift
     break
   case 'arrange':
     x+=.036*stroke*lift;z+=sign*.013*beat*lift
     y+=.012+.015*lift*(1+sign*beat)
     break
   case 'wipe':if(r){x=.044+.067*stroke*lift;z=.088+.009*beat}break
   case 'ice':if(r){x=.09-.075*lift;y+=.083*lift;z-=.015*lift}break
   case 'point':if(r){x=.073+.042*lift;y+=.037*lift;z+=.016*lift}break
   case 'rod':
     x=sign*.061;y+=.016+(.034+sign*.022*beat)*lift;z-=.005*lift
     break
   case 'tie':
     x=sign*(.041+(.048*focus-.025*(1-focus))*lift)
     y+=(.047+sign*.015*stroke)*lift
     z-=(.032+sign*.014*beat)*lift
     break
   case 'wind':case 'polish':
     x=sign*(.048-.017*lift)
     y+=.014+(.034+(r?.023*stroke:0))*lift
     z-=(.017+(r&&name==='wind'?.02*Math.cos(u*Math.PI*8):0))*lift
     break
   case 'float':case 'sort':
     if(r){x=.077+(name==='sort'?-.098:.014)*lift
       y+=.01+(name==='sort'?.038:.087)*lift;z-=.04*lift}
     else if(name==='sort')x+=.022*stroke*lift
     break
   }
   B['up'+hand].rotation.x-=(.96+.45*lift)*w
   const elbow=B['fo'+hand]
   elbow.rotation.x-=(.46+.39*lift)*w
   elbow.localToWorld(tip.subVectors(S['hd'+hand],S['el'+hand]))
   mesh.localToWorld(target.set(x,y,z).divideScalar(unit))
   reachHand(B,S,hand,tip.lerp(target,w))
 }
}
