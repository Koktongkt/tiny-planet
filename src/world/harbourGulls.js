import { gullWeather } from '../animals/encounters.js'
import {memory} from '../memory/index.js'
import {makeHarbourEvents} from '../npc/harbourEvents.js'
import {Group,Matrix4,Vector3,MathUtils,Mesh,RingGeometry,MeshBasicMaterial,DoubleSide,PlaneGeometry} from 'three'
import {sanctuary,turret} from './tideSanctuary.js'
import {coastalWind,wind} from './wind.js'
import {R,SEA_W,height as terrain} from '../world.js'
import {east,west,coastPosts,beacon} from './harbourPlan.js'
import {swell,waveHeight} from './harbourSwell.js'
import {WATER_DROP} from './shoreSetting.js'
import {SHADOW} from '../props/kit.js'
import {NPCS} from '../talk/state.js'
import {makeGull} from './gull.js'

const smooth=MathUtils.smoothstep
const top=R+east.level+.148
const sea=R+SEA_W-WATER_DROP
const flight=4.2
// Separate lanes keep swimmers clear of moorings. Only one bird can claim a post.
const lane=[.04,.74,1.44]
const perchTime=[18,8,11], swimTime=[7,17,6], circuitTime=[8,10,12]
const followDelay=[.44,0,.8]
const tau=Math.PI*2
// Short, open strips of planking, clear of the lamp, crates and bridge ends.
// Keep landings and toe-offs fixed. Feet move horizontally only during an arc.
const walk=(dock,points)=>({dock,points:points.map(([z,x])=>dock.at(z,x))})
const lighthouse=walk(west,[[.03,.222],[.02,.103],[-.008,-.023],[-.086,-.116],[-.186,-.137]])
const market=walk(east,[[.59,-.289],[.59,-.154],[.64,-.031],[.693,.082],[.748,.156]])
const tackle=walk(east,[[-.48,-.302],[-.465,-.176],[-.434,-.054],[-.412,.076]])
// Use the actual upper rail and turret cap, including the lighthouse scale.
function perch(at,base,offset,y,duration){
 const point=at.n.clone().multiplyScalar(base+y).add(offset)
 return {pad:point.clone().normalize(),radius:point.length(),duration}
}
const ruinPad=perch(sanctuary,sea,sanctuary.n.clone().cross(sanctuary.fwd).multiplyScalar(turret.x),turret.top,8.4)
const railPad=perch(beacon,R+terrain(beacon.n),east.n.clone().projectOnPlane(beacon.n).setLength(.302*.91),1.655*.91,5.5)
// The unlit posts one place back from either fishing tip leave the rod clear.
const fishingPosts=[2,5].map(i=>({pad:coastPosts[i].n,radius:R+(i===2?east:west).level+.148,duration:i===2?4.2:5.4,fishing:true}))
function activeWorker(stage){
 return NPCS.find(o=>o.quayReady?.stage===stage && o.st.quayJob===stage && !o.st.talking && o.obj?.visible)
}
const stops=[lighthouse,market,ruinPad,tackle,railPad,null,lighthouse,market,tackle,ruinPad,railPad,null]
const scratch=new Vector3()
function occupied(n,player,radius){
 if(player&&n.distanceToSquared(player)<(radius/R)**2)return true
 for(const npc of NPCS){
   if(npc.obj?.visible&&scratch.copy(npc.obj.position).normalize().distanceToSquared(n)<(.27/R)**2)return true
 }
 return false
}
function harbourBird(index){
 const {root:bird,pose}=makeGull()
 const root=new Group()
 const ripple=memory.resources.acquire(memory.world,'gull:ripple',()=>new RingGeometry(.95,1,36))
 const shadowPlane=memory.resources.acquire(memory.world,'gull:shadow',()=>new PlaneGeometry(.17,.19))
 const ring=new Mesh(ripple,new MeshBasicMaterial({color:0xdffff9,transparent:true,depthWrite:false,side:DoubleSide}))
 ring.rotation.x=-Math.PI/2
 const shadow=new Mesh(shadowPlane,SHADOW)
 shadow.rotation.x=-Math.PI/2
 root.add(bird,ring,shadow)
 const home=coastPosts[index].n.clone()
 let trail=null,pad=null,duration=flight,retry=false,returnPost=false
 const direction=new Vector3()
 function choose(route,player){
   if(route?.points&&route.points.some(n=>occupied(n,player,.48)))return false
   if(!route&&occupied(coastPosts[index].n,player,.55))return false
   pad=route?.pad?route:null
   duration=pad?.duration??flight
   trail=pad?null:route
   home.copy(pad?pad.pad:trail?trail.points[0]:coastPosts[index].n)
   return true
 }
 const offshore=east.at(lane[index],-1.89)
 const normal=new Vector3(),forward=new Vector3(),side=new Vector3(),basis=new Matrix4()
 const last=new Vector3(),velocity=new Vector3()
 let state=['post','water','solo'][index],time=index===2?3:0
 let clock=index*2.12,sleep=0,turn=0,visit=0
 let wait=index===0?perchTime[0]:swimTime[index]
 function start(next,elapsed=0){
   state=next
   time=elapsed
   if(normal.lengthSq()&&root.parent?.visible&&['solo','flock','out','hop'].includes(next))
     globalThis.__tpAudio?.foley?.(next==='hop'?'wing':'gull',normal,root,()=>state===next&&root.parent?.visible)
 }
 function near(player){
   return pad?.fishing?occupied(home,player,.36):!pad&&occupied(home,player,trail?.44:.55)
 }
 // A fast climb blends into the existing circuit. Keep flying while
 // a hull covers the landing, including when the helm stops there.
 let alert=0
 function avoid(hulls,dt){
   const close=hulls&&(offshore.distanceToSquared(hulls[0])<(.94/R)**2||
     offshore.distanceToSquared(hulls[1])<(.97/R)**2)
   if(close&&state==='water'){
     start('solo')
     if(root.parent?.visible)globalThis.__tpAudio?.foley?.('wing',normal,root,()=>state==='solo'&&root.parent?.visible)
   }
   if(close&&state==='solo'&&time+dt>=circuitTime[index])time-=circuitTime[index]
   alert=MathUtils.clamp(alert+(close?2.6:-.85)*dt,0,1)
 }
 function step(dt,player,dusk,assemble){
   time+=dt
   clock+=dt
   // If a walker arrives during the descent, retrace the route at the same height.
   if(state==='back'&&time>duration*.52&&near(player))start('out',Math.max(0,duration-time))
   let arc=0
   if(state==='hop'){
     const beats=Math.max(0,time-.62)/.79
     const j=Math.min(Math.floor(beats),trail.points.length-2)
     const a=trail.points[j],b=trail.points[j+1]
     const u=Math.min(1,Math.max(0,(beats-j-.29)/.47))
     direction.subVectors(b,a)
     arc=4*u*(1-u)
     home.lerpVectors(a,b,u).normalize()
     if(trail===market && time>=3.52 && time-dt<3.52 && !dusk && !assemble && !near(player)){
       const mio=activeWorker('fishShop')?.st
       if(mio && mio.shopGreeting>2 && mio.quayTime-(mio.shooAt??-100)>75){
         mio.shooAt=mio.quayTime
         wait=4.44;returnPost=true
       }
     }
     if(arc===0&&(near(player)||occupied(b,player,.38)||time>wait||dusk||assemble))start('out')
   }
   const disturbed=near(player)
   const resting=(state==='post'||state==='water')&&dusk&&!disturbed
   sleep=MathUtils.damp(sleep,resting?1:0,5,dt)
   if(state==='post'&&sleep<.05&&(disturbed||assemble||(!dusk&&time>wait))){
     start('out')
   }else if(state==='back'&&time>=duration){
     start(trail?'hop':'post')
     if(pad?.fishing){
       const jiro=activeWorker('seaCast')
       if(jiro && jiro.n.distanceTo(home)*R<1.05)jiro.st.companionAt=jiro.st.quayTime
     }
     if(trail)direction.subVectors(trail.points[1],trail.points[0])
     wait=trail?1.8+.79*(trail.points.length-1)+index*.23:perchTime[index]+3*Math.sin(visit*2.4)
   }else if((state==='out'&&time>=duration)||(state==='solo'&&time>=circuitTime[index])||
            (state==='flock'&&time>=9+index*.32)){
     start('water')
     visit++
     wait=swimTime[index]+2*Math.cos(visit*2.7+index)
     if(returnPost&&choose(null,player)){
       start('back')
       retry=visit%3===1
     }
     returnPost=false
     if(state==='water'&&alert>0)start('solo')
   }
   const crossing=state==='out'||state==='back'
   const group=state==='flock'
   const looping=group||state==='solo'
   const u=crossing?time/duration:looping?time/(group?9+index*.32:circuitTime[index]):0
   const progress=state==='out'?u:state==='back'?1-u:(state==='post'||state==='hop')?0:1
   const p=smooth(progress,0,1)
   const lift=Math.sin(Math.PI*u)
   const wave=waveHeight(offshore,swell)
   const floor=pad?pad.radius:trail?R+trail.dock.level+.001:top
   let height=MathUtils.lerp(floor,sea+wave-.029,p)+lift*((pad?1.13:trail?.94:.64)+.046*index)+arc*.048

   normal.lerpVectors(home,offshore,p).normalize()
   if(looping){
     // A loose V opens over the bay. The middle bird leads, then the outside birds peel off.
     const radius=group?(index===1?.735:.54):.455+.055*index
     const arc=tau*u
     const drift=group?.43:.23+index*.055
     normal.copy(offshore).multiplyScalar(R/offshore.dot(east.n))
       .addScaledVector(east.side,radius*(Math.cos(arc)-1))
       .addScaledVector(east.fwd,drift*Math.sin(arc)*(group||index!==1?1:-1)).normalize()
     height=sea+wave-.029+lift*(group?.68+.11*(index===1):.41+.19*index)
   }
   const evade=looping?alert:state==='out'?alert*smooth(p,.65,1):0
   if(evade>0)height=Math.max(height,sea+wave-.029+.83*evade)
   root.position.copy(normal).multiplyScalar(height)
   let target=0
   if(looping){
     velocity.subVectors(normal,last)
     target=Math.atan2(velocity.dot(east.side),velocity.dot(east.fwd))+Math.PI/2
   }else if(crossing)target=Math.atan2(-east.fwd.dot(home)+east.fwd.dot(offshore),east.side.dot(home)-east.side.dot(offshore))+(state==='back'?Math.PI:0)
   else if(state==='hop')target=Math.atan2(direction.dot(east.fwd),-direction.dot(east.side))
   else if(state==='water')target=.84*Math.sin(clock*(.32+index*.05))+index*.54
   else if(pad){
     direction.copy(pad.fishing?(pad===fishingPosts[0]?east.fwd:west.fwd):pad===ruinPad?sanctuary.fwd:east.n).projectOnPlane(normal).normalize()
     target=Math.atan2(direction.dot(east.fwd),-direction.dot(east.side))
   }else target=.32*Math.sin(clock*.52)
   turn+=Math.atan2(Math.sin(target-turn),Math.cos(target-turn))*(1-Math.exp(-dt*(looping?8:4)))
   last.copy(normal)
   forward.copy(east.side).negate().projectOnPlane(normal).normalize().applyAxisAngle(normal,turn)
   side.crossVectors(normal,forward)
   root.quaternion.setFromRotationMatrix(basis.makeBasis(side,normal,forward))
   const spread=smooth(Math.max(evade,lift),0,looping?.12:.22)
   const beats=1-.9*smooth(lift,.53,.9)
   const flap=spread*(beats*.78*Math.sin((16+index*.73)*clock)-.12)
   const localTime=(time+index*5+6)%(16+index)
   const preen=(state==='post'||state==='water'&&index===0)?(1-sleep)*smooth(localTime,1,1.68)*(1-smooth(localTime,2.4,3.05))*(.94+.06*Math.sin(time*14)):0
   const duck=state==='hop'?smooth(time,wait-.97,wait-.68)*(1-smooth(time,wait-.61,wait-.3)):state==='water'?(1-sleep)*smooth(localTime,4.7,5)*(1-smooth(localTime,5,5.35)):0
   const phase=clock%1.65/1.65
   shadow.visible=state==='hop'
   shadow.position.y=.003-arc*.048
   shadow.scale.setScalar(1-.28*arc)
   ring.visible=p>.97&&lift<.12
   ring.position.y=sea+wave-height+.003
   ring.scale.setScalar(.065+.085*phase)
   ring.material.opacity=.57*(1-phase)*smooth(p,.97,1)*(1-smooth(lift,0,.12))
   bird.rotation.set(0,0,0)
   bird.rotateX(.11*arc-.21*lift*Math.cos(Math.PI*u)+.06*p*Math.sin(clock*2))
   bird.rotateZ(.115*coastalWind.value*Math.sin(wind.time.value*2.1+index)*lift+(looping?-.27:.13*Math.sin(tau*u))*lift+.045*p*Math.cos(clock*2))
   pose(clock,spread,flap,sleep,preen,duck)
 }
 step(0,null,false,false)
 return {root,step,avoid,rippleMaterial:ring.material,start,choose,get perch(){return pad===railPad?"rail":pad===ruinPad?"turret":null},get visitingWest(){return (trail===lighthouse||pad===fishingPosts[1])&&state!=='water'&&state!=='solo'&&state!=='flock'},get state(){return state},get retry(){return retry},clearRetry(){retry=false},get ready(){return state==='water'&&time>=wait}}
}

export function harbourFlock(harbourEvents=makeHarbourEvents()){
 const localCamera=new Vector3(),root=new Group(),birds=[0,1,2].map(harbourBird)
 for(const bird of birds)root.add(bird.root)
 let stop=0,next=1,untilFlock=52,launch=-1,round=0
 function step(delta,player,night,rain,camera,hulls){
   root.worldToLocal(localCamera.copy(camera))
   root.visible=gullWeather(rain) && birds.some(b=>localCamera.distanceToSquared(b.root.position)<81)
   if(!root.visible)return
   const dt=Math.min(delta,.1),dusk=night>.42||rain>.55||harbourEvents.event==='sunset'
   for(const bird of birds)bird.avoid(hulls,dt)
   if(!dusk)untilFlock-=dt
   const assemble=!dusk&&(untilFlock<=0||harbourEvents.event==='gust')
   if(assemble&&launch<0&&birds.every(b=>b.state==='water'))launch=0
   if(launch>=0){
     for(let i=0;i<3;i++)if(launch>=followDelay[i]&&birds[i].state==='water')birds[i].start('flock')
     launch+=dt
     if(launch>1){
       launch=-1
       untilFlock=61+12*Math.sin(++round*2.4)
     }
   }else if(!assemble&&!dusk){
     const free=!birds.some(b=>b.state==='post'||b.state==='hop'||b.state==='back'||b.state==='out')
     for(let i=0;i<3;i++){
       const b=birds[i]
       if(!b.ready)continue
       if(i===next&&free&&untilFlock>flight+5){
         const angler=activeWorker('seaCast')
         const visit=angler && angler.st.quayTime>3 && !angler.st.gullVisit &&
           fishingPosts.find(site=>site.pad.distanceTo(angler.n)*R<1.05 && !occupied(site.pad,player,.38))
         const destination=visit||(b.retry?market:stops[stop%stops.length])
         if(destination===market){
           const mio=activeWorker('fishShop')?.st
           if(mio?.shop?.guest||harbourEvents.event||wind.time.value<(harbourEvents.gullAfter??0)){
             stop++;b.clearRetry();continue
           }
         }
         if(untilFlock<(destination?.duration??flight)+5)continue
         if((destination===lighthouse||destination===fishingPosts[1])&&birds.some(other=>other.state==='solo'))continue
         if(visit)angler.st.gullVisit=true
         else stop++
         if(!b.choose(destination,player))continue
         if(destination===market){
           harbourEvents.begin('gull',wind.time.value)
           harbourEvents.gullAfter=wind.time.value+82
           b.clearRetry()
         }
         b.start('back')
         next=(next+1)%3
         break
       }
       if(i!==next&&untilFlock>circuitTime[i]&&
          !birds.some(other=>other.visitingWest)&&!(stops[stop%stops.length]===lighthouse&&birds[next].ready))b.start('solo')
     }
   }
   if(harbourEvents.event==='sunset'){
     for(const bird of birds)if(bird.state==='water'&&bird.choose(null,player))bird.start('back')
   }
   for(const bird of birds)bird.step(dt,player,dusk,assemble)
 }
 return {root,step,birds,rippleMaterials:birds.map(b=>b.rippleMaterial)}
}
