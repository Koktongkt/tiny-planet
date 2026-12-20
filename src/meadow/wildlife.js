import {BUTTERFLY_SPAN} from '../butterflies.js'
import * as T from 'three'
import {R,height} from '../world.js'
import {actors} from '../world/blockers.js'
import {WIND_COMPASS,WIND_DIR,WIND_SIDE,inField} from '../world/meadowLayout.js'
import {gap,turn,offset,dogPath,smooth} from './animalVisits.js'
import {company,gesture} from './meadowCompany.js'
import {point,shift,critter,step,walk} from './meadowMotion.js'
const {sin,cos,PI,min,max}=Math
const tmp=new T.Object3D(),axis=new T.Vector3()
const ramp=(t,d)=>smooth(t,0,d)
export function wildlife(v,review,models){
 const group=new T.Group(),cast=company(v,review)
 const animals=[[-1.54,-.65],[-1.19,-.49],[-1.34,-.79],[-1.05,-.77],[-1.53,-.38]].map(([x,y],i)=>critter(group,i,x,y))
 const bits=new T.InstancedMesh(new T.SphereGeometry(1,7,5),new T.MeshBasicMaterial(),84)
 bits.frustumCulled=false;group.add(bits)
 const wing=new T.Mesh(new T.SphereGeometry(1,10,8),new T.MeshBasicMaterial({color:0xffb435}))
 const wings=[wing,wing.clone()]
 group.add(...wings)
 const colors=[0xfff3ae,0xffdb97,0xffafa6,0xfffae4].map(x=>new T.Color(x))
 let t=0,event=null,next=16,sequence=0,curiosity=0,focus=point(-1.34,-.6)
 const crest=new T.Vector3()
 const api={group,company:cast,update,gesture,init,dispose,animals,show,cam,gust:0,get event(){return event}}
 function init(){window.meadowLife=api;v.curious=curious;v.join=cast.offer}
 function dispose(){
   end();cast.finish();delete v.curious;delete v.join
   for(const a of animals)actors.remove(a)
   // Only the event particles belong to this mount. The two butterfly
   // wings share geometry and material, and the meadow animals borrow art.
   bits.dispose();bits.geometry.dispose();bits.material.dispose()
   wing.geometry.dispose();wing.material.dispose()
   if(window.meadowLife===api)delete window.meadowLife
 }
 function end(){
   if(event?.s)v.slots.release(event.s,'passenger','rise')
   event=null;api.gust=0
 }
 function start(name){
   end()
   const e={name,time:0,dur:8}
   if(name==='passenger'){
     const s=v.flock.find(o=>o.action==='rest'&&!o.visit)||v.flock.find(o=>!o.visit&&!o.partner&&!o.held&&!o.route.length)
     if(!s||!v.slots.reserve(s,'passenger'))return
     if(s.action!=='rest')v.drive.play(s,'sit');e.s=s;e.from=animals[2].n.clone();e.dur=11
     e.back=shift(s.n,.48,-.32)
   }else if(name==='moon')e.dur=20
   else if(name==='zoom'){
     e.origin=animals[0].n.clone()
     for(const a of animals.slice(0,2))a.goal.copy(a.n)
   }
   event=e
 }
 function curious(D,g,dt,free){
   if(!free||D.forced||v.pip.current||v.job||D.onBike||!D.n||!v.player||v.player.move>.52||D.route)return
   const a=animals[0],d=gap(D.n,a.n)
   if(!review&&!event&&d<1.05&&t>curiosity&&gap(v.player.n,D.n)<2){start('pip');curiosity=t+70}
   if(event?.name!=='pip'||d>1.45)return
   if(!event.path)event.path=dogPath(D.n,offset(a.n,D.n,.31),v.flock,v.player)
   const path=event.path
   if(!path)return
   while(path.length&&gap(path[0],D.n)<.035)path.shift()
   if(path.length&&d>.32)return {target:path[0],face:null,speed:.28}
   g.headTilt=.39*sin(event.time*2.8);g.headPitch=.28;g.tailWag=.66;g.sniff=event.time<3?1:0
   return {face:a.n,target:null,speed:0}
 }
 function cam(n,d=.93,h=.13,b=.08){
   const eye=shift(n,d*sin(b),-d*cos(b))
   window.sheepCamera={cam:eye,ch:height(n)-height(eye)+d*.46+h,look:n,lh:h}
 }
 function show(name){
   if(!review)return
   end();cast.finish();v.pip.stop()
   for(const a of animals){actors.remove(a);a.f.copy(WIND_DIR).negate().projectOnPlane(a.home).normalize().applyAxisAngle(a.home,a.i%2?.54:-.43);a.n.copy(a.home);a.goal.copy(a.n);a.air=0;a.perched=false;a.run=0;a.wait=4}
   focus=point(-1.34,-.6)
   if(['passenger','zoom','moon','gust','pip'].includes(name))start(name)
   else cast.begin(name)
   const c=cast.current
   if(c)focus=c.s?.n||Object.values(c.stops)[0].n
   if(event?.s){
     focus=event.s.n
     event.s.f.copy(WIND_DIR).negate().projectOnPlane(focus).normalize().applyAxisAngle(focus,-.52)
   }
   if(name==='brush'&&c?.s)c.s.f.copy(WIND_DIR).negate().projectOnPlane(c.s.n).normalize()
   if(name==='momo'&&c?.s)c.s.f.copy(WIND_SIDE).projectOnPlane(c.s.n).normalize()
   if(name==='pip'){
     animals[0].f.copy(WIND_SIDE).projectOnPlane(animals[0].n).normalize()
     animals[1].n.copy(shift(animals[0].n,-.46,.32));animals[1].goal.copy(animals[1].n)
   }
   if(name==='moon')focus=WIND_COMPASS.n
   if(name==='pip'&&window.__dog?.n){
     window.__dog.state='follow';window.__dog.route=null;window.__dog.forced=false
     window.__dog.n.copy(shift(animals[0].n,.47,0))
     focus=shift(animals[0].n,.16,0)
   }
   if(name==='rabbits')focus=point(-1.34,-.65)
   if(name==='grain')focus=shift(focus,0,-.22)
   if(name==='momo')focus=shift(focus,.26,0)
   cam(focus,name==='moon'?3.2:name==='zoom'?2.28:name==='kite'?2.67:c?1.38:name==='passenger'?.87:name==='rabbits'?.91:1.12,name==='kite'?.58:c?.name==='grain'?.165:c?.time!==undefined?.195:.136)
 }
 function effects(c,name,u){
   let count=0
   const moon=name==='moon',gust=name==='gust',feed=c?.name==='grain'&&c.time>0
   if(moon||gust||feed){
     const n=moon?WIND_COMPASS.n:feed?(c.joined>c.time+2.2?v.player.n:c.stops['miller girl'].n):review?focus:v.player.n
     const base=R+height(n)
     for(let i=0;i<(moon?84:gust?68:13);i++){
       const f=(i*.618+t*(feed?.73:.32))%1,phase=2.4*i+t*.65
       const x=moon?cos(phase)*(.48+.54*sin(i*4)):feed?.19*sin(7*i)*f:sin(i*4)*1.2
       const z=moon?sin(phase)*(.47+.46*sin(i*4)):feed?-.12-.33*f:(f-.5)*3.5
       const y=moon?.48+.31*sin(t*1.27+i):feed?.23*(1-f)+.06*sin(f*PI):.2+.39*sin(f*PI)+.13*cos(i)
       tmp.position.copy(n).multiplyScalar(base+y).addScaledVector(WIND_DIR,z).addScaledVector(WIND_SIDE,x)
       const r=moon?.012*(1+.63*sin(i+t*4))*min(1,u,20-u):feed?.008:.015*api.gust
       tmp.scale.set(r,r*(gust?.37:1),r*(gust?1.48:1));tmp.rotation.set(phase,phase*2,phase*3)
       tmp.updateMatrix();bits.setMatrixAt(count,tmp.matrix);bits.setColorAt(count++,colors[moon?0:feed?1:i%4])
     }
   }
   bits.count=count;bits.instanceMatrix.needsUpdate=true
   if(count)bits.instanceColor.needsUpdate=true
   for(let i=0;i<2;i++){
     const o=wings[i];o.visible=c?.name==='butterfly'&&c.time>2
     if(o.visible){
       const n=c.stops['basket girl'].at
       o.position.copy(n).multiplyScalar(R+height(n)+.31+.09*sin(t*3)).addScaledVector(WIND_SIDE,.13*sin(t*2)+(i?1:-1)*BUTTERFLY_SPAN*.25)
       o.scale.set(BUTTERFLY_SPAN*.25,BUTTERFLY_SPAN*.27,.003);o.rotation.set(t*.63,(i?1:-1)*sin(22*t),t)
     }
   }
 }
 function update(dt,hour,rain){
   if(!v.player)return
   t+=dt
   const active=!rain && (review||inField(v.player.n,.24))
   group.visible=active
   cast.tick(dt,hour,rain||!active)
   if(!active){api.gust=0;if(event)end();if(api.lastActive)for(const a of animals)actors.remove(a);api.lastActive=false;return}
   api.lastActive=true
   const night=hour<6||hour>=19
   if(!review&&!event&&!rain&&t>=next&&gap(v.player.n,night?WIND_COMPASS.n:animals[0].home)<4.5){
     next=t+38+13*sin(t)
     start(hour<6||hour>=19?'moon':['passenger','zoom','gust'][sequence++%3])
   }
   if(event&&((event.time+=dt)>event.dur||rain&&!review))end()
   const name=event?.name,u=event?.time||0,c=cast.current
   api.gust=name==='gust'?ramp(u,1)*ramp(8-u,2):0
   effects(c,name,u)
   for(const a of animals){
     const {i,n,f,rabbit}=a
     const player=v.player.n,d=gap(player,n)
     let tilt=0,food=false,walking=false,hide=false,flight=0
     a.perched=false
     if(name==='passenger'&&i===2){
       const {s,from,back}=event
       if(s.action==='sit'){s.elapsed=u;if(u>=1.3)v.drive.play(s,'rest')}
       const land=ramp(u-1,2.5),leave=ramp(u-8,2.6),ride=land-leave
       n.copy(from).lerp(s.n,land).lerp(back,leave).normalize()
       a.air=ride*.237+.34*sin(PI*ride)
       a.perched=ride>.996&&!!models
       f.copy(s.f).applyAxisAngle(n,-.63)
       tilt=sin(t*3)
     }else if(name==='pip'&&!i&&window.__dog?.n){
       turn(n,f,window.__dog.n,dt);tilt=-sin(u*2.8-.6)
     }else if(name==='zoom'&&rabbit){
       const phase=max(0,u-i*.53)
       if(phase>0){
         const p=phase*2.3
         a.goal.copy(event.origin).addScaledVector(WIND_SIDE,(phase<5.6?.57*sin(p):.19+(phase-5.6)*.54)/R).addScaledVector(WIND_DIR,(phase<5.6?.31*(1-cos(p)):.12+(phase-5.6)*.38)/R).normalize()
         walking=walk(a,a.goal,dt,1.24);hide=phase>6.3
       }
     }else if(!rabbit&&c?.name==='grain'&&c.time>6){
       const leader=c.stops['miller girl'].n
       a.goal.copy(leader).addScaledVector(WIND_DIR,-(.21+(i%2)*.11)/R).addScaledVector(WIND_SIDE,(-.15*(i-2)-.07)/R).normalize()
       a.air=T.MathUtils.damp(a.air,0,9,dt)
       if(gap(n,a.goal)>.035)walking=walk(a,a.goal,dt,.29)
       else {turn(n,f,leader,dt);tilt=.65*sin(4*t+i)}
     }else if(!rabbit&&(name==='gust'||rain||d<.29||(c?.name==='grain'&&c.time>0))){
       const grain=c?.name==='grain'&&c.time>0
       if(grain){
         a.goal.copy(c.stops['miller girl'].n).addScaledVector(WIND_DIR,(-.31-.09*(i%2))/R).addScaledVector(WIND_SIDE,(i-3)*.15/R).normalize()
         food=true;if(gap(a.goal,n)<.05)turn(n,f,c.stops['miller girl'].n,dt)
       }else if(a.air<.01)a.goal.copy(n).addScaledVector(WIND_DIR,.077).addScaledVector(WIND_SIDE,(i-3)*.044).normalize()
       const dist=gap(n,a.goal)
       if(dist>.025){
         flight=grain?min(.34,dist*1.9):.49+.09*sin(4*t+i)
         turn(n,f,a.goal,dt*2)
         if(a.air>.13||dist<.09)n.lerp(a.goal,min(1,dt*1.35/dist)).normalize()
       }else if(!grain)flight=.41+.07*sin(t*3+i)
       a.air=T.MathUtils.damp(a.air,flight,9,dt)
     }else if(!rabbit&&a.air>.012&&gap(n,a.home)>.024){
       turn(n,f,a.home,dt*1.6)
       n.lerp(a.home,min(1,dt*.85/gap(n,a.home))).normalize()
       a.air=T.MathUtils.damp(a.air,min(.39,gap(n,a.home)*1.7+.04),8,dt)
       a.goal.copy(a.home)
     }else{
       a.air=T.MathUtils.damp(a.air,0,8,dt)
       if(rabbit&&c?.name==='discover')a.goal.copy(a.home)
       else if(d<.42&&rabbit)a.goal.copy(n).addScaledVector(axis.copy(n).sub(player).normalize(),.058).normalize()
       else if((a.wait-=dt)<0){
         a.wait=3.7+1.6*sin(t+i)
         a.goal.copy(a.home).addScaledVector(WIND_SIDE,.032*cos(t+i)).addScaledVector(WIND_DIR,.027*sin(t*2+i)).normalize()
       }
       if(gap(n,a.goal)>.025)walking=walk(a,a.goal,dt,rabbit?.45:.21)
       if(!walking&&d<.85){turn(n,f,player,dt);tilt=.69*sin(t*2)}
       if(!walking&&rabbit&&i===1)food=sin(t)>.2
     }
     step(a,t,dt,walking,tilt,food,hide)
     if(a.perched){
       // Follow the animated coat, including compression, terrain pitch and breathing.
       const sheep=models[event.s.i],coat=sheep.getObjectByName('coat')
       crest.set(0,.15,-.012)
       for(let o=coat;o&&o!==sheep.parent;o=o.parent){
         o.updateMatrix();crest.applyMatrix4(o.matrix)
       }
       a.model.position.copy(crest)
     }
     if(!review&&gap(n,player)>5.5)a.model.visible=false
     else a.model.visible=true
   }
 }
 return api
}
