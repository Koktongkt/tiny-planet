import {Vector3,MathUtils} from 'three'
import {R} from '../src/world.js'
import {millYard,pathGrass,inField} from '../src/world/meadowLayout.js'
import {navRoute,blockersNear,pushOut,nearCache,nearList,insideBlocker,legBlocked} from '../src/world/blockers.js'
import {duration} from './cloudMotion.js'

// Small biases only. All four can graze, rest, explore and play.
const biases=[
  {eat:.58,rest:.10,look:.10,hop:.04},
  {eat:.42,rest:.09,look:.26,hop:.05},
  {eat:.44,rest:.26,look:.09,hop:.03},
  {eat:.43,rest:.08,look:.11,hop:.18}
]
const slots=[[-.56,-.37],[.03,-.44],[-.35,.16],[.23,.12]]
const places={dawn:[-3,1],morning:[-2,.32],noon:[-4.95,3.86],afternoon:[-2.9,.55],evening:[-3,2.85],shelter:[-4.95,3.86]}
const gap=(a,b)=>a.distanceTo(b)*R
const scratch=new Vector3(),next=new Vector3(),cross=new Vector3()
const lying=s=>s.action==='rest'||s.action==='sleep'
function play(s,action,span=duration[action]){
  s.action=action;s.elapsed=0;s.span=span
}
function face(s,target,dt){
  scratch.copy(target).projectOnPlane(s.n).normalize()
  const angle=Math.atan2(cross.crossVectors(s.f,scratch).dot(s.n),s.f.dot(scratch))
  s.f.applyAxisAngle(s.n,MathUtils.clamp(angle,-2.7*dt,2.7*dt))
  return Math.abs(angle)
}
export function makeFlock(sheep){
  let seed=7821,clock=0,social=22,encounter=0,phase='',wet=false
  const rand=()=>((seed=seed*16807%2147483647)/2147483647)
  const occupied=(s,p,clear=.42)=>sheep.some(o=>o!==s&&(gap(o.n,p)<clear||(o.route?.length&&gap(o.route.at(-1),p)<clear)))
  function enter(s,key){
    const [x,y]=places[key], [dx,dy]=slots[s.i]
    s.home=millYard(x+dx,y+dy).n
  }
  sheep.forEach((s,i)=>{
    Object.assign(s,{i,travel:0,speed:0,route:[],cache:nearCache(),wait:0,after:null,partner:null})
    enter(s,'morning')
    s.n.copy(s.home)
    s.f.copy(millYard(0,0,.35-i*.24).fwd).projectOnPlane(s.n).normalize()
    play(s,['eat','look','idle','eat'][i])
    s.elapsed=i*.53
  })
  function go(s,p,after='eat',fast=false,clear=.42){
    if(!inField(p)||occupied(s,p,clear)||insideBlocker(p,{who:'pet',grow:.225}))return false
    const list=blockersNear(s.n,gap(s.n,p)+1).map(b=>b.hw!=null?{...b,hw:b.hw+.16,hd:b.hd+.16}:{...b,r:b.r+.16/R})
    const route=navRoute(s.n,p,{who:'pet',list})
    let from=s.n
    for(const to of route){
      if(legBlocked(from,to,{who:'pet',grow:.183}))return false
      from=to
    }
    s.route=route;s.after=after;s.wait=0
    play(s,fast?'trot':'walk',Infinity)
    return true
  }
  function roam(s,target,radius,after,fast=false){
    for(let j=0;j<15;j++){
      const p=target.clone()
      if(j||radius>.5){
        const d=radius*Math.sqrt(rand())/R
        p.addScaledVector(scratch.copy(s.f).projectOnPlane(target).normalize().applyAxisAngle(target,rand()*6.283),d).normalize()
      }
      if(gap(p,s.n)>.16&&(after!=='eat'||pathGrass(p)>.67)&&go(s,p,after,fast))return true
    }
    return false
  }
  function walk(s,dt,player){
    const to=s.route[0],dist=gap(s.n,to)
    const aligned=face(s,to,dt)<.32
    const desired=aligned?Math.min(s.action==='trot'?.312:.143,Math.sqrt(1.6*dist)):0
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
      if(!s.route.length){
        s.speed=0
        play(s,s.after||'idle')
        s.after=null
      }
    }
  }
  function pair(){
    const free=sheep.filter(s=>!s.held&&!s.visit&&!s.route.length&&['idle','look'].includes(s.action)&&!s.partner)
    if(free.length<2)return false
    const a=free[Math.floor(rand()*free.length)],b=free.find(s=>s!==a&&gap(s.n,a.n)<1.65)
    if(!b)return false
    const kind=[1,3,0,2,4][encounter++%5]
    if(kind===0){
      play(a,'bleat');play(b,'idle',1.7);b.reply=1.65
    }else if(kind===1||kind===2){
      const p=a.n.clone().lerp(b.n,.415/gap(a.n,b.n)).normalize()
      if(go(b,p,kind===1?'greet':'sit',false,.407)){
        a.partner=b;b.partner=a
        play(a,'look',Math.min(15,3+gap(a.n,b.n)/.13))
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
  function choose(s,resting,night,cloudy,player){
    const old=s.action,b=biases[s.i],far=gap(s.home,s.n)
    if(old==='sit'){play(s,night?'sleep':'rest',night?14+rand()*16:6+rand()*8);return}
    if(lying(s)){
      if(resting&&far<.86)play(s,night?'sleep':'rest',10+rand()*12)
      else play(s,'rise')
      return
    }
    if(old==='rise'){play(s,'stretch');return}
    if(s.follow){
      const leader=s.follow;s.follow=null
      if(roam(s,leader.route.at(-1)||leader.n,.61,'look',leader.action==='trot'))return
    }
    if(resting){
      if(far>.79&&roam(s,s.home,.47,'sit',far>1.9))return
      play(s,'sit');return
    }
    if(s.drying){s.drying=false;play(s,s.i===3?'hop':'shake');return}
    if(far>1.55&&roam(s,s.home,.82,'eat',true))return
    if(old==='eat'&&rand()<.49){play(s,'idle',2+rand()*5);return}
    if(old==='greet'||old==='bleat'||old==='hop'){play(s,'idle',2+rand()*3);return}
    if(player&&s.i===1&&gap(player,s.n)<1.5&&rand()<.25){
      const p=player.clone().lerp(s.n,Math.min(.85,.53/gap(player,s.n))).normalize()
      if(go(s,p,'look'))return
    }
    const r=rand()
    if(r<b.eat){
      if(rand()<.55&&roam(s,s.home,cloudy?1.22:.94,'eat'))return
      play(s,'eat')
    }else if(r<b.eat+b.rest)play(s,'sit')
    else if(r<b.eat+b.rest+b.look)play(s,'look')
    else if(r<b.eat+b.rest+b.look+b.hop)play(s,'hop')
    else play(s,rand()<.4?'shake':'idle')
  }
  function tick(dt,hour,rain=false,cloudy=false,player=null){
    clock+=dt
    const night=hour<6||hour>=19.5
    const key=rain||night?'shelter':hour<8?'dawn':hour<11.6?'morning':hour<14&&!cloudy?'noon':hour<17.5?'afternoon':'evening'
    const resting=key==='shelter'||key==='noon'
    if(phase!==key||wet!==rain){
      for(const s of sheep){
        enter(s,key)
        if(wet&&!rain)s.drying=true
        s.partner=null;s.meet=null;s.follow=null;s.reply=0
        if(phase&&!s.visit&&s.route.length){s.route=[];s.speed=0;s.after=null;play(s,'idle',.5+rand()*2)}
        if(phase&&lying(s))s.span=Math.min(s.span,s.elapsed+.35+rand()*2)
      }
      phase=key;wet=rain
    }
    if(!resting&&clock>=social){social=clock+(pair()?15+rand()*18:1.25)}
    for(const s of sheep){
      if(s.held||(s.visit&&!s.route.length)){s.speed=0;continue}
      s.elapsed+=dt
      if(s.route.length){walk(s,dt,player);continue}
      if(s.partner){
        const other=s.partner
        if(!other.route.length&&s.meet&&gap(s.n,other.n)<.46){
          play(s,s.meet);play(other,s.meet);s.meet=null
        }
        if(s.action==='greet'||s.meet)face(s,other.n,dt)
        if(s.elapsed>=s.span){s.partner=null;other.partner=null;s.meet=other.meet=null}
      }
      if(s.reply>0&&(s.reply-=dt)<=0)play(s,'bleat')
      if(s.elapsed>=s.span)choose(s,resting,night,cloudy,player)
    }
  }
  return Object.assign(tick,{go,play,face})
}
