import {Group,Vector3,Matrix4,Quaternion,MathUtils,Mesh} from 'three'
import {at as nAt,nearNorthWalk,northWalks} from './northWood.js'
import {rootSeat} from './forestStops.js'
import {R,around,height,place} from '../world.js'
import {auditSpots,actors,navRoute,legBlocked,pushOut,insideBlocker} from './blockers.js'
import {woodAt,nearWalk} from './forestLayout.js'
import {forestSquirrel} from './forestSquirrel.js'
import {critter,step,walk,frame} from '../meadow/meadowMotion.js'
import {gap,turn,offset,clear} from '../meadow/animalVisits.js'
import {memory} from '../memory/index.js'
import {perchGeos} from '../art/trees/boughs.js'
import {worldTreeMaterials} from '../art/trees/kit.js'

const {sin,cos,PI,min,max}=Math
const pet={who:'pet'},squirrelPad={...pet,pad:.05},rabbitPad={...pet,pad:.077},room={...pet,grow:.08}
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
  function enter(next){state=next;age=0}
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
      pushOut(n,squirrelPad)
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

// Every songbird's perch grows out of its trunk like the climbing trees' boughs. The birds sit where they always did.
const forks=[]
function perchFork(site){
  const {tree,perch}=site,n=tree.n.clone().normalize()
  forks.push({n,perch:perch.clone().addScaledVector(n,-.016),root:at(tree.n,.6*tree.s),tip:perch.clone().addScaledVector(site.dir,.075*tree.s),seed:forks.length+1})
}
function growForks(parent){
  const {body,outline}=memory.resources.acquire(memory.world,'forest:perches',()=>perchGeos(forks),g=>{g.body.dispose();g.outline.dispose()})
  const mats=worldTreeMaterials('treeCamphor'),wood=new Mesh(body,mats.body),ink=new Mesh(outline,mats.outline)
  wood.name='perches';ink.name='perchInk';parent.add(wood,ink)
}
function callBird(reply){
  const bus=globalThis.__tpAudio,ctx=bus?.ctx
  if(!bus?.sfx||ctx?.state!=='running')return
  const voice=ctx.createOscillator(),gain=ctx.createGain(),t=ctx.currentTime
  voice.frequency.setValueAtTime(reply?2260:1760,t)
  voice.frequency.exponentialRampToValueAtTime(reply?1510:2470,t+.14)
  gain.gain.setValueAtTime(.0001,t)
  gain.gain.exponentialRampToValueAtTime(.018,t+.024)
  gain.gain.exponentialRampToValueAtTime(.0001,t+.17)
  voice.connect(gain).connect(bus.sfx);voice.start(t);voice.stop(t+.18)
}
// Boughs of the monkeys' trees that a songbird can reach from its own perch along a clear line, nearest first.
function boughsNear(home,canopy){
  const from=home.perch.clone().normalize(),out=[]
  for(const lane of canopy.lanes){
    const perch=lane.at(.8,.95,new Vector3()),end=perch.clone().normalize(),d=gap(from,end)
    if(d<.7||d>3.6||legBlocked(from,end,room))continue
    out.push({tree:lane.tree.t,lane,perch,end,base:end,dir:lane.dir.clone(),ground:at(end,.004),d})
  }
  return out.sort((a,b)=>a.d-b.d).slice(0,5)
}
// Independent foraging loops. Never route a rabbit through the trunk on
// the opposite side of its patch. Birds transfer only along a clear chord.
export function browsePatch(site,seed){
  const points=[site.end,site.base]
  for(let j=0;j<12&&points.length<6;j++){
    const p=around(site.end,(.48+.32*(j%3))/R,seed*1.73+j*2.4)
    if(!clear(p,.11)||nearWalk(p,.14)||nearNorthWalk(p,.14)||
       points.some(q=>gap(p,q)<.35)||legBlocked(site.end,p,room))continue
    points.push(p)
  }
  return points
}
function meadowVisitor(group,homes,i,seed){
  const a=critter(group,i,0,0)
  a.forest=true
  let site=homes[0],index=0,slot=0
  const bird=!a.rabbit
  for(const h of homes){
    h.ground=at(h.end,.004)
    if(bird)perchFork(h)
    else h.patch=browsePatch(h,seed)
  }
  a.n.copy(site.end);a.f.copy(site.dir)
  a.regular=homes.filter(h=>h.outing==null).length
  let elapsed=seed*3.1,up=1,wait=2+seed*.41,route=[],visiting=false
  let flight=0,next=null,stay=28+seed*3,assigned=-1,canopy=null,trips=0,home=null,hurry=1
  // go: take off from one perch for another. A bough of the monkeys' is only borrowed
  function go(to,speed=1){next=to;flight=0;hurry=speed;leaveBough();if(to.lane){home=site;canopy.register.guests.set(to.lane,a)}
    a.f.copy(to.perch).sub(site.perch).projectOnPlane(a.n).normalize()}
  function leaveBough(){if(canopy)for(const [lane,who] of canopy.register.guests)if(who===a)canopy.register.guests.delete(lane)}
  function settleHome(){leaveBough();if(site.lane)site=home;if(next){if(!next.lane)site=next;next=null}}
  function share(c){settleHome();canopy=c;if(bird)for(const h of homes)h.boughs=c?boughsNear(h,c):null}
  const arc=new Vector3()
  function hide(){a.model.visible=false;actors.remove(a);if(bird&&(site.lane||next?.lane))settleHome()}
  function update(dt,player,friend,singing,day,shelter,period){
    // Different repeat lengths break the every-other-day shuffle. An
    // observer never sees a visitor change territory at a clock boundary.
    const excursion=homes.findIndex(h=>h.outing===day%12)
    const wanted=excursion>=0?excursion:(day+Math.floor(day/(seed+2))+seed*2)%a.regular
    if(!next&&!friend&&(!singing||shelter)&&(assigned<0||!a.model.visible||gap(player,a.n)>3.55)){
      if(site.lane)settleHome()
      if(assigned!==day&&index!==wanted){
        index=wanted;site=homes[index];route=[];up=1;wait=2;slot=0
        a.n.copy(site.end);a.f.copy(site.dir)
      }
      assigned=day
      if(gap(player,a.n)>3.55){hide();return}
    }
    if(a.rabbit && visiting!==friend){
      visiting=friend;wait=0
      route=navRoute(a.n,friend||site.end,pet)
    }
    elapsed+=dt
    a.model.visible=true
    if(a.rabbit){
      wait-=dt*(a.zoom?8:period==='evening'?.67:1)
      if(shelter&&a.shelter!==site){route=navRoute(a.n,site.base,pet);a.shelter=site}
      if(!shelter)a.shelter=null
      if(!shelter&&!a.watch&&!visiting&&wait<=0&&!route.length){
        const patch=site.patch
        const goal=patch[(++slot+seed+day)%patch.length]
        if(actors.available(goal,a.r,a)){
          route=navRoute(a.n,goal,pet)
          if(legBlocked(a.n,goal,room)&&gap(a.n,site.end)>.05)
            route=navRoute(a.n,site.end,pet).concat(navRoute(site.end,goal,pet))
        }else wait=.8
      }
      const walking=!a.watch&&route.length>0&&walk(a,route[0],dt,a.zoom?.77:.36+.024*seed)
      if(!walking&&!a.watch&&route.length){
        if(gap(a.n,route[0])>.04)route.length=0
        else route.shift()
        wait=3.2+2.1*cos(elapsed*.77+seed)
      }
      if(a.watch)turn(a.n,a.f,a.watch,dt)
      else if(visiting&&!route.length)turn(a.n,a.f,player,dt)
      pushOut(a.n,rabbitPad)
      step(a,elapsed,dt,walking,!walking&&wait<1,!walking&&wait>1,false)
    }else{
      stay-=dt
      if(site.lane){
        // a monkey is on its way to this bough: off at once, home to its own tree. It is only visiting
        const wanted=canopy.register.busy(site.lane)
        if(!next&&(wanted||shelter||period==='evening'||stay<=0&&!singing)){go(home,wanted?2.1:1);if(wanted)callBird(false)}
      }else if(!next&&!singing&&period!=='evening'&&up===1&&stay<=0){
        const reg=canopy?.register,free=trips++%2===0&&site.boughs?.filter(b=>!reg.busy(b.lane)&&!reg.guests.has(b.lane)&&gap(player,b.end)>.45)
        if(free?.length)go(free[(trips+seed)%free.length]);else if(site.neighbour)go(site.neighbour);else stay=6
      }
      // the bough it was heading for has been taken: back home instead, from wherever it is
      if(next?.lane&&canopy.register.busy(next.lane)){const back=home;leaveBough();site={...next,perch:a.model.position.clone(),end:a.n.clone(),lane:null,passing:true};next=back;flight=0;hurry=2.1}
      if(next){
        flight=min(1,flight+dt*1.15*hurry/max(.4,gap(site.end,next.end)))
        const u=smooth(flight)
        a.perched=false;a.air=.1
        a.n.lerpVectors(site.end,next.end,u).normalize()
        step(a,elapsed,dt,false,0,false,false)
        a.model.position.lerpVectors(site.perch,next.perch,u).addScaledVector(arc.copy(a.n),(site.passing?.06:.24)*sin(PI*u))
        if(flight===1){
          site=next;next=null;if(!site.lane){index=homes.indexOf(site);home=null}
          a.f.copy(site.dir);stay=(site.lane?16:25)+seed*2+6*sin(elapsed)
        }
        return
      }
      const {end,tree,dir,ground,perch}=site
      const cycle=22+(seed-2)*.83
      const target=site.lane||singing||period==='evening'||elapsed%cycle<cycle-5||gap(player,end)<.92?1:0
      const old=up
      up=MathUtils.clamp(up+Math.sign(target-up)*dt*1.45,0,1)
      a.perched=up===1
      a.air=up>0 ? .02 : 0
      a.n.copy(end)
      if(up!==old)turn(a.n,a.f,target?tree.n:dir,dt*3)
      step(a,elapsed,dt,false,.4*sin(elapsed*3),!up,false)
      if(up){
        const u=smooth(up)
        a.model.position.lerpVectors(ground,perch,u).addScaledVector(tree.n,.17*sin(PI*u))
        a.model.position.addScaledVector(dir,.16*sin(PI*u))
        if(a.perched)a.model.rotateY(.73*sin(elapsed*.96))
      }
    }
  }
  return {update,hide,share,a,homes,get site(){return site},get flying(){return !!next}}
}
const stops=[]
auditSpots('pet','Camphor wildlife',stops)
auditSpots('pet','Pip at the camphor root',[rootSeat.companion.n])
// north: the north wood's camphors. They get their own rabbit, bird and squirrel trees after the forest's own.
export function forestWildlife(grove,north=[]){
  forks.length=0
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
    return meadowVisitor(group,homes,kinds[i],i)
  }).filter(Boolean)
  const perches=new Group();if(forks.length)growForks(perches) // branches stay when the animals shelter
  if(wild.size)sites.push(...[[4.7,5.5],[-6.6,3.5],[.7,10]].map(v=>pick(...v,wild,nAt)).filter(Boolean))
  const patches=visitors.flatMap(v=>v.homes)
  stops.splice(0,stops.length,...[...sites,...patches].flatMap(s=>s.patch||[s.base,s.end]))
  // A single squirrel rig visits the eligible trees. Each tree keeps its
  // own next visit time so leaving the clearing cannot reset a cooldown.
  let resident=null
  const readyAt=new Float64Array(sites.length).fill(-1)
  let visit=null,guest=null,reply=null,current=null,host=null,dest=null,note=-1
  const temp=new Vector3(),look=new Vector3()
  function closest(player,rabbit){
    let best,dist=rabbit?1.65:3.08
    for(const v of visitors){
      const d=gap(rabbit?v.a.n:v.site.tree.n,player)
      if(v.a.model.visible&&!v.flying&&!v.site.lane&&v.a.rabbit===rabbit&&(rabbit||v.a.perched)&&d<dist){best=v;dist=d}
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
      reply.perched=fly===0;reply.air=.02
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
      reply.forest=true;reply.model.visible=true;reply.n.copy(host.site.base)
      const {dir,perch,tree}=host.site
      reply.f.copy(dir);reply.air=.02;reply.perched=u>.14&&u<.86
      const fly=1-smooth(min(u,1-u)/.14)
      step(reply,t,dt,false,0,false,false)
      reply.model.position.copy(perch).addScaledVector(dir,-.135*tree.s).addScaledVector(tree.n,-.042*tree.s+.69*fly)
      reply.model.scale.setScalar(host.a.model.scale.x*smooth(min(u,1-u)/.05))
      const rhythm=name==='chorus'?12:8,beat=Math.floor(u*rhythm)
      if(beat>=2&&beat<rhythm-1&&host.a.perched){
        if(beat!==note){callBird(beat%2);note=beat}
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
      const call=event?.name==='call'&&event.actors.includes(v.a)
      v.update(dt,player,v===host&&dest,shelter||call||v===host&&singing,day,shelter,period)
      const a=v.a,b=a.nodes
      if(!a.rabbit)b['wing-1'].rotation.z=b.wing1.rotation.z=0
      if(a.model.visible&&!v.flying){
        if(weather==='sleep'){
          b.body.rotation.x=.23;b.body.position.y=a.rabbit?36:33
          if(a.rabbit)b.head.rotation.set(.48,0,.16)
          else {b.bill.rotation.x=b.chin.rotation.x=0}
          b['eye-1'].scale.y=b.eye1.scale.y=.064
        }else if(after>0&&!a.rabbit){
          const shake=sin((1-after)*PI)*sin(after*34)
          b.body.rotation.z+=.29*shake
          b['wing-1'].rotation.z=-.25*shake;b.wing1.rotation.z=.25*shake
        }else if(event?.name==='wind'&&event.actors.includes(a)){
          const brace=sin(event.u*PI)**2
          b.body.rotation.x+=.17*brace
          if(a.rabbit)b['ear-1'].rotation.x+=.37*brace
        }else if(a.watch&&a.rabbit){
          b.head.rotation.x=event?.name==='sniff'?.33:-.16
          b.head.rotation.z=.14*sin(t*2)
        }
      }
      if(call){
        const beat=Math.floor(event.u*8)
        if(event.actors[beat%event.actors.length]===v.a){
          if(event.beat!==beat){event.beat=beat;callBird(beat%2)}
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
  // the monkeys' canopy: the songbirds visit its boughs when no monkey wants them. null when it goes
  const share=canopy=>visitors.forEach(v=>v.share(canopy))
  return {group,perches,share,update,hide,choices,closest,sites,hosts,visitors,get visit(){return visit}}
}
