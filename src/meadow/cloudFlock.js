import {Vector3,MathUtils} from 'three'
import {R} from '../world.js'
import {millYard,pathGrass,inField,RIDGE_TREE} from '../world/meadowLayout.js'
import {actors,bodyRadius,navRoute,blockersNear,pushOut,nearCache,nearList,insideBlocker,legBlocked} from '../world/blockers.js'
import {duration,chewing} from './cloudMotion.js'

// Small biases only. All four can graze, rest, explore and play.
// In order: the leader sets off first, the curious one comes to look, the sleepy one lies longest, the playful one hops.
const biases=[
  {eat:.44,rest:.05,look:.2,hop:.03,pace:1},
  {eat:.34,rest:.06,look:.32,hop:.05,pace:1.06},
  {eat:.38,rest:.2,look:.12,hop:.02,pace:.9},
  {eat:.34,rest:.05,look:.15,hop:.2,pace:1.1}
]
const LEADER=0,CURIOUS=1,SLEEPY=2,PLAYFUL=3
// Where the flock grazes through a dry day: [until this hour, name, east, north].
const pastures=[[7.8,'dawn',-3.9,1.3],[9.8,'morning',-2.5,-.7],[11.6,'forenoon',-4.9,-1.1],[14,'noon'],[15.8,'afternoon',-3.3,.7],[17.7,'late',-2,-2.2],[19.5,'evening',-4.5,.9]]
const spots=Object.fromEntries(pastures.map(([,key,x,y])=>[key,x==null?RIDGE_TREE.n:millYard(x,y).n]))
// How far out each of the four stands, as a share of the spacing. Uneven, and dealt again at every pasture.
const reach=[.3,.75,1,1.5],around=[0,1.8,3.2,4.75]
const trees={noon:[.72,.34,.72],rain:[.62,.22,.56],night:[.62,.2,.56]} // nearest, step and least gap round the trunk
const gap=(a,b)=>a.distanceTo(b)*R
const scratch=new Vector3(),next=new Vector3(),cross=new Vector3()
const lying=s=>s.action==='sit'||s.action==='rest'||s.action==='sleep'
const good=p=>inField(p,-.01)&&pathGrass(p)>.67&&!insideBlocker(p,{who:'pet',grow:.225})
// The field's edge curves in by the ridge, so a straight leg between two good spots can still cut across it.
function strays(a,b){
  const steps=Math.ceil(gap(a,b)/.12)
  for(let i=1;i<steps;i++)if(!inField(scratch.copy(a).lerp(b,i/steps).normalize(),-.004))return true
  return false
}
function play(s,action,span=duration[action]){
  s.action=action;s.elapsed=0;s.span=span
  if(action==='bleat')globalThis.__tpAudio?.foley?.('bleat',s.n,s,()=>s.action==='bleat')
}
function face(s,target,dt){
  scratch.copy(target).projectOnPlane(s.n).normalize()
  const angle=Math.atan2(cross.crossVectors(s.f,scratch).dot(s.n),s.f.dot(scratch))
  const rate=Math.min(2.1,.25+3.4*Math.abs(angle))*dt
  s.f.applyAxisAngle(s.n,MathUtils.clamp(angle,-rate,rate))
  return Math.abs(angle)
}
/** the signed yaw rate since the last call, whoever turned her: the pose steps her feet round with it */
export function turning(s,dt){
  if(!s.faced){s.faced=s.f.clone();return 0}
  const angle=Math.atan2(cross.crossVectors(s.faced,s.f).dot(s.n),s.faced.dot(s.f))
  s.faced.copy(s.f)
  return dt>0?MathUtils.clamp(angle/dt,-4,4):0
}
/** spacing: how loosely they graze, in world units. graze: how much of the day goes to grass. KT picked 1.5 and .75. */
export function makeFlock(sheep,{spacing=1.5,graze=.75}={}){
  let seed=7821,clock=0,social=22,encounter=0,phase='',guard=CURIOUS,watch=0
  const rand=()=>((seed=seed*16807%2147483647)/2147483647)
  const occupied=(s,p,clear=.42)=>sheep.some(o=>o!==s&&(gap(o.n,p)<clear||(o.route?.length&&gap(o.route.at(-1),p)<clear)))
  const nearest=s=>{let d=99;for(const o of sheep)if(o!==s)d=Math.min(d,gap(o.n,s.n));return d}
  const resting=s=>!!trees[s.key]
  // Deal out a fresh arrangement. A spot on a tree or path moves to the nearest try that is clear.
  function arrange(key){
    const centre=spots[key]||RIDGE_TREE.n,tree=trees[key],deal=sheep.map((_,i)=>i),base=rand()*6.283
    for(let i=deal.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[deal[i],deal[j]]=[deal[j],deal[i]]}
    const least=tree?tree[2]:spacing*.68,taken=[]
    for(const s of sheep){
      const slot=deal[s.i],out=tree?tree[0]+tree[1]*slot:spacing*reach[slot%4]
      s.next=null
      for(let j=0;j<60&&!s.next;j++){
        const angle=base+around[slot%4]+(rand()-.5)*(.6+j*.1),d=out*(1+(rand()-.3)*j*.03)
        const p=centre.clone().addScaledVector(scratch.set(0,1,0).projectOnPlane(centre).normalize().applyAxisAngle(centre,angle),d/R).normalize()
        if(good(p)&&taken.every(o=>gap(o,p)>least*(1-j*.006)))s.next=p
      }
      s.next??=s.home?.clone()||centre.clone()
      taken.push(s.next)
    }
  }
  function move(s){s.home=s.next;s.key=phase;s.leave=0;s.going=true;s.tries=0}
  // The world opens on them already where the hour puts them.
  function wake(){
    for(const s of sheep){
      if(s.held||s.visit)continue
      move(s);s.going=false;s.n.copy(s.home)
      s.f.copy(millYard(0,0,.35+(rand()-.5)*2.2).fwd).projectOnPlane(s.n).normalize()
      if(s.key==='night'){play(s,'sleep',20+rand()*60);s.elapsed=3}
      else if(resting(s)&&s.i!==guard)play(s,'rest',14+rand()*20)
      else{eat(s);s.elapsed=rand()*s.span*.6}
    }
  }
  const eat=s=>{play(s,'eat',(6+rand()*6)+1.1+chewing);s.veer=(rand()-.5)*.7}
  sheep.forEach((s,i)=>Object.assign(s,{i,travel:0,speed:0,route:[],cache:nearCache(),wait:0,after:null,partner:null,leave:0,going:false,tries:0,veer:0}))
  phase='morning';arrange(phase);wake();phase=''
  // Rabbits, birds and people stand about in the pastures too, and some of them sit there for minutes.
  const taken=(s,p)=>!actors.available(p,bodyRadius.sheep,s)
  function go(s,p,after='eat',fast=false,clear=.42){
    // In care or with Pip she takes a short step whoever is near. Whoever sent her has checked the place.
    if(!inField(p)||occupied(s,p,clear)||!s.visit&&taken(s,p)||insideBlocker(p,{who:'pet',grow:.225}))return false
    const list=blockersNear(s.n,gap(s.n,p)+1).map(b=>b.hw!=null?{...b,hw:b.hw+.16,hd:b.hd+.16}:{...b,r:b.r+.16/R})
    // Walk round the others, not up to them. One close to either end is left to the walk itself.
    const extra=sheep.filter(o=>o!==s&&gap(o.n,s.n)>.61&&gap(o.n,p)>.61).map(o=>{
      const fwd=new Vector3(0,1,0).projectOnPlane(o.n).normalize()
      return {n:o.n.clone(),fwd,side:new Vector3().crossVectors(o.n,fwd).normalize(),hw:.42,hd:.42}
    })
    const route=navRoute(s.n,p,{who:'pet',list,extra})
    let from=s.n
    for(const to of route){
      if(legBlocked(from,to,{who:'pet',grow:.183})||strays(from,to))return false
      from=to
    }
    s.route=route;s.after=after;s.wait=0
    play(s,fast?'trot':'walk',Infinity)
    return true
  }
  function roam(s,target,radius,after,fast=false,clear=.42){
    for(let j=0;j<15;j++){
      const p=target.clone()
      if(j||radius>.5){
        const d=radius*Math.sqrt(rand())/R
        p.addScaledVector(scratch.copy(s.f).projectOnPlane(target).normalize().applyAxisAngle(target,rand()*6.283),d).normalize()
      }
      if(gap(p,s.n)>.16&&(after!=='eat'||pathGrass(p)>.67)&&go(s,p,after,fast,j<9?clear:.42))return true
    }
    return false
  }
  function arrive(s){
    s.route=[];s.speed=0
    if(s.after==='eat')eat(s)
    else play(s,s.after||'idle')
    s.after=null
  }
  function walk(s,dt,player){
    const to=s.route[0],dist=gap(s.n,to)
    // Somebody has sat down where she is going. Near enough will do, or she would circle them.
    if(dist<.5&&actors.touched(s)&&taken(s,to)){
      if(s.route.length>1)s.after=null
      arrive(s);return
    }
    const aligned=face(s,to,dt)<.32
    const desired=aligned?Math.min((s.action==='trot'?.312:.143)*biases[s.i%4].pace,Math.sqrt(1.6*dist)):0
    s.speed+=MathUtils.clamp(desired-s.speed,-dt*.88,dt*.88)
    next.copy(s.n).lerp(to,Math.min(1,s.speed*dt/Math.max(dist,1e-8))).normalize()
    // Keep room to pass and let a blocked walker choose another route.
    const blocked=(player&&gap(next,player)<.26&&gap(next,player)<gap(s.n,player))||sheep.some(o=>o!==s&&gap(next,o.n)<.39&&gap(next,o.n)<gap(s.n,o.n))
    if(blocked||pushOut(next,{list:nearList(s.cache,s.n),who:'pet',pad:.18})){
      s.speed=0;s.wait+=dt
      if(s.wait>1+s.i*.21){
        s.route=[];s.after=null
        if(!roam(s,s.n,.65,'idle'))play(s,'idle',1+rand())
      }
      return
    }
    s.wait=0
    s.travel+=gap(next,s.n)
    s.n.copy(next);s.f.projectOnPlane(s.n).normalize()
    if(gap(s.n,to)<.0035){
      s.route.shift()
      if(!s.route.length)arrive(s)
    }
  }
  // Head down, she nibbles forward a step or two at a time. The wider berth keeps her where a route can start.
  function nibble(s,dt,player){
    if(s.elapsed>=1.4&&s.elapsed-dt<1.4&&s.elapsed<s.span-chewing)
      globalThis.__tpAudio?.foley?.('graze',s.n,s,()=>s.action==='eat'&&!s.held)
    const t=s.elapsed,step=t>1.4&&t<s.span-chewing-.35&&(t-1.4)%2.7<1.05
    s.speed+=MathUtils.clamp((step?.08:0)-s.speed,-dt*.3,dt*.3)
    if(s.speed<=0)return
    s.f.applyAxisAngle(s.n,s.veer*dt)
    next.copy(s.n).addScaledVector(s.f,s.speed*dt/R).normalize()
    if(!inField(next)||pathGrass(next)<=.67||(player&&gap(next,player)<.34)||sheep.some(o=>o!==s&&gap(next,o.n)<.6&&gap(next,o.n)<gap(s.n,o.n))||
      pushOut(next,{list:nearList(s.cache,s.n),who:'pet',pad:.24})){s.speed=0;return}
    s.travel+=gap(next,s.n)
    s.n.copy(next);s.f.projectOnPlane(s.n).normalize()
  }
  function pair(){
    const free=sheep.filter(s=>!s.held&&!s.visit&&!s.route.length&&!s.leave&&!s.going&&!resting(s)&&!s.partner&&(s.action==='idle'||s.action==='look'||s.action==='eat'&&s.elapsed>s.span-chewing))
    if(free.length<2)return false
    const kind=[1,3,0,2,4][encounter%5]
    const a=kind===4&&free.find(s=>s.i===PLAYFUL)||free[Math.floor(rand()*free.length)],b=free.find(s=>s!==a&&gap(s.n,a.n)<3.1)
    if(!b)return false
    encounter++
    if(kind===0){
      play(a,'bleat');play(b,'idle',1.7);b.reply=1.65
    }else if(kind===1||kind===2){
      const p=a.n.clone().lerp(b.n,.415/gap(a.n,b.n)).normalize()
      if(go(b,p,kind===1?'greet':'sit',false,.407)){
        a.partner=b;b.partner=a
        play(a,'look',Math.min(24,3+gap(a.n,b.n)/.13))
        a.meet=kind===1?'greet':'sit'
      }
    }else{
      const chase=kind===4
      if(roam(a,a.home,1.08,'look',chase)){
        b.follow=a;b.delay=1.1+rand()
        play(b,'idle',b.delay)
      }
    }
    return true
  }
  function choose(s,player){
    const old=s.action,b=biases[s.i%4],night=s.key==='night',rest=resting(s),far=gap(s.home,s.n)
    const upright=rest&&!night&&s.i===guard
    // The old guard lies down only once the next one is standing.
    const relieved=!rest||night||s.i!==guard&&sheep.some(o=>o!==s&&!lying(o)&&o.action!=='rise')
    if(old==='sit'){play(s,'rest',night?8+rand()*22:14+rand()*20);return}
    if(old==='rest'||old==='sleep'){
      if(s.going||upright||!rest||far>=.86){play(s,'rise');return}
      if(old==='sleep'&&rand()<.88)s.span=s.elapsed+35+rand()*60 // sleep on, never start over
      else if(old==='sleep')play(s,'rest',4+rand()*6)
      else if(night||s.i===SLEEPY)play(s,'sleep',30+rand()*60)
      else s.span=s.elapsed+14+rand()*20
      return
    }
    if(old==='rise'&&!(s.going&&s.key==='rain')){play(s,'stretch');return}
    if(s.follow){
      const leader=s.follow;s.follow=null
      if(!s.going&&roam(s,leader.route.at(-1)||leader.n,.61,'look',leader.action==='trot'))return
    }
    if(s.going){
      const rain=s.key==='rain'
      // Some stop for a mouthful on the way.
      if(!rest&&far>2&&rand()<.4&&roam(s,scratch.copy(s.n).lerp(s.home,.4+rand()*.25).normalize().clone(),.3,'eat')){s.going=false;return}
      if(far<.3||roam(s,s.home,.3,rest?'look':'eat',rain)||roam(s,s.home,.8,rest?'look':'eat',rain)){s.going=false;return}
      // No way from here. Step into the open and look again.
      if(++s.tries<2||!roam(s,s.n,1,'idle'))play(s,'idle',.8+rand())
      return
    }
    if(rest){
      if(far>.79){
        // The way in is shut. Under the tree is close enough: she settles where she stands.
        if(++s.tries>3&&gap(s.n,RIDGE_TREE.n)<2.2&&nearest(s)>.5)s.home=s.n.clone()
        else if(roam(s,s.home,.3,night?'idle':'look',s.key==='rain'&&far>1.9))return
      }
      if(upright||!relieved){
        const r=rand()
        if(r<.45&&s.key==='noon')eat(s)
        else play(s,r<.8?'look':'idle',r<.8?duration.look:2+rand()*3)
        return
      }
      if(old==='idle'||old==='look'&&rand()<.6)play(s,'sit')
      else play(s,'idle',1+rand()*4)
      return
    }
    if(s.drying){s.drying=false;play(s,s.i===PLAYFUL?'hop':'shake');return}
    if(far>spacing*.9&&roam(s,s.home,.5,'eat'))return
    // Company is welcome for a while, then she finds her own grass again.
    if(nearest(s)<spacing*.55&&rand()<.6&&roam(s,s.home,.7,'eat',false,spacing*.62))return
    if(old==='eat'){
      const r=rand()
      if(r<.36*graze&&roam(s,scratch.copy(s.n).addScaledVector(s.f,.45/R).normalize().clone(),.45,'eat',false,spacing*.6))return
      if(r<.5*graze){eat(s);return}
      if(s.i===PLAYFUL&&rand()<.22){play(s,'hop');return}
      play(s,rand()<b.look*2?'look':'idle',duration.look+rand()*2);return
    }
    if(old==='greet'||old==='bleat'||old==='hop'){play(s,'idle',2+rand()*3);return}
    if(player&&s.i===CURIOUS&&gap(player,s.n)<2.2&&rand()<.3){
      const p=player.clone().lerp(s.n,Math.min(.85,.53/gap(player,s.n))).normalize()
      if(go(s,p,'look'))return
    }
    let r=rand()
    // Grazing is catching.
    const others=sheep.reduce((n,o)=>n+(o!==s&&o.action==='eat'),0),hungry=(b.eat+.07*others)*graze
    if(r<hungry){
      if(rand()<.45&&roam(s,s.home,spacing*.5,'eat',false,spacing*.6))return
      eat(s);return
    }
    r=(r-hungry)/(1-hungry)*(b.rest+b.look+b.hop+.14)
    if(r<b.rest)play(s,'sit')
    else if(r<b.rest+b.look)play(s,'look')
    else if(r<b.rest+b.look+b.hop)play(s,'hop')
    else play(s,rand()<.3?'shake':'idle')
  }
  function pasture(hour,rain,cloudy){
    if(rain)return 'rain'
    if(hour<6||hour>=19.5)return 'night'
    const key=pastures.find(p=>hour<p[0])[1]
    return key==='noon'&&cloudy?'afternoon':key
  }
  // Time to go. The leader first, the sleepy one last, a few seconds between each. Rain hurries everyone.
  function depart(was){
    const order=sheep.map(s=>({s,k:s.i===LEADER?-1:s.i===SLEEPY?2:rand()})).sort((a,b)=>a.k-b.k)
    let at=clock+rand()*2
    for(const {s} of order){
      if(was==='rain')s.drying=true
      if(phase==='rain'){
        s.partner=null;s.meet=null;s.follow=null;s.reply=0
        s.leave=clock+rand()*1.6
      }else{
        s.leave=at;at+=was==='night'?6+rand()*14:3+rand()*5
      }
    }
  }
  function tick(dt,hour,rain=false,cloudy=false,player=null){
    clock+=dt
    const key=pasture(hour,rain,cloudy)
    if(phase!==key){
      const was=phase
      phase=key;arrange(key)
      if(was)depart(was)
      else wake()
    }
    if(clock>=watch&&sheep.some(s=>s.key==='noon'||s.key==='rain')){
      watch=clock+45+rand()*35
      guard=(guard+1+Math.floor(rand()*(sheep.length-1)))%sheep.length
      const s=sheep[guard]
      if(resting(s)&&(s.action==='rest'||s.action==='sleep')&&!s.visit&&!s.held)s.span=Math.min(s.span,s.elapsed+rand())
    }
    if(clock>=social)social=clock+(pair()?15+rand()*18:1.25)
    for(const s of sheep){
      if(s.held||(s.visit&&!s.route.length)){s.speed=0;continue}
      s.elapsed+=dt
      if(s.leave&&clock>=s.leave&&!s.visit&&!s.partner){
        const hurry=phase==='rain'
        if(hurry||!s.route.length){
          move(s)
          if(hurry&&!lying(s)&&s.action!=='rise'){s.route=[];s.after=null;play(s,'idle',rand()*.5)}
          // Finish the mouthful, or get up.
          else if(s.action==='eat')s.span=Math.min(s.span,Math.max(s.elapsed,1.2)+chewing)
          else if(s.action==='rest'||s.action==='sleep')s.span=Math.min(s.span,s.elapsed+.1)
        }
      }
      if(s.route.length){walk(s,dt,player);continue}
      if(s.action==='eat')nibble(s,dt,player)
      else s.speed=0
      if(s.partner){
        const other=s.partner
        if(!other.route.length&&s.meet&&gap(s.n,other.n)<.46){
          play(s,s.meet);play(other,s.meet);s.meet=null
        }
        if(s.action==='greet'||s.meet)face(s,other.n,dt)
        if(s.elapsed>=s.span){s.partner=null;other.partner=null;s.meet=other.meet=null}
      }
      if(s.reply>0&&(s.reply-=dt)<=0)play(s,'bleat')
      if(s.elapsed>=s.span)choose(s,player)
    }
  }
  return Object.assign(tick,{go,play,face})
}
