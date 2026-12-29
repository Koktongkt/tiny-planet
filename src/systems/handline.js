// Fishing: the player's thumb is her hands. Pure rules, no DOM and no three.js. Guide: docs/fishing.md
import {RARE,FISH} from './fish.js'
import {integrate} from '../physics/springs.js'

export const HANDS={castS:1.05,biteS:1.7,liftS:1.8,slackS:7,maxRate:3.1,spooks:3,landS:2.5,missS:1.16}
// Which way the fish goes on screen (x right, y down), and so which way to pull: always the other way.
export const WAYS={right:[1,0],left:[-1,0],out:[0,-1],dive:[0,1]}
// Each kind of fish fights its own way, and each way has its own answer.
//   steady  pulls any of the four ways: pull the other way
//   dart    quick dashes left and right that tire fast
//   dive    goes down and sulks: lift the rod and hold it there
//   leap    runs, then jumps clear of the water: let go while it is in the air
//   bolt    one long hard run: let it go, then wind while it is spent
//   sham    looks beaten, then goes again: keep winding slowly
export const FIGHTS={
  minnow:'dart',bitterling:'dart',sardine:'dart',dace:'dart',loach:'dart',ayu:'dart',
  catfish:'dive',flounder:'dive',goby:'dive',rockfish:'dive',black_bream:'dive',
  trout:'leap',mountain_trout:'leap',char:'leap',golden_char:'leap',flying_fish:'leap',mahi_mahi:'leap',
  mackerel:'bolt',horse_mackerel:'bolt',bonito:'bolt',yellowtail:'bolt',tuna:'bolt',
  lake_lord:'sham',moonlit_koi:'sham',silver_wanderer:'sham'
}
// tire: how fast it tires on its own and when answered well. pull: how hard it strains the line. loss: line it takes back.
const STYLE={
  steady:{tire:[.1,.48],pull:1,loss:.07},sham:{tire:[.1,.48],pull:1,loss:.07},
  dart:{tire:[.34,.5],pull:.82,loss:.035},dive:{tire:[.05,.42],pull:.95,loss:.02},
  leap:{tire:[.16,.6],pull:.95,loss:.05},bolt:{tire:[.1,.36],pull:1,loss:.06}
}
// A jump: the rush up, then the time in the air.
export const LEAP={rush:.5,air:.95}
// Now and then a bigger fish comes for a small one on the line. Keep winding and it gives up; hold still for `dare` seconds
// and it takes the small one, and then there are `strike` seconds to flick up or both are gone.
export const CHASE={from:.32,stay:5.5,shore:.88,dare:1.9,strike:1.35}
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v))
// How the fight feels. heft: a fish's weight from its length. swim and water: what pushes it along and what slows it,
// so a heavy one is slow to turn and carries on past. glide: seconds it keeps coming after she stops winding.
// rod: how fast and how loosely the rod springs. None of these change how much of the line is wound in or how it snaps.
export const WEIGHT={heft:size=>clamp(.5+size/45,.6,2.5),swim:24,water:6.5,glide:[.08,.15],rod:[17,.24]}
// Every fish runs at least once. Rarer and longer ones take more turns, run more often and change way more.
export function handSession(fishId,seed=1,size=FISH[fishId].size[0]){
  return hookFish({state:'ready',t:0,wait:1.65+(seed%1000)*.0024,turnSide:seed%2?1:-1,fx:.5,holding:false,
    tension:0,prog:0,idle:0,nibble:0,quiet:false,gentle:false,auto:false,
    pull:0,peak:0,power:0,side:0,twitch:0,lure:null,crank:0,rate:0,lean:0,yank:0,lift:0,
    clicks:0,spook:0,spooks:0,
    lurker:null,chase:null,took:null,current:0,
    drag:0,out:0,deep:0,vx:0,due:0,flex:{x:0,v:0},bag:[],way:null,dice:(seed*48271*7919+12820163)%2147483647,run:null},fishId,size)
}
// The fish that took the bait decides how hard the fight is. With shadows in the water that is only known at the bite.
export function hookFish(s,fishId,size){
  const rank=RARE[FISH[fishId].rarity]??0,runs=1+rank+(size>=40&&rank<2?1:0)+(FIGHTS[fishId]==='dart'?1:0)
  return Object.assign(s,{fishId,size,heft:WEIGHT.heft(size),vx:0,due:0,rank,fight:FIGHTS[fishId]||'steady',air:0,easy:0,sham:0,shams:0,turns:4.2+rank*1.5+Math.min(2.8,size/40),runs:Array.from({length:runs},(_,i)=>(i+.75)/(runs+.7))})
}
// A slow phone may spend a second in one frame. Waiting keeps real time; anything she must answer does not jump ahead.
export const handDt=(state,elapsed)=>clamp(elapsed,0,state==='cast'||state==='wait'?2:state==='bite'?.1:.05)
// The four ways come out of a shuffled bag, so every one turns up and none comes twice running.
function nextWay(s){
  const roll=()=>(s.dice=(s.dice*16807+11)%2147483647)/2147483647
  if(!s.bag.length){
    s.bag=Object.keys(WAYS)
    for(let i=3;i;i--){const j=Math.floor(roll()*(i+1));[s.bag[i],s.bag[j]]=[s.bag[j],s.bag[i]]}
    if(s.bag[0]===s.way)s.bag.push(s.bag.shift())
  }
  return s.way=s.bag.shift()
}
// Let go for a jump or a long run. Everything else is answered with a pull.
const head=(r,way)=>{r.way=way;[r.dx,r.dy]=WAYS[way]||[0,0];r.free=way==='leap'||way==='bolt';r.at=r.t}
// The legs of one run, first to last.
function legs(s){
  const side=()=>(s.way=s.way==='left'?'right':s.way==='right'?'left':s.turnSide>0?'right':'left'),hard=s.rank>=2
  if(s.fight==='dart')return [side(),side()]
  if(s.fight==='dive')return ['dive']
  if(s.fight==='leap')return hard?[side(),'leap',side(),'leap']:[side(),'leap']
  if(s.fight==='bolt')return hard?['bolt',side(),'bolt']:['bolt']
  return hard?[nextWay(s),nextWay(s),nextWay(s)]:[nextWay(s),nextWay(s)]
}
function startRun(s,list=legs(s)){
  s.run={stamina:1,t:0,at:0,n:0,legs:list,each:1/list.length,against:0}
  head(s.run,list[0])
}
function enter(s,state){s.state=state;s.t=0;return s}

// What the rod is holding: the line's strain, more for a heavy fish, with its beats and its lunges on top.
function rodLoad(s){
  if(s.state==='bite')return .28
  if(s.state==='caught')return .16+.55*Math.min(1,s.size/70)+.16*struggle(s.t)*Math.sin(s.t*21)
  if(s.state!=='reel'&&s.state!=='lift')return 0
  if(s.air)return .1+.16*Math.abs(Math.sin(s.t*17)) // a fish in the air pulls on nothing but its own shaking
  const beats=s.run?s.run.stamina*Math.max(0,Math.sin(s.t*9.5)):0
  return Math.min(1.35,s.tension*(.72+.2*s.heft)+(.1+.05*s.heft)*beats+.16*Math.abs(s.vx)*s.heft+.35*s.yank)
}
// i: pull 0..1, cast, strike, turn (signed turns since the last step), lean and drag -1..1 on screen (right and down)
export function handStep(s,dt,i){
  s.t+=dt
  s.yank=Math.max(0,s.yank-dt*1.9)
  s.spook=Math.max(0,s.spook-dt*.8)
  s.twitch=Math.max(0,s.twitch-dt*3.2)
  integrate(s.flex,rodLoad(s),WEIGHT.rod[0],WEIGHT.rod[1],Math.min(dt,.1))
  if(s.state==='ready'){
    s.side+=((i.aim||0)-s.side)*Math.min(1,dt*10)
    s.pull+=(i.pull-s.pull)*Math.min(1,dt*16)
    if(i.cast){s.power=clamp(i.power??s.pull,.15,1);enter(s,'cast')}
    return s
  }
  if(s.state==='cast')return s.t>=HANDS.castS?enter(s,'wait'):s
  if(s.state==='wait'&&s.lure){
    // Live fish decide when they bite (systems/shoal.js). She twitches the float, strikes, or lifts it out to throw again.
    const l=s.lure
    s.nibble=l.nibble
    s.lift+=((i.pull<0?-i.pull:0)-s.lift)*Math.min(1,dt*10)
    if(i.twitch&&s.t>.3){s.twitch=1;l.twitch=true}
    if(l.bite)return enter(s,'bite')
    if(i.strike&&s.t>.35){
      s.yank=.5
      if(!l.near){s.pull=0;return enter(s,'ready')}
      l.strike=true;s.spook=1;s.spooks++
    }
    return s
  }
  if(s.state==='wait'){
    // Striking at a nibble frightens it off. It comes back, but only so often.
    if(i.strike&&s.t>.35&&s.spook<.4){
      s.spook=1;s.spooks++;s.nibble=0;s.yank=.5
      if(s.spooks>=HANDS.spooks&&!s.gentle)return enter(s,'slipped')
      s.wait=s.t+2.5+.35*s.spooks
    }
    const left=s.wait-s.t
    s.lift+=((i.pull<0?-i.pull:0)-s.lift)*Math.min(1,dt*10)
    s.nibble=Math.max(0,1-Math.abs(left-1.02)*6,1-Math.abs(left-.45)*7)
    return left<=0?enter(s,'bite'):s
  }
  if(s.state==='bite'){
    if(i.strike||s.quiet&&s.t>=.55){
      s.yank=1;s.tension=.4
      // The big one has the hook now, and a whole new fight begins.
      if(s.chase){const {fishId,size}=s.chase;s.chase=null;hookFish(s,fishId,size);s.prog=.1;s.idle=0;s.tension=.5}
      return enter(s,'reel')
    }
    return s.t>=(s.chase?CHASE.strike:HANDS.biteS)*(s.gentle?1.65:1)?enter(s,'slipped'):s
  }
  if(s.state==='lift'){
    s.rate*=Math.exp(-dt*8)
    if(i.strike||s.quiet&&s.t>=.6){s.yank=1;return enter(s,'caught')}
    // Too slow to lift it: the fish dives again and has to be wound back in.
    if(s.t>=HANDS.liftS*(s.gentle?1.65:1)){s.prog=.78;s.idle=0;return enter(s,'reel')}
    return s
  }
  if(s.state!=='reel')return s

  // Her hand turns exactly as far as the thumb did; only the shown speed is smoothed.
  s.crank+=i.turn*Math.PI*2
  const turned=Math.abs(i.turn),speed=Math.min(HANDS.maxRate,turned/Math.max(dt,.001))
  s.rate+=(speed-s.rate)*Math.min(1,dt*7)
  s.clicks+=turned*6
  s.lean+=(clamp(i.lean,-1,1)-s.lean)*Math.min(1,dt*12)
  s.drag+=(clamp(i.drag||0,-1,1)-s.drag)*Math.min(1,dt*12)
  s.holding=s.rate>.15

  if(s.lurker&&!s.run&&!s.sham&&s.prog>=CHASE.from&&s.prog<.7){s.chase={...s.lurker,t:0,dare:0};s.lurker=null}
  if(s.chase){
    const c=s.chase;c.t+=dt;c.dare=turned>0?Math.max(0,c.dare-dt*2):c.dare+dt
    if(c.dare>=CHASE.dare){s.took=c;s.run=null;s.air=0;return enter(s,'bite')}
    if(c.t>CHASE.stay&&!c.dare||s.prog>CHASE.shore)s.chase=null
  }
  const nextRun=s.runs[0]
  if(!s.run&&!s.chase&&nextRun!=null&&s.prog>=nextRun){
    s.runs.shift()
    startRun(s)
  }
  let aim=.3+Math.min(.4,s.rate*.14)
  // Winding sets the fish moving toward her. All of it arrives, a moment later for a heavy one. A spent fish comes easily.
  const m=s.heft,slow=1/(.55+.45*m)
  s.easy=Math.max(0,s.easy-dt)
  if(!s.run)s.due+=turned/s.turns*(s.easy?1.6:1)
  const came=s.due*(1-Math.exp(-dt/(WEIGHT.glide[0]+WEIGHT.glide[1]*m)));s.due-=came;s.prog=Math.min(1,s.prog+came)
  // Sideways it has momentum: its own swimming and her rod push it, the water slows it.
  const swim=to=>{const h=Math.min(dt,.05)/2;for(let k=0;k<2;k++){s.vx+=(WEIGHT.swim*(to-s.fx)-WEIGHT.water*s.vx)/m*h;s.fx+=s.vx*h}}
  let air=0
  if(s.run){
    const r=s.run,style=STYLE[s.fight]
    r.t+=dt
    if(r.way==='bolt')s.clicks+=dt*15*Math.min(1,.4+s.out) // the line screams off the reel
    // Answer it and it tires: a pull the other way, or for a jump and a long run an open hand. Winding strains the line.
    const against=r.free?1-clamp(Math.max(Math.abs(s.lean),Math.abs(s.drag),s.rate*.9)*1.5-.3,0,1):clamp(-s.lean*r.dx-s.drag*r.dy,0,1)
    r.against=against
    if(r.way==='leap'){
      const u=(r.t-r.at-LEAP.rush)/LEAP.air
      r.stamina-=dt*r.each/(LEAP.rush+LEAP.air)
      air=u>0&&u<1?Math.sin(u*Math.PI):0
      aim=u>0&&u<1?.3+.85*(1-against):.55
    }else{
      r.stamina-=dt*(style.tire[0]+style.tire[1]*against)
      aim=(.6+(1-against)*.27)*style.pull+Math.min(1,s.rate*.75)*.36
      if(r.way==='bolt')aim=.5+.4*(1-against)+Math.min(1,s.rate*.75)*.2
    }
    s.prog=Math.max(0,s.prog-dt*style.loss*(r.free?1:1-against))
    if(r.way!=='leap')swim(.5-r.dx*(.46-.2*against)) // met with the rod, it cannot get as far
    else swim(s.fx)
    // One leg done, on to the next, so the answer has to change too.
    if(r.stamina<=1-(r.n+1)*r.each+1e-6){
      if(++r.n<r.legs.length){head(r,r.legs[r.n]);s.tension*=.7}
      else{
        s.run=null
        if(s.fight==='dive'||s.fight==='bolt'||s.fight==='leap')s.easy=1.7
        // An old one floats as if beaten, then has one more go. Hard winding then jerks the line.
        if(s.fight==='sham'&&!r.encore&&s.shams<2){s.shams++;s.sham=1.5}
      }
    }
  }else{
    // Between runs it follows the rod: lean left and it is led left.
    swim(.5+s.current*.16-s.lean*.3+(s.sham?.02:.13)*Math.sin(s.t*1.7+s.turnSide)*(1-s.prog*.7))
    if(s.idle>.7&&!s.chase)s.prog=Math.max(0,s.prog-dt*.035) // a slack line lets it drift back out
    if(s.sham&&(s.sham=Math.max(0,s.sham-dt))===0){if(s.rate>1.25)s.tension=Math.min(.94,s.tension+.32);startRun(s,[nextWay(s)]);s.run.encore=true}
  }
  s.air=s.run?.way==='leap'?air:0 // the last step of a jump may already have ended the run
  s.out+=((s.run?.way==='bolt'?.75+.5*s.run.against:s.run?.way==='out'?1-.45*s.run.against:0)-s.out)*Math.min(1,dt*slow*(s.run?2.9:1.6))
  s.deep+=((s.run?.way==='dive'?1-.55*s.run.against:0)-s.deep)*Math.min(1,dt*slow*(s.run?4.6:3))
  s.tension+=(aim-s.tension)*Math.min(1,dt*(aim>s.tension?(s.run?.7:1.35):2.6))
  s.tension=clamp(s.tension,.04,s.quiet?.8:1.05)
  s.idle=turned>0||s.run||s.chase?0:s.idle+dt
  if(s.tension>=1||s.idle>=HANDS.slackS*(s.gentle?1.5:1))return enter(s,'slipped')
  return s.prog>=1?enter(s,'lift'):s
}

// Auto-fish: the same moves a calm player would make, so she fishes on her own and nothing needs touching.
export function autoHands(s,dt){
  const i={turn:0,lean:0,drag:0,pull:0,strike:false,cast:false}
  if(s.state==='ready'){const far=s.goal?.power??.7;i.aim=s.goal?.side??0;i.pull=Math.min(far,s.t*.7);if(s.t>1.35){i.cast=true;i.power=far}}
  else if(s.state==='wait')i.twitch=!!s.lure?.wants
  else if(s.state==='bite')i.strike=s.t>.45
  else if(s.state==='lift')i.strike=s.t>.7
  else if(s.state==='reel'){
    if(s.run){i.lean=-s.run.dx*.92;i.drag=-s.run.dy*.92}
    else if(s.t>.35){i.turn=dt*(s.sham?.6:1.05+.35*Math.sin(s.t*2.1));i.lean=.25*Math.sin(s.t*.9)}
  }
  return i
}

// A hooked fish out of the water: hard kicks with short rests.
export const struggle=t=>.3+.7*Math.max(0,Math.sin(t*4.4+.6))

// How the fish swims, seen from above, so it answers the same hand that moves her. Lengths are in the water's units;
// x is her left and z is away from her. a is where the nose points: 0 is toward her, positive is her left.
export const newSwim=()=>({x:0,z:.4,a:0,phase:0,amp:.5,bend:0,show:0})
export function fishSwim(v,s,dt,L){
  const ease=k=>Math.min(1,dt*k)
  let a=0,beat=6,amp=.5,show=.9,x,z,snap=9,bend=0
  if(s.state==='wait'){
    // Circles in, noses the float on each nibble and bolts if she strikes too soon.
    const far=clamp((s.wait-s.t-.7)/2,0,1),phi=1.15*Math.sin(s.t*.85+s.turnSide)
    const gap=.5*L+.02+.24*far+.045*(1-s.nibble)+.2*s.spook
    x=gap*Math.sin(phi);z=gap*Math.cos(phi)
    a=-phi+.7*far*Math.cos(s.t*.85+s.turnSide)+(s.spook>.25?Math.PI:0)
    beat=5+5*s.nibble+16*s.spook;amp=.45+.4*s.nibble+.8*s.spook;show=.45+.45*(1-far);snap=4+6*s.nibble
  }else{
    if(s.state==='bite'){a=s.turnSide*2.5;beat=15;amp=1}
    else if(s.state==='lift'){a=.55*Math.sin(s.t*13);beat=24;amp=1.4;show=1}
    else if(s.state==='slipped'){a=Math.PI*.95;beat=20;amp=1.2;show=.9*Math.max(0,1-s.t*1.1)}
    else if(s.run){
      // It heads its own way. Pulling against it bends its nose back toward her and wears it down.
      const r=s.run,g=r.against||0,side=r.dx||-s.turnSide
      a=r.dx?-side*(2.05-.95*g):r.way==='leap'?(s.way==='left'?1.9:-1.9):r.way==='bolt'?-side*3:r.way==='out'?-side*(3-1.1*g):-side*(1.5+.9*Math.sin(s.t*4.5)-.5*g)
      a+=.16*Math.sin(s.t*19)*r.stamina
      beat=11+13*r.stamina;amp=.75+.65*r.stamina;bend=side*.5*g
      if(r.way==='dive')show=.42+.35*g
      if(r.way==='bolt')beat=30,amp=1.3,bend=0
    }else if(s.sham){
      // Floating as if beaten. A flick of the tail gives it away.
      a=s.turnSide*1.7+.12*Math.sin(s.t*2);beat=s.sham<.55?22:1.5;amp=s.sham<.55?.7:.12;show=1
    }else{
      // Wound in, it is led by the nose. With no pull on the line it turns away and holds its ground.
      const pull=Math.min(1,s.rate*.8)
      a=-s.lean*.65+(1-pull)*s.turnSide*(1.15+.25*Math.sin(s.t*1.6))+pull*.2*Math.sin(s.crank)
      beat=6+7*pull;amp=.45+.4*pull+.3*s.yank
      if(s.chase){a+=.5*Math.sin(s.t*9);beat=22;amp=1} // it has seen what is behind it
    }
    // The line holds it by the mouth, so the body trails behind the float.
    x=-Math.sin(v.a)*.47*L;z=Math.cos(v.a)*.47*L
    if(s.state==='slipped')z+=s.t*.5,x+=s.turnSide*s.t*.16
    snap=30
  }
  const turn=Math.atan2(Math.sin(a-v.a),Math.cos(a-v.a)),step=turn*ease(s.state==='wait'?4:7.5/(.55+.45*(s.heft??1)))
  v.a+=step
  v.bend+=(clamp(bend-turn*.35,-.6,.6)-v.bend)*ease(9)
  v.x+=(x-v.x)*ease(snap);v.z+=(z-v.z)*ease(snap)
  v.phase=(v.phase+dt*beat)%(Math.PI*200)
  v.amp+=(amp-v.amp)*ease(6);v.show+=(show-v.show)*ease(5)
  return v
}

// Reads a thumb. Circles count by how far the direction of travel turns, so they can be drawn anywhere,
// any size, either way round. Scrubbing back and forth does not count as winding.
export function thumb(size=390,tall=844){
  const throwPx=clamp(size*.36,110,170)
  let tapped=false,downAt=0,far=0,down=null,last=null,heading=null,spin=0,turn=0,trail=[],peak=0,struck=false,left=null,anchor=0,anchorY=0
  const g={
    held:false,x:0,y:0,phase:null,
    down(x,y,t){downAt=t;far=0;down={x,y};last={x,y};g.x=x;g.y=y;g.held=true;heading=null;spin=0;trail=[{x,y,t}];peak=0;struck=false;anchor=x;anchorY=y;g.phase=null},
    move(x,y,t){
      if(!down)return
      g.x=x;g.y=y;far=Math.max(far,Math.hypot(x-down.x,y-down.y))
      trail.push({x,y,t});while(trail.length>2&&t-trail[0].t>130)trail.shift()
      const dx=x-last.x,dy=y-last.y
      if(Math.hypot(dx,dy)<5)return
      const h=Math.atan2(dy,dx)
      if(heading!=null){
        const d=Math.atan2(Math.sin(h-heading),Math.cos(h-heading))
        if(Math.abs(d)<1.9){
          spin=spin*.86+d
          turn+=d/(Math.PI*2)
          // Where on its circle the thumb is, so the reel handle can sit at the same place.
          if(Math.abs(spin)>.5)g.phase=h-Math.sign(spin)*Math.PI/2
        }else spin=0
      }
      heading=h;last={x,y}
      peak=Math.max(peak,g.pull())
    },
    // A quick flick can start and end inside one slow frame: keep it for the next look.
    up(t=downAt+999){
      if(down&&far<14&&t-downAt<320)tapped=true
      const a=trail[0],b=trail.at(-1)
      left=down&&!struck&&a?{px:a.y-b.y,speed:g.speedUp()}:null
      down=null;g.held=false
    },
    tap(){const v=tapped;tapped=false;return v},
    // Where she aims: how far to the side of where the thumb went down.
    side:()=>down?clamp((g.x-down.x)/(throwPx*.85),-1,1):0,
    // A thumb resting on the glass counts as an open hand.
    still:t=>!down||t-(trail.at(-1)?.t??t)>140,
    pull:()=>down?clamp((g.y-down.y)/throwPx,-1,1):0,
    peak:()=>peak,
    speedUp(){const a=trail[0],b=trail.at(-1);return a&&b&&b.t>a.t?(a.y-b.y)/(b.t-a.t):0},
    flick(px=30,speed=.4){
      if(left){const l=left;left=null;if(l.px>=px&&l.speed>=speed)return true}
      const a=trail[0],b=trail.at(-1)
      if(!down||!a||a.y-b.y<px||g.speedUp()<speed){if(g.speedUp()<=0)struck=false;return false}
      if(struck)return false
      return struck=true
    },
    // A new stage starts from a still thumb, so the flick that cast the line can't also strike.
    rest(){tapped=false;trail=trail.slice(-1);struck=false;left=null},
    anchor(){anchor=g.x;anchorY=g.y},
    lean:()=>down?clamp((g.x-anchor)/64,-1,1):0,
    // Down there may be little glass left under the thumb, so a full pull is as much as there is room for.
    drag(){const d=g.y-anchorY;return down?clamp(d/(d>0?clamp((tall-anchorY)*.6,22,64):64),-1,1):0},
    take(){const v=turn;turn=0;return v},
  }
  return g
}
