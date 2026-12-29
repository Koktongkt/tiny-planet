// Fishing by hand: drag back and flick to cast, flick up to strike, draw circles to wind, pull against a run. The bead shows each move, then follows the thumb along the same track.
import React,{useEffect,useRef,useState} from 'react'
import {handStep,handDt,autoHands,thumb,HANDS} from '../../systems/handline.js'
import {activity,stopActivity,captionActivity} from '../../collections/activity.js'
import {fishingCue,fishingFlow} from './fishingCue.js'
import {aimCast} from '../../game/castSites.js'
import {TOUCH} from '../../touch.jsx'
import {planetRef} from '../../common.jsx'
import './handline.css'

// One or two words, because the bead already shows the move. With a keyboard the key follows as a small tag.
const PULL={right:['Pull left','A'],left:['Pull right','D'],out:['Pull back','S'],dive:['Lift up','W'],leap:['Let go!'],bolt:['Let it run']}
const TEMPT={none:['Tap','S'],look:['Tap','S'],still:['Wait…'],scared:['Shh…']}
function say(s){
  if(s.state==='caught')return ['Got it!']
  if(s.state==='slipped')return ['It got away']
  if(s.auto)return []
  if(s.state==='ready')return ['Cast','E']
  if(s.state==='wait')return s.lure?TEMPT[s.lure.mood]||[]:s.spook>0?['Shh…']:['Wait…']
  if(s.state==='bite')return ['Flick up!','E']
  if(s.state==='reel')return s.run?PULL[s.run.way]:s.sham&&s.shams>1?['Slowly…','E']:['Wind','E']
  return s.state==='lift'?['Flick up!','E']:[]
}
const PULLS=['KeyA','KeyD','KeyW','KeyS','ArrowLeft','ArrowRight','ArrowUp','ArrowDown']
const CIRCLE=2*Math.PI*36
// While a thumb is down the bead is that thumb: how far back, how far round, how far to the side.
function follow(el,s,g,steady){
  if(!el)return
  const live=g.held||steady&&(s.state==='reel'||s.pull>.05)
  el.classList.toggle('live',live)
  el.classList.toggle('tight',s.state==='reel'&&s.tension>.68)
  const fill=el.querySelector('.fill'),bead=el.querySelector('.bead')
  if(!bead)return
  if(fill&&s.state==='reel'&&!s.run)fill.style.strokeDasharray=`${s.prog*CIRCLE} ${CIRCLE}`
  if(s.state==='wait'||s.run?.free||!live){bead.style.transform='';return}
  if(s.state==='reel'&&!s.run)bead.style.transform=`rotate(${s.crank}rad)`
  else{
    const k=s.state==='ready'?1-2*Math.max(0,s.pull):s.run?-s.run.dx*s.lean-s.run.dy*s.drag:g.pull()<0?-g.pull()*2-1:-1
    bead.style.transform=`translate(${s.state==='ready'?s.side*26:0}px,${-34*Math.max(-1,Math.min(1,k))}px)`
  }
}
export default function Handline({cast,session:s,finish,cancel}){
  const [,draw]=useState(''),hint=useRef(),calls=useRef()
  calls.current={finish,cancel}
  useEffect(()=>{
    document.documentElement.classList.add('tp-handline')
    const g=thumb(Math.min(innerWidth,innerHeight),innerHeight),keys=new Set(),P=window.__player
    let base=cast.target,shown='',poke=false,swing=null
    let raf,last,ended=false,key='',tapped=false,letGo=false,wind=0,clicks=0,hadRun=false,heard=false,airborne=false
    const cue=event=>{
      const {sound,level,caption}=fishingCue(event,s)
      if(sound)activity(sound,level,caption,'fishing')
      else captionActivity(caption)
    }
    const audio=f=>{try{const a=window.__tpAudio?.fishing;if(a)f(a)}catch{/* Optional audio. */}}
    const flow=a=>a.drive(...fishingFlow(s)),click=a=>a.hit('click',.5,.75+.25*s.tension)
    const buzz=ms=>{try{navigator.vibrate?.(ms)}catch{/* iPhone browsers have none. */}}
    const winding=()=>keys.has('KeyE')||keys.has('Space')||keys.has('Enter')
    function stop(){if(!ended&&!['caught','slipped'].includes(s.state)){ended=true;calls.current.cancel()}}
    function step(t){
      if(ended)return
      const dt=last==null?0:handDt(s.state,(t-last)*.001)
      last=t
      if(!document.hidden&&!window.__fishPause&&dt){
        const prior=s.state,hold=!s.auto&&winding()
        // Keys wind up and turn the reel at a steady pace.
        wind=s.state==='ready'&&hold?Math.min(1,wind+dt*1.15):s.state==='ready'&&!letGo?0:wind
        const auto=hold||wind>0
        const i={strike:tapped,twitch:poke||g.tap(),cast:false,turn:g.take(),lean:0,pull:auto?wind:g.pull()}
        if(s.state==='ready'){
          i.pull=Math.max(0,i.pull)
          i.aim=keys.has('KeyA')||keys.has('ArrowLeft')?-1:keys.has('KeyD')||keys.has('ArrowRight')?1:g.side()
          if(auto&&letGo&&wind>.12){i.cast=true;i.power=wind}
          else if(g.peak()>.2&&(letGo||g.speedUp()>.35)){i.cast=true;i.power=g.peak()}
        }else if(s.state==='wait')i.strike||=g.flick(34,.55)
        else if(s.state==='bite')i.strike||=g.flick(28,.35)
        else if(s.state==='lift')i.strike||=g.flick(48,.75)
        else if(s.state==='reel'){
          if(hold)i.turn=dt*1.55
          const run=s.run?s.runs.length+':'+s.run.n:false
          if(run&&run!==hadRun){g.anchor();cue(['leap','bolt','dive'].includes(s.run.way)?s.run.way:'run');buzz(24)}
          if(!!s.air!==airborne){airborne=!!s.air;cue(airborne?'jump':'splash');if(!airborne)buzz(34)}
          hadRun=run
          if(s.run?.free&&g.still(t))g.anchor()
          i.lean=keys.has('KeyA')||keys.has('ArrowLeft')?-1:keys.has('KeyD')||keys.has('ArrowRight')?1:g.lean()
          i.drag=keys.has('KeyS')||keys.has('ArrowDown')?1:keys.has('KeyW')||keys.has('ArrowUp')?-1:g.drag()
        }
        tapped=letGo=poke=false
        if(s.auto)Object.assign(i,autoHands(s,dt))
        handStep(s,dt,i)
        if(prior==='ready'){
          // The float will land where the ring shows. Asked again only when the aim has moved.
          const power=s.state==='cast'?s.power:Math.max(.12,s.pull),now=Math.round(power*24)+':'+Math.round(s.side*16)
          if(now!==shown){shown=now;cast.target=aimCast(P,base,power,s.side,planetRef.current)||cast.target}
          if(s.state==='cast'){base=cast.target;if(!P.rowing&&!P.sailing)swing=base.n.clone().sub(base.stand).projectOnPlane(P.n).normalize()}
        }
        if(swing&&s.state!=='ready'){P.fwd.lerp(swing,Math.min(1,dt*5)).projectOnPlane(P.n).normalize();if(P.fwd.dot(swing)>.9999)swing=null}
        if(s.state==='reel'&&g.phase!=null&&g.held&&!hold&&!s.auto){
          // Close the last bit of difference so the handle sits where the thumb is on its circle.
          const d=Math.atan2(Math.sin(g.phase-s.crank),Math.cos(g.phase-s.crank));s.crank+=d*Math.min(1,dt*10)
        }
        if(Math.floor(s.clicks)>clicks){
          clicks=Math.floor(s.clicks)
          if(!s.quiet){
            if(!s.run?.free)audio(click)
            buzz(4)
          }
          if(!heard){heard=true;captionActivity('Reel clicks')}
        }
        if(i.twitch&&s.twitch>.9){cue('twitch');buzz(6)}
        if(prior!==s.state){
          g.rest()
          if(s.state==='ready'){shown='';s.side=0;wind=0}
          if(s.state!=='lift')cue(s.state)
          if(s.state==='bite')buzz(30)
          if(s.state==='caught')buzz(18)
        }
      }
      audio(flow)
      const now=s.state+(s.run?.way||'')+(s.sham?'sham':'')+(s.state==='wait'&&(s.lure?s.lure.mood:s.spook>0))
      if(now!==key){key=now;draw(now)}
      follow(hint.current,s,g,winding())
      if((s.state==='caught'||s.state==='slipped')&&s.t>=(s.state==='caught'?HANDS.landS:HANDS.missS)){ended=true;calls.current.finish(s.state==='caught');return}
      raf=requestAnimationFrame(step)
    }
    const own=e=>e.target.closest?.('.handline button')
    const quiet=e=>{e.preventDefault();e.stopImmediatePropagation()}
    let id=null
    const on={
      pointerdown(e){if(own(e)||e.button)return;quiet(e);if(id!=null)return;id=e.pointerId;g.down(e.clientX,e.clientY,e.timeStamp)},
      pointermove(e){if(e.pointerId!==id)return;quiet(e)
        const list=e.getCoalescedEvents?.();for(const p of list?.length?list:[e])g.move(p.clientX,p.clientY,p.timeStamp||e.timeStamp)},
      pointerup(e){if(e.pointerId!==id)return;quiet(e);id=null;letGo=true;g.up(e.timeStamp)},
      pointercancel(e){if(e.pointerId===id){id=null;wind=0;g.up()}},
      click(e){if(!own(e))quiet(e)},
      keydown(e){
        if(e.code==='Escape'){quiet(e);stop();return}
        if(own(e)&&e.code!=='KeyE')return
        if(!PULLS.includes(e.code)&&!['KeyE','Space','Enter'].includes(e.code))return
        quiet(e);if(!e.repeat){if(!PULLS.includes(e.code))tapped=true;else if(s.state==='wait')poke=true}
        keys.add(e.code)
      },
      keyup(e){if(keys.delete(e.code)){quiet(e);if(!winding())letGo=true}},
      blur(){keys.clear();id=null;wind=0;g.up()}
    }
    for(const [n,f] of Object.entries(on))window.addEventListener(n,f,{capture:true,passive:false})
    raf=requestAnimationFrame(step)
    return ()=>{
      stopActivity('fishing')
      audio(a=>a.stop())
      ended=true;cancelAnimationFrame(raf)
      document.documentElement.classList.remove('tp-handline')
      for(const [n,f] of Object.entries(on))window.removeEventListener(n,f,{capture:true})
    }
  },[s,cast])
  const [head,press]=say(s),done=['caught','slipped'].includes(s.state)
  const tempting=s.state==='wait'&&s.lure&&['none','look'].includes(s.lure.mood)
  const kind=s.auto?null:tempting?'tap':s.state==='ready'?'back':s.state==='bite'||s.state==='lift'?'up':s.state==='reel'?(s.run?{right:'left',left:'right',out:'down',dive:'lift',leap:'free',bolt:'free'}[s.run.way]:'circle'):null
  return <section className={'handline is-'+s.state+(s.run?' is-run':'')} aria-label="Fishing">
    <div className="hl-hint" ref={hint} aria-hidden="true">{kind&&<svg key={kind} className={'hl-'+kind} viewBox="-60 -60 120 120">
      {kind==='free'?<><circle className="track" r="24"/><circle className="groove" r="24"/><g className="bead"><circle r="13"/></g></>:kind==='tap'?<><circle className="track" r="24"/><circle className="groove" r="24"/><g className="bead"><circle r="13"/></g></>:kind==='circle'?<><circle className="track" r="36"/><circle className="groove" r="36"/><circle className="fill" r="36" transform="rotate(-90)" strokeDasharray={`0 ${CIRCLE}`}/>
        <g className="bead"><path className="tail" d="M31.2-18A36 36 0 0 1 36 0"/><circle cx="36" r="12"/></g></>
        :<g transform={{down:'rotate(180)',left:'rotate(-90)',right:'rotate(90)'}[kind]||''}><path className="track" d="M0-34V34"/><path className="groove" d="M0-34V34"/>
          <g className="hl-mark"><path className="mark" d="M-8-31 0-39 8-31"/></g><g className="bead"><circle r="12"/></g></g>}
    </svg>}</div>
    {head&&<div className="hl-say"><strong role="status">{head}</strong>{press&&!TOUCH&&<kbd>{press}</kbd>}</div>}
    <div className="hl-options">
      <button type="button" aria-label="Stop fishing" disabled={done} onClick={()=>cancel()}>×</button>
    </div>
  </section>
}
