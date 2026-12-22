import {Vector3, Quaternion} from 'three'
const aim=new Vector3(),pole=new Vector3(),upper=new Vector3(),lower=new Vector3()
const rest=new Vector3(),qArm=new Quaternion(),qElbow=new Quaternion()
// Analytic two-link reach in chest coordinates for the approved fitted player.
// Keep elbows on their own side and blend out before locomotion takes over.
export function reach(B,side,x,y,z,k){
  const u=B['up'+side],f=B['fo'+side],sign=side==='L'?-1:1
  const a=f.position.length()
  rest.copy(f.position).normalize().multiplyScalar(.04*.92+.013*1.4);rest.z+=.004
  const b=rest.length()
  aim.set(x,y,z).sub(u.position)
  const d=Math.min(a+b-.0001,Math.max(Math.abs(a-b)+.0001,aim.length()))
  aim.normalize()
  pole.set(sign*.85,-.8,z>0?-.28:.14)
  pole.addScaledVector(aim,-pole.dot(aim)).normalize()
  const along=(d*d+a*a-b*b)/(2*d)
  upper.copy(aim).multiplyScalar(along).addScaledVector(pole,Math.sqrt(Math.max(0,a*a-along*along)))
  lower.copy(aim).multiplyScalar(d).sub(upper)
  qArm.setFromUnitVectors(pole.copy(f.position).normalize(),upper.normalize())
  u.quaternion.slerp(qArm,k)
  lower.applyQuaternion(qArm.invert())
  qElbow.setFromUnitVectors(rest.normalize(),lower.normalize())
  f.quaternion.slerp(qElbow,k)
}
// Player-only optional gestures. The traveller owns translation and collisions.
export const plays=[
 ['brake','Little brake',.72],['skid','Playful skid',1.13],
 ['curious','Curious glance',2.1],['strap','Satchel adjustment',2.56],
 ['sky','Looking upward',2.6],['hum','Humming stroll',3.3],['steps','Watching her steps',2.3],
 ['skip','Happy skip',1.22],['plane','Airplane arms',2.85],['hold','Holding satchel',2.5],
 ['hop','Excited little hop',.91],['pip','Looking back for Pip',1.85],['wind','Wind resistance',2.55]
]
const clamp=x=>Math.min(1,Math.max(0,x))
const ease=x=>{x=clamp(x);return x*x*(3-2*x)}
const windowed=(t,a,b,c,d)=>ease((t-a)/(b-a))*(1-ease((t-c)/(d-c)))
const arc=(t,a,b)=>{const u=clamp((t-a)/(b-a));return 4*u*(1-u)}
const mix=(x,y,k)=>x+(y-x)*k
const tau=Math.PI*2
export function opportunity(rng=Math.random){
 let rest=0,run=0,walk=0,next=10+rng()*8,wait=0,last='',previous=0,serial=-1
 const cue={id:'',time:0,side:1,duration:0,force:1,fade:1,surface:'dirt'}
 function begin(i,s){
   const [id,,duration]=plays[i]
   cue.original=s.originalBag;cue.id=last=id;cue.duration=duration;cue.time=0;cue.fade=1
   cue.entry=Math.min(.83,Math.abs(s.travelSpeed??.8));cue.side=i<2?(Math.sin(s.phase)<0?-1:1):s.lookSide||1
   cue.force=clamp(previous/1.25)||1;cue.surface=s.surface||'dirt'
 }
 const pool=[]
 return (s,L,dt)=>{
   const speed=s.groundSpeed??s.v??0
   rest=Math.max(0,rest-dt);wait=Math.max(0,wait-dt)
   const busy=!s.footFrame||s.talking||s.cartGrips||s.collision||L.ww>.05||s.act||s.air>.002||s.fishing||s.furniture?.k>.001||s.carryYarn||s.greeting||s.meadowMoment||s.blockPlay||L.waveU<1.9||L.dodgeU<.7
   const preview=s.audition
   if(preview && preview.serial!==serial){
     serial=preview.serial;cue.id='';run=walk=previous=0
   }
   if(busy||s.cancelPlay){
     cue.id='';run=walk=previous=0;return null
   }
   const running=speed>1.03, walking=speed>.35&&speed<=1.03
   if(cue.id){
     cue.time+=dt
     const stopping=cue.id==='brake'||cue.id==='skid'
     if(stopping && s.intent>.05)cue.id=''
     else if(!preview && !stopping && (!s.intent||Math.abs(s.turn)>4||running!==cue.running||cue.fade<1))
       cue.fade=Math.max(0,cue.fade-dt*7)
     if(cue.time>=cue.duration||cue.fade<=0)cue.id=''
   }
   if(preview){
     if(preview.trigger){begin(preview.index,s);preview.trigger=false}
   }else{
     const stop=previous>1.03&&!s.intent
     if(stop&&run>=5 && !rest && s.safePlay?.() && rng()<.2){
       const n=rng();begin(n<.55/.9?0:1,s);rest=25+15*rng();wait=6
     }
     run=running&&s.intent?run+dt:0
     walk=walking&&s.intent?walk+dt:0
     if(!cue.id&&!wait&&(walk>2||run>2)&&Math.abs(s.turn)<1.3){
       next-=dt*(running?.56:1)
       if(next<=0){
         pool.length=0
         if(walking){
           pool.push(2,3,4,5)
           if(s.bridge||s.uneven)pool.push(6)
           if(s.fine&&L.mood==='happy'&&s.safePlay?.())pool.push(7)
         }else{
           pool.push(9)
           if(s.openGrass&&s.fine)pool.push(8)
           if(s.fine&&L.mood==='happy'&&s.safePlay?.())pool.push(10)
           if(s.pipBehind)pool.push(11)
           if(s.gust)pool.push(12)
         }
         const i=pool[Math.floor(rng()*pool.length)]
         if(plays[i][0]!==last){begin(i,s);cue.running=running}
         next=10+rng()*12
       }
     }
   }
   previous=speed
   return cue.id?cue:null
 }
}

// Keep planted soles under the contact solver for every travelling gesture.
// The frame after release inherits the actual speed. Integrate a falling
// velocity curve over each simulation tick so the two contacts line up.
export const brakeTime=.55
export function remaining(c,t){
  return c.entry*brakeTime/3*clamp(1-t/brakeTime)**3
}
export function brakeSpeed(c,dt){
  return dt>0?(remaining(c,c.time)-remaining(c,c.time+dt))/dt:0
}
function stopPose(B,L,c,t,k){
 const quick=c.id==='brake'
 const slide=windowed(t,0,.12,.25,.54)*k*c.force
 const catchUp=windowed(t,.27,.48,.61,.94)*k
 const lead=c.side<0?'L':'R',trail=lead==='L'?'R':'L'
 const lean=-(quick?.16:.23)*slide+(quick?.14:.18)*catchUp
 B.chest.rotation.x+=lean;B.head.rotation.x-=lean*.64
 B.head.rotation.z+=c.side*.06*catchUp
 for(const leg of [lead,trail]){
   if(quick){
     const front=leg===lead
     const bend=(front?.12:.69)*slide+.18*catchUp
     const thigh=(front?-.55:.20)*slide-.09*catchUp
     const th=B['th'+leg],sn=B['sh'+leg+'n'],ft=B['ft'+leg]
     th.rotation.x=thigh+th.rotation.x*(1-k)
     sn.rotation.x=bend+sn.rotation.x*(1-k)
     ft.rotation.x=-(thigh+bend)+(front?-.32:.22)*slide+ft.rotation.x*(1-k)
   }
   const sign=leg==='L'?-1:1,arm=B['up'+leg],elbow=B['fo'+leg]
   arm.rotation.z+=sign*((quick?.42:.91)*slide+.43*catchUp)
   arm.rotation.x+=.42*slide-.23*catchUp
   elbow.rotation.x-=.3*slide+.36*catchUp
 }
 L.dust=slide>.23&&c.time<.32
 L.dustSide=quick||c.time>.205?lead:trail;L.playSurface=c.surface
 if(k>.25)L.mood=quick||t>.64?'happy':'excited'
}
export function animatePlay(B,L,c,amount=1){
 L.dustSide='L';L.playSurface='dirt'
 if(!c)return
 const t=clamp(c.time/c.duration),s=c.side,w=Math.sin(t*tau),id=c.id
 const stop=id==='brake'||id==='skid'
 const k=windowed(t,0,stop?.09:.2,stop?.89:.77,1)*amount*c.fade
 if(stop){stopPose(B,L,c,t,k);return}
 const head=B.head.rotation,chest=B.chest.rotation
 const arm=(side,x,z,e,weight=k)=>{
   const u=B['up'+side].rotation,f=B['fo'+side].rotation
   u.x=mix(u.x,x,weight);u.z=mix(u.z,(side==='L'?-1:1)*z,weight)
   f.x=mix(f.x,e,weight)
 }
 const both=(x,z,e)=>{arm('L',x,z,e);arm('R',x,z,e)}
 const eyes=(x,y)=>{L.gx=mix(L.gx,x,k);L.gy=mix(L.gy,y,k)}
 switch(id){
 case 'curious':
   eyes(.93*s,-.1);head.y+=.65*s*k;head.z-=.16*s*k;chest.y+=.19*s*k;head.x+=.12*k;break
 case 'strap':{
   const pull=arc(t,.27,.51)+.6*arc(t,.52,.72)
   if(c.original)reach(B,'R',.046,-.007+.019*pull,.063,k)
   head.y+=.28*k;head.x+=.24*k;chest.z-=.095*k*pull;eyes(.5,-.55);break}
 case 'sky':
   head.x-=.54*k;head.y+=.36*w*k;chest.x-=.16*k;eyes(.48*w,.84);break
 case 'hum':{
   const rhythm=Math.sin(t*tau*2.6)
   head.z+=.145*rhythm*k;chest.z-=.09*rhythm*k;head.x-=.11*k
   both(.32,.18,-.34);L.squint=Math.max(L.squint,.72*k)
   if(k>.6)L.mood='excited';break}
 case 'steps':
   head.x+=.43*k;head.y+=.23*Math.sin(t*tau*1.55)*k
   chest.x+=.09*k;eyes(.34*w,-.84);if(k>.4)L.mood='focus';break
 case 'skip':
 case 'hop':{
   const skip=id==='skip'
   const a=skip?arc(t,.12,.42):arc(t,.20,.71),b=skip?arc(t,.51,.84):0
   const lift=a+b,land=skip?arc(t,.42,.50)+arc(t,.84,.96):arc(t,.71,.9)
   B.root.position.y+=((skip?.052:.088)*lift-.009*land)*k
   for(const side of ['L','R']){
     const v=(skip?(side==='L'?a:b):lift)*k
     B['th'+side].rotation.x-=.59*v;B['sh'+side+'n'].rotation.x+=.92*v
     B['ft'+side].rotation.x+=.18*v
     arm(side,skip?(side==='L'?a-b:b-a)*.72:-.68,.24+(skip?.49:.94)*lift,-.55)
   }
   chest.x+=.18*land*k;head.x-=.16*lift*k
   if(lift>.18)L.mood='excited';break}
 case 'plane':
   both(.36,1.36,-.11);chest.x+=.16*k;chest.z+=.22*k*w;head.z-=.09*k*w;head.x-=.22*k
   if(k>.35)L.mood='excited';break
 case 'hold':
   if(c.original)reach(B,'R',.069,-.049,.064,k);chest.y+=.13*k;B.upL.rotation.x*=1+.16*k;break
 case 'pip':
   head.y+=.94*s*k;chest.y+=.49*s*k;head.x+=.19*k;head.z-=.11*k*s;eyes(s,-.43)
   if(k>.58)L.mood='happy';break
 case 'wind':
   reach(B,'R',.023,.011,.061,k);chest.x+=.24*k;head.x+=.10*k
   head.z-=.115*k;L.squint=Math.max(L.squint,.64*k);break

 }
}
export function playAccessories(R,L,c,amount){
 if(!c)return
 const t=c.time/c.duration,k=windowed(t,0,.18,.78,1)*amount*c.fade
 if(R.bag&&c.original){
   if(c.id==='strap')R.bag.rotation.x-=.3*arc(t,.26,.59)*k
   if(c.id==='hold')R.bag.rotation.z*=1-.84*k
   if(['brake','skid'].includes(c.id))R.bag.rotation.x-=.49*Math.sin(t*tau)*k
 }
 if(R.scarf && c.id==='wind')R.scarf.rotation.x-=k*(.59+.11*Math.sin(26*t))
}
