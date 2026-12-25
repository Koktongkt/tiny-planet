import React,{useEffect,useRef,useState} from 'react'
import {REEL,fishStep,reelDt} from '../../systems/fish.js'
import {anglingCues} from '../../collections/activity.js'
import {TOUCH} from '../../touch.jsx'
import './angling.css'

function label(s){
  switch(s.state){
    case 'cast':return 'Casting…'
    case 'wait':return 'Watch the float'
    case 'bite':return s.quiet?'A bite!':'Tap to hook!'
    case 'reel':
      if(s.tension>.72&&s.holding)return s.toggle?'Tap to ease the line':'Let go to ease the line'
      if(s.holding)return s.toggle?'Reeling · tap to stop':'Reeling in…'
      return s.toggle?'Tap to reel':'Hold to reel'
    case 'caught':return s.size>=55?'Into the net!':'Got one!'
    default:return 'It slipped away'
  }
}
// The caller owns this session. No timestamps, DOM references or input state go into a save.
export default function Angling({session:s,finish,cancel,frame,saveQuiet,freeze=false}){
  const [message,setMessage]=useState(()=>label(s)),[quiet,setQuiet]=useState(s.quiet)
  const ring=useRef(),callbacks=useRef()
  callbacks.current={finish,cancel,frame}
  useEffect(()=>{
    let raf,last,down=false,keyDown=false,latched=false,ended=false,current=label(s)
    const cues=anglingCues()
    function tap(){
      s.pressed=true
      if(s.toggle&&(s.state==='bite'||s.state==='reel'))latched=!latched
    }
    function stop(){
      if(ended||s.state==='caught'||s.state==='slipped')return
      ended=true
      callbacks.current.cancel()
    }
    function step(t){
      if(ended)return
      const dt=last==null?0:reelDt(s.state,(t-last)*.001)
      last=t
      if(!document.hidden&&!window.__fishPause&&!(freeze&&s.state==='reel')){
        const prior=s.state
        fishStep(s,dt,s.toggle?latched:down||keyDown)
        cues(s,prior,REEL.castS)
      }
      const next=label(s)
      if(current!==next){current=next;setMessage(next)}
      if(ring.current){
        ring.current.style.setProperty('--haul',s.prog+'turn')
        ring.current.style.setProperty('--pull',s.tension+'turn')
      }
      callbacks.current.frame?.(s)
      if((s.state==='caught'||s.state==='slipped')&&s.t>=REEL.landingS){
        ended=true
        callbacks.current.finish(s.state==='caught')
        return
      }
      raf=requestAnimationFrame(step)
    }
    function key(e){
      if(e.code==='Escape'){e.preventDefault();stop();return}
      if(!['KeyE','Space','Enter'].includes(e.code))return
      if(e.target.closest?.('.angling-options')&&e.code!=='KeyE')return
      e.preventDefault()
      if(e.type==='keydown'&&!e.repeat)tap()
      keyDown=e.type==='keydown'
    }
    function press(e){
      if(e.button!==0||e.isPrimary===false||e.target.closest?.('.angling-options'))return
      e.stopImmediatePropagation()
      e.preventDefault()
      down=true;tap()
    }
    const up=e=>{if(e.isPrimary!==false)down=false}
    const reset=()=>{down=keyDown=latched=s.pressed=false;last=null}
    const blockClick=e=>{if(!e.target.closest?.('.angling-options')){e.preventDefault();e.stopImmediatePropagation()}}
    const listeners={click:blockClick,keydown:key,keyup:key,pointerdown:press,pointerup:up,pointercancel:reset,blur:reset}
    for(const [name,fn] of Object.entries(listeners))window.addEventListener(name,fn,true)
    document.addEventListener('visibilitychange',reset)
    raf=requestAnimationFrame(step)
    return ()=>{
      ended=true
      cancelAnimationFrame(raf)
      for(const [name,fn] of Object.entries(listeners))window.removeEventListener(name,fn,true)
      document.removeEventListener('visibilitychange',reset)
    }
  },[s,freeze])
  const done=s.state==='caught'||s.state==='slipped'
  return <section className={'angling tp-fish-c ph-'+s.state} aria-label="Fishing" ref={ring}>
    <span className="haul"><span className="pull"><i/></span></span>
    <div><strong role="status">{message}</strong><small>{s.state==='reel'?'Gold is progress · coral is tension':done?'':quiet?(s.toggle?'Auto-hook · tap to reel':'Auto-hook · hold to reel'):TOUCH?'Tap the water':'Tap water or press E'}</small></div>
    <div className="angling-options">
      <button type="button" aria-pressed={quiet} disabled={done} title="Auto-hook and limit tension" onClick={e=>{s.quiet=!quiet;setQuiet(!quiet);saveQuiet?.(!quiet);if(e.detail)e.currentTarget.blur()}}>Quiet</button>
      <button type="button" aria-label="Stop fishing" disabled={done} onClick={()=>{if(!['caught','slipped'].includes(s.state))cancel()}}>×</button>
    </div>
  </section>
}
