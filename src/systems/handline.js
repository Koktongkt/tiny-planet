// Rough try-out (?fishing=hands): the player's thumb is her hands. Pure rules, no DOM and no three.js.
// Shares the session shape of systems/fish.js, so the water view, sounds and landing keep working.
import {newReel,RARE,FISH} from './fish.js'

export const HANDS={castS:1.05,biteS:2.6,liftS:2.2,slackS:9,maxRate:3.1}
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v))
// Small fish take a few turns. Rarer and longer ones take more, and run more often.
export function handSession(fishId,seed=1,size){
  const s=newReel(fishId,seed,size),rank=RARE[FISH[fishId].rarity]??0
  const runs=rank+(s.size>=40&&rank<3?1:0)
  return Object.assign(s,{hands:true,state:'ready',pull:0,peak:0,power:0,crank:0,rate:0,lean:0,yank:0,lift:0,
    turns:3.4+rank*1.5+Math.min(2.5,s.size/45),clicks:0,
    runs:Array.from({length:runs},(_,i)=>(i+.75)/(runs+.7)),run:null})
}
function enter(s,state){s.state=state;s.t=0;return s}

// i: pull 0..1, cast, strike, turn (signed turns since the last step), lean -1..1 on screen, easy (hold controls), held
export function handStep(s,dt,i){
  s.t+=dt
  s.yank=Math.max(0,s.yank-dt*1.9)
  if(s.state==='ready'){
    s.pull+=(i.pull-s.pull)*Math.min(1,dt*16)
    if(i.cast){s.power=clamp(i.power??s.pull,.15,1);enter(s,'cast')}
    return s
  }
  if(s.state==='cast')return s.t>=HANDS.castS?enter(s,'wait'):s
  if(s.state==='wait'){
    const left=s.wait-s.t
    s.lift+=((i.pull<0?-i.pull:0)-s.lift)*Math.min(1,dt*10)
    s.nibble=Math.max(0,1-Math.abs(left-1.02)*6,1-Math.abs(left-.45)*7)
    return left<=0?enter(s,'bite'):s
  }
  if(s.state==='bite'){
    if(i.strike||s.quiet&&s.t>=.55){s.yank=1;s.tension=.4;return enter(s,'reel')}
    return s.t>=HANDS.biteS*(s.gentle?1.65:1)?enter(s,'slipped'):s
  }
  if(s.state==='lift'){
    s.rate*=Math.exp(-dt*8)
    if(i.strike||s.t>=HANDS.liftS){s.yank=1;return enter(s,'caught')}
    return s
  }
  if(s.state!=='reel')return s

  // Her hand turns exactly as far as the thumb did; only the shown speed is smoothed.
  s.crank+=i.turn*Math.PI*2
  const turned=Math.abs(i.turn),speed=Math.min(HANDS.maxRate,turned/Math.max(dt,.001))
  s.rate+=(speed-s.rate)*Math.min(1,dt*7)
  s.clicks+=turned*6
  s.lean+=(clamp(i.lean,-1,1)-s.lean)*Math.min(1,dt*12)
  s.holding=s.rate>.15

  const nextRun=s.runs[0]
  if(!s.run&&nextRun!=null&&s.prog>=nextRun){
    s.runs.shift()
    const dir=(s.side*(s.runs.length%2?1:-1))
    s.run={dir,stamina:1,t:0}
  }
  let aim=.3+Math.min(.34,s.rate*.13)
  if(s.run){
    const r=s.run
    r.t+=dt
    // Pull against the fish and it tires. Winding while it runs strains the line.
    const against=i.easy?(i.held?0:.62):clamp(-s.lean*r.dir,0,1)
    r.against=against
    r.stamina-=dt*(.17+.5*against)
    aim=.62+(1-against)*.16+Math.min(1,s.rate*.75)*.42
    s.prog=Math.max(0,s.prog-dt*.05*(1-against))
    s.fx+=(.5-r.dir*.46-s.fx)*Math.min(1,dt*2.6)
    if(r.stamina<=0){s.run=null;s.rested=s.t}
  }else{
    s.fx+=(.5+.13*Math.sin(s.t*1.7+s.side)*(1-s.prog*.7)-s.fx)*Math.min(1,dt*2.4)
    s.prog=Math.min(1,s.prog+turned/s.turns)
  }
  s.tension+=(aim-s.tension)*Math.min(1,dt*(aim>s.tension?(s.run?.75:1.35):2.6))
  s.tension=clamp(s.tension,.04,s.quiet?.8:1.05)
  s.idle=turned>0||s.run?0:s.idle+dt
  if(s.tension>=1||s.idle>=HANDS.slackS*(s.gentle?1.5:1))return enter(s,'slipped')
  return s.prog>=1?enter(s,'lift'):s
}

// Reads a thumb. Circles count by how far the direction of travel turns, so they can be drawn anywhere,
// any size, either way round. Scrubbing back and forth does not count as winding.
export function thumb(size=390){
  const throwPx=clamp(size*.36,110,170)
  let down=null,last=null,heading=null,spin=0,turn=0,trail=[],peak=0,struck=false,anchor=0
  const g={
    held:false,x:0,y:0,phase:null,
    down(x,y,t){down={x,y};last={x,y};g.x=x;g.y=y;g.held=true;heading=null;spin=0;trail=[{x,y,t}];peak=0;struck=false;anchor=x;g.phase=null},
    move(x,y,t){
      if(!down)return
      g.x=x;g.y=y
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
    up(){down=null;g.held=false},
    pull:()=>down?clamp((g.y-down.y)/throwPx,-1,1):0,
    peak:()=>peak,
    speedUp(){const a=trail[0],b=trail.at(-1);return a&&b&&b.t>a.t?(a.y-b.y)/(b.t-a.t):0},
    flick(px=30,speed=.4){
      const a=trail[0],b=trail.at(-1)
      if(!down||!a||a.y-b.y<px||g.speedUp()<speed){if(g.speedUp()<=0)struck=false;return false}
      if(struck)return false
      return struck=true
    },
    anchor(){anchor=g.x},
    lean:()=>down?clamp((g.x-anchor)/64,-1,1):0,
    take(){const v=turn;turn=0;return v},
  }
  return g
}
