// The fish she can see: shadows that swim near her, notice the float, and answer how she works it. Pure rules on the
// sphere, no scene. Guide: docs/fishing.md. Lengths are world units, times seconds.
import {Vector3} from 'three'
import {FISH,RARE} from './fish.js'

const R=10.4
// How a kind of fish behaves. see: how far off it notices the float. skittish: how fast it takes fright.
// looks: how often it stops to look and wants another twitch. bluffs: false bites before the real one.
export const TEMPERS={
  bold:{see:.85,skittish:.6,looks:0,bluffs:[0,1],pace:1.25},
  curious:{see:.7,skittish:1,looks:1,bluffs:[0,1],pace:1},
  shy:{see:.6,skittish:1.6,looks:2,bluffs:[0,1],pace:.8},
  sly:{see:.7,skittish:.9,looks:1,bluffs:[1,3],pace:.85},
}
// Each water teaches something. The lake's fish pretend to bite; elsewhere only a sly one tries it, once.
const bluffsIn=(where,kind,least,most,rnd)=>{
  const n=least+Math.floor(rnd()*(most-least+1))
  return where==null?n:where==='lake'?Math.max(n,kind==='bold'?0:1):kind==='sly'?Math.min(1,n):0
}
const BOLD=['minnow','sardine','mackerel','goby','dace','bonito','rockfish','flying_fish','yellowtail'],SLY=['common_carp','catfish','flounder','black_bream','pufferfish','lake_lord','crucian','silver_wanderer']
export const temperOf=id=>BOLD.includes(id)?'bold':SLY.includes(id)?'sly':RARE[FISH[id].rarity]>=2||['trout','char','mountain_trout','ayu'].includes(id)?'shy':'curious'
export const shadowLength=size=>Math.min(.52,Math.max(.21,.19+size*.0032))
export const MOST=4
const RULE={from:.75,to:2.15,lose:3.1,fast:.45,call:1.35,patience:3}
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v))
const axis=new Vector3(),to=new Vector3(),ahead=new Vector3(),t1=new Vector3()
export function step(n,dir,dist){n.addScaledVector(dir,dist/R).normalize();dir.addScaledVector(n,-dir.dot(n)).normalize()}
export const gap=(a,b)=>a.distanceTo(b)*R
// Turn `dir` toward `goal` (a unit tangent) by at most `most` radians. Returns how much it turned.
function steer(n,dir,goal,most){
  axis.crossVectors(dir,goal)
  const turn=Math.atan2(axis.dot(n),clamp(dir.dot(goal),-1,1)),by=clamp(turn,-most,most)
  dir.applyAxisAngle(n,by);return by
}

// The big one that comes for a fish on the line. It circles the float, closer the longer she waits, and swims off if she winds on.
// In a river or a small pool it draws its circle in to stay off the banks, and turns back where there is no room at all.
const FITS=[1,.8,.62,.46,.32,.2]
const e1=new Vector3(),e2=new Vector3()
const circle=(b,centre,fit,angle)=>b.n.copy(centre).addScaledVector(e1,Math.cos(angle)*b.reach*fit/R).addScaledVector(e2,Math.sin(angle)*b.reach*fit/R).normalize()
export const newStalker=()=>({n:new Vector3(),dir:new Vector3(1,0,0),L:.5,angle:0,reach:1.5,show:0,phase:0,fit:1,spin:1,turned:9})
export function stalk(b,centre,close,here,dt,water=()=>true){
  if(here&&b.show<.02&&b.reach>1.45)b.angle=Math.random()*6.283
  b.reach+=((here?.95-.5*close:1.9)-b.reach)*Math.min(1,dt*(here?1.5:.9))
  const speed=.5+.45*close;b.turned+=dt
  e1.set(-centre.y,centre.x,0);if(e1.lengthSq()<.01)e1.set(0,-centre.z,centre.y);e1.normalize();e2.crossVectors(centre,e1).normalize()
  b.angle+=b.spin*dt*speed/Math.max(.3,b.reach*b.fit)
  let room=0
  const dry=!water(circle(b,centre,b.fit,b.angle))
  for(const fit of FITS)if(water(circle(b,centre,fit,b.angle+b.spin*.3))){room=fit;break}
  if(room)b.fit+=((dry?room*.8:room)-b.fit)*Math.min(1,dt*(room<b.fit?dry?6:4.5:1.2))
  else if(b.turned>.5){b.spin=-b.spin;b.turned=0}
  circle(b,centre,b.fit,b.angle)
  to.copy(e1).multiplyScalar(-Math.sin(b.angle)).addScaledVector(e2,Math.cos(b.angle)).multiplyScalar(b.spin);b.dir.lerp(to,Math.min(1,dt*9));b.dir.addScaledVector(b.n,-b.dir.dot(b.n)).normalize()
  b.show+=((here&&water(b.n)?1:0)-b.show)*Math.min(1,dt*(here?3.2:2.2));b.phase+=dt*(7+7*close)
  return b
}

/** water(n): is there room for a fish. roll(n): {fishId,size} for that water. rnd: 0..1. */
export function makeShoal({water,roll,rnd=Math.random}){
  const fish=[],lure={on:false,n:new Vector3(),mood:'none',nibble:0,near:null,bite:null,twitched:9,quick:9,landed:9,scared:0}
  let clock=0,next=0,turn=0
  const events=[] // what happened this step, for sounds and splashes
  function add(her,away=null,from=RULE.from,to_=RULE.to){
    for(let i=0;i<14;i++){
      const n=new Vector3(rnd()-.5,rnd()-.5,rnd()-.5).cross(her).normalize().multiplyScalar((from+rnd()*(to_-from))/R).add(her).normalize()
      if(!water(n)||fish.some(f=>gap(f.n,n)<.35)||away&&gap(n,away)<.4)continue
      const r=roll(n);if(!r)return
      const kind=temperOf(r.fishId),t=TEMPERS[kind],dir=new Vector3(rnd()-.5,rnd()-.5,rnd()-.5).cross(n).normalize()
      const f={...r,kind,n,dir,L:shadowLength(r.size),state:'roam',t:0,show:0,speed:0,turned:0,alarm:0,interest:r.eager||0,looks:t.looks,
        bluffs:bluffsIn(r.where,kind,...t.bluffs,rnd),wander:rnd()*9,phase:rnd()*9,shake:0,mouth:0,until:0}
      fish.push(f);return f
    }
  }
  const go=(f,state)=>{f.state=state;f.t=0}
  function flee(f,from){
    if(f.state==='flee')return
    go(f,'flee');f.interest=0;events.push({type:'flee',f})
    t1.copy(f.n).sub(from);t1.addScaledVector(f.n,-t1.dot(f.n));f.away=(t1.lengthSq()>1e-9?t1:t1.copy(f.dir)).clone().normalize()
    next=Math.max(next,clock+2.5+rnd()*2.5)
  }
  const fright=(f,by,from)=>{f.alarm+=by*TEMPERS[f.kind].skittish;if(f.alarm>=1)flee(f,from)}

  /** The float lands. Right on top of a fish scares it, close by makes it look. */
  function land(n){
    Object.assign(lure,{on:true,nibble:0,near:null,bite:null,twitched:9,quick:9,landed:0,mood:'none'});lure.n.copy(n)
    for(const f of fish){
      if(f.state==='flee')continue
      const d=gap(f.n,n),t=TEMPERS[f.kind]
      if(d<.13+.09*t.skittish)fright(f,1.2,n)
      else if(d<t.see+.2)f.interest=Math.max(f.interest,.62-.25*d)
    }
  }
  /** One tug on the float. It calls fish over, but tug after tug, or a tug under its nose, frightens them. */
  function twitch(){
    if(!lure.on)return
    const quick=lure.twitched<RULE.fast;lure.twitched=0
    events.push({type:'twitch'})
    let heard=false
    for(const f of fish){
      if(f.state==='flee')continue
      const d=gap(f.n,lure.n)
      if(d>RULE.call)continue
      heard=true
      if(f.state==='nose'||f.state==='bluff')fright(f,.5,lure.n)
      else if(quick)fright(f,.42,lure.n)
      else{f.interest=Math.min(1,f.interest+.34);if(f.state==='look'&&f.t>.35){f.looks--;go(f,'come')}}
    }
    if(!heard)next=Math.min(next,clock+.9)
  }
  /** She strikes before a real bite. True when there was a fish to frighten; false means she just lifts the line. */
  function strike(){
    const f=lure.near;if(!f||f.state==='flee')return false
    f.interest=.5;f.bluffs=Math.max(f.bluffs,1);fright(f,.62,lure.n)
    if(f.state!=='flee'){go(f,'back')}
    lure.scared=1.3;return true
  }
  const lift=()=>{lure.on=false;lure.near=lure.bite=null;lure.nibble=0;lure.mood='none';for(const f of fish)if(f.state!=='flee')go(f,'roam')}
  /** The fish on the hook leaves the shoal: from here the line has it. */
  const take=f=>{const i=fish.indexOf(f);if(i>=0)fish.splice(i,1);lift();next=clock+6}

  // her: where she stands. rush: 0..1, how hard she is running.
  function update(dt,her,rush=0){
    clock+=dt;events.length=0
    lure.twitched+=dt;lure.landed+=dt;lure.scared=Math.max(0,lure.scared-dt)
    if(fish.length<MOST&&clock>=next){
      // While she fishes, new ones swim in toward the float.
      if(lure.on&&!fish.some(f=>f.state!=='flee'&&gap(f.n,lure.n)<1)){const f=add(lure.n,lure.n,.55,.95);if(f)f.interest=.4}
      else add(her)
      next=clock+(fish.length<3?.12:3+rnd()*4)
    }
    // A float left alone still draws the nearest one in, slower than a good twitch would.
    if(lure.on&&!lure.near&&!lure.scared&&lure.landed>RULE.patience&&lure.twitched>RULE.patience){
      let best=null,d=RULE.lose
      for(const f of fish)if(f.state==='roam'){const g=gap(f.n,lure.n);if(g<d){d=g;best=f}}
      if(best){best.interest=Math.min(1,best.interest+dt*.45);if(best.interest>.7){go(best,'come');lure.near=best}}
    }
    turn=(turn+1)%Math.max(1,fish.length)
    for(let i=fish.length-1;i>=0;i--){
      const f=fish[i],t=TEMPERS[f.kind],far=gap(f.n,her);f.t+=dt
      f.alarm=Math.max(0,f.alarm-dt*.22);f.shake=Math.max(0,f.shake-dt*4);f.mouth+=((f.state==='bite'?1:0)-f.mouth)*Math.min(1,dt*18)
      if(far>RULE.lose||f.state==='flee'&&f.t>1.6){fish.splice(i,1);continue}
      if(rush>.55&&far<1.25&&f.state!=='flee')fright(f,dt*2.6*rush,her)
      let want=.11*t.pace,goal=null,most=1.5,dist=9
      if(lure.on&&f.state!=='flee'){
        to.copy(lure.n).sub(f.n).addScaledVector(f.n,-to.dot(f.n));dist=gap(f.n,lure.n);to.normalize()
        f.interest=Math.max(0,f.interest-dt*(f.state==='nose'||f.state==='bluff'?0:.035))
        const busy=lure.near&&lure.near!==f
        if(f.state==='roam'&&f.interest>.3&&dist<t.see+.55&&!busy&&lure.landed>.35){go(f,'come');lure.near=f}
      }
      const nose=.5*f.L+.018
      if(f.state==='roam'){
        f.wander+=dt*(.5+.5*Math.sin(clock*.7+f.phase))
        goal=t1.copy(f.dir).applyAxisAngle(f.n,.9*Math.sin(f.wander*1.3+f.phase));most=.9
        if(lure.on&&dist<.3)goal=t1.copy(to).negate() // passes round the float
      }else if(f.state==='come'){
        goal=to;most=3.2
        // Eager at first, then it stops short and has a look.
        const stop=f.looks>0?nose+.1+.11*f.looks:nose
        want=clamp((dist-stop)*1.7,0,.34*t.pace)+.02
        if(dist<stop+.02){go(f,f.looks>0?'look':'nose');f.until=.55+rnd()*.6}
        if(f.interest<.12)leave(f)
      }else if(f.state==='look'){
        goal=to;most=2.5;want=.012*Math.sin(clock*2.3)
        if(f.t>4.2){if(rnd()<.65){f.looks--;go(f,'come')}else leave(f)}
      }else if(f.state==='nose'){
        goal=to;most=4;want=clamp((dist-nose)*4,-.12,.2)
        if(f.t>f.until){
          if(f.bluffs>0){f.bluffs--;go(f,'bluff');events.push({type:'bluff',f})}
          else{go(f,'bite');lure.bite=f;events.push({type:'bite',f})}
        }
      }else if(f.state==='bluff'){
        // Mouth shut, it only bumps the float and shakes its head.
        goal=to;most=4;f.shake=1;want=clamp((dist-nose+.012)*5,-.1,.25)
        if(f.t>.62){go(f,'nose');f.until=.6+rnd()*1.1}
      }else if(f.state==='back'){
        goal=t1.copy(to).negate();want=dist<.36?.3:.03;most=5
        if(f.t>1.5){f.looks=Math.max(1,f.looks);go(f,'come')}
      }else if(f.state==='bite'){goal=to;want=0;most=6}
      else if(f.state==='flee'){goal=f.away.addScaledVector(f.n,-f.away.dot(f.n)).normalize();want=1.15*Math.max(.25,1-f.t*.6);most=11}
      // Keep to deep enough water. One fish looks ahead per step.
      if(i===turn||f.shore>clock){
        if(i===turn){
          const look=.17+f.L*.5;ahead.copy(f.n).addScaledVector(f.dir,look/R).normalize()
          if(!water(ahead)){
            let best=0
            for(const a of [.7,-.7,1.4,-1.4,2.3,-2.3,3.1]){ahead.copy(f.dir).applyAxisAngle(f.n,a).multiplyScalar(look/R).add(f.n).normalize();if(water(ahead)){best=a;break}}
            f.shore=clock+.5;f.turnBy=best||3.1
          }
        }
        if(f.shore>clock&&(f.state==='roam'||f.state==='flee')){goal=t1.copy(f.dir).applyAxisAngle(f.n,f.turnBy);most=f.state==='flee'?9:3.2;want*=.7;if(f.state==='flee')f.away.copy(goal)}
      }
      const was=f.turned
      f.turned=was+((goal?steer(f.n,f.dir,goal,most*dt)/Math.max(dt,.001):0)-was)*Math.min(1,dt*8)
      f.speed+=(want-f.speed)*Math.min(1,dt*(f.state==='flee'?14:3.5))
      step(f.n,f.dir,f.speed*dt)
      if(f.state==='flee'&&!water(f.n))f.t=Math.max(f.t,1.3)
      f.phase+=dt*(3.5+Math.abs(f.speed)*26+f.shake*20)
      f.show+=((f.state==='flee'?clamp(1.5-f.t*1.3,0,1):1)-f.show)*Math.min(1,dt*(f.state==='flee'?6:1.4))
    }
    if(lure.near&&(!fish.includes(lure.near)||['flee','roam'].includes(lure.near.state)))lure.near=null
    const near=lure.near
    lure.nibble=near?.state==='bluff'?.45+.4*Math.abs(Math.sin(near.t*26)):0
    lure.mood=!lure.on?'none':lure.scared>0?'scared':near?{come:'come',look:'look',nose:'still',bluff:'still',back:'scared',bite:'bite'}[near.state]||'none':'none'
    return events
  }
  function leave(f){f.interest=0;go(f,'roam');f.dir.applyAxisAngle(f.n,(rnd()<.5?-1:1)*1.2);if(lure.near===f)lure.near=null}
  /** The nearest fish she could throw to: Auto-fish aims at it. */
  const target=(n,near=.6,far=1.6)=>fish.filter(f=>f.state==='roam'&&f.show>.4&&gap(f.n,n)>near&&gap(f.n,n)<far).sort((a,b)=>gap(a.n,n)-gap(b.n,n))[0]
  return {fish,lure,events,update,land,twitch,strike,lift,take,target,clear(){fish.length=0;lift();next=0}}
}
