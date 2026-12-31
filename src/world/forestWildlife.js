import {Group,Vector3,Matrix4,Quaternion,MathUtils} from 'three'
import {at as nAt,nearNorthWalk,northWalks} from './northWood.js'
import {rootSeat} from './forestStops.js'
import {R,around,height,place} from '../world.js'
import {BLOCKERS,auditSpots,actors,navRoute,legBlocked,insideBlocker} from './blockers.js'
import {forestContact} from './forestContact.js'
import {cover,openPatch} from './forestCover.js'
import {woodAt,nearWalk} from './forestLayout.js'
import {forestSquirrel} from './forestSquirrel.js'
import {critter,step,walk,frame} from '../meadow/meadowMotion.js'
import {STRETCH,TALL} from '../meadow/rabbitMotion.js'
import {mulberry32} from './scatter.js'
import {gap,turn,offset,clear} from '../meadow/animalVisits.js'
import {forestBird} from './forestBirds.js'

const {sin,cos,PI,min,max}=Math
const pet={who:'pet'},room={...pet,grow:.08}
const smooth=x=>MathUtils.smoothstep(x,0,1)
const at=(n,h=0)=>n.clone().multiplyScalar(R+height(n)+h)
// Reserve a short unobstructed return to the same trunk. Never cross a trail.
export function forestSite(tree){
  const {n,s}=tree
  for(let i=0;i<12;i++){
    const a=tree.spin+i*2.4
    const base=around(n,(.16*s+.133)/R,a),end=around(n,(.16*s+.703)/R,a)
    if(nearNorthWalk(end,.16)||nearWalk(end,.16)||insideBlocker(end,room)||legBlocked(base,end,room))continue
    const route=navRoute(base,end,pet)
    if(route.length>1)continue
    const dir=end.clone().projectOnPlane(n).normalize()
    const up=at(n),perch=up.clone().addScaledVector(n,.79*s).addScaledVector(dir,.43*s)
    return {tree,base,end,dir,perch}
  }
}
export function squirrelVisit(site,delay=4,animal=forestSquirrel()){
  const {root,forage,nut}=animal
  const resolveGround=forestContact(.05)
  const group=new Group(),food=nut.clone(),shadow=root.getObjectByName('ground')
  group.add(root,food)
  food.scale.copy(root.scale)
  const {base,end,dir,tree}=site
  const footing=place(end,.014)
  food.quaternion.copy(footing.q)
  food.position.copy(footing.pos).addScaledVector(dir,.046)
  const n=base.clone(),face=dir.clone(),m=new Matrix4(),side=new Vector3(),q=new Quaternion()
  const origin=at(tree.n),normal=tree.n,bark=new Vector3(),along=new Vector3()
  let state='hidden',age=0,wait=delay,level=1,distance=0,stride=0,holding=false,run=0,stop=0
  function enter(next){state=next;age=0
    if(next==='eat'||next==='watch')globalThis.__tpAudio?.foley?.(next==='eat'?'nut':'squirrel',n,animal,()=>state===next)
  }
  function update(dt,t,player,event){
    dt=min(dt,.06)
    const range=gap(player,n)
    const drop=event?.name==='fallingAcorn'&&event.actors.includes(visit)
    if(!drop)age+=dt
    if(state==='hidden'){
      group.visible=false
      wait-=dt
      if(wait>0||range<1.05||range>3.35)return
      enter('descend')
      holding=false;level=1;distance=0;face.copy(dir);stop=0
    }
    group.visible=true
    if(range<.79&&!['escape','climb','turn','reverse'].includes(state))enter(level>0?'reverse':'turn')
    const before=distance,was=level
    if(!drop||range<.79)switch(state){
      case 'reverse':
        if(age>.14)enter('climb')
        break
      case 'descend':
        if(age<.43||age>.79)level=max(0,level-dt*1.18)
        if(!level)enter('watch')
        break
      case 'watch':
        if(age>.78)enter('bound')
        break
      case 'bound':
        distance=min(stop ? .57 : .27,distance+dt*1.06)
        if(distance>=.57)enter('sniff')
        else if(!stop&&distance>=.27){stop=1;enter('watch')}
        break
      case 'sniff':
        if(age>.57){holding=true;enter('eat')}
        break
      case 'eat':
        if(age>4.4)enter('turn')
        break
      case 'turn':
        face.copy(dir).applyAxisAngle(normal,PI*smooth(age/.145))
        if(age>=.145)enter('escape')
        break
      case 'escape':
        distance=max(0,distance-1.8*dt)
        if(distance===0)enter('climb')
        break
      case 'climb':
        level=min(1,level+dt*1.6)
        if(level===1){enter('hidden');wait=34+18*(.5+.5*sin(t));group.visible=false}
        break
    }
    const travelled=Math.abs(before-distance)+Math.abs(was-level)*tree.s
    stride+=travelled*36
    run=MathUtils.damp(run,travelled>0||level>0||state==='sniff'?1:0,23,dt)
    n.copy(base).lerp(end,distance/.57).normalize()
    if(!level){
      resolveGround(n)
      actors.place(animal,n,.05,clear)
    }else actors.remove(animal)
    frame(root,n,face,.002+run*.024*max(0,sin(stride)))
    if(level){
      const f=level*1.26*tree.s,blend=smooth(level/.15)
      along.copy(normal).multiplyScalar(state==='climb'?1:-1)
      if(state==='reverse')along.applyAxisAngle(dir,PI*smooth(age/.14))
      q.setFromRotationMatrix(m.makeBasis(side.crossVectors(dir,along),dir,along))
      root.quaternion.slerp(q,blend)
      root.position.lerp(bark.copy(origin).addScaledVector(normal,f).addScaledVector(dir,(.16-.055*level)*tree.s+.009),blend)
    }
    shadow.visible=!level
    forage(state==='eat'?age:t,stride,run,state==='watch'||range<1.15?1:0,holding)
    if(state==='sniff')root.getObjectByName('head').rotation.x+=.47*smooth(age/.38)
    food.position.copy(footing.pos).addScaledVector(dir,.046)
    if(drop){
      const u=event.u
      const h=u<.48?.77*(1-(u/.48)**2):.09*max(0,sin((u-.48)*21))*(1-u)
      food.position.addScaledVector(end,h)
      root.getObjectByName('head').rotation.x-=.55*min(1,h*3)
    }
    if(visit.listening||visit.noticed){
      const head=root.getObjectByName('head')
      head.rotation.y=visit.noticed?.36:-.29
      head.rotation.x-=.22
    }
    food.visible=!holding
  }
  const visit={group,update,hide(){group.visible=false;actors.remove(animal)},get state(){return state},n,site}
  return visit
}

function callBird(reply,n){
  if(globalThis.__tpAudio?.foley){globalThis.__tpAudio.foley('song',n,n);return}
  const bus=globalThis.__tpAudio,ctx=bus?.ctx
  if(!bus?.sfx||ctx?.state!=='running')return
  const pos=bus.position?.(n,5)
  if(!pos?.gain)return
  const voice=ctx.createOscillator(),gain=ctx.createGain(),t=ctx.currentTime
  voice.frequency.setValueAtTime(reply?2260:1760,t)
  voice.frequency.exponentialRampToValueAtTime(reply?1510:2470,t+.14)
  gain.gain.setValueAtTime(.0001,t)
  gain.gain.exponentialRampToValueAtTime(.018*pos.gain,t+.024)
  gain.gain.exponentialRampToValueAtTime(.0001,t+.17)
  const pan=ctx.createStereoPanner?.()
  voice.connect(gain)
  if(pan){pan.pan.value=pos.pan;gain.connect(pan)}
  ;(pan||gain).connect(bus.wildlife ?? bus.sfx)
  voice.onended=()=>{voice.disconnect();gain.disconnect();pan?.disconnect()}
  voice.start(t);voice.stop(t+.18)
}
// what a rabbit does on arriving somewhere: mostly graze, and now and then something of its own. Seconds each needs.
const HABITS=[[.15,'tall',TALL+.4],[.24,'scratch',2.6],[.35,'wash',3.4],[.47,'rest',7]]
// Give a rabbit's home its open stops, again if the planting has changed since. heart: where the home was sited.
function settle(site,seed){
  if(site.planted===cover.version)return false
  site.planted=cover.version;site.heart??=site.end
  Object.assign(site,openPatch(site.heart,seed));site.end=site.patch[0]
  site.dir=site.end.clone().sub(site.base).projectOnPlane(site.end).normalize()
  listStops()
  return true
}
function meadowVisitor(group,homes,i,seed){
  const a=critter(group,i,0,0)
  const resolveGround=forestContact(.077)
  a.forest=true
  let site=homes[0],index=0,slot=0,last=0
  a.n.copy(site.end);a.f.copy(site.dir)
  a.regular=homes.filter(h=>h.outing==null).length
  let elapsed=seed*3.1,wait=2+seed*.41,route=[],visiting=false,assigned=-1
  const rng=mulberry32(7411+seed*131)
  function hide(){a.model.visible=false;actors.remove(a)}
  // straight there if nothing solid is in the way, and no bush unless it came that way. Else round them
  function go(to,back){
    const through=back?[]:cover.bushes.filter(b=>gap(b.n,to)<4)
    if(!legBlocked(a.n,to,room)&&!legBlocked(a.n,to,{list:through}))return [to]
    return navRoute(a.n,to,{...pet,list:BLOCKERS.concat(through)})
  }
  // along its own clear legs, from the stop it is at or heading for
  function trail(to){
    const from=new Map([[slot,-1]]),way=[]
    for(const i of from.keys())for(const j of site.links[i])if(!from.has(j))from.set(j,i)
    for(let i=to;i>=0;i=from.get(i))way.unshift(site.patch[i])
    return way
  }
  function update(dt,player,friend,singing,day,shelter,period){
    // Different repeat lengths break the every-other-day shuffle. An
    // observer never sees a visitor change territory at a clock boundary.
    const excursion=homes.findIndex(h=>h.outing===day%12)
    const wanted=excursion>=0?excursion:(day+Math.floor(day/(seed+2))+seed*2)%a.regular
    if(!friend&&(!singing||shelter)&&(assigned<0||!a.model.visible||gap(player,a.n)>3.55)){
      if(assigned!==day&&index!==wanted){
        index=wanted;site=homes[index];route=[];wait=2;slot=last=0
        a.n.copy(site.end);a.f.copy(site.dir)
      }
      assigned=day
      // it plans its stops as she comes near, well before it could be seen
      if(gap(player,a.n)<6&&settle(site,seed)){a.n.copy(site.end);a.f.copy(site.dir);slot=last=0}
      if(gap(player,a.n)>3.55){hide();return}
    }
    if(settle(site,seed)){
      // the plants have just come up round it. In sight, it walks out to its first stop by itself
      route=[];slot=last=0
      if(!a.model.visible||gap(player,a.n)>3.55){a.n.copy(site.end);a.f.copy(site.dir)}
    }
    if(visiting!==friend){
      visiting=friend;wait=0
      route=go(friend||site.patch[slot],!friend)
    }
    elapsed+=dt
    a.model.visible=true
    wait-=dt*(a.zoom?8:period==='evening'?.67:1)
    if(shelter&&a.shelter!==site){route=trail(site.via).concat(site.refuge);slot=last=site.via;a.shelter=site}
    if(!shelter)a.shelter=null
    if(shelter||visiting||a.watch||a.zoom)a.mood='graze'
    if(a.mood==='rest'&&wait<=0){a.mood='stretch';wait=STRETCH} // up from a doze: a good stretch first
    if(!shelter&&!a.watch&&!visiting&&wait<=0&&!route.length){
      // along a clear leg to another stop, not straight back if it can help it. From anywhere else, to its last stop
      const {patch,links}=site,away=gap(a.n,patch[slot])>.12
      if(away&&legBlocked(a.n,patch[slot],room)){const k=patch.findIndex(p=>!legBlocked(a.n,p,room));if(k>=0)slot=last=k}
      const ways=links[slot],on=ways.filter(j=>j!==last),from=on.length?on:ways
      const pick=away||!from.length?slot:from[Math.floor(rng()*from.length)]
      if(actors.available(patch[pick],a.r,a)){
        if(pick!==slot){last=slot;slot=pick}
        route=go(patch[pick],away)
      }else wait=.8
    }
    const walking=!a.watch&&route.length>0&&walk(a,route[0],dt,a.zoom?.77:.36+.024*seed)
    if(!walking&&!a.watch&&route.length){
      if(gap(a.n,route[0])>.04)route.length=0
      else route.shift()
      wait=3.2+2.1*cos(elapsed*.77+seed)
      const roll=rng(),habit=route.length||a.zoom?null:HABITS.find(h=>roll<h[0])
      a.mood=habit?habit[1]:'graze';if(habit)wait=habit[2]
    }
    if(a.watch)turn(a.n,a.f,a.watch,dt)
    else if(visiting&&!route.length)turn(a.n,a.f,player,dt)
    resolveGround(a.n)
    const eating=!walking&&a.mood==='graze'&&wait<1&&!shelter
    if(eating&&!a.eating)globalThis.__tpAudio?.foley?.('graze',a.n,a,()=>a.eating&&a.model.visible)
    a.eating=eating
    step(a,elapsed,dt,walking,!walking&&a.mood==='graze'&&wait<1,!walking&&wait>1,false)
  }
  return {update,hide,share(){},a,homes,get site(){return site},flying:false}
}
const stops=[]
let listStops=()=>{} // keeps the footprint audit's list up to date
auditSpots('pet','Camphor wildlife',stops)
auditSpots('pet','Pip at the camphor root',[rootSeat.companion.n])
// north: the north wood's camphors. They get their own rabbit, bird and squirrel trees after the forest's own.
export function forestWildlife(grove,north=[]){
  const group=new Group(),free=new Set(grove),wild=new Set(north.filter(t=>t.role!=='sapling'))
  function pick(x,y,pool=free,spot=woodAt){
    const target=spot(x,y)
    for(const tree of [...pool].sort((a,b)=>gap(a.n,target)-gap(b.n,target))){
      const site=forestSite(tree)
      if(site){pool.delete(tree);return site}
    }
  }
  const hosts=[[.7,-2.4],[-3.2,1.5],[-2.5,-1.6],[2,-1.2]].map(([x,y])=>pick(x,y))
  if(wild.size)hosts.push(...[[-4.6,6.6],[2.6,6.8]].map(([x,y])=>pick(x,y,wild,nAt)))
  const kinds=[0,1,2,3,0,2] // the critter per host: 0 and 1 rabbits, 2 and 3 birds; the north wood gets one of each
  const sites=[pick(-1.6,-.7),pick(1.1,-.6),pick(-3.9,-1.3),...(wild.size?[pick(-3.4,9.2,wild,nAt),pick(.6,5.6,wild,nAt)]:[])].filter(Boolean)
  // Each visitor owns one model, even when its next day's patch is on
  // another trail. Keep the two southern anchor habitats occupied.
  const alternates=[null, [4.9,3.6],null,[-6.7,4.1],[1,9.4],[-3.2,10.4]]
  const visitors=hosts.map((s,i)=>{
    if(!s)return null
    const homes=[s],alt=alternates[i]
    if(alt&&wild.size){
      const other=pick(...alt,wild,nAt)
      if(other)homes.push(other)
    }
    if(kinds[i]>=2&&north.length)for(const h of [...homes]){
      const pool=north.includes(h.tree)?wild:free
      for(const tree of pool){
        if(gap(tree.n,h.tree.n)>2.2)continue
        const b=forestSite(tree)
        if(!b||h.perch.distanceTo(b.perch)<.65||legBlocked(h.perch.clone().normalize(),b.perch.clone().normalize(),room))continue
        pool.delete(tree);h.neighbour=b;b.neighbour=h;homes.push(b);break
      }
    }
    // The same northern rabbit occasionally browses the eastern verge
    // and shrine path, even when neither villager takes their outing.
    if(i===4)for(const [lane,u,outing] of [[2,.62,1],[0,.86,5]]){
      const center=northWalks[lane].getPointAt(u).normalize()
      let patch
      for(let j=0;j<16&&!patch;j++){
        const base=around(center,.86/R,j*2.4),end=around(center,.51/R,j*2.4)
        if(!clear(base,.12)||!clear(end,.12)||nearNorthWalk(end,.15)||legBlocked(base,end,room))continue
        patch={tree:s.tree,base,end,dir:end.clone().projectOnPlane(base).normalize(),outing}
      }
      if(patch)homes.push(patch)
    }
    // Songbirds keep to these parts of the wood, not to these trees: they perch on the climbing trees' boughs
    return kinds[i]>=2?forestBird(group,kinds[i],i,homes,callBird):meadowVisitor(group,homes,kinds[i],i)
  }).filter(Boolean)
  if(wild.size)sites.push(...[[4.7,5.5],[-6.6,3.5],[.7,10]].map(v=>pick(...v,wild,nAt)).filter(Boolean))
  const patches=visitors.flatMap(v=>v.homes)
  listStops=()=>stops.splice(0,stops.length,...[...sites,...patches].flatMap(s=>s.patch?[s.refuge,...s.patch]:[s.base,s.end]))
  listStops()
  // A single squirrel rig visits the eligible trees. Each tree keeps its
  // own next visit time so leaving the clearing cannot reset a cooldown.
  let resident=null
  const readyAt=new Float64Array(sites.length).fill(-1)
  let visit=null,guest=null,reply=null,current=null,host=null,dest=null,note=-1
  const temp=new Vector3(),look=new Vector3()
  function closest(player,rabbit){
    let best,dist=rabbit?1.65:3.08
    for(const v of visitors){
      const d=gap(v.a.n,player)
      if(v.a.model.visible&&!v.flying&&v.a.rabbit===rabbit&&(rabbit||v.a.perched)&&d<dist){best=v;dist=d}
    }
    return best
  }
  function choices(list,n,seated){
    if(closest(n,false))list.push('chirp')
    if(seated && closest(n,true))list.push('friend')
    if(visit?.state==='eat')list.push('duel')
    if(seated==='root'&&sites.length&&(!visit||visit.state==='hidden'))list.push('watch')
  }
  function encounter(event,n,dt,t){
    if(guest)guest.root.visible=false
    if(reply)reply.model.visible=false
    if(current!==event){
      current=event;note=-1;host=dest=null
      if(event?.name==='friend'){
        host=closest(n,true)
        if(host)for(let i=0;i<9;i++){
          temp.copy(host.a.n).projectOnPlane(n)
          if(temp.lengthSq()<1e-10)temp.copy(host.site.dir)
          const target=offset(n,temp.applyAxisAngle(n,i*2.4),.37)
          if(clear(target,.12)&&actors.available(target,host.a.r,host.a)){dest=target;break}
        }
      }
      if(event?.name==='chirp'||event?.name==='chorus')host=closest(n,false)
    }
    if(!event)return
    const {name,u}=event
    if(name==='passenger'){
      const a=event.monkey
      reply??=critter(group,4,0,0)
      reply.forest=true;reply.model.visible=true;reply.n.copy(a.n);reply.f.copy(a.f)
      const fly=1-smooth(min(u,1-u)/.27)
      reply.perched=fly===0;reply.air=.02;reply.coming=1-fly
      step(reply,t,dt,false,0,false,false)
      const crown=a.model.root.getObjectByName('head')
      crown.updateWorldMatrix(true,false)
      reply.model.position.set(0,79,0).applyMatrix4(crown.matrixWorld)
      group.worldToLocal(reply.model.position)
      reply.model.position.addScaledVector(a.n,.42*fly).addScaledVector(temp.crossVectors(a.n,a.f),.46*fly*(u<.5?1:-1))
      reply.model.scale.setScalar(.001*smooth(min(u,1-u)/.1))
      reply.model.rotateY(.38*sin(t*3))
      reply.nodes.ground.visible=false
    }
    if((name==='chirp'||name==='chorus')&&host){
      reply??=critter(group,4,0,0)
      if(!host.site.lane&&!host.flying)return
      reply.forest=true;reply.model.visible=true;reply.n.copy(host.a.n)
      // the two sit side by side on the bough. If a monkey wants it they leave together
      const together=host.a.perched,{dir,friend}=together?host.site:{dir:host.a.f}
      reply.f.copy(dir);reply.air=.02;reply.perched=together&&u>.14&&u<.86
      const fly=1-smooth(min(u,1-u)/.14)
      reply.coming=1-fly
      step(reply,t,dt,false,0,false,false)
      if(together)reply.model.position.copy(friend).addScaledVector(host.a.n,.5*fly*(2-fly)).addScaledVector(temp.crossVectors(host.a.n,dir),(u<.5?.7:-.7)*fly)
      else reply.model.position.copy(host.a.model.position).addScaledVector(host.a.f,-.13).addScaledVector(host.a.n,.05)
      reply.model.scale.setScalar(host.a.model.scale.x*smooth(min(u,1-u)/.05))
      const rhythm=name==='chorus'?12:8,beat=Math.floor(u*rhythm)
      if(beat>=2&&beat<rhythm-1&&host.a.perched){
        if(beat!==note){callBird(beat%2,host.a.n);note=beat}
        const b=beat%2?reply.nodes:host.a.nodes
        b.bill.rotation.x=-.53*max(0,sin(PI*(u*rhythm-beat)))
        b.chin.rotation.x=-b.bill.rotation.x
      }
    }
    if(name!=='watch'&&name!=='duel')return
    const site=name==='duel'?visit?.site:sites.reduce((a,b)=>gap(a.tree.n,n)<gap(b.tree.n,n)?a:b)
    if(!site)return
    if(!guest){guest=forestSquirrel();group.add(guest.root)}
    const obj=guest.root,{tree,dir,base,end}=site
    obj.visible=true
    obj.scale.setScalar(.00081*smooth(min(u,1-u)/.09))
    const watching=name==='watch'
    obj.getObjectByName('ground').visible=!watching
    if(watching){
      frame(obj,tree.n,look.copy(n),tree.s*(.84+.27*(1-smooth(min(u,1-u)*5))))
      obj.position.addScaledVector(look.projectOnPlane(tree.n).normalize(),.16*tree.s)
      guest.forage(t,0,0,1,false)
    }else{
      const progress=smooth(min(u/.34,(1-u)/.26))
      temp.copy(base).lerp(end,progress*.7).normalize()
      look.copy(dir).applyAxisAngle(tree.n,PI*smooth((u-.68)/.08))
      const run=progress<1?1:0
      frame(obj,temp,look,.003+.023*run*max(0,sin(31*u)))
      guest.forage(t,31*u,run,1,false)
    }
  }
  function hide(){
    group.visible=false
    current=host=dest=null
    visitors.forEach(a=>a.hide())
    if(visit){visit.hide();group.remove(visit.group)}
    visit=null
  }
  function update(dt,t,player,event,seated,day=0,weather,period,after=0){
    group.visible=true
    const singing=event?.name==='chirp'||event?.name==='chorus'
    const shelter=weather==='shelter'||weather==='sleep'
    for(const v of visitors){
      v.a.asleep=weather==='sleep';v.a.heed=v.a.watch?event?.name==='sniff'?'sniff':'look':null
      const call=event?.name==='call'&&event.actors.includes(v.a)
      v.update(dt,player,v===host&&dest,shelter||call||v===host&&singing,day,shelter,period)
      const a=v.a,b=a.nodes
      if(!a.rabbit)b['wing-1'].rotation.z=b.wing1.rotation.z=0
      if(a.model.visible&&!v.flying){
        if(weather==='sleep'){
          if(a.rabbit)continue // poseRabbit dozes off by itself
          b.body.rotation.x=.23;b.body.position.y=33
          b.bill.rotation.x=b.chin.rotation.x=0
          b['eye-1'].scale.y=b.eye1.scale.y=.064
        }else if(after>0&&!a.rabbit){
          const shake=sin((1-after)*PI)*sin(after*34)
          b.body.rotation.z+=.29*shake
          b['wing-1'].rotation.z=-.25*shake;b.wing1.rotation.z=.25*shake
        }else if(event?.name==='wind'&&event.actors.includes(a)){
          const brace=sin(event.u*PI)**2
          b.body.rotation.x+=.17*brace
          if(a.rabbit)b['ear-1'].rotation.x+=.37*brace
        }
      }
      if(call){
        const beat=Math.floor(event.u*8)
        if(event.actors[beat%event.actors.length]===v.a){
          if(event.beat!==beat){event.beat=beat;callBird(beat%2,v.a.n)}
          v.a.nodes.bill.rotation.x=-.52*max(0,sin(PI*(event.u*8-beat)))
          v.a.nodes.chin.rotation.x=-v.a.nodes.bill.rotation.x
        }
      }
    }
    encounter(event,player,dt,t)
    if(shelter){
      if(visit){visit.hide();group.remove(visit.group);visit=null}
      return
    }
    if(visit&&gap(player,visit.site.tree.n)>3.65){
      visit.hide();group.remove(visit.group);visit=null
    }
    let best=-1
    for(let i=0;i<sites.length;i++){
      const range=gap(player,sites[i].tree.n)
      if(range>3.2||range<1.25)continue
      if(readyAt[i]<0)readyAt[i]=t+(period==='morning'?1:2)+((day*7+i*13)%19)
      if(after>.95)readyAt[i]=min(readyAt[i],t+1+i*.3)
      if(readyAt[i]<=t&&(best<0||readyAt[i]<readyAt[best]))best=i
    }
    if(!visit&&best>=0&&event?.name!=='watch'){
      resident??=forestSquirrel()
      visit=squirrelVisit(sites[best],0,resident)
      readyAt[best]=t+42+((day*3+best*7)%21)
      group.add(visit.group)
    }
    if(visit&&event?.name!=='watch'){
      visit.update(dt,t,player,event)
      if(visit.state==='hidden'){
        visit.hide();group.remove(visit.group);visit=null
      }
    }
    if(singing&&host&&host.a.perched)host.a.model.rotateY(PI)
  }
  // the climbing trees, for the songbirds to live on. null when they go
  const share=canopy=>visitors.forEach(v=>v.share(canopy))
  return {group,share,update,hide,choices,closest,sites,hosts,visitors,get visit(){return visit}}
}
