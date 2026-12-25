// Rough try-out (?fishing=hands): drag back and flick to cast, flick up to strike, draw circles to wind,
// pull against a run. The bead shows each move, then follows the thumb along the same track.
import React,{useEffect,useRef,useState} from 'react'
import {handStep,thumb,HANDS} from '../../systems/handline.js'
import {activity} from '../../collections/activity.js'
import {aimCast} from './aim.js'
import './handline.css'

function say(s,easy){
  switch(s.state){
    case 'ready':return easy?['Hold to wind up','Let go to cast']:['Drag back, then flick','Further back casts further']
    case 'cast':return ['','']
    case 'wait':return s.spook>0?['Too soon!','It will come back, keep still']:['Watch the float','Keep still while it nibbles']
    case 'bite':return easy?['A bite!','Tap to strike']:['A bite!','Flick up to strike']
    case 'reel':
      if(s.run)return easy?['It’s running!','Let go until it tires']:['It’s running!','Pull '+(s.run.dir>0?'left':'right')]
      return easy?['Hold to wind in','']:['Draw circles to wind in','']
    case 'lift':return easy?['Here it comes!','Tap to lift it out']:['Here it comes!','Flick up to lift it out']
    case 'caught':return ['Got one!','']
    default:return ['It slipped away','']
  }
}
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
  if(!live){bead.style.transform='';return}
  if(s.state==='reel'&&!s.run)bead.style.transform=`rotate(${s.crank}rad)`
  else{
    const k=s.state==='ready'?1-2*Math.max(0,s.pull):s.run?-s.run.dir*s.lean:g.pull()<0?-g.pull()*2-1:-1
    bead.style.transform=`translateY(${-34*Math.max(-1,Math.min(1,k))}px)`
  }
}
export default function Handline({cast,session:s,finish,cancel}){
  const [easy,setEasy]=useState(!!s.toggle),[,draw]=useState('')
  const easyRef=useRef(easy),hint=useRef(),calls=useRef()
  easyRef.current=easy;calls.current={finish,cancel}
  useEffect(()=>{
    document.documentElement.classList.add('tp-handline')
    const g=thumb(Math.min(innerWidth,innerHeight)),keys=new Set()
    let raf,last,ended=false,key='',tapped=false,letGo=false,wind=0,clicks=0,hadRun=false
    const fx=(name,o)=>{try{window.__tpAudio?.fx?.(name,o)}catch{/* Sound never interrupts a cast. */}}
    const buzz=ms=>{try{navigator.vibrate?.(ms)}catch{/* iPhone browsers have none. */}}
    const winding=()=>keys.has('KeyE')||keys.has('Space')||keys.has('Enter')
    function stop(){if(!ended&&!['caught','slipped'].includes(s.state)){ended=true;calls.current.cancel()}}
    function step(t){
      if(ended)return
      const dt=last==null?0:Math.min(.05,(t-last)*.001),easy=easyRef.current
      last=t
      if(!document.hidden&&!window.__fishPause&&dt){
        const prior=s.state,hold=winding()||easy&&g.held
        // Keys and the hold setting wind up and turn the reel at a steady pace.
        wind=s.state==='ready'&&hold?Math.min(1,wind+dt*1.15):s.state==='ready'&&!letGo?0:wind
        const auto=hold||wind>0
        const i={easy:easy||hold,held:hold,strike:tapped,cast:false,turn:g.take(),lean:0,pull:auto?wind:g.pull()}
        if(s.state==='ready'){
          i.pull=Math.max(0,i.pull)
          if(auto&&letGo&&wind>.12){i.cast=true;i.power=wind}
          else if(!easy&&g.peak()>.2&&(letGo||g.speedUp()>.35)){i.cast=true;i.power=g.peak()}
          if(i.cast)cast.target=aimCast(cast.target,i.power)
        }else if(s.state==='wait')i.strike||=!easy&&g.flick(34,.55)
        else if(s.state==='bite')i.strike||=!easy&&g.flick(28,.35)
        else if(s.state==='lift')i.strike||=!easy&&g.flick(48,.75)
        else if(s.state==='reel'){
          if(hold)i.turn=dt*1.55
          else if(easy)i.turn=0
          if(s.run&&!hadRun){g.anchor();activity('water',.8,'Fish runs');buzz(24)}
          hadRun=!!s.run
          i.lean=keys.has('KeyA')||keys.has('ArrowLeft')?-1:keys.has('KeyD')||keys.has('ArrowRight')?1:easy?0:g.lean()
          // Sideways keys or a still thumb tire the fish, so do not read them as winding.
          if(i.lean&&!hold&&!g.held)i.easy=false
        }
        tapped=letGo=false
        handStep(s,dt,i)
        if(s.state==='reel'&&g.phase!=null&&g.held&&!hold){
          // Close the last bit of difference so the handle sits where the thumb is on its circle.
          const d=Math.atan2(Math.sin(g.phase-s.crank),Math.cos(g.phase-s.crank));s.crank+=d*Math.min(1,dt*10)
        }
        if(Math.floor(s.clicks)>clicks){clicks=Math.floor(s.clicks);fx('reel',{rate:.86+s.tension*.5});buzz(4)}
        if(prior!==s.state){
          g.rest()
          if(s.state==='cast')activity('cast',.75)
          if(s.state==='wait')activity('water',.6,'Float lands')
          if(s.state==='bite'){activity('water',.52,'Fish bites');buzz(30)}
          if(s.state==='reel')activity('water',.7,'Hooked')
          if(s.state==='caught'){activity('water',.86,'Fish lands');buzz(18)}
        }
      }
      const now=s.state+(s.run?s.run.dir:'')+(s.state==='wait'&&s.spook>0)
      if(now!==key){key=now;draw(now)}
      follow(hint.current,s,g,winding()||easyRef.current)
      if((s.state==='caught'||s.state==='slipped')&&s.t>=1.16){ended=true;calls.current.finish(s.state==='caught');return}
      raf=requestAnimationFrame(step)
    }
    const own=e=>e.target.closest?.('.handline button')
    const quiet=e=>{e.preventDefault();e.stopImmediatePropagation()}
    let id=null
    const on={
      pointerdown(e){if(own(e)||e.button)return;quiet(e);if(id!=null)return;id=e.pointerId;g.down(e.clientX,e.clientY,e.timeStamp);if(easyRef.current)tapped=true},
      pointermove(e){if(e.pointerId!==id)return;quiet(e)
        const list=e.getCoalescedEvents?.();for(const p of list?.length?list:[e])g.move(p.clientX,p.clientY,p.timeStamp||e.timeStamp)},
      pointerup(e){if(e.pointerId!==id)return;quiet(e);id=null;letGo=true;g.up()},
      pointercancel(e){if(e.pointerId===id){id=null;wind=0;g.up()}},
      click(e){if(!own(e))quiet(e)},
      keydown(e){
        if(e.code==='Escape'){quiet(e);stop();return}
        if(own(e)&&e.code!=='KeyE')return
        if(!['KeyE','Space','Enter','KeyA','KeyD','ArrowLeft','ArrowRight'].includes(e.code))return
        quiet(e);if(!e.repeat&&!['KeyA','KeyD','ArrowLeft','ArrowRight'].includes(e.code))tapped=true
        keys.add(e.code)
      },
      keyup(e){if(keys.delete(e.code)){quiet(e);if(!winding())letGo=true}},
      blur(){keys.clear();id=null;wind=0;g.up()}
    }
    for(const [n,f] of Object.entries(on))window.addEventListener(n,f,{capture:true,passive:false})
    raf=requestAnimationFrame(step)
    return ()=>{
      ended=true;cancelAnimationFrame(raf)
      document.documentElement.classList.remove('tp-handline')
      for(const [n,f] of Object.entries(on))window.removeEventListener(n,f,{capture:true})
    }
  },[s,cast])
  const [head,sub]=say(s,easy),done=['caught','slipped'].includes(s.state)
  const kind=easy?(s.state==='reel'&&!s.run?'circle':null):s.state==='ready'?'back':s.state==='bite'||s.state==='lift'?'up':s.state==='reel'?(s.run?(s.run.dir>0?'left':'right'):'circle'):null
  return <section className={'handline is-'+s.state+(s.run?' is-run':'')} aria-label="Fishing">
    <div className="hl-hint" ref={hint} aria-hidden="true">{kind&&<svg key={kind} className={'hl-'+kind} viewBox="-60 -60 120 120">
      {kind==='circle'?<><circle className="track" r="36"/><circle className="groove" r="36"/><circle className="fill" r="36" transform="rotate(-90)" strokeDasharray={`0 ${CIRCLE}`}/>
        <g className="bead"><path className="tail" d="M31.2-18A36 36 0 0 1 36 0"/><circle cx="36" r="12"/></g></>
        :<g transform={{back:'',up:'',left:'rotate(-90)',right:'rotate(90)'}[kind]}><path className="track" d="M0-34V34"/><path className="groove" d="M0-34V34"/>
          <g className="hl-mark"><path className="mark" d="M-8-31 0-39 8-31"/></g><g className="bead"><circle r="12"/></g></g>}
    </svg>}</div>
    {head&&<div className="hl-say"><strong role="status">{head}</strong>{sub&&<small>{sub}</small>}</div>}
    <div className="hl-options">
      <button type="button" aria-pressed={easy} disabled={done} onClick={e=>{setEasy(!easy);if(e.detail)e.currentTarget.blur()}}>Hold instead</button>
      <button type="button" aria-label="Stop fishing" disabled={done} onClick={()=>cancel()}>×</button>
    </div>
  </section>
}
