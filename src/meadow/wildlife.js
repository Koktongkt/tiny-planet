import {BUTTERFLY_SPAN} from '../butterflies.js'
import * as T from 'three'
import {R,height} from '../world.js'
import {actors} from '../world/blockers.js'
import {WIND_COMPASS,WIND_DIR,WIND_SIDE,inField} from '../world/meadowLayout.js'
import {gap,turn,offset,dogPath,smooth} from './animalVisits.js'
import {company,gesture} from './meadowCompany.js'
import {point,shift,critter,step,walk,level} from './meadowMotion.js'
import {MEADOW_HOMES,nearest,goodSpot} from './meadowHomes.js'
import {makeHabit,rabbitHabit,birdHabit,flyTo,fly,blow} from './meadowHabits.js'
const {sin,cos,PI,min,max}=Math
const tmp=new T.Object3D(),axis=new T.Vector3()
const ramp=(t,d)=>smooth(t,0,d)
export function wildlife(v,review,models){
 const group=new T.Group(),cast=company(v,review)
 // five rabbits and six songbirds, each at home in its own part of the meadow
 const animals=MEADOW_HOMES.map((home,i)=>{const a=critter(group,home.kind==='rabbit'?i%2:2,...home.at,i);makeHabit(a,home);return a})
 const [bold]=animals,rabbits=animals.filter(a=>a.rabbit),birds=animals.filter(a=>!a.rabbit)
 const reachable=[],GRASS=[4,5,6,7,8]
 const bits=new T.InstancedMesh(new T.SphereGeometry(1,7,5),new T.MeshBasicMaterial(),84)
 bits.frustumCulled=false;group.add(bits)
 const wing=new T.Mesh(new T.SphereGeometry(1,10,8),new T.MeshBasicMaterial({color:0xffb435}))
 const wings=[wing,wing.clone()]
 group.add(...wings)
 const colors=[0xfff3ae,0xffdb97,0xffafa6,0xfffae4].map(x=>new T.Color(x))
 let t=0,event=null,next=16,sequence=0,curiosity=0,focus=point(-1.34,-.6)
 const crest=new T.Vector3(),e0=new T.Vector3(),aimed=new T.Vector3()
 const CALM=new Set(['idle','look','eat','walk','rest','sit','sleep','rise','greet','bleat'])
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
   // cut short on a sheep: back to the grass it came from
   const a=event?.rider
   if(a&&(a.riding||event.phase==='on')){a.riding=a.perched=false;a.flight=null;a.lift=a.air=0;a.n.copy(event.from);a.goal.copy(a.n)}
   else if(a?.flight&&event.phase==='in')flyTo(a,event.from)
   event=null;api.gust=0
 }
 function start(name){
   end()
   const e={name,time:0,dur:8,to:new T.Vector3()}
   if(name==='passenger'){
     // whichever songbird is close by takes the ride, on the calm sheep nearest to her. The sheep does as it likes
     const near=v.flock.filter(o=>CALM.has(o.action)&&!o.visit&&!o.partner).sort((p,q)=>gap(p.n,v.player.n)-gap(q.n,v.player.n))
     for(const s of near){
       const rider=nearest(birds,false,s.n,4,a=>!a.flight&&gap(a.home,s.n)<4)||review&&birds[2]
       if(rider){e.s=s;e.rider=rider;break}
     }
     if(!e.s)return
     const a=e.rider,back=crestOf(e.s)
     e.from=a.lift>0?a.home.clone():a.n.clone();e.phase='in';e.stay=11+9*a.rng();e.dur=50
     flyTo(a,e.to.copy(crest).normalize(),back,.3)
   }else if(name==='moon')e.dur=20
   else if(name==='zoom'){
     // a chase needs two rabbits that are already together
     const pair=closePair()
     if(!pair)return
     e.pair=pair;e.origin=pair[0].n.clone()
     for(const a of pair){a.goal.copy(a.n);a.route.length=0;a.mood='graze'}
   }else if(name==='pip'){
     e.who=window.__dog?.n&&nearest(rabbits,true,window.__dog.n,1.2)||bold
     e.who.route.length=0
   }
   event=e
 }
 // the top of a sheep's back as it is drawn now, in `crest`. Returns its height over the grass
 function crestOf(s){
   const sheep=models?.[s.i],coat=sheep?.getObjectByName('coat')
   if(!coat||sheep.position.lengthSq()<1)crest.copy(s.n).multiplyScalar(R+height(s.n)+.24)
   else{
     // Follow the animated coat, including compression, terrain pitch and breathing.
     crest.set(0,.15,-.012)
     for(let o=coat;o&&o!==sheep.parent;o=o.parent){o.updateMatrix();crest.applyMatrix4(o.matrix)}
   }
   return crest.length()-R-height(e0.copy(crest).normalize())
 }
 // a bird comes down on a sheep's back, sits, pecks at the wool and looks about while the sheep walks on, then leaves
 function ride(a,dt){
   const e=event,{s}=e,top=crestOf(s)
   if(e.phase==='in'){
     if(a.flight){a.flight.to.copy(crest).normalize();a.flight.l1=top;fly(a,dt)}
     if(!a.flight){e.phase='on';e.on=0;e.turn=-.63}
   }
   if(e.phase==='on'){
     e.on+=dt;a.riding=a.perched=true;a.lift=top;a.air=0;a.n.copy(e0)
     if(e.on>(e.next||=4)){e.next+=3+3*a.rng();e.turn=(a.rng()-.5)*3.6}
     turn(a.n,a.f,aimed.copy(s.f).applyAxisAngle(a.n,e.turn).add(a.n),dt);level(a)
     if(e.on>e.stay||gap(a.n,a.home)>4.5||!CALM.has(s.action)||v.job?.s===s||cast.tending(s)){
       e.phase='off';a.riding=false
       let to=null
       for(let k=0;k<12&&!to;k++){const n=shift(s.n,(a.rng()-.5)*1.8,(a.rng()-.5)*1.8);if(gap(n,s.n)>.5&&gap(n,a.home)<3&&goodSpot(n,a))to=n}
       flyTo(a,to||e.from,0,.3)
     }
   }else if(e.phase==='off'){
     if(a.flight)fly(a,dt)
     if(!a.flight){event=null;a.left=3+3*a.rng();a.goal.copy(a.n)}
   }
 }
 function closePair(){
   let best=null,least=1.3
   for(const a of rabbits)for(const b of rabbits)if(a.i<b.i&&(review||gap(a.n,v.player.n)<4.5)){const d=gap(a.n,b.n);if(d<least){least=d;best=[a,b]}}
   return best
 }
 function curious(D,g,dt,free){
   if(!free||D.forced||v.pip.current||v.job||D.onBike||!D.n||!v.player||v.player.move>.52||D.route)return
   const a=event?.who||nearest(rabbits,true,D.n,1.05)
   if(!a)return
   const d=gap(D.n,a.n)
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
   for(const a of animals){actors.remove(a);a.f.copy(WIND_DIR).negate().projectOnPlane(a.home).normalize().applyAxisAngle(a.home,a.i%2?.54:-.43);a.n.copy(a.home);a.goal.copy(a.n);a.air=a.lift=a.away=0;a.flight=a.guest=a.gust=null;a.riding=false;a.route.length=0;a.perched=false;a.run=0;a.mood='graze';a.left=4}
   // the studio stages its scenes round the bold rabbit, so a friend is over for the chase
   if(name==='zoom'||name==='pip'||name==='rabbits'){const b=rabbits[1];b.n.copy(shift(bold.home,.35,.11));b.goal.copy(b.n)}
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
     bold.f.copy(WIND_SIDE).projectOnPlane(bold.n).normalize()
     rabbits[1].n.copy(shift(bold.n,-.46,.32));rabbits[1].goal.copy(rabbits[1].n)
   }
   if(name==='moon')focus=WIND_COMPASS.n
   if(name==='pip'&&window.__dog?.n){
     window.__dog.state='follow';window.__dog.route=null;window.__dog.forced=false
     window.__dog.n.copy(shift(bold.n,.47,0))
     focus=shift(bold.n,.16,0)
   }
   if(name==='rabbits')focus=point(-1.34,-.65)
   if(name==='grain')focus=shift(focus,0,-.22)
   if(name==='momo')focus=shift(focus,.26,0)
   cam(focus,name==='moon'?3.2:name==='zoom'?2.28:name==='kite'?2.67:c?1.38:name==='passenger'?.87:name==='rabbits'?.91:1.12,name==='kite'?.58:c?.name==='grain'?.165:c?.time!==undefined?.195:.136)
 }
 function effects(c,b,name,u){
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
     const o=wings[i];o.visible=b?.time>2
     if(o.visible){
       const n=b.stops['basket girl'].at
       o.position.copy(n).multiplyScalar(R+height(n)+.31+.09*sin(t*3)).addScaledVector(WIND_SIDE,.13*sin(t*2)+(i?1:-1)*BUTTERFLY_SPAN*.25)
       o.scale.set(BUTTERFLY_SPAN*.25,BUTTERFLY_SPAN*.27,.003);o.rotation.set(t*.63,(i?1:-1)*sin(22*t),t)
     }
   }
 }
 function update(dt,hour,rain,now){
   if(!v.player)return
   t+=dt
   const active=!rain && (review||inField(v.player.n,.24))
   group.visible=active
   cast.tick(dt,hour,rain,active,now)
   if(!active){api.gust=0;if(event)end();if(api.lastActive)for(const a of animals){actors.remove(a);a.slot=undefined}api.lastActive=false;return}
   api.lastActive=true
   const night=hour<6||hour>=19
   if(!review&&!event&&!rain&&t>=next&&(night?gap(v.player.n,WIND_COMPASS.n)<4.5:animals.some(a=>gap(v.player.n,a.n)<4.5))){
     next=t+38+13*sin(t)
     // the next moment in turn that somebody nearby can take part in
     if(night)start('moon');else for(let k=0;k<3&&!event;k++)start(['passenger','zoom','gust'][sequence++%3])
   }
   if(event&&((event.time+=dt)>event.dur||rain&&!review))end()
   const name=event?.name,u=event?.time||0,c=cast.turn
   api.gust=name==='gust'?ramp(u,1)*ramp(8-u,2):0
   effects(c,cast.guest('butterfly'),name,u)
   // the five grounded animals nearest to her part the grass (MeadowField.jsx keeps five places for them)
   reachable.length=0
   for(const a of animals){a.slot=undefined;a.range=gap(a.n,v.player.n);if(a.range<5.5&&a.air<.01&&!a.perched)reachable.push(a)}
   reachable.sort((x,y)=>x.range-y.range)
   for(const k of GRASS){const a=reachable[k-4];if(a)a.slot=k;else window.flockGrass?.[k]?.set(0,0,0)}
   for(const a of animals){
     const {i,n,f,rabbit}=a,player=v.player.n,d=a.range
     // out of sight each keeps its place and its plans
     if(!review&&d>7){if(a.model.visible){a.model.visible=false;actors.remove(a)}continue}
     let tilt=0,food=false,walking=false,hide=false
     if(name==='passenger'&&a===event?.rider){
       ride(a,dt)
       food=a.riding&&sin(event.on*.7+i)>.2
     }else if(name==='pip'&&a===event.who&&window.__dog?.n){
       a.mood='watch';turn(n,f,window.__dog.n,dt);tilt=-sin(u*2.8-.6)
     }else if(name==='zoom'&&event.pair.includes(a)){
       const phase=max(0,u-event.pair.indexOf(a)*.53)
       a.mood='graze'
       if(phase>0){
         const p=phase*2.3
         a.goal.copy(event.origin).addScaledVector(WIND_SIDE,(phase<5.6?.57*sin(p):.19+(phase-5.6)*.54)/R).addScaledVector(WIND_DIR,(phase<5.6?.31*(1-cos(p)):.12+(phase-5.6)*.38)/R).normalize()
         walking=walk(a,a.goal,dt,1.24);hide=phase>6.3
       }
     }else if(!rabbit&&c?.name==='grain'&&c.time>0&&(a.fed===c||gap(n,c.stops['miller girl'].n)<4)){
       // birds within reach come down for the grain, then follow her a little way
       const leader=c.stops['miller girl'].n,k=birds.indexOf(a);a.riding=false
       if(a.fed!==c){a.fed=c;flyTo(a,shift(leader,(k-2.5)*.14,-.31-.09*(k%2)))}
       if(a.flight){fly(a,dt)}
       else if(c.time>6){
         a.goal.copy(leader).addScaledVector(WIND_DIR,-(.21+(k%2)*.11)/R).addScaledVector(WIND_SIDE,(-.15*(k-2)-.07)/R).normalize()
         if(gap(n,a.goal)>.035)walking=walk(a,a.goal,dt,.29);else{turn(n,f,leader,dt);tilt=.65*sin(4*t+i)}
       }else{food=true;turn(n,f,leader,dt)}
       a.left=2+k*.6
     }else{
       a.riding=false
       if(a.fed&&a.fed!==c)a.fed=null
       if(rabbit){
         a.air=0
         // the siblings watch whichever rabbit lives by their spot: it stays at home for them
         if(a===bold&&cast.guest('discover')){a.route.length=0;a.mood='graze';a.left=2;if(gap(n,a.home)>.05)walking=walk(a,a.home,dt,.45)}
         else walking=rabbitHabit(a,player,animals,dt)
         food=!walking&&a.mood==='graze'&&d>=.85
         if(!walking&&(a.mood==='watch'||d<.85&&a.mood==='graze')){if(d<1.6)turn(n,f,player,dt);tilt=.69*sin(t*2+i)}
       }else{
         // the wind takes them one after another and sets them down further along
         if(name==='gust'&&a.gust!==event&&!a.flight&&u<5&&u>.5+(i*.618%1)*1.8){a.gust=event;blow(a)}
         if(a.flight)fly(a,dt)
         else{
           walking=birdHabit(a,player,animals,dt)
           if(!walking&&d<.85){turn(n,f,player,dt);tilt=.69*sin(t*2)}
           else food=!walking&&!a.perched&&sin(t*1.3+i)>-.45 // the same pecking as the forest's
         }
       }
     }
     step(a,t,dt,walking,tilt,food,hide)
     const sound=hide||night||d>3.5?null:rabbit?(food?'graze':null):a.flight?'wing':a.perched?'song':null
     if(sound&&sound!==a.sound){
       const flock=sound==='wing'&&(name==='gust'&&a.gust===event?event:a.fed&&a.fed===c?c:null)
       if(!flock?.wingsHeard){
         const played=globalThis.__tpAudio?.foley?.(sound,n,a,()=>a.sound===sound&&group.visible)
         if(played&&flock)flock.wingsHeard=true
       }
     }
     a.sound=sound
     if(a.riding){crestOf(event.s);a.model.position.copy(crest)}
     else if(a.lift>0&&!a.flight){actors.remove(a);a.model.position.addScaledVector(n,a.lift)} // on its lookout
     a.model.visible=review||d<=5.5
   }
 }
 return api
}
