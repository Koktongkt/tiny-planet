// The fishing dial: one ring that changes shape for every move, so nothing is swapped while she plays. Each frame
// `dialStep` eases it toward the move being asked for, and `drawDial` writes it to the page. Angles run clockwise from the top.
const TURN=Math.PI*2,RING=49,DOTS=18,GAP=TURN*RING/DOTS
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
const near=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b)) // the short way round from b to a
const smooth=v=>{v=clamp(v,0,1);return v*v*(3-2*v)}

/** What the dial asks for: 'wind', 'pull', 'free' (let go), 'flick', 'back' (draw back to cast), 'tap', 'rest' (a word only) or 'none'. */
export function dialMove(s){
  if(s.state==='caught'||s.state==='slipped')return 'rest'
  if(s.auto)return 'none'
  if(s.state==='ready')return 'back'
  if(s.state==='wait')return !s.lure?'rest':['none','look'].includes(s.lure.mood)?'tap':s.lure.mood==='still'||s.lure.mood==='scared'?'rest':'none'
  if(s.state==='bite'||s.state==='lift')return 'flick'
  if(s.state==='reel')return !s.run?'wind':s.run.free?'free':'pull'
  return 'none'
}
export const newDial=()=>({move:'none',live:false,t:0,size:0,grow:0,ring:0,mid:0,half:0,dots:0,at:0,slip:0,reach:RING,bead:0,lift:0,dir:0,go:0,nudge:0,press:0})
const SIZE={rest:41,tap:50,none:0}

// `live`: a thumb or key is doing the move now. Until then the dial shows it. `calm`: reduced motion, so it shows nothing by itself.
export function dialStep(d,s,live,dt,calm=false){
  const move=dialMove(s),k=1-Math.exp(-dt*(calm?26:11)),fast=1-Math.exp(-dt*22)
  if(move!==d.move||live!==d.live){
    if(move!==d.move){d.t=0;if(!calm&&d.size>30&&SIZE[move]==null)d.grow+=95} // a small swell as the move changes
    d.move=move;d.live=live;d.slip=NaN
  }
  d.t+=dt
  // How far the move has got: her thumb's, or the dial showing how.
  const show=calm?.6:0,beat=d.t%1.9
  let amount=0,at=d.at,mid=d.mid,half=0,dir=d.dir,go=0
  if(move==='wind'){
    at=live||calm?s.crank+Math.PI/2:d.at+dt*TURN/1.3
    mid=s.prog*Math.PI;half=s.prog*Math.PI
  }else if(move==='pull'){
    dir=Math.atan2(-s.run.dx,s.run.dy)
    amount=live?clamp(-s.run.dx*s.lean-s.run.dy*s.drag,0,1):show||smooth((d.t%1.2-.12)/.55)*(1-smooth((d.t%1.2-1)/.2))
    at=mid=dir;half=.2+.62*amount;go=1
  }else if(move==='back'){
    amount=live?clamp(s.pull,0,1):show||smooth(beat/1.05)*(1-smooth((beat-1.3)/.16))
    // Back first; once it is drawn, the arrow points up for the flick.
    dir=amount>(d.dir===0?.3:.55)?0:Math.PI
    at=Math.PI-s.side*.55;mid=Math.PI;half=amount*Math.PI;go=1
  }else if(move==='flick'){
    amount=show||smooth((d.t%.9-.1)/.3)*(1-smooth((d.t%.9-.62)/.28))
    dir=at=mid=0;half=.25+.5*amount;go=1
  }
  const seen=move==='wind'||move==='pull'||move==='back'||move==='flick'
  // The bead keeps to the thumb exactly; a change of move only leaves an offset that melts away.
  if(d.slip!==d.slip)d.slip=near(d.at,at)
  d.slip*=1-k;d.at=at+d.slip
  d.mid+=near(mid,d.mid)*k;d.half+=((seen?half:0)-d.half)*(live&&move!=='wind'?fast:k)
  d.reach+=(RING+(move==='pull'||move==='flick'?9*amount:0)-d.reach)*fast
  d.bead+=((seen?1:0)-d.bead)*k;d.lift+=((move==='free'?1:0)-d.lift)*k
  // Holding still for a bigger fish, the ring comes apart as it closes in.
  d.dots+=((move==='free'?1:move==='wind'&&s.chase?Math.min(1,s.chase.dare/1.7):0)-d.dots)*k
  d.ring+=((seen||move==='free'||move==='tap'?1:0)-d.ring)*k
  // The arrow tucks in behind the ring before it comes out somewhere else.
  const turned=Math.abs(near(dir,d.dir))>.02&&go
  if(turned&&d.go<.06)d.dir=dir
  d.go+=((turned?0:go)-d.go)*(turned?fast:k)
  d.nudge=calm?0:2.5*Math.sin(d.t*9)
  d.press=calm||move!=='tap'?d.press*(1-k):.1*Math.sin(Math.PI*clamp((d.t%1.5)/.45,0,1))
  // Its size is a soft spring, so it swells and settles.
  const want=SIZE[move]??60
  for(let i=0,h=Math.min(dt,.05)/2;i<2;i++){d.grow+=((want-d.size)*210-d.grow*(calm?29:21))*h;d.size=Math.max(0,d.size+d.grow*h)}
  return d
}
export function drawDial(d,el){
  const pulse=1-d.press,scale=d.size/60*pulse,on=GAP-(GAP-.1)*d.dots,span=d.half*2*RING,x=Math.sin(d.at)*d.reach,y=-Math.cos(d.at)*d.reach
  el.face.style.transform=`scale(${scale.toFixed(4)})`
  el.face.style.opacity=Math.min(1,d.size/20)
  el.ring.setAttribute('transform',`scale(${scale.toFixed(4)})`)
  el.ring.style.opacity=d.ring
  el.groove.setAttribute('stroke-dasharray',`${on.toFixed(2)} ${(GAP-on).toFixed(2)}`)
  el.groove.setAttribute('transform',`rotate(${(d.dots*d.t*24).toFixed(2)})`)
  el.fill.setAttribute('stroke-dasharray',`${span.toFixed(2)} 999`)
  el.fill.setAttribute('transform',`rotate(${((d.mid-d.half)/TURN*360-90).toFixed(2)})`)
  el.fill.style.opacity=clamp(d.half*8,0,1)
  el.bead.setAttribute('transform',`translate(${x.toFixed(2)} ${(y-16*d.lift).toFixed(2)}) scale(${(1+.7*d.lift).toFixed(3)})`)
  el.bead.style.opacity=d.bead*(1-d.lift)
  el.arrow.setAttribute('transform',`rotate(${(d.dir/TURN*360).toFixed(2)}) translate(0 ${(-(50+32*d.go+d.nudge*d.go)*scale).toFixed(2)})`)
  el.arrow.style.opacity=d.go
  el.word.style.opacity=clamp((d.size-12)/24,0,1)
  el.word.style.transform=`scale(${pulse.toFixed(3)})`
}
